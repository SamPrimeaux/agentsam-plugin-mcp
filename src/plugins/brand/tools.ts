import type { PublicToolDefinition } from "../../types";

export const BRAND_PUBLIC_TOOLS: readonly PublicToolDefinition[] = [
  {
    id: "brand.get_context",
    plugin: "agentsam-brand",
    title: "Get brand context",
    description: "Resolve the authenticated account's real shared brand registry, account-owned assets, BrandContract revisions and workspace context.",
    scopes: ["brand:read", "brand:assets:read", "brand:contract:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.workspace.build",
    plugin: "agentsam-brand",
    title: "Build brand workspace",
    description: "Build a reviewable multi-brand workspace from the canonical brands registry, account-owned asset records and approved BrandContract revisions. Missing source scans remain visibly incomplete.",
    scopes: ["brand:read", "brand:assets:read", "brand:contract:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.sources.discover",
    plugin: "agentsam-brand",
    title: "Discover brand sources",
    description: "List the authenticated workspace's connected source providers and their declared read capabilities without exposing credentials or claiming that connected sources have been inventoried.",
    scopes: ["brand:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.inspect",
    plugin: "agentsam-brand",
    title: "Inspect brand",
    description: "Inspect authorized brand evidence and return structured findings grounded in real assets and content.",
    scopes: ["brand:read", "brand:assets:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.assets.list",
    plugin: "agentsam-brand",
    title: "List brand assets",
    description: "List the authenticated account's existing brand_asset records and their linked variants, or inspect a supplied source scan.",
    scopes: ["brand:assets:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.asset.inspect",
    plugin: "agentsam-brand",
    title: "Inspect brand asset",
    description: "Inspect one account-owned brand asset and its stored variants, or inspect one asset from a supplied source scan.",
    scopes: ["brand:assets:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.usage.find",
    plugin: "agentsam-brand",
    title: "Find brand usage",
    description: "Find authorized places where a brand asset or identity element is currently used in supplied source evidence.",
    scopes: ["brand:read", "brand:assets:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.contract.draft",
    plugin: "agentsam-brand",
    title: "Draft brand contract",
    description: "Build a draft BrandContract from authorized evidence while separating observed facts, inferences, and proposals.",
    scopes: ["brand:read", "brand:contract:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.consistency.evaluate",
    plugin: "agentsam-brand",
    title: "Evaluate brand consistency",
    description: "Evaluate material against the current BrandContract and supporting evidence.",
    scopes: ["brand:read", "brand:contract:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.contract.save",
    plugin: "agentsam-brand",
    title: "Save approved BrandContract",
    description: "Persist an explicitly reviewed BrandContract revision against an existing brands.id without altering live assets, sites, or published branding.",
    scopes: ["brand:contract:write"],
    risk: "write",
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.registry.create",
    plugin: "agentsam-brand",
    title: "Create brand identity",
    description: "Create a new record in the existing shared brands registry after explicit approval. The brand slug is established once and is not changed by later display-name edits.",
    scopes: ["brand:changes:apply"],
    risk: "write",
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.registry.update",
    plugin: "agentsam-brand",
    title: "Update brand identity",
    description: "Update an existing shared brand record after explicit approval while preserving its stable id and slug.",
    scopes: ["brand:changes:apply"],
    risk: "write",
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.registry.archive",
    plugin: "agentsam-brand",
    title: "Archive brand identity",
    description: "Archive an existing brand record without deleting its identity or historical asset relationships.",
    scopes: ["brand:changes:apply"],
    risk: "write",
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: false
  },
  {
    id: "brand.plan",
    plugin: "agentsam-brand",
    title: "Build brand plan",
    description: "Produce a structured, non-destructive brand remediation or refinement plan from current findings.",
    scopes: ["brand:read", "brand:contract:read"],
    risk: "read",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false
  }
];
