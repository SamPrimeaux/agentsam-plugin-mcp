import {
  buildBrandPlanFromEvidence,
  draftBrandContractFromEvidence,
  inspectBrandEvidence,
  listBrandAssetEvidence
} from "@inneranimalmedia/agentsam-brand/public";
import type { Env, PublicPrincipal } from "../../types";
import { getBrandContext } from "./repository";

type JsonRecord = Record<string, any>;

const PRODUCTION_CATALOG = Object.freeze([
  {
    id: "logo-identity",
    label: "Logo & identity",
    description: "Create and refine vector marks, wordmarks, lockups and visual identity assets.",
    status: "partial",
    status_label: "Existing authoring surface",
    engine: "SamSketch",
    href: "https://agentsam.inneranimalmedia.com/admin/samsketch",
    evidence: ["SamSketch vector authoring", "agentsam-brand BrandPack v2"],
    limitation: "No dedicated brand-specific logo approval and variant workflow is connected yet."
  },
  {
    id: "typography",
    label: "Typography & fonts",
    description: "Inspect font assets and continue glyph authoring in the existing Typeface Studio.",
    status: "available",
    status_label: "Existing editor",
    engine: "Typeface Studio / SamSketch",
    href: "https://agentsam.inneranimalmedia.com/admin/samsketch",
    evidence: ["Typeface Studio glyph authoring", "TTF export"],
    limitation: "Web subset generation and font licensing approval remain separate review steps."
  },
  {
    id: "iconography",
    label: "Iconography",
    description: "Build icon families and continue custom vector work in the existing creative editor.",
    status: "partial",
    status_label: "Builder + editor",
    engine: "agentsam-brand iconography / SamSketch",
    href: "https://agentsam.inneranimalmedia.com/admin/samsketch",
    evidence: ["agentsam-brand buildIconographyPack", "PrimeTech iconography source sets"],
    limitation: "The pack builder normalizes existing glyph sources; it is not a complete bespoke glyph editor."
  },
  {
    id: "images",
    label: "Images & visual assets",
    description: "Generate imagery with registered media tools, then inspect, transform and organize the resulting assets.",
    status: "available",
    status_label: "Generation + asset pipeline",
    engine: "Image generation / Brand asset processors",
    href: "https://agentsam.inneranimalmedia.com/admin/media",
    evidence: ["imgx_generate_image", "agentsam-brand Sharp processors", "Cloudflare Images adapter"],
    limitation: "The Brand workspace coordinates assets; it does not replace a dedicated image editor."
  },
  {
    id: "video-motion",
    label: "Video & motion",
    description: "Generate video and continue timeline editing, compositing and rendering in MovieMode / CoPro.",
    status: "available",
    status_label: "Generation + editor",
    engine: "Veo / MovieMode / CoPro",
    href: "https://agentsam.inneranimalmedia.com/admin/moviemode",
    evidence: ["veo_generate_video", "moviemode_render", "moviemode_export", "copro-render"],
    limitation: "Lottie and Rive are ingest formats; a unified motion-asset authoring workflow is not yet connected."
  },
  {
    id: "spatial",
    label: "3D & spatial scenes",
    description: "Create and refine models, geometry, materials and editable scenes using existing engineering surfaces.",
    status: "available",
    status_label: "Existing engines",
    engine: "IAMScene / CAD / SamSketch / Meshy",
    href: "https://agentsam.inneranimalmedia.com/admin/cad",
    evidence: ["iamscene 0.1.3", "agentsam-occt", "meshy_image_to_3d", "meshy_convert"],
    limitation: "Brand-specific scene templates and presentation packaging still need orchestration."
  },
  {
    id: "guidelines",
    label: "Guidelines & documents",
    description: "Review source guidelines and compile an evidence-backed BrandContract for human approval.",
    status: "partial",
    status_label: "Contract drafting available",
    engine: "BrandContract / Library",
    href: "https://agentsam.inneranimalmedia.com/admin/library",
    evidence: ["brand.contract.draft", "brand.contract.save", "BrandPack v2"],
    limitation: "A complete visual brand-book and presentation generator is not yet connected."
  },
  {
    id: "conversion",
    label: "Format conversion & delivery",
    description: "Use format-specific processors and delivery adapters while preserving source masters.",
    status: "partial",
    status_label: "Format-specific support",
    engine: "Brand processors / Cloudflare / Meshy",
    href: "https://agentsam.inneranimalmedia.com/admin/media",
    evidence: ["Sharp raster processors", "Cloudflare Images / R2 adapters", "meshy_convert"],
    limitation: "There is no universal converter; each format declares its own supported operations."
  }
]);

