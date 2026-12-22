import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { assertBrandRegistryAdmin, getBrandContext } from "../src/plugins/brand/repository";
import { dispatchBrandTool } from "../src/plugins/brand/handlers";

const ACCOUNT = "au_aaaaaaaaaaaaaaaa";
const OTHER = "au_bbbbbbbbbbbbbbbb";
const principal: any = {
  userId: "internal-user-1",
  profileId: "profile-1",
  subject: ACCOUNT,
  issuer: "https://plugins.example.org",
  workspaceId: "workspace-1",
  scopes: new Set(["brand:read", "brand:assets:read", "brand:contract:read", "brand:contract:write", "brand:changes:apply"]),
};

function d1(sqlite: DatabaseSync) {
  return {
    prepare(sql: string) {
      let params: any[] = [];
      return {
        bind(...values: any[]) { params = values; return this; },
        async all() { return { results: sqlite.prepare(sql).all(...params) }; },
        async first() { return sqlite.prepare(sql).get(...params) ?? null; },
        async run() {
          const result = sqlite.prepare(sql).run(...params);
          return { meta: { changes: Number(result.changes) } };
        },
      };
    },
  };
}

function fixture() {
  const business = new DatabaseSync(":memory:");
  business.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE accounts (id TEXT PRIMARY KEY, status TEXT NOT NULL);
    CREATE TABLE auth_users (id TEXT PRIMARY KEY, role TEXT, is_superadmin INTEGER, default_account_id TEXT, status TEXT);
    CREATE TABLE brands (
      id TEXT PRIMARY KEY DEFAULT ('brand_' || lower(hex(randomblob(6)))),
      parent_brand_id TEXT, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
      display_name TEXT, tagline TEXT, description TEXT, mission TEXT,
      architecture_model TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active',
      priority INTEGER DEFAULT 5, tags TEXT, domain TEXT, alternate_domains TEXT,
      subdomain TEXT, meta_title TEXT, meta_description TEXT, meta_keywords TEXT,
      og_image_url TEXT, twitter_handle TEXT, canonical_base_url TEXT,
      theme_json TEXT DEFAULT '{}', settings_json TEXT DEFAULT '{}',
      timezone TEXT DEFAULT 'America/Chicago', service_tier TEXT DEFAULT 'family',
      is_public INTEGER DEFAULT 0, requires_oauth INTEGER DEFAULT 1,
      notes TEXT, usage_notes TEXT, project_id TEXT, metadata_json TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(parent_brand_id) REFERENCES brands(id)
    );
    CREATE TABLE brand_asset (
      id TEXT PRIMARY KEY, account_id TEXT NOT NULL, brand_slug TEXT NOT NULL,
      asset_key TEXT NOT NULL, version TEXT NOT NULL, category TEXT NOT NULL,
      title TEXT, alt_text TEXT, description TEXT, meta_json TEXT,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
    CREATE TABLE brand_asset_variant (
      id TEXT PRIMARY KEY, asset_id TEXT NOT NULL REFERENCES brand_asset(id) ON DELETE CASCADE,
      variant_key TEXT NOT NULL, file_format TEXT NOT NULL, width INTEGER, height INTEGER,
      file_size_bytes INTEGER, storage_provider TEXT NOT NULL, storage_location TEXT NOT NULL,
      delivery_url TEXT, custom_domain_url TEXT, cf_image_id TEXT, cf_variant_name TEXT,
      is_primary INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
  `);
  business.prepare("INSERT INTO accounts (id,status) VALUES (?, 'active'), (?, 'active')").run(ACCOUNT, OTHER);
  business.prepare("INSERT INTO auth_users (id,role,is_superadmin,default_account_id,status) VALUES (?, 'superadmin',1,?,'active'), (?, 'member',0,?,'active')")
    .run(ACCOUNT, ACCOUNT, OTHER, OTHER);
  business.prepare("INSERT INTO brands (id,name,slug,display_name,architecture_model,status,theme_json) VALUES ('brand_inneranimal','InnerAnimal','inneranimal','InnerAnimal','master_brand','active','{}')").run();
  business.prepare("INSERT INTO brands (id,parent_brand_id,name,slug,display_name,architecture_model,status) VALUES ('brand_primetech','brand_inneranimal','PrimeTech','primetech','PrimeTech','endorsed_brand','active')").run();
  business.prepare(`INSERT INTO brand_asset (id,account_id,brand_slug,asset_key,version,category,title,meta_json,created_at,updated_at) VALUES ('asset_pt',?,'primetech','primetech-mark.svg','v1','icon','PrimeTech mark','{"role":"icon.primary"}',1,1), ('asset_other',?,'primetech','private.svg','v1','icon','Private mark','{}',1,1)`)
    .run(ACCOUNT, OTHER);
  business.prepare("INSERT INTO brand_asset_variant (id,asset_id,variant_key,file_format,storage_provider,storage_location,delivery_url,is_primary,created_at,updated_at) VALUES ('variant_pt','asset_pt','public','svg','r2','primetech/mark.svg','https://cdn.example/primetech.svg',1,1,1)").run();

  const publicDb = new DatabaseSync(":memory:");
  publicDb.exec(`
    CREATE TABLE public_workspaces (id TEXT PRIMARY KEY, display_name TEXT, slug TEXT, created_at INTEGER, updated_at INTEGER);
    CREATE TABLE public_connections (
      id TEXT PRIMARY KEY, user_id TEXT, workspace_id TEXT, provider_key TEXT,
      connection_kind TEXT, capabilities_json TEXT, metadata_json TEXT, status TEXT, created_at INTEGER
    );
    CREATE TABLE public_brand_contracts (
      id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, brand_id TEXT,
      schema_version TEXT NOT NULL, status TEXT NOT NULL,
      contract_json TEXT NOT NULL, evidence_json TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
  `);
  publicDb.prepare("INSERT INTO public_workspaces (id,display_name,slug,created_at,updated_at) VALUES ('workspace-1','PrimeTech workspace','primetech',1,1)").run();
  publicDb.prepare(`INSERT INTO public_connections (id,user_id,workspace_id,provider_key,connection_kind,capabilities_json,metadata_json,status,created_at) VALUES ('conn-gh','internal-user-1','workspace-1','github','repository','["repository.read"]','{"resource":"SamPrimeaux/primetech"}','connected',1)`).run();
  publicDb.prepare(`INSERT INTO public_brand_contracts (id,workspace_id,brand_id,schema_version,status,contract_json,evidence_json,created_at,updated_at) VALUES ('bct-pt','workspace-1','brand_primetech','2','approved','{"mission":"Creative systems"}','[{"source":"approved review"}]',1,2), ('bct-legacy','workspace-1',NULL,'2','draft','{"mission":"Legacy workspace note"}','[]',1,1)`).run();

  return { business, publicDb, env: { DB: d1(publicDb), BUSINESS_DB: d1(business) } as any };
}

describe("canonical brand registry repository", () => {
  it("joins shared brands, account-owned assets, brand-specific contracts and workspace sources", async () => {
    const { business, publicDb, env } = fixture();
    const context = await getBrandContext(env, principal, { brandSlug: "primetech" });
    expect(context.brands).toHaveLength(2);
    expect(context.activeBrandSlug).toBe("primetech");
    expect(context.selectedBrand?.id).toBe("brand_primetech");
    expect(context.selectedBrand?.assets.total).toBe(1);
    expect(context.selectedBrand?.assets.items[0].id).toBe("asset_pt");
    expect(context.selectedBrand?.assets.items[0].variants[0].deliveryUrl).toBe("https://cdn.example/primetech.svg");
    expect(context.selectedBrand?.contract.mission).toBe("Creative systems");
    expect(context.latestContract?.status).toBe("approved");
    expect(context.legacyWorkspaceContract?.id).toBe("bct-legacy");
    expect(context.connections[0].providerKey).toBe("github");
    business.close();
    publicDb.close();
  });

  it("rejects a non-admin from the shared registry write boundary", async () => {
    const { business, publicDb, env } = fixture();
    await expect(assertBrandRegistryAdmin(env, { ...principal, subject: OTHER })).rejects.toThrow("brand_registry_admin_required");
    expect(await assertBrandRegistryAdmin(env, principal)).toBe(ACCOUNT);
    business.close();
    publicDb.close();
  });

  it("creates and renames a shared registry record only after explicit approval", async () => {
    const { business, publicDb, env } = fixture();
    const created: any = await dispatchBrandTool("brand.registry.create", {
      approved: true,
      name: "PrimeTech Studio",
      slug: "primetech-studio",
      parentBrandId: "brand_primetech",
      architectureModel: "endorsed_brand",
      status: "active",
      priority: 6,
      tags: ["creative", "studio"],
    }, env, principal);
    expect(created.created).toBe(true);
    expect(created.brand.slug).toBe("primetech-studio");
    const updated: any = await dispatchBrandTool("brand.registry.update", {
      approved: true,
      brandId: created.brand.id,
      name: "PrimeTech Design Studio",
      displayName: "PrimeTech Design Studio",
    }, env, principal);
    expect(updated.brand.name).toBe("PrimeTech Design Studio");
    expect(updated.brand.slug).toBe("primetech-studio");
    await expect(dispatchBrandTool("brand.registry.update", {
      approved: false, brandId: created.brand.id, name: "No"
    }, env, principal)).rejects.toThrow("brand_registry_approval_required");
    business.close();
    publicDb.close();
  });
});
