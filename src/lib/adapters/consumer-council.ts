import type { Category, StoreId } from "@/lib/types";

export const OPW_OPEN_DATA_URL =
  "https://online-price-watch.consumer.org.hk/opw/opendata/pricewatch.json";

export interface OpwLangText {
  en?: string;
  "zh-Hant"?: string;
  "zh-Hans"?: string;
}

export interface OpwPriceEntry {
  supermarketCode: string;
  price: string;
}

export interface OpwOfferEntry {
  supermarketCode: string;
  en?: string;
  "zh-Hant"?: string;
  "zh-Hans"?: string;
}

export interface OpwProduct {
  code: string;
  brand?: OpwLangText;
  name?: OpwLangText;
  cat1Name?: OpwLangText;
  cat2Name?: OpwLangText;
  cat3Name?: OpwLangText;
  prices: OpwPriceEntry[];
  offers?: OpwOfferEntry[];
}

export const OPW_STORE_MAP: Record<string, StoreId> = {
  WELLCOME: "wellcome",
  PARKNSHOP: "pns",
  MANNINGS: "mannings",
  WATSONS: "watsons",
};

export function mapOpwCategory(cat1Zh?: string): Exclude<Category, "全部"> {
  const c = cat1Zh ?? "";
  if (c.includes("飲品") || c.includes("酒類") || c.includes("奶類")) {
    return "飲品";
  }
  if (c.includes("個人護理") || c.includes("嬰兒") || c.includes("奶粉")) {
    return "個人護理";
  }
  if (c.includes("家居用品")) {
    return "家居清潔";
  }
  if (c.includes("糖果") || c.includes("餅乾") || c.includes("小食")) {
    return "零食";
  }
  return "糧油雜貨";
}

export function buildStoreSearchUrl(store: StoreId, query: string): string {
  const q = encodeURIComponent(query);
  switch (store) {
    case "wellcome":
      return `https://www.wellcome.com.hk/zh-hant/search?keyword=${q}`;
    case "pns":
      return `https://www.pns.hk/zh-hk/search?text=${q}`;
    case "mannings":
      return `https://www.mannings.com.hk/zh-hant/search?q=${q}`;
    case "watsons":
      return `https://www.watsons.com.hk/zh-hk/search?text=${q}`;
    case "cuapp":
      return `https://eshop.cuapp.com/v2/Search?q=${q}&shopId=28`;
  }
}

/**
 * Fetch official daily open data from the Hong Kong Consumer Council
 * Online Price Watch (網上價格一覽通).
 * Covers Wellcome, PARKnSHOP (PNS), Mannings, and Watsons with canonical product IDs.
 */
export async function fetchConsumerCouncilOpenData(): Promise<OpwProduct[]> {
  const res = await fetch(OPW_OPEN_DATA_URL, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; HKPriceRadarBot/0.1)",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(25_000),
  });

  if (!res.ok) {
    throw new Error(`Consumer Council open data failed with HTTP ${res.status}`);
  }

  const data = (await res.json()) as unknown;
  if (!Array.isArray(data)) {
    throw new Error("Unexpected Consumer Council open data format");
  }

  return data as OpwProduct[];
}
