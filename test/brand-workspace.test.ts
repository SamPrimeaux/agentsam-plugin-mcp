import { describe, expect, it } from "vitest";
import { buildBrandWorkspacePayload, normalizeBrandScan } from "../src/plugins/brand/workspace";

const scan = {
  schema_version: 1,
  capability: "brand.scan",
  deterministic: true,
  content_hash: "sha256:scan",
  created_at: "2026-11-22T00:00:00.000Z",
  repository: { snapshot_id: "rsnap_123", full_name: "InnerAnimalMedia/site", provider: "github", revision_sha: "abc123" },
  sources: { css: 4, components: 8 },
  tokens: {
    colors: [{ kind: "color", value: "#112233", occurrences: 4, evidence: [{ path: "src/theme.css", line: 2 }] }],
    typography: [{ kind: "font_family", value: "Inter", occurrences: 3, evidence: [{ path: "src/theme.css", line: 3 }] }]
  },
  components: { Button: {}, Header: {} },
  patterns: { button_families: 1 },
  conflicts: [{ kind: "near_duplicate_color", message: "Two color values are close.", evidence: [{ path: "src/theme.css", line: 2 }] }],
  assets: {
    count: 3,
    truncated: false,
    items: [
      { id: "logo", role: "logo.primary", family: "logo", label: "Primary mark", path: "public/brand/logo.svg", format: "svg", bytes: 1024, provenance: { source: "repository.snapshot", needs_review: false } },
      { id: "font", role: "type.body", family: "font", label: "Body font", path: "public/fonts/body.woff2", format: "woff2", bytes: 2048, licensing: { status: "unknown" }, provenance: { source: "repository.snapshot", needs_review: true } },
      { id: "scene", role: "model.product", family: "model", label: "Brand scene", path: "public/scene.glb", format: "glb", bytes: 4096, provenance: { source: "repository.snapshot", needs_review: false } }
    ]
  }
};

const context = {
  workspace: { id: "workspace_1", display_name: "InnerAnimalMedia", slug: "inneranimalmedia" },
  connections: [{
    id: "conn_github",
    providerKey: "github",
    connectionKind: "repository",
    capabilities: ["repository.read"],
    status: "connected",
    metadata: { resource: "SamPrimeaux/inneranimalmedia", authority: "primary", freshness: "fresh", observed_at: "2026-11-22T00:00:00.000Z" }
  }],
  latestContract: null
};

describe("Brand workspace payload", () => {
  it("normalizes the BrandPack v2 scanner inventory object without losing the source count", () => {
    const normalized = normalizeBrandScan(scan);
    expect(normalized.assets).toHaveLength(3);
    expect(normalized.asset_inventory.count).toBe(3);
    expect(normalized.asset_inventory.truncated).toBe(false);
    expect(normalized.assets[0].role).toBe("logo.primary");
  });

  it("builds visual identity groups, source provenance, usage and a human review queue", () => {
    const result = buildBrandWorkspacePayload({ context, scan, assetLimit: 2 });
    expect(result.overview.name).toBe("InnerAnimalMedia");
    expect(result.overview.asset_count).toBe(3);
    expect(result.assets.items).toHaveLength(2);
    expect(result.assets.has_more).toBe(true);
    expect(result.portfolio.groups.find((group) => group.id === "logo")?.count).toBe(1);
    expect(result.portfolio.groups.find((group) => group.id === "typography")?.count).toBe(1);
    expect(result.portfolio.groups.find((group) => group.id === "spatial")?.count).toBe(1);
    expect(result.sources.some((source) => source.provider === "github")).toBe(true);
    expect(result.sources.some((source) => source.kind === "repository.snapshot")).toBe(true);
    expect(result.usage.color_references).toBe(4);
    expect(result.findings.some((finding) => finding.kind === "conflict")).toBe(true);
    expect(result.review_queue.some((item) => item.kind === "licensing")).toBe(true);
    expect(result.review_queue.some((item) => item.kind === "contract_approval")).toBe(true);
    expect(result.contract.draft?.contract).toBeTruthy();
    expect(result.production.some((item) => item.id === "typography")).toBe(true);
  });

  it("does not invent assets or usage when only workspace context is available", () => {
    const result = buildBrandWorkspacePayload({ context });
    expect(result.assets.total).toBe(0);
    expect(result.sources).toHaveLength(1);
    expect(result.overview.evidence_status).toBe("context_only");
    expect(result.usage.available).toBe(false);
    expect(result.review_queue.some((item) => item.id === "collect-evidence")).toBe(true);
    expect(result.warnings).toContain("No scan evidence supplied; asset, usage and findings sections remain incomplete.");
  });

  it("does not claim a canonical logo is absent from a truncated scan", () => {
    const truncated = { ...scan, assets: { ...scan.assets, count: 800, truncated: true, items: scan.assets.items.filter((asset) => asset.role !== "logo.primary") } };
    const result = buildBrandWorkspacePayload({ context, scan: truncated });
    expect(result.review_queue.some((item) => item.id === "confirm-canonical-logo")).toBe(false);
    expect(result.assets.inventory_truncated).toBe(true);
    expect(result.portfolio.unseen).toBeGreaterThan(0);
  });
});
