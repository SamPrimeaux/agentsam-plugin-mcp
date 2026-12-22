import { z } from "zod";

const JsonObject = z.record(z.string(), z.unknown());
const ArchitectureModel = z.enum(["master_brand", "monolithic_sub", "standalone_brand", "endorsed_brand"]);
const BrandStatus = z.enum(["active", "pending", "paused", "archived", "parked"]);

export const BRAND_TOOL_INPUT_SCHEMAS = {
  "brand.get_context": z.object({
    brandId: z.string().min(1).max(160).optional(),
    brandSlug: z.string().min(1).max(80).optional(),
  }),
  "brand.workspace.build": z.object({
    scan: JsonObject.optional(),
    brandId: z.string().min(1).max(160).optional(),
    brandSlug: z.string().min(1).max(80).optional(),
    assetLimit: z.number().int().min(1).max(500).default(160),
  }),
  "brand.sources.discover": z.object({}),
  "brand.inspect": z.object({ scan: JsonObject }),
  "brand.assets.list": z.object({
    scan: JsonObject.optional(),
    brandId: z.string().min(1).max(160).optional(),
    brandSlug: z.string().min(1).max(80).optional(),
    assetId: z.string().min(1).max(160).optional(),
    offset: z.number().int().min(0).default(0),
    limit: z.number().int().min(1).max(500).default(100),
  }),
  "brand.asset.inspect": z.object({
    scan: JsonObject.optional(),
    assetId: z.string().min(1).max(160),
  }),
  "brand.usage.find": z.object({
    scan: JsonObject,
    query: z.string().min(1),
  }),
  "brand.contract.save": z.object({
    brandId: z.string().min(1).max(160),
    contract: JsonObject.refine(value => Object.keys(value).length > 0 && JSON.stringify(value).length <= 65536, "Contract must be nonempty and at most 64 KB"),
    evidence: z.array(z.unknown()).max(200).default([]),
    approved: z.literal(true),
    schemaVersion: z.string().min(1).max(36).default("2"),
  }),
  "brand.contract.draft": z.object({
    scan: JsonObject,
    brandId: z.string().min(1).optional(),
  }),
  "brand.consistency.evaluate": z.object({
    contract: JsonObject,
    candidate: JsonObject,
  }),
  "brand.plan": z.object({
    scan: JsonObject,
    contract: JsonObject.optional(),
    brandId: z.string().min(1).optional(),
  }),
  "brand.registry.create": z.object({
    approved: z.literal(true),
    name: z.string().trim().min(1).max(160),
    slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    displayName: z.string().trim().max(160).optional(),
    tagline: z.string().trim().max(240).optional(),
    description: z.string().trim().max(2000).optional(),
    mission: z.string().trim().max(2000).optional(),
    parentBrandId: z.string().min(1).max(160).nullable().optional(),
    architectureModel: ArchitectureModel.default("standalone_brand"),
    status: z.enum(["active", "pending", "paused", "parked"]).default("active"),
    priority: z.number().int().min(0).max(100).default(5),
    tags: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  }),
  "brand.registry.update": z.object({
    approved: z.literal(true),
    brandId: z.string().min(1).max(160),
    name: z.string().trim().min(1).max(160).optional(),
    displayName: z.string().trim().max(160).optional(),
    tagline: z.string().trim().max(240).nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    mission: z.string().trim().max(2000).nullable().optional(),
    parentBrandId: z.string().min(1).max(160).nullable().optional(),
    architectureModel: ArchitectureModel.optional(),
    status: BrandStatus.optional(),
    priority: z.number().int().min(0).max(100).optional(),
    tags: z.array(z.string().trim().min(1).max(80)).max(40).optional(),
  }),
  "brand.registry.archive": z.object({
    approved: z.literal(true),
    brandId: z.string().min(1).max(160),
  }),
} as const;

export function getBrandInputSchema(toolId: string) {
  return BRAND_TOOL_INPUT_SCHEMAS[
    toolId as keyof typeof BRAND_TOOL_INPUT_SCHEMAS
  ];
}
