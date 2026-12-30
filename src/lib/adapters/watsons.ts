import { BaseStoreAdapter } from "./base-adapter";

/**
 * Watsons (https://www.watsons.com.hk/zh-hk) adapter.
 * TODO (Live ingestion): Integrate search API / scraper and parse MoneyBack promo tags.
 */
export class WatsonsAdapter extends BaseStoreAdapter {
  readonly storeId = "watsons" as const;
}
