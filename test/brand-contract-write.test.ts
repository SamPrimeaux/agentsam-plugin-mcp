import { describe, expect, it } from "vitest";
import { dispatchBrandTool } from "../src/plugins/brand/handlers";
import { BRAND_TOOL_INPUT_SCHEMAS } from "../src/plugins/brand/schemas";

const ACCOUNT = "au_aaaaaaaaaaaaaaaa";
const BRAND = { id: "brand_example", slug: "example", name: "Example", display_name: "Example", status: "active" };
const principal: any = {
  userId: "u1", profileId: "profile1", subject: ACCOUNT, issuer: "https://plugins.example.org",
  workspaceId: "workspace_one", scopes: new Set(["brand:contract:write"])
};

function fixture() {
  const writes: Array<{sql:string;args:unknown[]}> = [];
  let params: unknown[] = [];
  const env: any = {
    DB: {
      prepare(sql: string) {
        return {
          bind(...args: unknown[]) { params = args; return this; },
          run() { writes.push({ sql, args: params }); return Promise.resolve({ meta: { changes: 1 } }); }
        };
      }
    },
    BUSINESS_DB: {
      prepare(sql: string) {
        return {
          bind(...args: unknown[]) {
            params = args;
            return this;
          },
          first() {
            if (sql.includes("FROM accounts")) return Promise.resolve({ id: ACCOUNT, status: "active" });
            if (sql.includes("FROM brands")) return Promise.resolve({ ...BRAND, asset_count: 0 });
            return Promise.resolve(null);
          }
        };
      }
    }
  };
  return { env, writes };
}

describe("BrandContract approved write", () => {
  it("requires explicit approval, a real workspace and an existing brand", async () => {
    const { env, writes } = fixture();
    expect(BRAND_TOOL_INPUT_SCHEMAS["brand.contract.save"].safeParse({
      brandId: BRAND.id, contract: { name: "Example" }, approved: false
    }).success).toBe(false);
    await expect(dispatchBrandTool("brand.contract.save", {
      brandId: BRAND.id, contract: { name: "Example" }, approved: false
    }, env, principal)).rejects.toThrow("brand_contract_approval_required");
    await expect(dispatchBrandTool("brand.contract.save", {
      brandId: BRAND.id, contract: { name: "Example" }, approved: true
    }, env, { ...principal, workspaceId: undefined })).rejects.toThrow("workspace_required");
    expect(writes).toHaveLength(0);
  });

  it("inserts an approved brand-linked revision without modifying published assets", async () => {
    const { env, writes } = fixture();
    const args = {
      brandId: BRAND.id,
      contract: { name: "Example", palette: ["#112233"] },
      evidence: [{ source: "brand scan" }],
      approved: true,
      schemaVersion: "v1"
    };
    const parsed = BRAND_TOOL_INPUT_SCHEMAS["brand.contract.save"].parse(args);
    const result: any = await dispatchBrandTool("brand.contract.save", parsed, env, principal);
    expect(result.saved).toBe(true);
    expect(result.workspaceId).toBe("workspace_one");
    expect(result.brandId).toBe(BRAND.id);
    expect(result.brandSlug).toBe(BRAND.slug);
    expect(result.status).toBe("approved");
    expect(writes).toHaveLength(1);
    expect(writes[0].sql).toContain("INSERT INTO public_brand_contracts");
    expect(writes[0].sql).toContain("brand_id");
    expect(writes[0].args[1]).toBe("workspace_one");
    expect(writes[0].args[2]).toBe(BRAND.id);
    expect(writes[0].sql).not.toMatch(/ON CONFLICT|UPDATE |DELETE |publish/i);
  });
});
