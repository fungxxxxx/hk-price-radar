import { NextRequest, NextResponse } from "next/server";
import {
  checkAllAdaptersHealth,
  searchComparisons,
} from "@/lib/adapters/registry";
import { STORE_IDS } from "@/lib/stores";
import type { Category, SortKey, StoreId } from "@/lib/types";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q") ?? "";
  const category = (searchParams.get("category") ?? "全部") as Category;
  const sort = (searchParams.get("sort") ?? "savingsPct") as SortKey;
  const rawStores = searchParams.get("stores");

  const stores: StoreId[] | undefined = rawStores
    ? rawStores
        .split(",")
        .map((s) => s.trim() as StoreId)
        .filter((s) => STORE_IDS.includes(s))
    : undefined;

  const [results, health] = await Promise.all([
    searchComparisons({ q, category, stores, sort }),
    checkAllAdaptersHealth(),
  ]);

  return NextResponse.json({
    dataSource: "demo-cache",
    count: results.length,
    results,
    adapters: health,
  });
}
