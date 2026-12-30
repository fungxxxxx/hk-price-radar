import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  buildStoreSearchUrl,
  fetchConsumerCouncilOpenData,
  isBabyProduct,
  mapOpwCategory,
  OPW_STORE_MAP,
  type OpwProduct,
} from "../src/lib/adapters/consumer-council";
import { CuappAdapter } from "../src/lib/adapters/cuapp";
import type { AdapterHealth, RawOffer } from "../src/lib/adapters/types";
import type {
  ProductComparison,
  StoreId,
  StoreListing,
} from "../src/lib/types";

interface DailySnapshotFile {
  updatedAt: string;
  updatedDateHKT: string;
  mode: "demo-cache" | "live";
  storeCount: number;
  productCount: number;
  adapters: AdapterHealth[];
  items: ProductComparison[];
}

const SNAPSHOT_PATH = path.resolve(
  process.cwd(),
  "src/lib/data/price-snapshots.json"
);
const MAX_HISTORY_DAYS = 30;
const MIN_TARGET_STORES = 2; // Include all 2-store, 3-store, and 4-store matched baby products

const CU_KEYWORDS = [
  "奶粉",
  "尿片",
  "紙尿褲",
  "濕紙巾",
  "嬰兒",
  "Huggies",
  "Pampers",
  "Merries",
  "美素佳兒",
  "雅培",
  "牛欄牌",
  "貝親",
  "施巴",
  "思詩樂",
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatDateHKT(date: Date): { isoDate: string; label: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return { isoDate: `${y}-${m}-${d}`, label: `${m}/${d}` };
}

function loadPreviousSnapshot(): DailySnapshotFile | null {
  if (!existsSync(SNAPSHOT_PATH)) return null;
  try {
    return JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8")) as DailySnapshotFile;
  } catch {
    return null;
  }
}

function parseSpecAndUnit(title: string): {
  specText: string;
  unitQty: number;
  unitLabel: string;
} {
  const packMatch = title.match(
    /(\d+(?:\.\d+)?)\s*(毫升|ml|ML|公升|L|l|克|g|G|公斤|kg|KG)\s*[x×*]\s*(\d+)/
  );
  if (packMatch) {
    const val = Number(packMatch[1]);
    const rawUnit = packMatch[2].toLowerCase();
    const count = Number(packMatch[3]);
    if (rawUnit === "毫升" || rawUnit === "ml") {
      return {
        specText: `${val}ml × ${count}`,
        unitQty: Math.max(0.1, (val * count) / 100),
        unitLabel: "100ml",
      };
    }
    if (rawUnit === "公升" || rawUnit === "l") {
      return {
        specText: `${val}L × ${count}`,
        unitQty: Math.max(0.1, (val * count * 1000) / 100),
        unitLabel: "100ml",
      };
    }
    if (rawUnit === "克" || rawUnit === "g") {
      return {
        specText: `${val}g × ${count}`,
        unitQty: Math.max(0.1, (val * count) / 100),
        unitLabel: "100g",
      };
    }
    return {
      specText: `${val}kg × ${count}`,
      unitQty: Math.max(0.1, val * count),
      unitLabel: "kg",
    };
  }

  const singleMatch = title.match(
    /(\d+(?:\.\d+)?)\s*(毫升|ml|ML|公升|L|l|克|g|G|公斤|kg|KG)/
  );
  if (singleMatch) {
    const val = Number(singleMatch[1]);
    const rawUnit = singleMatch[2].toLowerCase();
    if (rawUnit === "毫升" || rawUnit === "ml") {
      return {
        specText: `${val}ml`,
        unitQty: Math.max(0.1, val / 100),
        unitLabel: "100ml",
      };
    }
    if (rawUnit === "公升" || rawUnit === "l") {
      return {
        specText: `${val}L`,
        unitQty: Math.max(0.1, (val * 1000) / 100),
        unitLabel: "100ml",
      };
    }
    if (rawUnit === "克" || rawUnit === "g") {
      return {
        specText: `${val}g`,
        unitQty: Math.max(0.1, val / 100),
        unitLabel: "100g",
      };
    }
    return {
      specText: `${val}kg`,
      unitQty: Math.max(0.1, val),
      unitLabel: "kg",
    };
  }

  const rollMatch = title.match(/(\d+)\s*(卷|包|支|樽|罐|袋|片|盒)/);
  if (rollMatch) {
    const count = Number(rollMatch[1]);
    return {
      specText: `${count}${rollMatch[2]}`,
      unitQty: Math.max(1, count),
      unitLabel: rollMatch[2],
    };
  }

  return { specText: "標準裝", unitQty: 1, unitLabel: "件" };
}

function normalizeMatchText(s: string): string {
  return s
    .toLowerCase()
    .replace(/毫升/g, "ml")
    .replace(/公升/g, "l")
    .replace(/公斤/g, "kg")
    .replace(/克/g, "g")
    .replace(/[×*]/g, "x")
    .replace(/[\s()（）\[\]【】\-—_.,/+]/g, "");
}

function buildSizeSignature(specText: string): string {
  return specText.toLowerCase().replace(/\s+/g, "").replace("×", "x");
}

function findMatchingCuOffer(
  brandZh: string,
  nameZh: string,
  specText: string,
  cuOffers: Array<{ offer: RawOffer; normTitle: string; sig: string }>
): RawOffer | null {
  const brandNorm = normalizeMatchText(brandZh);
  const sig = buildSizeSignature(specText);
  if (brandNorm.length < 2 || sig === "標準裝") return null;

  // Core tokens from the Chinese product name (ignore spec numbers)
  const coreName = nameZh
    .replace(/\([^)]*\)/g, "")
    .replace(/（[^）]*）/g, "")
    .replace(/\d+(?:\.\d+)?\s*(?:毫升|ml|ML|公升|L|克|g|公斤|kg|x\s*\d+|卷|包|支)/g, "")
    .trim();
  const coreNorm = normalizeMatchText(coreName).slice(0, 6);

  for (const cu of cuOffers) {
    if (cu.sig !== sig) continue;
    if (!cu.normTitle.includes(brandNorm)) continue;
    if (coreNorm.length >= 2 && !cu.normTitle.includes(coreNorm.slice(0, 2))) {
      continue;
    }
    return cu.offer;
  }
  return null;
}

