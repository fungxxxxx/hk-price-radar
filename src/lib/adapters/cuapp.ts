import { BaseStoreAdapter } from "./base-adapter";

/**
 * CU eShop (https://eshop.cuapp.com/) adapter.
 * TODO (Live ingestion): Integrate storefront search endpoint and flash-sale parsing.
 */
export class CuappAdapter extends BaseStoreAdapter {
  readonly storeId = "cuapp" as const;
}
