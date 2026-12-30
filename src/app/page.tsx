import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { PriceDashboard } from "@/components/dashboard/price-dashboard";
import { searchComparisons } from "@/lib/adapters/registry";
import type { AdapterHealth } from "@/lib/adapters/types";
import type { ProductComparison } from "@/lib/types";

interface DailySnapshotFile {
  updatedAt: string;
  updatedDateHKT: string;
  mode: "demo-cache" | "live";
  storeCount: number;
  productCount: number;
  adapters?: AdapterHealth[];
  items: ProductComparison[];
}

function loadLatestSnapshot(): DailySnapshotFile | null {
  try {
    const file = path.resolve(
      process.cwd(),
      "src/lib/data/price-snapshots.json"
    );
    if (!existsSync(file)) return null;
    const parsed = JSON.parse(readFileSync(file, "utf8")) as DailySnapshotFile;
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const snapshot = loadLatestSnapshot();
  if (snapshot) {
    return (
      <PriceDashboard
        initialItems={snapshot.items}
        dataMode={snapshot.mode}
        updatedDateHKT={snapshot.updatedDateHKT}
        adapterStatuses={snapshot.adapters}
      />
    );
  }

  const initialItems = await searchComparisons({ sort: "savingsPct" });
  return <PriceDashboard initialItems={initialItems} dataMode="demo-cache" />;
}
