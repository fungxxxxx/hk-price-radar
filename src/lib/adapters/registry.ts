import { DEMO_CATALOG } from "@/lib/data/demo-catalog";
import { STORE_IDS } from "@/lib/stores";
import type {
  ProductComparison,
  SearchQueryParams,
  StoreId,
  StoreListing,
} from "@/lib/types";
import { CuappAdapter } from "./cuapp";
import { ManningsAdapter } from "./mannings";
import { PnsAdapter } from "./pns";
import type { AdapterHealth, StoreAdapter } from "./types";
import { WatsonsAdapter } from "./watsons";
import { WellcomeAdapter } from "./wellcome";

export const STORE_ADAPTERS: Record<StoreId, StoreAdapter> = {
  wellcome: new WellcomeAdapter(),
  pns: new PnsAdapter(),
  mannings: new ManningsAdapter(),
  watsons: new WatsonsAdapter(),
  cuapp: new CuappAdapter(),
};

/**
 * Aggregate normalized comparisons across the selected stores.
 * Uses Promise.allSettled so one failing retailer never breaks the whole search.
 */
export async function searchComparisons(
  params: SearchQueryParams = {}
): Promise<ProductComparison[]> {
  const { q = "", category = "全部", sort = "savingsPct" } = params;
  const activeStores =
    params.stores && params.stores.length > 0 ? params.stores : STORE_IDS;

  // Query all active retailer adapters in parallel
  const settled = await Promise.allSettled(
    activeStores.map((id) => STORE_ADAPTERS[id].search(q))
  );

  // Index offers by barcodeEan or externalSku (entity matching step)
  const offerByEan = new Map<string, Partial<Record<StoreId, StoreListing>>>();

  settled.forEach((result, idx) => {
    if (result.status !== "fulfilled") return;
    const storeId = activeStores[idx];
    for (const offer of result.value) {
      const key = offer.barcodeEan ?? `${storeId}:${offer.externalSku}`;
      const bucket = offerByEan.get(key) ?? {};
      bucket[storeId] = {
        id: `${storeId}-${offer.externalSku}`,
        productId: key,
        store: storeId,
        externalSku: offer.externalSku,
        titleRaw: offer.titleRaw,
        productUrl: offer.productUrl,
        currentPrice: offer.currentPrice,
        originalPrice: offer.originalPrice,
        currency: offer.currency,
        inStock: offer.inStock,
        promoTag: offer.promoTag ?? null,
        memberOnly: offer.memberOnly ?? false,
        matchScore: 1,
        lastCheckedAt: offer.checkedAt,
      };
      offerByEan.set(key, bucket);
    }
  });

  const comparisons: ProductComparison[] = [];

  for (const seed of DEMO_CATALOG) {
    if (category !== "全部" && seed.product.category !== category) continue;

    const ean = seed.product.barcodeEan;
    const listings: Partial<Record<StoreId, StoreListing>> = ean
      ? { ...(offerByEan.get(ean) ?? {}) }
      : {};

    const entries = Object.values(listings).filter(
      (l): l is StoreListing => l != null
    );
    if (entries.length === 0) continue;

    const inStock = entries.filter((e) => e.inStock);
    const pool = inStock.length > 0 ? inStock : entries;

    const lowestListing = pool.reduce((a, b) =>
      a.currentPrice <= b.currentPrice ? a : b
    );
    const highestListing = entries.reduce((a, b) =>
      a.currentPrice >= b.currentPrice ? a : b
    );

    const diffAmt = Math.max(
      0,
      highestListing.currentPrice - lowestListing.currentPrice
    );
    const diffPct =
      highestListing.currentPrice > 0
        ? Math.round((diffAmt / highestListing.currentPrice) * 100)
        : 0;

    comparisons.push({
      product: seed.product,
      listings,
      lowestListing,
      highestListing,
      diffAmt,
      diffPct,
      unitPrice: Number(
        (lowestListing.currentPrice / seed.product.unitQty).toFixed(2)
      ),
      history: seed.history,
    });
  }

  comparisons.sort((a, b) => {
    switch (sort) {
      case "savingsAmt":
        return b.diffAmt - a.diffAmt;
      case "lowestPrice":
        return (
          (a.lowestListing?.currentPrice ?? 999999) -
          (b.lowestListing?.currentPrice ?? 999999)
        );
      case "name":
        return a.product.name.localeCompare(b.product.name, "zh-Hant");
      case "savingsPct":
      default:
        return b.diffPct - a.diffPct;
    }
  });

  return comparisons;
}

export async function getProductById(
  id: string
): Promise<ProductComparison | null> {
  const all = await searchComparisons({ stores: STORE_IDS });
  return all.find((c) => c.product.id === id) ?? null;
}

export async function checkAllAdaptersHealth(): Promise<AdapterHealth[]> {
  return Promise.all(STORE_IDS.map((id) => STORE_ADAPTERS[id].healthCheck()));
}
