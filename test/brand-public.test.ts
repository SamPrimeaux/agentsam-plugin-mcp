import { describe, expect, it } from "vitest";
import {
  BRAND_TOOL_INPUT_SCHEMAS,
  getBrandInputSchema
} from "../src/plugins/brand/schemas";

describe("Brand public MCP schemas", () => {
  it("covers all published Brand tools", () => {
    expect(Object.keys(BRAND_TOOL_INPUT_SCHEMAS)).toHaveLength(14);
  });

  it("exposes the reviewable workspace and source discovery tools", () => {
    expect(getBrandInputSchema("brand.workspace.build")!.safeParse({}).success).toBe(true);
    expect(getBrandInputSchema("brand.sources.discover")!.safeParse({}).success).toBe(true);
    expect(getBrandInputSchema("brand.workspace.build")!.safeParse({ assetLimit: 501 }).success).toBe(false);
  });

  it("requires deterministic scan evidence for inspection", () => {
    const schema = getBrandInputSchema("brand.inspect")!;
    expect(schema.safeParse({}).success).toBe(false);
    expect(schema.safeParse({
      scan: { capability: "brand.scan" }
    }).success).toBe(true);
  });
});
