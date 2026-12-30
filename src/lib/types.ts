export type StoreId = "wellcome" | "pns" | "mannings" | "watsons" | "cuapp";

export type Category =
  | "全部"
  | "奶粉"
  | "尿片濕紙巾"
  | "嬰兒食品"
  | "洗護清潔"
  | "餵哺用品";

export type SortKey = "savingsPct" | "savingsAmt" | "lowestPrice" | "name";

export interface StoreMeta {
  id: StoreId;
  name: string;
  shortName: string;
  domain: string;
  baseUrl: string;
  color: string;
  loyaltyProgram: string;
  adapterMode: "demo-cache" | "live-api" | "playwright";
}

export interface Product {
  id: string;
  slug: string;
  barcodeEan?: string;
  name: string;
  nameEn?: string;
  brand: string;
  category: Exclude<Category, "全部">;
  specText: string;
  unitQty: number;
  unitLabel: string;
  imageUrl?: string;
}

export interface StoreListing {
  id: string;
  productId: string;
  store: StoreId;
  externalSku: string;
  titleRaw: string;
  productUrl: string;
  currentPrice: number;
  originalPrice?: number;
  currency: "HKD";
  inStock: boolean;
  promoTag?: string | null;
  memberOnly?: boolean;
  matchScore: number;
  lastCheckedAt: string;
}

export interface PriceHistoryPoint {
  date: string; // e.g. "12/01" or "今日"
  recordedAt: string;
  prices: Partial<Record<StoreId, number>>;
}

export interface ProductComparison {
  product: Product;
  listings: Partial<Record<StoreId, StoreListing>>;
  lowestListing: StoreListing | null;
  highestListing: StoreListing | null;
  diffAmt: number;
  diffPct: number;
  unitPrice: number | null;
  history: PriceHistoryPoint[];
}

export interface PriceAlert {
  id: string;
  productId: string;
  targetPrice: number;
  stores: StoreId[];
  channel: "in_app" | "email" | "telegram" | "webhook";
  isActive: boolean;
  createdAt: string;
}

export interface SearchQueryParams {
  q?: string;
  category?: Category;
  stores?: StoreId[];
  sort?: SortKey;
}
