import {
  inspectBrandEvidence,
  listBrandAssetEvidence,
  inspectBrandAssetEvidence,
  findBrandUsageEvidence,
  draftBrandContractFromEvidence,
  buildBrandPlanFromEvidence,
  evaluateBrandConsistency
} from "@inneranimalmedia/agentsam-brand/public";
import type { Env, PublicPrincipal } from "../../types";
import {
  assertBrandRegistryAdmin,
  createBrandRegistryAdapter,
  getBrandContext,
  resolveBrandAccountId,
} from "./repository";
import { buildBrandWorkspace, discoverBrandSources, normalizeBrandScan } from "./workspace";

type JsonArgs = Record<string, unknown>;

export async function dispatchBrandTool(
  toolId: string,
  args: JsonArgs,
  env: Env,
  principal: PublicPrincipal
): Promise<unknown> {
  switch (toolId) {
    case "brand.get_context":
      return getBrandContext(env, principal, {
        brandId: args.brandId ? String(args.brandId) : undefined,
        brandSlug: args.brandSlug ? String(args.brandSlug) : undefined,
      });
    case "brand.workspace.build":
      return buildBrandWorkspace(env, principal, args);
    case "brand.sources.discover":
      return discoverBrandSources(env, principal);
    case "brand.inspect":
      return inspectBrandEvidence(normalizeBrandScan(args.scan));
    case "brand.assets.list": {
      if (args.scan) {
        const scan = normalizeBrandScan(args.scan);
        const all = listBrandAssetEvidence(scan);
        const offset = Math.max(0, Math.min(all.length, Number(args.offset) || 0));
        const limit = Math.max(1, Math.min(500, Number(args.limit) || 100));
        return {
          assets: all.slice(offset, offset + limit),
          total: scan.asset_inventory?.count ?? all.length,
          offset,
          limit,
          has_more: offset + limit < all.length,
          truncated: Boolean(scan.asset_inventory?.truncated),
          source: "authorized_source_scan",
        };
      }
      const accountId = await resolveBrandAccountId(env, principal);
      const registry = createBrandRegistryAdapter(env, accountId);
      const brand = args.brandId
        ? await registry.find({ id: String(args.brandId) })
        : args.brandSlug ? await registry.find({ slug: String(args.brandSlug) }) : null;
      const result = await registry.listAssets({
        accountId,
        brandSlug: brand?.slug || (args.brandSlug ? String(args.brandSlug) : undefined),
        assetId: args.assetId ? String(args.assetId) : undefined,
        offset: Number(args.offset) || 0,
        limit: Number(args.limit) || 100,
      });
      return {
        assets: result.items,
        total: result.total,
        offset: result.offset,
        limit: result.limit,
        has_more: result.hasMore,
        truncated: false,
        source: "brand_asset",
      };
    }
    case "brand.asset.inspect": {
      if (args.scan) return inspectBrandAssetEvidence(normalizeBrandScan(args.scan), String(args.assetId || ""));
      const accountId = await resolveBrandAccountId(env, principal);
      const asset = await createBrandRegistryAdapter(env, accountId).findAsset({
        accountId,
        assetId: String(args.assetId || ""),
      });
      if (!asset) throw new Error("brand_asset_not_found");
      return { asset, source: "brand_asset", inspected: true };
    }
    case "brand.usage.find":
      return findBrandUsageEvidence(normalizeBrandScan(args.scan), String(args.query || ""));
    case "brand.contract.save": {
      if (args.approved !== true) throw new Error("brand_contract_approval_required");
      const workspaceId = principal.workspaceId;
      if (!workspaceId) throw new Error("workspace_required");
      const brandId = String(args.brandId || "");
      if (!brandId) throw new Error("brand_identifier_required");
      const accountId = await resolveBrandAccountId(env, principal);
      const brand = await createBrandRegistryAdapter(env, accountId).find({ id: brandId });
      if (!brand) throw new Error("brand_not_found");
      const contract = args.contract;
      if (!contract || typeof contract !== "object" || Array.isArray(contract) ||
          Object.keys(contract).length === 0) throw new Error("brand_contract_invalid");
      const id = "bct_" + crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO public_brand_contracts (id,workspace_id,brand_id,schema_version,status,contract_json,evidence_json,created_at,updated_at) VALUES (?1,?2,?3,?4,'approved',?5,?6,unixepoch(),unixepoch())"
      ).bind(
        id,
        workspaceId,
        brand.id,
        String(args.schemaVersion || "2"),
        JSON.stringify(contract),
        JSON.stringify(args.evidence || [])
      ).run();
      return { saved: true, id, brandId: brand.id, brandSlug: brand.slug, workspaceId, status: "approved" };
    }
    case "brand.registry.create": {
      if (args.approved !== true) throw new Error("brand_registry_approval_required");
      const accountId = await assertBrandRegistryAdmin(env, principal);
      const registry = createBrandRegistryAdapter(env, accountId, true);
      const result = await registry.register(args);
      return { ...result, audit: { actorAccountId: accountId, operation: "brand.registry.create" } };
    }
    case "brand.registry.update": {
      if (args.approved !== true) throw new Error("brand_registry_approval_required");
      const accountId = await assertBrandRegistryAdmin(env, principal);
      const registry = createBrandRegistryAdapter(env, accountId, true);
      const { approved: _approved, brandId, ...changes } = args;
      const result = await registry.update(String(brandId || ""), changes);
      return { ...result, audit: { actorAccountId: accountId, operation: "brand.registry.update" } };
    }
    case "brand.registry.archive": {
      if (args.approved !== true) throw new Error("brand_registry_approval_required");
      const accountId = await assertBrandRegistryAdmin(env, principal);
      const registry = createBrandRegistryAdapter(env, accountId, true);
      const result = await registry.archive(String(args.brandId || ""));
      return { ...result, audit: { actorAccountId: accountId, operation: "brand.registry.archive" } };
    }
    case "brand.contract.draft":
      return draftBrandContractFromEvidence(normalizeBrandScan(args.scan), {
        brandId: args.brandId ? String(args.brandId) : undefined
      });
    case "brand.consistency.evaluate":
      return evaluateBrandConsistency(args.contract as any, args.candidate as any);
    case "brand.plan":
      return buildBrandPlanFromEvidence(normalizeBrandScan(args.scan), {
        contract: args.contract as any,
        brandId: args.brandId ? String(args.brandId) : undefined
      });
    default:
      throw new Error("unknown_brand_tool");
  }
}