function rows(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

export function normalizeBrandScan(scan: unknown): JsonRecord {
  if (!scan || typeof scan !== "object" || Array.isArray(scan) || (scan as JsonRecord).capability !== "brand.scan") {
    throw new Error("brand_public_requires_brand_scan_evidence");
  }
  const source = (scan as JsonRecord).assets;
  const items = Array.isArray(source)
    ? source
    : Array.isArray(source?.items)
      ? source.items
      : Array.isArray(source?.sample)
        ? source.sample.map((entry: unknown) => typeof entry === "string"
          ? { path: entry, label: entry.split("/").pop(), provenance: { source: "repository.snapshot.sample", needs_review: true } }
          : entry)
        : [];
  const priorInventory = (scan as JsonRecord).asset_inventory;
  const inventoryCount = Array.isArray(source)
    ? Number(priorInventory?.count ?? items.length)
    : Number.isFinite(Number(source?.count)) ? Number(source.count) : items.length;
  return {
    ...(scan as JsonRecord),
    assets: items,
    asset_inventory: {
      count: inventoryCount,
      truncated: Boolean(priorInventory?.truncated || source?.truncated === true || items.length < inventoryCount)
    }
  };
}

function assetCategory(asset: JsonRecord): string {
  const role = String(asset.role || "").toLowerCase();
  const family = String(asset.family || "").toLowerCase();
  const category = String(asset.category || "").toLowerCase();
  const ext = String(asset.format || asset.path?.split(".").pop() || "").toLowerCase();
  if (role.startsWith("logo.") || ["logo", "wordmark", "mark"].includes(category)) return "logo";
  if (role.startsWith("type.") || family === "font" || ["ttf", "otf", "woff", "woff2"].includes(ext)) return "typography";
  if (role.startsWith("token.") || family === "theme" || ["css", "scss", "yaml", "yml"].includes(ext)) return "color";
  if (role.startsWith("icon.") || role === "favicon" || family === "app-icon" || category === "icon") return "iconography";
  if (role.startsWith("model.") || family === "model" || ["glb", "gltf", "usdz", "obj", "fbx"].includes(ext)) return "spatial";
  if (role.startsWith("motion.") || family === "video" || family === "motion-graphics" || ["mp4", "mov", "webm", "mkv", "gif", "apng", "riv", "lottie"].includes(ext)) return "motion";
  if (role.startsWith("doc.") || family === "docs" || family === "document" || ["pdf", "docx", "pptx", "xlsx", "md", "markdown"].includes(ext)) return "guidelines";
  if (["hero", "social", "product-shot", "raster", "vector", "platform"].includes(family) || ["png", "jpg", "jpeg", "webp", "avif", "tif", "tiff", "svg"].includes(ext)) return "imagery";
  if (family === "archive" || ["zip", "tar", "gz", "tgz"].includes(ext)) return "archives";
  return "other";
}

const PORTFOLIO_GROUPS = [
  ["logo", "Logo system", "Masters, marks, wordmarks and approved variants"],
  ["typography", "Typography", "Font families, type roles and specimens"],
  ["color", "Color system", "Tokens, themes and application mappings"],
  ["iconography", "Iconography", "System glyphs, app icons and custom marks"],
  ["imagery", "Imagery", "Photography, renders, campaigns and product visuals"],
  ["motion", "Motion & video", "Animation, video and motion-graphics assets"],
  ["spatial", "Spatial assets", "Models, geometry and editable scenes"],
  ["guidelines", "Guidelines", "Brand documents, references and design standards"],
  ["archives", "Source archives", "Original ZIP, TAR and compressed source containers"],
  ["other", "Unclassified", "Assets that need a human role assignment"]
] as const;

export function buildBrandPortfolio(assets: JsonRecord[], total = assets.length) {
  const grouped = new Map<string, JsonRecord[]>();
  for (const key of PORTFOLIO_GROUPS.map(([id]) => id)) grouped.set(key, []);
  for (const asset of assets) grouped.get(assetCategory(asset))!.push(asset);
  return {
    groups: PORTFOLIO_GROUPS.map(([id, label, description]) => ({
      id,
      label,
      description,
      count: grouped.get(id)!.length,
      assets: grouped.get(id)!.slice(0, 6)
    })),
    total,
    classified: assets.length,
    unclassified: (grouped.get("other") || []).length,
    unseen: Math.max(0, total - assets.length)
  };
}

function countObject(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === "object") return Object.keys(value as object).length;
  return 0;
}

