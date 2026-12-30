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

const BABY_INCLUDE_KEYWORDS = [
  "奶粉",
  "嬰兒",
  "嬰幼兒",
  "寶寶",
  "幼兒",
  "幼童",
  "尿片",
  "紙尿",
  "學習褲",
  "奶瓶",
  "奶嘴",
  "奶樽",
  "濕紙巾",
  "柔濕巾",
  "施巴",
  "思詩樂",
  "妙而舒",
  "幫寶適",
  "好奇",
  "pampers",
  "huggies",
  "merries",
  "moony",
  "mustela",
  "aptamil",
  "friso",
  "enfamil",
  "illuma",
  "similac",
  "pigeon",
  "貝親",
  "nuk",
];

const ADULT_EXCLUDE_KEYWORDS = [
  "成人奶粉",
  "成人紙尿",
  "成人尿片",
  "長者",
  "中老年",
  "adult",
];

export function isBabyProduct(item: OpwProduct): boolean {
  const c1 = item.cat1Name?.["zh-Hant"] ?? "";
  const c2 = item.cat2Name?.["zh-Hant"] ?? "";
  const c3 = item.cat3Name?.["zh-Hant"] ?? "";
  const name = item.name?.["zh-Hant"] ?? "";
  const brand = item.brand?.["zh-Hant"] ?? "";
  const full = `${c1} ${c2} ${c3} ${brand} ${name}`.toLowerCase();

  if (ADULT_EXCLUDE_KEYWORDS.some((kw) => full.includes(kw))) {
    return false;
  }

  return BABY_INCLUDE_KEYWORDS.some((kw) => full.includes(kw.toLowerCase()));
}

export function mapOpwCategory(item: OpwProduct): Exclude<Category, "全部"> {
  const c1 = item.cat1Name?.["zh-Hant"] ?? "";
  const c2 = item.cat2Name?.["zh-Hant"] ?? "";
  const c3 = item.cat3Name?.["zh-Hant"] ?? "";
  const name = item.name?.["zh-Hant"] ?? "";
  const full = `${c1} ${c2} ${c3} ${name}`.toLowerCase();

  if (c2.includes("奶粉") || full.includes("奶粉") || full.includes("formula")) {
    return "奶粉";
  }
  if (
    full.includes("尿片") ||
    full.includes("紙尿") ||
    full.includes("學習褲") ||
    full.includes("濕紙巾") ||
    full.includes("柔濕巾") ||
    full.includes("wipes") ||
    full.includes("diaper") ||
    full.includes("huggies") ||
    full.includes("pampers") ||
    full.includes("merries")
  ) {
    return "尿片濕紙巾";
  }
  if (
    c2.includes("食品") ||
    full.includes("米糊") ||
    full.includes("果蓉") ||
    full.includes("菓蓉") ||
    full.includes("餅") ||
    full.includes("麵") ||
    full.includes("粥")
  ) {
    return "嬰兒食品";
  }
  if (
    full.includes("奶瓶") ||
    full.includes("奶嘴") ||
    full.includes("奶樽") ||
    full.includes("棉花") ||
    full.includes("棉棒") ||
    full.includes("思詩樂")
  ) {
    return "餵哺用品";
  }
  return "洗護清潔";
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
