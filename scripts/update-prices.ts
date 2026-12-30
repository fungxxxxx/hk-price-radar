import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CuappAdapter } from "../src/lib/adapters/cuapp";
import { checkAllAdaptersHealth } from "../src/lib/adapters/registry";
import type { AdapterHealth, RawOffer } from "../src/lib/adapters/types";
import type {
  Category,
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

const LIVE_QUERIES: Array<{
  keyword: string;
  category: Exclude<Category, "全部">;
  limit: number;
}> = [
  { keyword: "維他", category: "飲品", limit: 8 },
  { keyword: "可口可樂", category: "飲品", limit: 6 },
  { keyword: "寶礦力", category: "飲品", limit: 4 },
  { keyword: "Tempo", category: "家居清潔", limit: 6 },
  { keyword: "滴露", category: "家居清潔", limit: 6 },
  { keyword: "威露士", category: "家居清潔", limit: 4 },
  { keyword: "洗髮露", category: "個人護理", limit: 8 },
  { keyword: "牙膏", category: "個人護理", limit: 6 },
  { keyword: "沐浴露", category: "個人護理", limit: 6 },
  { keyword: "出前一丁", category: "糧油雜貨", limit: 6 },
  { keyword: "豉油", category: "糧油雜貨", limit: 5 },
  { keyword: "香米", category: "糧油雜貨", limit: 4 },
  { keyword: "卡樂B", category: "零食", limit: 6 },
  { keyword: "薯片", category: "零食", limit: 6 },
  { keyword: "朱古力", category: "零食", limit: 5 },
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

function inferBrand(title: string, fallbackKeyword: string): string {
  const cleaned = title.replace(/^\[[^\]]+\]\s*/g, "").replace(/^📦\s*/g, "").trim();
  const token = cleaned.split(/[\s(（]/)[0]?.trim();
  if (token && token.length >= 2 && token.length <= 18) return token;
  return fallbackKeyword;
}

function parseSpecAndUnit(title: string): {
  specText: string;
  unitQty: number;
  unitLabel: string;
} {
  // e.g. "(250毫升 x6包)" or "(500毫升)" or "1.2L" or "110g x 2" or "10卷裝"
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

function buildComparisonFromOffer(
  offer: RawOffer,
  category: Exclude<Category, "全部">,
  keyword: string,
  prev: ProductComparison | undefined,
  label: string,
  nowIso: string
): ProductComparison {
  const productId = `cu-${offer.externalSku}`;
  const { specText, unitQty, unitLabel } = parseSpecAndUnit(offer.titleRaw);

  const listing: StoreListing = {
    id: `cuapp-${offer.externalSku}`,
    productId,
    store: "cuapp",
    externalSku: offer.externalSku,
    titleRaw: offer.titleRaw,
    productUrl: offer.productUrl,
    currentPrice: offer.currentPrice,
    originalPrice: offer.originalPrice,
    currency: "HKD",
    inStock: offer.inStock,
    promoTag: offer.promoTag ?? null,
    memberOnly: offer.memberOnly ?? false,
    matchScore: 1,
    lastCheckedAt: offer.checkedAt,
  };

  const listings: Partial<Record<StoreId, StoreListing>> = {
    cuapp: listing,
  };

  const baseHistory = (prev?.history ?? []).filter(
    (pt) => pt.date !== label && pt.date !== "今日"
  );

  const nextHistory = [
    ...baseHistory,
    {
      date: label,
      recordedAt: nowIso,
      prices: { cuapp: offer.currentPrice },
    },
  ].slice(-MAX_HISTORY_DAYS);

  return {
    product: {
      id: productId,
      slug: productId,
      barcodeEan: offer.barcodeEan,
      name: offer.titleRaw,
      brand: inferBrand(offer.titleRaw, keyword),
      category,
      specText,
      unitQty,
      unitLabel,
      imageUrl: offer.imageUrl,
    },
    listings,
    lowestListing: listing,
    highestListing: listing,
    diffAmt: 0,
    diffPct: 0,
    unitPrice: Number((offer.currentPrice / unitQty).toFixed(2)),
    history: nextHistory,
  };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const now = new Date();
  const nowIso = now.toISOString();
  const { isoDate, label } = formatDateHKT(now);

  console.log(`[update-prices] Starting LIVE CU eShop refresh (${isoDate} HKT)...`);

  const previous = loadPreviousSnapshot();
  const prevByProductId = new Map<string, ProductComparison>(
    (previous?.items ?? []).map((item) => [item.product.id, item])
  );

  const cuapp = new CuappAdapter();
  const seenSkus = new Set<string>();
  const mergedItems: ProductComparison[] = [];
  let failedQueries = 0;

  for (const q of LIVE_QUERIES) {
    try {
      const offers = await cuapp.searchLive(q.keyword, q.limit);
      let added = 0;
      for (const offer of offers) {
        if (seenSkus.has(offer.externalSku)) continue;
        seenSkus.add(offer.externalSku);
        const prev = prevByProductId.get(`cu-${offer.externalSku}`);
        mergedItems.push(
          buildComparisonFromOffer(
            offer,
            q.category,
            q.keyword,
            prev,
            label,
            nowIso
          )
        );
        added++;
      }
      console.log(
        `  ✓ "${q.keyword}" (${q.category}): fetched ${offers.length}, added ${added}`
      );
    } catch (err) {
      failedQueries++;
      console.warn(
        `  ! "${q.keyword}" failed:`,
        err instanceof Error ? err.message : String(err)
      );
    }
    await sleep(350);
  }

  if (mergedItems.length === 0) {
    throw new Error(
      "No live products fetched from CU eShop; aborting snapshot overwrite."
    );
  }

  // Sort by lowest price ascending so daily essentials appear neatly
  mergedItems.sort(
    (a, b) =>
      (a.lowestListing?.currentPrice ?? 999999) -
      (b.lowestListing?.currentPrice ?? 999999)
  );

  const adapters = await checkAllAdaptersHealth();
  const updatedAdapters: AdapterHealth[] = adapters.map((a) =>
    a.store === "cuapp"
      ? {
          store: "cuapp",
          mode: "live-api",
          ok: true,
          lastSyncedAt: nowIso,
          note: `Live 91APP SalePageList (${mergedItems.length} products, ${failedQueries} failed queries)`,
        }
      : a
  );

  const payload: DailySnapshotFile = {
    updatedAt: nowIso,
    updatedDateHKT: isoDate,
    mode: "live",
    storeCount: 1,
    productCount: mergedItems.length,
    adapters: updatedAdapters,
    items: mergedItems,
  };

  console.log(
    `[update-prices] Done: mode=live | liveStores=1/5 (CU eShop) | products=${mergedItems.length} | failedQueries=${failedQueries}`
  );

  if (dryRun) {
    console.log("[update-prices] Dry run enabled — skipping file write.");
    return;
  }

  mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`[update-prices] Wrote live snapshot to ${SNAPSHOT_PATH}`);

  if (process.env.DATABASE_URL) {
    console.log(
      "[update-prices] DATABASE_URL detected — hook ready for Prisma/PostgreSQL upsert."
    );
  }
}

main().catch((err) => {
  console.error("[update-prices] Failed:", err);
  process.exit(1);
});
