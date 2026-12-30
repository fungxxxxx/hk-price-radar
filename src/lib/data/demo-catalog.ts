import type {
  PriceHistoryPoint,
  Product,
  StoreId,
  StoreListing,
} from "@/lib/types";
import { STORE_MAP } from "@/lib/stores";

const NOW = "2026-12-30T03:00:00.000Z";

export interface DemoProductSeed {
  product: Product;
  offers: Partial<
    Record<
      StoreId,
      {
        sku: string;
        price: number;
        originalPrice?: number;
        inStock: boolean;
        promoTag?: string | null;
        memberOnly?: boolean;
      }
    >
  >;
  history: PriceHistoryPoint[];
}

export const DEMO_CATALOG: DemoProductSeed[] = [
  {
    product: {
      id: "p1",
      slug: "vita-lemon-tea-250ml-6",
      barcodeEan: "4891028162018",
      name: "維他 檸檬茶飲品 (6包裝)",
      nameEn: "Vita Lemon Tea 6-Pack",
      brand: "Vita 維他",
      category: "嬰兒食品",
      specText: "250ml × 6",
      unitQty: 15,
      unitLabel: "100ml",
    },
    offers: {
      wellcome: { sku: "WEL-100231", price: 19.9, originalPrice: 24.5, inStock: true, promoTag: "yuu會員價", memberOnly: true },
      pns: { sku: "PNS-200412", price: 21.5, originalPrice: 24.0, inStock: true, promoTag: "買2件$39" },
      mannings: { sku: "MAN-300118", price: 24.0, inStock: true },
      watsons: { sku: "WAT-400881", price: 23.0, inStock: true },
      cuapp: { sku: "CU-500192", price: 22.0, inStock: true, promoTag: "限定免運湊單" },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { wellcome: 22.0, pns: 23.5, mannings: 24.0, watsons: 23.5, cuapp: 23.0 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { wellcome: 21.0, pns: 22.0, mannings: 24.0, watsons: 23.0, cuapp: 22.5 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { wellcome: 20.5, pns: 20.0, mannings: 24.0, watsons: 22.5, cuapp: 22.0 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { wellcome: 19.9, pns: 21.5, mannings: 24.0, watsons: 23.0, cuapp: 22.0 } },
      { date: "今日", recordedAt: NOW, prices: { wellcome: 19.9, pns: 21.5, mannings: 24.0, watsons: 23.0, cuapp: 22.0 } },
    ],
  },
  {
    product: {
      id: "p2",
      slug: "tempo-4ply-toilet-tissue-10",
      barcodeEan: "4891234567021",
      name: "Tempo 4層衛生紙 (原味)",
      nameEn: "Tempo 4-Ply Toilet Tissue Neutral",
      brand: "Tempo",
      category: "尿片濕紙巾",
      specText: "10卷裝",
      unitQty: 10,
      unitLabel: "卷",
    },
    offers: {
      wellcome: { sku: "WEL-101882", price: 42.9, inStock: true },
      pns: { sku: "PNS-202914", price: 38.9, originalPrice: 45.0, inStock: true, promoTag: "易賞錢特價", memberOnly: true },
      mannings: { sku: "MAN-301224", price: 44.0, inStock: true, promoTag: "滿$188送現金券" },
      watsons: { sku: "WAT-401330", price: 41.5, inStock: true },
      cuapp: { sku: "CU-501882", price: 46.0, inStock: false, promoTag: "暫時缺貨" },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { wellcome: 45.0, pns: 43.9, mannings: 46.0, watsons: 44.0, cuapp: 46.0 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { wellcome: 44.0, pns: 41.9, mannings: 45.0, watsons: 43.0, cuapp: 46.0 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { wellcome: 42.9, pns: 40.5, mannings: 44.0, watsons: 42.0, cuapp: 46.0 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { wellcome: 42.9, pns: 39.9, mannings: 44.0, watsons: 41.5, cuapp: 46.0 } },
      { date: "今日", recordedAt: NOW, prices: { wellcome: 42.9, pns: 38.9, mannings: 44.0, watsons: 41.5, cuapp: 46.0 } },
    ],
  },
  {
    product: {
      id: "p3",
      slug: "pantene-silky-smooth-shampoo-700ml",
      barcodeEan: "4902430721011",
      name: "潘婷 乳液修護洗髮露",
      nameEn: "Pantene Milky Damage Repair Shampoo",
      brand: "Pantene 潘婷",
      category: "洗護清潔",
      specText: "700ml",
      unitQty: 7,
      unitLabel: "100ml",
    },
    offers: {
      wellcome: { sku: "WEL-103910", price: 59.9, inStock: true },
      pns: { sku: "PNS-203441", price: 56.0, inStock: true },
      mannings: { sku: "MAN-303772", price: 48.0, originalPrice: 62.0, inStock: true, promoTag: "本週激減" },
      watsons: { sku: "WAT-403112", price: 49.9, inStock: true, promoTag: "買2件額外9折" },
      cuapp: { sku: "CU-503512", price: 62.0, inStock: true },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { wellcome: 62.0, pns: 59.9, mannings: 56.0, watsons: 58.0, cuapp: 62.0 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { wellcome: 62.0, pns: 58.0, mannings: 54.0, watsons: 55.0, cuapp: 62.0 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { wellcome: 59.9, pns: 56.0, mannings: 52.0, watsons: 52.0, cuapp: 62.0 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { wellcome: 59.9, pns: 56.0, mannings: 48.0, watsons: 49.9, cuapp: 62.0 } },
      { date: "今日", recordedAt: NOW, prices: { wellcome: 59.9, pns: 56.0, mannings: 48.0, watsons: 49.9, cuapp: 62.0 } },
    ],
  },
  {
    product: {
      id: "p4",
      slug: "colgate-total-toothpaste-110g-2",
      barcodeEan: "8850006342102",
      name: "高露潔 全效專業牙膏",
      nameEn: "Colgate Total Toothpaste Twin Pack",
      brand: "Colgate 高露潔",
      category: "洗護清潔",
      specText: "110g × 2支裝",
      unitQty: 2.2,
      unitLabel: "100g",
    },
    offers: {
      wellcome: { sku: "WEL-104122", price: 54.9, inStock: true },
      pns: { sku: "PNS-204331", price: 52.0, inStock: true },
      mannings: { sku: "MAN-304442", price: 49.0, inStock: true, promoTag: "送牙刷1支" },
      watsons: { sku: "WAT-404661", price: 45.9, originalPrice: 56.0, inStock: true, promoTag: "網店限定" },
      cuapp: { sku: "CU-504091", price: 58.0, inStock: true },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { wellcome: 56.0, pns: 55.0, mannings: 52.0, watsons: 51.0, cuapp: 58.0 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { wellcome: 54.9, pns: 54.0, mannings: 50.0, watsons: 49.0, cuapp: 58.0 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { wellcome: 54.9, pns: 52.0, mannings: 49.0, watsons: 47.9, cuapp: 58.0 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { wellcome: 54.9, pns: 52.0, mannings: 49.0, watsons: 45.9, cuapp: 58.0 } },
      { date: "今日", recordedAt: NOW, prices: { wellcome: 54.9, pns: 52.0, mannings: 49.0, watsons: 45.9, cuapp: 58.0 } },
    ],
  },
  {
    product: {
      id: "p5",
      slug: "coca-cola-original-330ml-8",
      barcodeEan: "4890008100308",
      name: "可口可樂 原味 (高罐裝)",
      nameEn: "Coca-Cola Original Can 8-Pack",
      brand: "Coca-Cola",
      category: "嬰兒食品",
      specText: "330ml × 8罐",
      unitQty: 26.4,
      unitLabel: "100ml",
    },
    offers: {
      wellcome: { sku: "WEL-105221", price: 32.9, inStock: true, promoTag: "加$5換購" },
      pns: { sku: "PNS-205190", price: 31.5, inStock: true, promoTag: "滿$150送貨" },
      mannings: { sku: "MAN-305302", price: 36.0, inStock: false },
      watsons: { sku: "WAT-405118", price: 34.5, inStock: true },
      cuapp: { sku: "CU-505772", price: 29.9, originalPrice: 36.0, inStock: true, promoTag: "快閃限量" },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { wellcome: 35.0, pns: 34.0, mannings: 36.0, watsons: 35.0, cuapp: 34.0 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { wellcome: 33.9, pns: 32.5, mannings: 36.0, watsons: 34.5, cuapp: 33.0 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { wellcome: 32.9, pns: 32.0, mannings: 36.0, watsons: 34.5, cuapp: 31.9 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { wellcome: 32.9, pns: 31.5, mannings: 36.0, watsons: 34.5, cuapp: 29.9 } },
      { date: "今日", recordedAt: NOW, prices: { wellcome: 32.9, pns: 31.5, mannings: 36.0, watsons: 34.5, cuapp: 29.9 } },
    ],
  },
  {
    product: {
      id: "p6",
      slug: "golden-elephant-rice-5kg",
      barcodeEan: "4891408005001",
      name: "金象牌 頂上茉莉香米",
      nameEn: "Golden Elephant Premium Jasmine Rice 5kg",
      brand: "金象牌",
      category: "奶粉",
      specText: "5kg",
      unitQty: 5,
      unitLabel: "kg",
    },
    offers: {
      wellcome: { sku: "WEL-106441", price: 72.0, inStock: true, promoTag: "yuu 5倍積分" },
      pns: { sku: "PNS-206552", price: 69.9, originalPrice: 76.0, inStock: true, promoTag: "本週必買" },
      cuapp: { sku: "CU-506812", price: 76.0, inStock: true },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { wellcome: 76.0, pns: 75.0, cuapp: 78.0 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { wellcome: 74.0, pns: 73.0, cuapp: 77.0 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { wellcome: 73.0, pns: 71.0, cuapp: 76.0 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { wellcome: 72.0, pns: 69.9, cuapp: 76.0 } },
      { date: "今日", recordedAt: NOW, prices: { wellcome: 72.0, pns: 69.9, cuapp: 76.0 } },
    ],
  },
  {
    product: {
      id: "p7",
      slug: "dettol-laundry-sanitiser-1200ml",
      barcodeEan: "4891234001201",
      name: "滴露 衣物消毒劑 (清爽松木)",
      nameEn: "Dettol Laundry Sanitiser Fresh Pine 1.2L",
      brand: "Dettol 滴露",
      category: "尿片濕紙巾",
      specText: "1.2L",
      unitQty: 12,
      unitLabel: "100ml",
    },
    offers: {
      wellcome: { sku: "WEL-107119", price: 79.9, inStock: true },
      pns: { sku: "PNS-207228", price: 76.5, inStock: true },
      mannings: { sku: "MAN-307339", price: 68.0, inStock: true, promoTag: "易換購" },
      watsons: { sku: "WAT-407442", price: 66.0, originalPrice: 82.0, inStock: true, promoTag: "屈臣氏會員價", memberOnly: true },
      cuapp: { sku: "CU-507115", price: 82.0, inStock: true },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { wellcome: 82.0, pns: 80.0, mannings: 75.0, watsons: 74.0, cuapp: 82.0 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { wellcome: 80.0, pns: 78.0, mannings: 72.0, watsons: 71.0, cuapp: 82.0 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { wellcome: 79.9, pns: 76.5, mannings: 69.0, watsons: 68.0, cuapp: 82.0 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { wellcome: 79.9, pns: 76.5, mannings: 68.0, watsons: 66.0, cuapp: 82.0 } },
      { date: "今日", recordedAt: NOW, prices: { wellcome: 79.9, pns: 76.5, mannings: 68.0, watsons: 66.0, cuapp: 82.0 } },
    ],
  },
  {
    product: {
      id: "p8",
      slug: "calbee-jagabee-original-5p",
      barcodeEan: "4901330645123",
      name: "卡樂B 宅卡B 原味薯條",
      nameEn: "Calbee Jagabee Original Potato Sticks",
      brand: "Calbee 卡樂B",
      category: "餵哺用品",
      specText: "18g × 5小包",
      unitQty: 5,
      unitLabel: "包",
    },
    offers: {
      wellcome: { sku: "WEL-108901", price: 24.5, inStock: true, promoTag: "2件$45" },
      pns: { sku: "PNS-208112", price: 25.9, inStock: true },
      mannings: { sku: "MAN-308223", price: 26.0, inStock: true },
      watsons: { sku: "WAT-408334", price: 23.9, inStock: true, promoTag: "減價" },
      cuapp: { sku: "CU-508445", price: 21.5, originalPrice: 26.0, inStock: true, promoTag: "日韓直送價" },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { wellcome: 26.0, pns: 26.5, mannings: 26.0, watsons: 25.0, cuapp: 23.9 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { wellcome: 25.0, pns: 25.9, mannings: 26.0, watsons: 24.5, cuapp: 22.9 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { wellcome: 24.5, pns: 25.9, mannings: 26.0, watsons: 23.9, cuapp: 22.0 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { wellcome: 24.5, pns: 25.9, mannings: 26.0, watsons: 23.9, cuapp: 21.5 } },
      { date: "今日", recordedAt: NOW, prices: { wellcome: 24.5, pns: 25.9, mannings: 26.0, watsons: 23.9, cuapp: 21.5 } },
    ],
  },
  {
    product: {
      id: "p9",
      slug: "la-roche-posay-cicaplast-b5-100ml",
      barcodeEan: "3337875816823",
      name: "La Roche-Posay B5 修復霜",
      nameEn: "La Roche-Posay Cicaplast Baume B5+ 100ml",
      brand: "La Roche-Posay",
      category: "洗護清潔",
      specText: "100ml",
      unitQty: 1,
      unitLabel: "100ml",
    },
    offers: {
      mannings: { sku: "MAN-309901", price: 185.0, inStock: true, promoTag: "送小樣" },
      watsons: { sku: "WAT-409902", price: 179.0, inStock: true, promoTag: "網店88折" },
      cuapp: { sku: "CU-509903", price: 148.0, originalPrice: 195.0, inStock: true, promoTag: "平行進口特惠" },
    },
    history: [
      { date: "12/01", recordedAt: "2026-12-01T00:00:00Z", prices: { mannings: 195.0, watsons: 190.0, cuapp: 165.0 } },
      { date: "12/08", recordedAt: "2026-12-08T00:00:00Z", prices: { mannings: 192.0, watsons: 185.0, cuapp: 159.0 } },
      { date: "12/15", recordedAt: "2026-12-15T00:00:00Z", prices: { mannings: 188.0, watsons: 182.0, cuapp: 155.0 } },
      { date: "12/22", recordedAt: "2026-12-22T00:00:00Z", prices: { mannings: 185.0, watsons: 179.0, cuapp: 148.0 } },
      { date: "今日", recordedAt: NOW, prices: { mannings: 185.0, watsons: 179.0, cuapp: 148.0 } },
    ],
  },
];

export function buildDemoListings(storeId: StoreId): StoreListing[] {
  const meta = STORE_MAP[storeId];
  const listings: StoreListing[] = [];
  for (const seed of DEMO_CATALOG) {
    const offer = seed.offers[storeId];
    if (!offer) continue;
    listings.push({
      id: `${storeId}-${seed.product.id}`,
      productId: seed.product.id,
      store: storeId,
      externalSku: offer.sku,
      titleRaw: `${seed.product.name} ${seed.product.specText}`,
      productUrl: meta.baseUrl,
      currentPrice: offer.price,
      originalPrice: offer.originalPrice,
      currency: "HKD",
      inStock: offer.inStock,
      promoTag: offer.promoTag ?? null,
      memberOnly: offer.memberOnly ?? false,
      matchScore: 1,
      lastCheckedAt: NOW,
    });
  }
  return listings;
}
