declare module "@inneranimalmedia/agentsam-brand" {
  export class D1BrandRegistryAdapter {
    constructor(options: {
      db: unknown;
      accountId: string;
      allowWrites?: boolean;
    });
    list(query?: Record<string, unknown>): Promise<Record<string, any>[]>;
    find(query?: Record<string, unknown>): Promise<Record<string, any> | null>;
    listAssets(query?: Record<string, unknown>): Promise<{
      items: Record<string, any>[];
      total: number;
      offset: number;
      limit: number;
      hasMore: boolean;
    }>;
    findAsset(query?: Record<string, unknown>): Promise<Record<string, any> | null>;
    listUnmatchedAssetSlugs(query?: Record<string, unknown>): Promise<Record<string, any>[]>;
    register(input?: Record<string, unknown>): Promise<Record<string, any>>;
    update(identifier: string, input?: Record<string, unknown>): Promise<Record<string, any>>;
    archive(identifier: string): Promise<Record<string, any>>;
  }
}
