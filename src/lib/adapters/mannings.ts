import { BaseStoreAdapter } from "./base-adapter";

/**
 * Mannings (https://www.mannings.com.hk/zh-hant) adapter.
 * TODO (Live ingestion): Integrate search fetcher and parse yuu / multi-buy promo tags.
 */
export class ManningsAdapter extends BaseStoreAdapter {
  readonly storeId = "mannings" as const;
}