function buildOpwComparison(
  item: OpwProduct,
  cuOffers: Array<{ offer: RawOffer; normTitle: string; sig: string }>,
  prev: ProductComparison | undefined,
  label: string,
  nowIso: string
): { comparison: ProductComparison; matchedCu: boolean } | null {
  const brandZh = item.brand?.["zh-Hant"]?.trim() || item.brand?.en?.trim() || "";
  const nameZh = item.name?.["zh-Hant"]?.trim() || item.name?.en?.trim() || "";
  const nameEn = item.name?.en?.trim();
  if (!nameZh) return null;

  const fullTitle =
    brandZh && !nameZh.includes(brandZh) ? `${brandZh} ${nameZh}` : nameZh;
  const category = mapOpwCategory(item);
  const { specText, unitQty, unitLabel } = parseSpecAndUnit(nameZh);

  const listings: Partial<Record<StoreId, StoreListing>> = {};
  const offerByCode = new Map<string, string>();
  for (const off of item.offers ?? []) {
    const text = off["zh-Hant"]?.trim() || off.en?.trim();
    if (text) {
      offerByCode.set(off.supermarketCode, text);
    }
  }

  for (const p of item.prices) {
    const storeId = OPW_STORE_MAP[p.supermarketCode];
    if (!storeId) continue;
    const numPrice = Number(p.price);
    if (!Number.isFinite(numPrice) || numPrice <= 0) continue;

    listings[storeId] = {
      id: `${storeId}-${item.code}`,
      productId: item.code,
      store: storeId,
      externalSku: item.code,
      titleRaw: fullTitle,
      productUrl: buildStoreSearchUrl(storeId, `${brandZh} ${nameZh}`.trim()),
      currentPrice: numPrice,
      currency: "HKD",
      inStock: true,
      promoTag: offerByCode.get(p.supermarketCode) ?? null,
      matchScore: 1,
      lastCheckedAt: nowIso,
    };
  }

  const targetCount = Object.keys(listings).length;
  if (targetCount < MIN_TARGET_STORES) return null;

  // Optional 5th-store enrichment: match live CU eShop offer by brand + spec + keyword
  let matchedCu = false;
  const cuOffer = findMatchingCuOffer(brandZh, nameZh, specText, cuOffers);
  if (cuOffer) {
    matchedCu = true;
    listings.cuapp = {
      id: `cuapp-${cuOffer.externalSku}`,
      productId: item.code,
      store: "cuapp",
      externalSku: cuOffer.externalSku,
      titleRaw: cuOffer.titleRaw,
      productUrl: cuOffer.productUrl,
      currentPrice: cuOffer.currentPrice,
      currency: "HKD",
      inStock: cuOffer.inStock,
      promoTag: cuOffer.promoTag ?? null,
      matchScore: 0.85,
      lastCheckedAt: cuOffer.checkedAt,
    };
  }

  const entries = Object.values(listings).filter(
    (l): l is StoreListing => l != null
  );
  if (entries.length === 0) return null;

  const inStock = entries.filter((e) => e.inStock);
  const pool = inStock.length > 0 ? inStock : entries;
  const lowestListing = pool.reduce((a, b) =>
    a.currentPrice <= b.currentPrice ? a : b
  );
  const highestListing = entries.reduce((a, b) =>
    a.currentPrice >= b.currentPrice ? a : b
  );
  const diffAmt = Number(
    Math.max(0, highestListing.currentPrice - lowestListing.currentPrice).toFixed(
      2
    )
  );
  const diffPct =
    highestListing.currentPrice > 0
      ? Math.round((diffAmt / highestListing.currentPrice) * 100)
      : 0;

  const todayPrices: Partial<Record<StoreId, number>> = {};
  for (const e of entries) {
    todayPrices[e.store] = e.currentPrice;
  }

  const baseHistory = (prev?.history ?? []).filter(
    (pt) => pt.date !== label && pt.date !== "今日"
  );

  const nextHistory = [
    ...baseHistory,
    {
      date: label,
      recordedAt: nowIso,
      prices: todayPrices,
    },
  ].slice(-MAX_HISTORY_DAYS);

  return {
    matchedCu,
    comparison: {
      product: {
        id: item.code,
        slug: item.code.toLowerCase(),
        barcodeEan: cuOffer?.barcodeEan,
        name: fullTitle,
        nameEn: nameEn ? `${brandZh ? `${brandZh} ` : ""}${nameEn}`.trim() : undefined,
        brand: brandZh || "精選品牌",
        category,
        specText,
        unitQty,
        unitLabel,
        imageUrl: cuOffer?.imageUrl,
      },
      listings,
      lowestListing,
      highestListing,
      diffAmt,
      diffPct,
      unitPrice: Number((lowestListing.currentPrice / unitQty).toFixed(2)),
      history: nextHistory,
    },
  };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const now = new Date();
  const nowIso = now.toISOString();
  const { isoDate, label } = formatDateHKT(now);

  console.log(
    `[update-prices] Starting 5-store LIVE refresh (${isoDate} HKT)...`
  );

  const previous = loadPreviousSnapshot();
  const prevByProductId = new Map<string, ProductComparison>(
    (previous?.items ?? []).map((item) => [item.product.id, item])
  );

  // 1. Official HK Consumer Council Open Data (Wellcome, PNS, Mannings, Watsons)
  const opwProducts = await fetchConsumerCouncilOpenData();
  console.log(
    `  ✓ Consumer Council OPW loaded: ${opwProducts.length} canonical products`
  );

  // 2. Live CU eShop enrichment (91APP SSR JSON)
  const cuapp = new CuappAdapter();
  const cuSeen = new Set<string>();
  const cuOffers: Array<{ offer: RawOffer; normTitle: string; sig: string }> = [];
  let cuOk = true;
  for (const kw of CU_KEYWORDS) {
    try {
      const list = await cuapp.searchLive(kw, 12);
      for (const offer of list) {
        if (cuSeen.has(offer.externalSku)) continue;
        cuSeen.add(offer.externalSku);
        const { specText } = parseSpecAndUnit(offer.titleRaw);
        cuOffers.push({
          offer,
          normTitle: normalizeMatchText(offer.titleRaw),
          sig: buildSizeSignature(specText),
        });
      }
    } catch (err) {
      cuOk = false;
      console.warn(
        `  ! CU eShop "${kw}" failed:`,
        err instanceof Error ? err.message : String(err)
      );
    }
    await sleep(250);
  }
  console.log(`  ✓ CU eShop live offers collected: ${cuOffers.length}`);

  // 3. Build cross-store comparisons (baby products only, 2+ stores from OPW + optional CU match)
  const babyOpwProducts = opwProducts.filter(isBabyProduct);
  console.log(
    `  ✓ Baby/toddler OPW filter matched: ${babyOpwProducts.length} / ${opwProducts.length}`
  );
  const comparisons: ProductComparison[] = [];
  let cuMatchedCount = 0;

  for (const opw of babyOpwProducts) {
    const built = buildOpwComparison(
      opw,
      cuOffers,
      prevByProductId.get(opw.code),
      label,
      nowIso
    );
    if (!built) continue;
    if (built.matchedCu) cuMatchedCount++;
    comparisons.push(built.comparison);
  }

  // Sort: more stores first, then biggest savings %
  comparisons.sort((a, b) => {
    const countDiff =
      Object.keys(b.listings).length - Object.keys(a.listings).length;
    if (countDiff !== 0) return countDiff;
    return b.diffPct - a.diffPct;
  });

  const storeCounts = {
    wellcome: comparisons.filter((c) => c.listings.wellcome).length,
    pns: comparisons.filter((c) => c.listings.pns).length,
    mannings: comparisons.filter((c) => c.listings.mannings).length,
    watsons: comparisons.filter((c) => c.listings.watsons).length,
    cuapp: comparisons.filter((c) => c.listings.cuapp).length,
  };

  const adapters: AdapterHealth[] = [
    {
      store: "wellcome",
      mode: "live-api",
      ok: storeCounts.wellcome > 0,
      lastSyncedAt: nowIso,
      note: `消委會開放數據 (${storeCounts.wellcome} 件)`,
    },
    {
      store: "pns",
      mode: "live-api",
      ok: storeCounts.pns > 0,
      lastSyncedAt: nowIso,
      note: `消委會開放數據 (${storeCounts.pns} 件)`,
    },
    {
      store: "mannings",
      mode: "live-api",
      ok: storeCounts.mannings > 0,
      lastSyncedAt: nowIso,
      note: `消委會開放數據 (${storeCounts.mannings} 件)`,
    },
    {
      store: "watsons",
      mode: "live-api",
      ok: storeCounts.watsons > 0,
      lastSyncedAt: nowIso,
      note: `消委會開放數據 (${storeCounts.watsons} 件)`,
    },
    {
      store: "cuapp",
      mode: "live-api",
      ok: cuOk || cuOffers.length > 0,
      lastSyncedAt: nowIso,
      note: `91APP 即時直連 (已配對 ${cuMatchedCount} 件 / 抓到 ${cuOffers.length} 件)`,
    },
  ];

  const payload: DailySnapshotFile = {
    updatedAt: nowIso,
    updatedDateHKT: isoDate,
    mode: "live",
    storeCount: adapters.filter((a) => a.ok).length,
    productCount: comparisons.length,
    adapters,
    items: comparisons,
  };

  console.log(
    `[update-prices] Done: ${comparisons.length} cross-store products | ` +
      `Wellcome=${storeCounts.wellcome}, PNS=${storeCounts.pns}, ` +
      `Mannings=${storeCounts.mannings}, Watsons=${storeCounts.watsons}, ` +
      `CU eShop matched=${cuMatchedCount}`
  );

  if (dryRun) {
    console.log("[update-prices] Dry run enabled — skipping file write.");
    return;
  }

  mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`[update-prices] Wrote snapshot to ${SNAPSHOT_PATH}`);
}

main().catch((err) => {
  console.error("[update-prices] Failed:", err);
  process.exit(1);
});
