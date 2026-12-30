import { z } from "zod";
import type { StoreId, StoreListing } from "@/lib/types";

/**
 * Raw normalized item returned by any retailer adapter
 * (API fetcher, HTML scraper, or cached/demo source).
 */
export const RawOfferSchema = z.object({
  store: z.enum(["wellcome", "pns", "mannings", "watsons", "cuapp"]),
  externalSku: z.string().min(1),
  titleRaw: z.string().min(1),
  productUrl: z.string().url(),
  imageUrl: z.string().url().optional(),
  currentPrice: z.number().nonnegative(),
  originalPrice: z.number().nonnegative().optional(),
  currency: z.literal("HKD").default("HKD"),
  inStock: z.boolean().default(true),
  promoTag: z.string().nullable().optional(),
  memberOnly: z.boolean().optional(),
  barcodeEan: z.string().optional(),
  checkedAt: z.string().datetime(),
});

export type RawOffer = z.infer<typeof RawOfferSchema>;

export interface AdapterHealth {
  store: StoreId;
  mode: "demo-cache" | "live-api" | "playwright";
  ok: boolean;
  lastSyncedAt: string;
  latencyMs?: number;
  note?: string;
}

/**
 * Uniform contract implemented by each retailer adapter:
 * - WellcomeAdapter
 * - PnsAdapter
 * - ManningsAdapter
 * - WatsonsAdapter
 * - CuappAdapter
 *
 * Swap each adapter's fetch implementation independently without touching
 * the aggregation layer, API routes, or frontend components.
 */
export interface StoreAdapter {
  readonly storeId: StoreId;
  readonly mode: "demo-cache" | "live-api" | "playwright";

  /** Search products by keyword on this retailer. */
  search(query: string, limit?: number): Promise<RawOffer[]>;

  /** Fetch the latest listing snapshot by the retailer's external SKU. */
  fetchBySku(externalSku: string): Promise<RawOffer | null>;

  /** Return adapter health & mode metadata for monitoring dashboards. */
  healthCheck(): Promise<AdapterHealth>;
}

export interface ProductMatcher {
  /** Match a raw offer to a canonical product ID (EAN first, then fuzzy title + spec). */
  match(offer: RawOffer): { productId: string | null; score: number };
}

export type AdapterListingMap = Partial<Record<StoreId, StoreListing>>;
