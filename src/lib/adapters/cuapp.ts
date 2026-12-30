import { BaseStoreAdapter } from "./base-adapter";
import { RawOfferSchema, type AdapterHealth, type RawOffer } from "./types";

interface NineYiSalePageItem {
  Id?: number;
  Title?: string;
  Price?: number;
  PicUrl?: string;
  SkuOuterId?: string;
  IsSoldOut?: boolean;
  PromotionPriceList?: unknown[];
}

const CU_BASE = "https://eshop.cuapp.com";
const CU_SHOP_ID = "28";
const USER_AGENT = "Mozilla/5.0 (compatible; HKPriceRadarBot/0.1)";

/**
 * Extract a balanced JSON array following a key name such as `"SalePageList":`.
 */
function extractJsonArray(html: string, key: string): unknown[] | null {
  const keyIdx = html.indexOf(key);
  if (keyIdx === -1) return null;

  const start = html.indexOf("[", keyIdx + key.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "[") {
      depth++;
    } else if (ch === "]") {
      depth--;
      if (depth === 0) {
        try {
          const parsed = JSON.parse(html.slice(start, i + 1));
          return Array.isArray(parsed) ? parsed : null;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function normalizeUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return undefined;
}

/**
 * CU eShop (https://eshop.cuapp.com/) adapter — powered by 91APP (shopId=28).
 *
 * Set `ENABLE_LIVE_CUAPP=true` to enable live fetching during `search()` / `fetchBySku()`.
 * You can also call `searchLive()` / `fetchBySkuLive()` directly in test scripts.
 */
export class CuappAdapter extends BaseStoreAdapter {
  readonly storeId = "cuapp" as const;

  override get mode(): "demo-cache" | "live-api" {
    return process.env.ENABLE_LIVE_CUAPP === "true" ? "live-api" : "demo-cache";
  }

  protected override async fetchLiveSearch(
    query: string,
    limit: number
  ): Promise<RawOffer[] | null> {
    if (process.env.ENABLE_LIVE_CUAPP !== "true") return null;
    return this.searchLive(query, limit);
  }

  protected override async fetchLiveBySku(
    externalSku: string
  ): Promise<RawOffer | null> {
    if (process.env.ENABLE_LIVE_CUAPP !== "true") return null;
    return this.fetchBySkuLive(externalSku);
  }

  /**
   * Fetch live product search results from CU eShop SSR HTML (`SalePageList` JSON).
   */
  async searchLive(query: string, limit = 10): Promise<RawOffer[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const url = `${CU_BASE}/v2/Search?q=${encodeURIComponent(trimmed)}&shopId=${CU_SHOP_ID}`;
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(12_000),
    });

    if (!res.ok) {
      throw new Error(`CU eShop search failed with HTTP ${res.status}`);
    }

    const html = await res.text();
    const rawItems = extractJsonArray(html, '"SalePageList":');
    if (!rawItems) {
      throw new Error("Could not locate SalePageList JSON in CU eShop HTML");
    }

    const checkedAt = new Date().toISOString();
    const offers: RawOffer[] = [];

    for (const entry of rawItems as NineYiSalePageItem[]) {
      if (!entry.Id || !entry.Title || typeof entry.Price !== "number") {
        continue;
      }

      const candidate: RawOffer = {
        store: "cuapp",
        externalSku: String(entry.Id),
        titleRaw: entry.Title.trim(),
        productUrl: `${CU_BASE}/SalePage/Index/${entry.Id}`,
        imageUrl: normalizeUrl(entry.PicUrl),
        currentPrice: entry.Price,
        currency: "HKD",
        inStock: !entry.IsSoldOut,
        promoTag:
          entry.PromotionPriceList && entry.PromotionPriceList.length > 0
            ? "優惠價"
            : null,
        barcodeEan:
          entry.SkuOuterId && /^\d{8,14}$/.test(entry.SkuOuterId.trim())
            ? entry.SkuOuterId.trim()
            : undefined,
        checkedAt,
      };

      offers.push(RawOfferSchema.parse(candidate));
      if (offers.length >= limit) break;
    }

    return offers;
  }

  /**
   * Fetch a single CU eShop product page and parse its Schema.org JSON-LD offer.
   */
  async fetchBySkuLive(externalSku: string): Promise<RawOffer | null> {
    const url = `${CU_BASE}/SalePage/Index/${encodeURIComponent(externalSku)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(12_000),
    });

    if (res.status === 404) return null;
    if (!res.ok) {
      throw new Error(`CU eShop product fetch failed with HTTP ${res.status}`);
    }

    const html = await res.text();
    const match = html.match(
      /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i
    );
    if (!match) {
      throw new Error(`Missing JSON-LD on CU eShop product ${externalSku}`);
    }

    const ld = JSON.parse(match[1]) as {
      name?: string;
      image?: string;
      sku?: string;
      offers?: {
        price?: string | number;
        availability?: string;
        url?: string;
      };
    };

    const priceNum = Number(ld.offers?.price);
    if (!ld.name || !Number.isFinite(priceNum)) return null;

    const offer: RawOffer = {
      store: "cuapp",
      externalSku: String(ld.sku ?? externalSku),
      titleRaw: ld.name.trim(),
      productUrl: url,
      imageUrl: normalizeUrl(ld.image),
      currentPrice: priceNum,
      currency: "HKD",
      inStock: (ld.offers?.availability ?? "").includes("InStock"),
      checkedAt: new Date().toISOString(),
    };

    return RawOfferSchema.parse(offer);
  }

  override async healthCheck(): Promise<AdapterHealth> {
    if (process.env.ENABLE_LIVE_CUAPP !== "true") {
      return super.healthCheck();
    }
    const start = Date.now();
    try {
      const sample = await this.searchLive("維他", 1);
      return {
        store: this.storeId,
        mode: "live-api",
        ok: sample.length > 0,
        latencyMs: Date.now() - start,
        lastSyncedAt: new Date().toISOString(),
        note: "Live 91APP SSR SalePageList endpoint verified",
      };
    } catch (err) {
      return {
        store: this.storeId,
        mode: "live-api",
        ok: false,
        latencyMs: Date.now() - start,
        lastSyncedAt: new Date().toISOString(),
        note: err instanceof Error ? err.message : String(err),
      };
    }
  }
}