function buildUsage(scan: JsonRecord | null, assets: JsonRecord[]) {
  if (!scan) return { available: false, reason: "No repository or content evidence was supplied.", references: [] };
  const colors = rows(scan.tokens?.colors);
  const typography = rows(scan.tokens?.typography);
  const references = [
    ...colors.map((row) => ({ kind: "color", value: row.value, occurrences: Number(row.occurrences) || 1, evidence: rows(row.evidence).slice(0, 8) })),
    ...typography.map((row) => ({ kind: row.kind || "typography", value: row.value, occurrences: Number(row.occurrences) || 1, evidence: rows(row.evidence).slice(0, 8) }))
  ];
  const assetsWithUsage = assets.filter((asset) => asset.usage || asset.usages || asset.references).length;
  return {
    available: references.length > 0 || countObject(scan.components) > 0 || countObject(scan.patterns) > 0 || assetsWithUsage > 0,
    color_references: colors.reduce((sum, row) => sum + (Number(row.occurrences) || 1), 0),
    typography_references: typography.reduce((sum, row) => sum + (Number(row.occurrences) || 1), 0),
    component_families: countObject(scan.components),
    detected_patterns: countObject(scan.patterns),
    assets_with_usage: assetsWithUsage,
    references: references.slice(0, 100)
  };
}

function buildFindings(scan: JsonRecord | null, inspection: JsonRecord | null, assets: JsonRecord[]) {
  if (!scan) return [];
  const findings: JsonRecord[] = [];
  for (const [index, conflict] of rows(scan.conflicts).entries()) {
    findings.push({
      id: `conflict-${index + 1}`,
      kind: "conflict",
      title: String(conflict.kind || "Brand evidence conflict").replace(/_/g, " "),
      status: "needs_review",
      evidence: rows(conflict.evidence),
      detail: conflict.message || "The deterministic scan found conflicting evidence."
    });
  }
  for (const [index, ambiguity] of rows(inspection?.resolved?.ambiguities).entries()) {
    findings.push({
      id: `ambiguity-${index + 1}`,
      kind: "ambiguity",
      title: String(ambiguity.kind || "Unresolved identity decision").replace(/_/g, " "),
      status: "needs_review",
      evidence: rows(ambiguity.evidence),
      detail: ambiguity.message || "Multiple interpretations remain possible."
    });
  }
  for (const asset of assets) {
    if (asset.provenance?.needs_review || asset.licensing?.status === "unknown") {
      findings.push({
        id: `asset-review-${String(asset.id || asset.path || findings.length).slice(0, 100)}`,
        kind: asset.licensing?.status === "unknown" ? "licensing" : "asset_classification",
        title: asset.licensing?.status === "unknown" ? `Confirm license for ${asset.label || asset.path || "font asset"}` : `Review classification for ${asset.label || asset.path || "asset"}`,
        status: "needs_review",
        asset_id: asset.id || null,
        detail: asset.licensing?.status === "unknown" ? "Redistribution is not approved until licensing is confirmed." : "The source evidence does not establish a confident canonical role.",
        evidence: asset.provenance ? [asset.provenance] : []
      });
    }
  }
  return findings.slice(0, 250);
}

function buildReviewQueue(scan: JsonRecord | null, findings: JsonRecord[], currentContract: JsonRecord | null, draft: JsonRecord | null, sourceCount: number) {
  const queue = [...findings];
  if (!sourceCount) queue.push({
    id: "connect-source",
    kind: "source_access",
    title: "Connect or select authorized brand sources",
    status: "blocked",
    detail: "No connected source providers were returned for this workspace. Upload or authorize source material before treating the inventory as complete."
  });
  if (!scan) queue.push({
    id: "collect-evidence",
    kind: "evidence_collection",
    title: "Collect source evidence",
    status: "blocked",
    detail: "A workspace context is available, but no repository, archive, document or asset scan was supplied."
  });
  if (scan && !currentContract && draft) queue.push({
    id: "approve-contract",
    kind: "contract_approval",
    title: "Review the draft BrandContract",
    status: "approval_required",
    detail: "A draft was compiled from observed evidence. It is not canonical until a person explicitly approves and saves it."
  });
  if (scan && currentContract && draft) queue.push({
    id: "compare-contract",
    kind: "contract_review",
    title: "Compare new evidence with the approved BrandContract",
    status: "needs_review",
    detail: "A fresh draft was compiled from the supplied scan. Review its differences before deciding whether to save a new revision."
  });
  if (scan && !scan.asset_inventory?.truncated && !assetsContainCanonicalLogo(scan)) queue.push({
    id: "confirm-canonical-logo",
    kind: "identity_decision",
    title: "Confirm the canonical logo master",
    status: "needs_review",
    detail: "No asset in the supplied inventory is currently classified as a primary logo or mark. This may be a classification gap; confirm the correct source rather than assuming the logo is missing."
  });
  return queue.slice(0, 250);
}

