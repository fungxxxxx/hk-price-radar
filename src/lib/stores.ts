import type { Category, StoreId, StoreMeta } from "./types";

export const STORES: StoreMeta[] = [
  {
    id: "wellcome",
    name: "惠康 Wellcome",
    shortName: "惠康",
    domain: "wellcome.com.hk",
    baseUrl: "https://www.wellcome.com.hk/",
    color: "#e11d48",
    loyaltyProgram: "yuu 積分",
    adapterMode: "demo-cache",
  },
  {
    id: "pns",
    name: "百佳 PNS",
    shortName: "百佳",
    domain: "pns.hk",
    baseUrl: "https://www.pns.hk/zh-hk/",
    color: "#2563eb",
    loyaltyProgram: "易賞錢",
    adapterMode: "demo-cache",
  },
  {
    id: "mannings",
    name: "萬寧 Mannings",
    shortName: "萬寧",
    domain: "mannings.com.hk",
    baseUrl: "https://www.mannings.com.hk/zh-hant",
    color: "#ea580c",
    loyaltyProgram: "yuu 積分",
    adapterMode: "demo-cache",
  },
  {
    id: "watsons",
    name: "屈臣氏 Watsons",
    shortName: "屈臣氏",
    domain: "watsons.com.hk",
    baseUrl: "https://www.watsons.com.hk/zh-hk",
    color: "#0d9488",
    loyaltyProgram: "易賞錢",
    adapterMode: "demo-cache",
  },
  {
    id: "cuapp",
    name: "CU eShop",
    shortName: "CU eShop",
    domain: "eshop.cuapp.com",
    baseUrl: "https://eshop.cuapp.com/",
    color: "#7c3aed",
    loyaltyProgram: "會員優惠",
    adapterMode: "demo-cache",
  },
];

export const STORE_IDS: StoreId[] = STORES.map((s) => s.id);

export const STORE_MAP: Record<StoreId, StoreMeta> = Object.fromEntries(
  STORES.map((s) => [s.id, s])
) as Record<StoreId, StoreMeta>;

export const CATEGORIES: Category[] = [
  "全部",
  "奶粉",
  "尿片濕紙巾",
  "嬰兒食品",
  "洗護清潔",
  "餵哺用品",
];
