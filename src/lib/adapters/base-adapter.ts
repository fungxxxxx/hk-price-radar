import { DEMO_CATALOG } from "@/lib/data/demo-catalog";
import { STORE_MAP } from "@/lib/stores";
import type { StoreId } from "@/lib/types";
import {
  RawOfferSchema,
  type AdapterHealth,
  type RawOffer,
  type StoreAdapter,
} from "./types";

/**
 * Reusable demo/cache base adapter.
 * Concrete store adapters extend this class and override `fetchLiveSearch` /
 * `fetchLiveBySku` when real API or Playwright scrapers are enabled.
 */
export abstract class BaseStoreAdapter implements StoreAdapter {
  abstract readonly storeId: StoreId;
  get mode(): "demo-cache" | "live-api" | "playwright" {
    return "demo-cache";
  }

  /** Override in subclass when connecting live retailer endpoints. */
  protected async fetchLiveSearch(
    _query: string,
    _limit: number
  ): Promise<RawOffer[] | null> {
    return null;
  }

  /** Override in subclass when connecting live retailer endpoints. */
  protected async fetchLiveBySku(_sku: string): Promise<RawOffer | null> {
    return null;
  }

  async search(query: string, limit = 50): Promise<RawOffer[]> {
    const live = await this.fetchLiveSearch(query, limit);
    if (live) {
      return live.map((item) => RawOfferSchema.parse(item));
    }

    const q = query.trim().toLowerCase();
    const meta = STORE_MAP[this.storeId];
    const results: RawOffer[] = [];

    for (const seed of DEMO_CATALOG) {
      const offer = seed.offers[this.storeId];
      if (!offer) continue;
      if (q) {
        const hay = `${seed.product.name} ${seed.product.nameEn ?? ""} ${seed.product.brand} ${seed.product.specText} ${seed.product.category}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      results.push({
        store: this.storeId,
        externalSku: offer.sku,
        titleRaw: `${seed.product.name} ${seed.product.specText}`,
        productUrl: meta.baseUrl,
        currentPrice: offer.price,
        originalPrice: offer.originalPrice,
        currency: "HKD",
        inStock: offer.inStock,
        promoTag: offer.promoTag ?? null,
        memberOnly: offer.memberOnly ?? false,
        barcodeEan: seed.product.barcodeEan,
        checkedAt: "2026-12-30T03:00:00.000Z",
      });
      if (results.length >= limit) break;
    }

    return results;
  }

  async fetchBySku(externalSku: string): Promise<RawOffer | null> {
    const live = await this.fetchLiveBySku(externalSku);
    if (live) {
      return RawOfferSchema.parse(live);
    }

    const meta = STORE_MAP[this.storeId];
    for (const seed of DEMO_CATALOG) {
      const offer = seed.offers[this.storeId];
      if (offer && offer.sku === externalSku) {
        return {
          store: this.storeId,
          externalSku: offer.sku,
          titleRaw: `${seed.product.name} ${seed.product.specText}`,
          productUrl: meta.baseUrl,
          currentPrice: offer.price,
          originalPrice: offer.originalPrice,
          currency: "HKD",
          inStock: offer.inStock,
          promoTag: offer.promoTag ?? null,
          memberOnly: offer.memberOnly ?? false,
          barcodeEan: seed.product.barcodeEan,
          checkedAt: "2026-12-30T03:00:00.000Z",
        };
      }
    }
    return null;
  }

  async healthCheck(): Promise<AdapterHealth> {
    return {
      store: this.storeId,
      mode: this.mode,
      ok: true,
      lastSyncedAt: "2026-12-30T03:00:00.000Z",
      note: "Demo/cache dataset active (swap fetchLiveSearch to enable live ingestion)",
    };
  }
}