function assetsContainCanonicalLogo(scan: JsonRecord): boolean {
  return rows(scan.assets).some((asset) => String(asset.role || "").startsWith("logo.primary") || String(asset.role || "").startsWith("logo.mark"));
}

function sourceRows(context: JsonRecord, scan: JsonRecord | null) {
  const connections = rows(context.connections).map((connection) => ({
    id: connection.id,
    provider: connection.providerKey,
    kind: connection.connectionKind,
    status: connection.status,
    capabilities: rows(connection.capabilities),
    freshness: connection.metadata?.freshness || "unknown",
    authority: connection.metadata?.authority || "unknown",
    resource: connection.metadata?.resource || null,
    observed_at: connection.metadata?.observed_at || connection.metadata?.observedAt || null
  }));
  const sources = [...connections];
  if (scan?.repository) sources.unshift({
    id: scan.repository.snapshot_id || "repository-snapshot",
    provider: scan.repository.provider || scan.repository.source_kind || "repository",
    kind: "repository.snapshot",
    status: "observed",
    capabilities: ["repository.read", "brand.scan"],
    freshness: "unknown",
    authority: "primary",
    resource: scan.repository.full_name || scan.repository.repository_id || null,
    observed_at: scan.created_at || null
  });
  return sources;
}

export function buildBrandWorkspacePayload({ context, scan: rawScan, brandId, brandSlug, assetLimit = 160 }: {
  context: JsonRecord;
  scan?: unknown;
  brandId?: string;
  brandSlug?: string;
  assetLimit?: number;
}) {
  const scan = rawScan ? normalizeBrandScan(rawScan) : null;
  const selectedBrand = context.selectedBrand || rows(context.brands).find((brand) =>
    (brandId && brand.id === brandId) || (brandSlug && brand.slug === brandSlug)
  ) || rows(context.brands)[0] || null;
  const registryAssets = rows(selectedBrand?.assets?.items).map((asset) => {
    const metadata = asset.metadata || asset.meta || {};
    const variants = rows(asset.variants);
    const primary = variants.find((variant) => variant.isPrimary) || variants[0] || null;
    return {
      ...asset,
      path: asset.asset_key || asset.assetKey || asset.id,
      label: asset.title || asset.asset_key || asset.id,
      filename: asset.asset_key || asset.id,
      role: metadata.role || asset.category || "unclassified",
      family: metadata.family || (asset.category === "icon" ? "app-icon" : asset.category),
      format: primary?.file_format || String(asset.asset_key || "").split(".").pop(),
      preview_url: asset.previewUrl || primary?.delivery_url || primary?.custom_domain_url || null,
      provenance: metadata.provenance || [{ source: "brand_asset", record_id: asset.id }],
    };
  });
  const fullAssets = scan ? listBrandAssetEvidence(scan) : registryAssets;
  const totalAssets = scan?.asset_inventory?.count ?? Number(selectedBrand?.assetCount ?? registryAssets.length);
  const limit = Math.max(1, Math.min(500, Number(assetLimit) || 160));
  const assets = fullAssets.slice(0, limit);
  const inspection = scan ? inspectBrandEvidence(scan) as JsonRecord : null;
  const currentContract = selectedBrand?.contract || context.latestContract?.contract || null;
  const selectedId = selectedBrand?.id || brandId || undefined;
  const contractDraft = scan ? draftBrandContractFromEvidence(scan, { brandId: selectedId || `brand:${context.workspace?.slug || "inferred"}` }) as JsonRecord : null;
  const plan = scan ? buildBrandPlanFromEvidence(scan, { contract: currentContract || contractDraft?.contract, brandId: selectedId }) : null;
  const findings = buildFindings(scan, inspection, fullAssets);
  const sources = sourceRows(context, scan);
  const reviewQueue = buildReviewQueue(scan, findings, currentContract, contractDraft, sources.length);
  const portfolio = buildBrandPortfolio(fullAssets, totalAssets);
  const usage = buildUsage(scan, fullAssets);
  const warnings = [] as string[];
  if (!scan && registryAssets.length) warnings.push("The canonical registry and account-owned assets are loaded. Repository, published-site usage and source evidence still require an explicit scan.");
  if (!scan && selectedBrand && !registryAssets.length) warnings.push("No source scan was supplied and this brand has no account-owned asset records yet.");
  if (!scan && !selectedBrand) warnings.push("No scan evidence supplied; asset, usage and findings sections remain incomplete.");
  if (scan?.asset_inventory?.truncated) warnings.push("The supplied asset inventory is truncated. Request another inventory page or raise the scan limit before treating it as complete.");
  if (!context.workspace) warnings.push("No connected MCP workspace is selected; canonical brand records remain available from the platform registry.");
  if (!currentContract) warnings.push("No approved BrandContract exists for this brand. Registry identity is not treated as an approved contract.");

  return {
    capability: "brand.workspace.build",
    deterministic: true,
    model_required: false,
    side_effects: "none",
    workspace: context.workspace || null,
    workspaceId: context.workspaceId || null,
    brands: rows(context.brands),
    brand: selectedBrand,
    activeBrandId: selectedBrand?.id || null,
    activeBrandSlug: selectedBrand?.slug || null,
    unmatchedAssetSlugs: rows(context.unmatchedAssetSlugs),
    overview: {
      name: selectedBrand?.display_name || selectedBrand?.name || currentContract?.name || scan?.brand?.name || context.workspace?.display_name || "Brand workspace",
      slug: selectedBrand?.slug || null,
      contract_status: selectedBrand?.contractStatus || context.latestContract?.status || "not_defined",
      asset_count: totalAssets,
      source_count: sources.length,
      finding_count: findings.length,
      review_count: reviewQueue.length,
      evidence_status: scan ? "evidence_supplied" : selectedBrand ? "registry_inventory" : "context_only"
    },
    assets: {
      items: assets,
      total: totalAssets,
      returned: assets.length,
      offset: 0,
      has_more: assets.length < fullAssets.length,
      inventory_truncated: fullAssets.length < totalAssets,
      truncated: assets.length < fullAssets.length || fullAssets.length < totalAssets,
      source: scan ? "authorized_source_scan" : "brand_asset"
    },
    portfolio,
    sources,
    source_evidence: scan ? [{ repository: scan.repository || null, source_summary: scan.sources || null }] : [],
    usage,
    findings,
    review_queue: reviewQueue,
    contract: {
      current: context.latestContract || null,
      draft: contractDraft,
      approval_required: Boolean(contractDraft && !context.latestContract)
    },
    plan,
    production: PRODUCTION_CATALOG,
    warnings,
    provenance: [
      { source: "brands", brand_id: selectedBrand?.id || null, brand_slug: selectedBrand?.slug || null },
      ...(registryAssets.length ? [{ source: "brand_asset", account_scoped: true, asset_count: registryAssets.length }] : []),
      ...(scan ? [{ source: "brand.scan", snapshot_id: scan.repository?.snapshot_id || null, content_hash: scan.content_hash || null }] : [])
    ]
  };
}

export async function buildBrandWorkspace(env: Env, principal: PublicPrincipal, args: JsonRecord = {}) {
  const context = await getBrandContext(env, principal, {
    brandId: args.brandId ? String(args.brandId) : undefined,
    brandSlug: args.brandSlug ? String(args.brandSlug) : undefined,
  });
  return buildBrandWorkspacePayload({
    context,
    scan: args.scan,
    brandId: args.brandId ? String(args.brandId) : undefined,
    brandSlug: args.brandSlug ? String(args.brandSlug) : undefined,
    assetLimit: args.assetLimit,
  });
}

export async function discoverBrandSources(env: Env, principal: PublicPrincipal) {
  const context = await getBrandContext(env, principal);
  return {
    capability: "brand.sources.discover",
    deterministic: true,
    workspace: context.workspace,
    sources: sourceRows(context, null),
    evidence: sourceRows(context, null).map((source) => ({
      kind: "brand",
      source: source.provider,
      connection_id: source.id,
      authority: source.authority,
      freshness: source.freshness,
      observed_at: source.observed_at,
      capabilities: source.capabilities
    })),
    warnings: context.connections.length ? [] : ["No connected sources were found. Connect or provide authorized source material before auditing the brand."]
  };
}
