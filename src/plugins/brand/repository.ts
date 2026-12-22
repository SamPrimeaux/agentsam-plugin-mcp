import { D1BrandRegistryAdapter } from "@inneranimalmedia/agentsam-brand";
import type { Env, PublicPrincipal } from "../../types";
import { listWorkspaceConnections } from "../../connections/resolver";

function parseJson(value: unknown) {
  if (typeof value !== "string") return value ?? null;
  try { return JSON.parse(value); } catch { return null; }
}

function record(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, any> : {};
}

function rows(value: unknown): Record<string, any>[] {
  const source = Array.isArray(value) ? value : record(value).results;
  return Array.isArray(source) ? source.filter((item) => item && typeof item === "object") as Record<string, any>[] : [];
}

function requireBusinessDb(env: Env) {
  if (!env.BUSINESS_DB?.prepare) throw new Error("brand_registry_unavailable");
  return env.BUSINESS_DB;
}

/** OAuth subject is the canonical accounts.id, not the public MCP's synthetic user id. */
export async function resolveBrandAccountId(env: Env, principal: PublicPrincipal) {
  const accountId = String(principal.subject || "").trim();
  if (!/^au_[a-z0-9]+$/i.test(accountId)) throw new Error("brand_account_required");
  const account = await requireBusinessDb(env).prepare(
    "SELECT id,status FROM accounts WHERE id = ? LIMIT 1"
  ).bind(accountId).first<any>();
  if (!account || account.status !== "active") throw new Error("brand_account_unavailable");
  return accountId;
}

/** The shared brands registry is writable only by an active platform administrator. */
export async function assertBrandRegistryAdmin(env: Env, principal: PublicPrincipal) {
  const accountId = await resolveBrandAccountId(env, principal);
  const user = await requireBusinessDb(env).prepare(
    "SELECT id,role,is_superadmin,default_account_id,status FROM auth_users WHERE id = ? LIMIT 1"
  ).bind(accountId).first<any>();
  const role = String(user?.role || "").toLowerCase();
  if (!user || user.status !== "active" ||
      (Number(user.is_superadmin) !== 1 && !["owner", "admin", "superadmin"].includes(role)) ||
      (user.default_account_id && String(user.default_account_id) !== accountId)) {
    throw new Error("brand_registry_admin_required");
  }
  return accountId;
}

export function createBrandRegistryAdapter(env: Env, accountId: string, allowWrites = false) {
  return new D1BrandRegistryAdapter({
    db: requireBusinessDb(env),
    accountId,
    allowWrites,
  });
}

function normalizeContract(row: Record<string, any>) {
  return {
    id: row.id,
    brand_id: row.brand_id || null,
    schema_version: row.schema_version,
    status: row.status,
    contract: parseJson(row.contract_json) || {},
    evidence: parseJson(row.evidence_json) || [],
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function contractColors(contract: Record<string, any>, theme: Record<string, any>) {
  const visualColors = record(record(contract.visual_system).colors);
  return visualColors.resolved || record(contract.tokens).color ||
    record(theme.colors) || record(theme.color) || {};
}

/**
 * Read the existing shared brand registry, account-owned assets and the
 * authenticated workspace's immutable BrandContract revisions together.
 * No brand identity is synthesized from a workspace name or plugin key.
 */
export async function getBrandContext(
  env: Env,
  principal: PublicPrincipal,
  options: { brandId?: string; brandSlug?: string; includeAssets?: boolean } = {},
) {
  const accountId = await resolveBrandAccountId(env, principal);
  const registry = createBrandRegistryAdapter(env, accountId);
  const [brandRows, unmatchedAssetSlugs, workspace, contractRows, connections] = await Promise.all([
    registry.list({
      accountId,
      includeAssets: options.includeAssets !== false,
      includeArchived: false,
      limit: 500,
    }),
    registry.listUnmatchedAssetSlugs({ accountId }),
    principal.workspaceId
      ? env.DB.prepare(
          "SELECT id,display_name,slug,created_at,updated_at FROM public_workspaces WHERE id = ? LIMIT 1",
        ).bind(principal.workspaceId).first<any>()
      : Promise.resolve(null),
    principal.workspaceId
      ? env.DB.prepare(
          "SELECT id,brand_id,schema_version,status,contract_json,evidence_json,created_at,updated_at FROM public_brand_contracts WHERE workspace_id = ? ORDER BY updated_at DESC LIMIT 500",
        ).bind(principal.workspaceId).all()
      : Promise.resolve({ results: [] }),
    principal.workspaceId
      ? listWorkspaceConnections(env, principal.workspaceId)
      : Promise.resolve([]),
  ]);

  const revisions = rows(contractRows).map(normalizeContract);
  const revisionsByBrand = new Map<string, ReturnType<typeof normalizeContract>[]>();
  const legacyRevisions: ReturnType<typeof normalizeContract>[] = [];
  for (const revision of revisions) {
    if (!revision.brand_id) {
      legacyRevisions.push(revision);
      continue;
    }
    const history = revisionsByBrand.get(String(revision.brand_id)) || [];
    history.push(revision);
    revisionsByBrand.set(String(revision.brand_id), history);
  }

  const brands: Record<string, any>[] = rows(brandRows).map((source) => {
    const brand: Record<string, any> = { ...source };
    const history = revisionsByBrand.get(String(brand.id)) || [];
    const latestContract = history[0] || null;
    const contract = record(latestContract?.contract);
    const assetValue = brand.assets;
    const assetItems = rows(Array.isArray(assetValue) ? assetValue : record(assetValue).items);
    const theme = record(brand.theme);
    return {
      ...brand,
      contract,
      contractRevision: latestContract,
      contractRevisions: history,
      contractStatus: latestContract?.status || "not_defined",
      colors: contractColors(contract, theme),
      assets: {
        items: assetItems,
        total: Number(brand.assetCount || assetItems.length),
        offset: 0,
        limit: 500,
        hasMore: false,
      },
      sources: rows(contract.sources),
      themes: rows(contract.themes).length ? rows(contract.themes) : rows(theme.themes),
    };
  });

  let selectedBrand: Record<string, any> | null = null;
  if (options.brandId) selectedBrand = brands.find((brand) => brand.id === options.brandId) || null;
  else if (options.brandSlug) selectedBrand = brands.find((brand) => brand.slug === options.brandSlug) || null;
  else selectedBrand = brands[0] || null;

  if ((options.brandId || options.brandSlug) && !selectedBrand) throw new Error("brand_not_found");

  const selectedHistory = selectedBrand
    ? revisionsByBrand.get(String(selectedBrand.id)) || []
    : [];
  const legacyWorkspaceContract = legacyRevisions[0] || null;
  const latestContract = selectedHistory[0] || null;

  return {
    userId: principal.userId,
    workspace: workspace || null,
    workspaceId: principal.workspaceId || null,
    connections,
    brands,
    selectedBrand,
    activeBrandId: selectedBrand?.id || null,
    activeBrandSlug: selectedBrand?.slug || null,
    latestContract,
    contractRevisions: selectedHistory,
    legacyWorkspaceContract,
    unmatchedAssetSlugs,
  };
}
