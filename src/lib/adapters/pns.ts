import { BaseStoreAdapter } from "./base-adapter";

/**
 * PNS / PARKnSHOP (https://www.pns.hk/zh-hk/) adapter.
 * TODO (Live ingestion): Integrate search API / XHR endpoint or Playwright worker
 * with MoneyBack (易賞錢) member price parsing.
 */
export class PnsAdapter extends BaseStoreAdapter {
  readonly storeId = "pns" as const;
}
