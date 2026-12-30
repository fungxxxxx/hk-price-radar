import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  checkAllAdaptersHealth,
  searchComparisons,
} from "../src/lib/adapters/registry";
import type { AdapterHealth } from "../src/lib/adapters/types";
import type { ProductComparison, StoreId } from "../src/lib/types";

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

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const now = new Date();
  const { isoDate, label } = formatDateHKT(now);

  console.log(`[update-prices] Starting daily refresh (${isoDate} HKT)...`);

  const previous = loadPreviousSnapshot();
  const prevByProductId = new Map<string, ProductComparison>(
    (previous?.items ?? []).map((item) => [item.product.id, item])
  );

  const [comparisons, adapters] = await Promise.all([
    searchComparisons({ sort: "savingsPct" }),
    checkAllAdaptersHealth(),
  ]);

  const anyLive = adapters.some((a) => a.mode !== "demo-cache");

  // Merge rolling 30-day history with today's snapshot
  const mergedItems: ProductComparison[] = comparisons.map((item) => {
    const prev = prevByProductId.get(item.product.id);
    const todayPrices: Partial<Record<StoreId, number>> = {};

    for (const [storeId, listing] of Object.entries(item.listings)) {
      if (listing) {
        todayPrices[storeId as StoreId] = listing.currentPrice;
      }
    }

    const baseHistory = (prev?.history ?? item.history).filter(
      (pt) => pt.date !== label && pt.date !== "今日"
    );

    const nextHistory = [
      ...baseHistory,
      {
        date: label,
        recordedAt: now.toISOString(),
        prices: todayPrices,
      },
    ].slice(-MAX_HISTORY_DAYS);

    return {
      ...item,
      history: nextHistory,
    };
  });

  const payload: DailySnapshotFile = {
    updatedAt: now.toISOString(),
    updatedDateHKT: isoDate,
    mode: anyLive ? "live" : "demo-cache",
    storeCount: adapters.filter((a) => a.ok).length,
    productCount: mergedItems.length,
    adapters,
    items: mergedItems,
  };

  console.log(
    `[update-prices] Mode=${payload.mode} | Stores OK=${payload.storeCount}/${adapters.length} | Products=${payload.productCount}`
  );

  if (dryRun) {
    console.log("[update-prices] Dry run enabled — skipping file write.");
    return;
  }

  mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`[update-prices] Wrote snapshot to ${SNAPSHOT_PATH}`);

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
