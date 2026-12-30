import { BaseStoreAdapter } from "./base-adapter";

/**
 * Wellcome (https://www.wellcome.com.hk/) adapter.
 * TODO (Live ingestion): Integrate JSON/API fetcher or scheduled Playwright worker
 * respecting rate limits and caching snapshots in PostgreSQL.
 */
export class WellcomeAdapter extends BaseStoreAdapter {
  readonly storeId = "wellcome" as const;
}
