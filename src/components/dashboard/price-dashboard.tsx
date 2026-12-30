"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Bell,
  ExternalLink,
  LayoutGrid,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Table2,
} from "lucide-react";
import { SpotlightCard } from "@/components/cult/spotlight-card";
import { BorderBeamCard } from "@/components/magicui/border-beam";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AdapterHealth } from "@/lib/adapters/types";
import { CATEGORIES, STORES, STORE_IDS } from "@/lib/stores";
import type {
  Category,
  ProductComparison,
  SortKey,
  StoreId,
} from "@/lib/types";
import { formatHKD } from "@/lib/utils";
import { ProductModal } from "./product-modal";

const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

interface PriceDashboardProps {
  initialItems: ProductComparison[];
  dataMode?: "demo-cache" | "live";
  updatedDateHKT?: string;
  adapterStatuses?: AdapterHealth[];
}

function filterAndSortLocal(
  source: ProductComparison[],
  q: string,
  category: Category,
  activeStores: StoreId[],
  sort: SortKey
): ProductComparison[] {
  const query = q.trim().toLowerCase();
  const storeSet = new Set(activeStores);

  const mapped: ProductComparison[] = [];
  for (const item of source) {
    if (category !== "全部" && item.product.category !== category) continue;
    if (query) {
      const hay = `${item.product.name} ${item.product.nameEn ?? ""} ${item.product.brand} ${item.product.specText} ${item.product.category}`.toLowerCase();
      if (!hay.includes(query)) continue;
    }

    const filteredListings: ProductComparison["listings"] = {};
    for (const s of activeStores) {
      if (storeSet.has(s) && item.listings[s]) {
        filteredListings[s] = item.listings[s];
      }
    }

    const entries = Object.values(filteredListings).filter(
      (l): l is NonNullable<typeof l> => l != null
    );
    if (entries.length === 0) continue;

    const inStock = entries.filter((e) => e.inStock);
    const pool = inStock.length > 0 ? inStock : entries;
    const lowestListing = pool.reduce((a, b) =>
      a.currentPrice <= b.currentPrice ? a : b
    );
    const highestListing = entries.reduce((a, b) =>
      a.currentPrice >= b.currentPrice ? a : b
    );
    const diffAmt = Math.max(
      0,
      highestListing.currentPrice - lowestListing.currentPrice
    );
    const diffPct =
      highestListing.currentPrice > 0
        ? Math.round((diffAmt / highestListing.currentPrice) * 100)
        : 0;

    mapped.push({
      ...item,
      listings: filteredListings,
      lowestListing,
      highestListing,
      diffAmt,
      diffPct,
      unitPrice: Number(
        (lowestListing.currentPrice / item.product.unitQty).toFixed(2)
      ),
    });
  }

  mapped.sort((a, b) => {
    switch (sort) {
      case "savingsAmt":
        return b.diffAmt - a.diffAmt;
      case "lowestPrice":
        return (
          (a.lowestListing?.currentPrice ?? 999999) -
          (b.lowestListing?.currentPrice ?? 999999)
        );
      case "name":
        return a.product.name.localeCompare(b.product.name, "zh-Hant");
      case "savingsPct":
      default:
        return b.diffPct - a.diffPct;
    }
  });

  return mapped;
}

export function PriceDashboard({
  initialItems,
  dataMode = "demo-cache",
  updatedDateHKT,
  adapterStatuses,
}: PriceDashboardProps) {
  const [items, setItems] = useState<ProductComparison[]>(initialItems);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("全部");
  const [activeStores, setActiveStores] = useState<StoreId[]>(STORE_IDS);
  const [sort, setSort] = useState<SortKey>(
    dataMode === "live" ? "lowestPrice" : "savingsPct"
  );
  const [view, setView] = useState<"grid" | "table">("grid");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    try {
      const raw = window.localStorage.getItem("hk_price_radar_alerts");
      if (raw) setAlerts(JSON.parse(raw) as Record<string, number>);
    } catch {
      // ignore storage errors
    }
  }, []);

  const fetchResults = useCallback(
    async (
      nextQ: string,
      nextCategory: Category,
      nextStores: StoreId[],
      nextSort: SortKey
    ) => {
      if (IS_STATIC_EXPORT) {
        setItems(
          filterAndSortLocal(
            initialItems,
            nextQ,
            nextCategory,
            nextStores,
            nextSort
          )
        );
        return;
      }

      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (nextQ.trim()) params.set("q", nextQ.trim());
        params.set("category", nextCategory);
        params.set("stores", nextStores.join(","));
        params.set("sort", nextSort);
        const res = await fetch(`/api/search?${params.toString()}`);
        if (!res.ok) return;
        const data = (await res.json()) as { results: ProductComparison[] };
        setItems(data.results);
      } finally {
        setLoading(false);
      }
    },
    [initialItems]
  );

  // Debounced search hitting /api/search (or local dataset on GitHub Pages)
  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchResults(query, category, activeStores, sort);
    }, IS_STATIC_EXPORT ? 0 : 180);
    return () => clearTimeout(timer);
  }, [query, category, activeStores, sort, fetchResults]);

  const toggleStore = (id: StoreId) => {
    setActiveStores((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((s) => s !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const kpis = useMemo(() => {
    const avgPct =
      items.length > 0
        ? Math.round(items.reduce((acc, x) => acc + x.diffPct, 0) / items.length)
        : 0;
    const topDeal = [...items].sort((a, b) => b.diffAmt - a.diffAmt)[0] ?? null;
    return {
      total: items.length,
      stores: activeStores.length,
      avgPct,
      topSaveAmt: topDeal?.diffAmt ?? 0,
      topSaveBrand: topDeal?.product.brand ?? "—",
    };
  }, [items, activeStores.length]);

  const selectedItem = useMemo(
    () => items.find((i) => i.product.id === selectedId) ?? null,
    [items, selectedId]
  );

  const handleSaveAlert = async (productId: string, targetPrice: number) => {
    if (IS_STATIC_EXPORT) {
      setAlerts((prev) => {
        const next = { ...prev, [productId]: targetPrice };
        try {
          window.localStorage.setItem(
            "hk_price_radar_alerts",
            JSON.stringify(next)
          );
        } catch {
          // ignore storage errors
        }
        return next;
      });
      return;
    }

    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId,
        targetPrice,
        stores: activeStores,
      }),
    });
    if (res.ok) {
      setAlerts((prev) => ({ ...prev, [productId]: targetPrice }));
    }
  };

  const handleReset = () => {
    setQuery("");
    setCategory("全部");
    setActiveStores(STORE_IDS);
    setSort("savingsPct");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
      {/* Header */}
      <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              HK 格價雷達
            </h1>
            {dataMode === "live" ? (
              <Badge variant="success">
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                CU eShop 即時真實數據
                {updatedDateHKT ? ` · ${updatedDateHKT} HKT` : ""}
              </Badge>
            ) : (
              <Badge variant="warning">
                <span className="h-1.5 w-1.5 rounded-full bg-warning animate-pulse" />
                示範／快取數據 (Adapter 架構)
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            搜尋比較惠康、百佳 PNS、萬寧、屈臣氏及 CU eShop 價格與單位價錢
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
            {(["grid", "table"] as const).map((mode) => {
              const active = view === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  className={`relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="viewSwitcherPill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-primary"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {mode === "grid" ? (
                      <>
                        <LayoutGrid className="h-3.5 w-3.5" />
                        卡片
                      </>
                    ) : (
                      <>
                        <Table2 className="h-3.5 w-3.5" />
                        比較表
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <Button
            variant="outline"
            onClick={() => void fetchResults(query, category, activeStores, sort)}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">重新整理</span>
          </Button>
        </div>
      </header>

      {/* KPI Row (Magic UI NumberTicker + BorderBeamCard) */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <SpotlightCard className="p-4">
          <div className="text-xs text-muted-foreground">已配對商品數</div>
          <div className="mt-1 flex items-baseline gap-2">
            <NumberTicker value={kpis.total} className="text-2xl font-bold" />
            <span className="text-xs text-success">SKU</span>
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-4">
          <div className="text-xs text-muted-foreground">比較商戶數</div>
          <div className="mt-1 flex items-baseline gap-2">
            <NumberTicker value={kpis.stores} className="text-2xl font-bold" />
            <span className="text-xs text-muted-foreground">/ 5 間網店</span>
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-4">
          <div className="text-xs text-muted-foreground">平均最大差價</div>
          <div className="mt-1 flex items-baseline gap-2">
            <NumberTicker
              value={kpis.avgPct}
              suffix="%"
              className="text-2xl font-bold text-success"
            />
            <span className="text-xs text-muted-foreground">vs 最高價</span>
          </div>
        </SpotlightCard>

        <BorderBeamCard innerClassName="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>今日最大慳幅</span>
            <span className="font-semibold text-primary">HOT</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <NumberTicker
              value={kpis.topSaveAmt}
              prefix="$"
              decimals={1}
              className="text-2xl font-bold text-primary"
            />
            <span className="truncate text-xs text-muted-foreground">
              {kpis.topSaveBrand}
            </span>
          </div>
        </BorderBeamCard>
      </section>

      {/* Search & Filters */}
      <section className="space-y-3 rounded-xl border border-border bg-card p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋產品、品牌或規格（例如：維他、Tempo、可口可樂、洗髮露）..."
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <option value="savingsPct">最大差價 %</option>
              <option value="savingsAmt">慳錢金額最多</option>
              <option value="lowestPrice">最低價優先</option>
              <option value="name">名稱排序</option>
            </select>

            <Button
              variant="outline"
              className="sm:hidden"
              onClick={() => setShowMobileFilters((v) => !v)}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              篩選
            </Button>
          </div>
        </div>

        {/* Category Pills with Motion layoutId */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`relative whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-transparent text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-secondary"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="categoryActivePill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        {/* Store Filter Chips */}
        <div
          className={`${
            showMobileFilters ? "flex" : "hidden"
          } flex-wrap items-center gap-2 border-t border-border pt-2.5 sm:flex`}
        >
          <span className="text-xs text-muted-foreground">比較商戶：</span>
          {STORES.map((store) => {
            const active = activeStores.includes(store.id);
            return (
              <button
                key={store.id}
                type="button"
                onClick={() => toggleStore(store.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition cursor-pointer ${
                  active
                    ? "border-border bg-secondary font-medium text-foreground"
                    : "border-border bg-transparent text-muted-foreground opacity-55 hover:opacity-85"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: store.color }}
                />
                {store.shortName}
              </button>
            );
          })}
          <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
            共 {items.length} 件商品
          </span>
        </div>
      </section>

      {/* Main Content */}
      {items.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-10 text-center">
          <div className="text-sm font-medium">搵唔到符合條件嘅商品</div>
          <p className="text-xs text-muted-foreground">
            試下清除關鍵字或重新勾選商戶。
          </p>
          <Button onClick={handleReset} className="mt-2">
            重設篩選
          </Button>
        </div>
      ) : view === "grid" ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item, idx) => {
            const entries = STORES.map((s) => ({
              store: s,
              listing: item.listings[s.id],
            }))
              .filter((e) => e.listing != null)
              .sort((a, b) => a.listing!.currentPrice - b.listing!.currentPrice);

            const maxPrice = item.highestListing?.currentPrice ?? 1;
            const hasAlert = alerts[item.product.id] != null;

            return (
              <motion.div
                key={item.product.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.035, 0.25),
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <SpotlightCard
                  onClick={() => setSelectedId(item.product.id)}
                  className="flex h-full cursor-pointer flex-col gap-3 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">
                          {item.product.category}
                        </Badge>
                        <span className="font-mono text-xs text-muted-foreground">
                          {item.product.specText}
                        </span>
                        {hasAlert && (
                          <Bell className="h-3.5 w-3.5 text-warning" />
                        )}
                      </div>
                      <h3 className="truncate text-sm font-semibold">
                        {item.product.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {item.product.brand}
                      </p>
                    </div>
                    {item.diffPct > 0 && (
                      <Badge variant="success" className="shrink-0 font-mono">
                        -{item.diffPct}%
                      </Badge>
                    )}
                  </div>

                  {/* Lowest Price Highlight */}
                  <div className="flex items-baseline justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs text-muted-foreground">最低</span>
                      <span className="font-mono text-xl font-bold text-success tabular-nums">
                        {item.lowestListing
                          ? formatHKD(item.lowestListing.currentPrice)
                          : "—"}
                      </span>
                      {item.unitPrice != null && (
                        <span className="font-mono text-xs text-muted-foreground">
                          (${item.unitPrice}/{item.product.unitLabel})
                        </span>
                      )}
                    </div>
                    <span className="truncate text-xs font-medium">
                      {item.lowestListing
                        ? STORES.find((s) => s.id === item.lowestListing?.store)
                            ?.shortName
                        : "—"}
                    </span>
                  </div>

                  {/* Store Comparison Bars */}
                  <div className="space-y-1.5">
                    {entries.map(({ store, listing }) => {
                      const isMin =
                        item.lowestListing?.store === store.id &&
                        listing!.inStock;
                      const pct = Math.max(
                        18,
                        Math.round((listing!.currentPrice / maxPrice) * 100)
                      );
                      return (
                        <div
                          key={store.id}
                          className="flex items-center gap-2 text-xs"
                        >
                          <span
                            className={`w-16 shrink-0 truncate ${
                              isMin
                                ? "font-semibold text-foreground"
                                : "text-muted-foreground"
                            }`}
                          >
                            {store.shortName}
                          </span>
                          <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isMin ? "magic-shimmer relative" : ""
                              }`}
                              style={{
                                width: `${pct}%`,
                                backgroundColor: isMin
                                  ? "var(--success)"
                                  : store.color,
                                opacity: listing!.inStock
                                  ? isMin
                                    ? 1
                                    : 0.72
                                  : 0.35,
                              }}
                            />
                          </div>
                          <span
                            className={`w-14 shrink-0 text-right font-mono tabular-nums ${
                              isMin
                                ? "font-bold text-success"
                                : listing!.inStock
                                ? "text-foreground"
                                : "text-muted-foreground line-through"
                            }`}
                          >
                            {formatHKD(listing!.currentPrice)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-border pt-2.5 text-xs">
                    <span className="text-muted-foreground">
                      最高差價{" "}
                      <strong className="font-mono text-foreground">
                        {formatHKD(item.diffAmt)}
                      </strong>
                    </span>
                    <span className="font-medium text-primary">
                      走勢與詳情 →
                    </span>
                  </div>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </section>
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-secondary text-muted-foreground">
                  <th className="px-4 py-3 font-medium">商品 / 規格</th>
                  {STORES.map((s) => (
                    <th key={s.id} className="px-3 py-3 text-right font-medium">
                      {s.shortName}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-medium">差價</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr
                    key={item.product.id}
                    onClick={() => setSelectedId(item.product.id)}
                    className="cursor-pointer transition-colors hover:bg-secondary/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">
                        {item.product.name}
                      </div>
                      <div className="text-muted-foreground">
                        {item.product.brand} · {item.product.specText}
                      </div>
                    </td>
                    {STORES.map((s) => {
                      const listing = item.listings[s.id];
                      if (!activeStores.includes(s.id)) {
                        return (
                          <td
                            key={s.id}
                            className="px-3 py-3 text-right text-muted-foreground opacity-40"
                          >
                            —
                          </td>
                        );
                      }
                      if (!listing) {
                        return (
                          <td
                            key={s.id}
                            className="px-3 py-3 text-right text-muted-foreground"
                          >
                            未上架
                          </td>
                        );
                      }
                      const isMin =
                        item.lowestListing?.store === s.id && listing.inStock;
                      return (
                        <td
                          key={s.id}
                          className={`px-3 py-3 text-right font-mono tabular-nums ${
                            isMin
                              ? "font-bold text-success"
                              : listing.inStock
                              ? ""
                              : "text-muted-foreground line-through"
                          }`}
                        >
                          {formatHKD(listing.currentPrice)}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <span className="font-semibold text-success">
                        慳 {formatHKD(item.diffAmt)}
                      </span>
                      <div className="text-muted-foreground">
                        -{item.diffPct}%
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Adapter Status Footer */}
      <footer className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold uppercase tracking-wide text-muted-foreground">
            5 大網店 Adapter 狀態
            {updatedDateHKT ? ` · 更新於 ${updatedDateHKT} HKT` : ""}
          </span>
          <span className="text-muted-foreground">
            Next.js · Tailwind v4 · shadcn/ui · Motion · Magic UI · Cult/UI
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {STORES.map((s) => {
            const status = adapterStatuses?.find((a) => a.store === s.id);
            const isLive = status?.mode === "live-api" && status.ok;
            return (
              <a
                key={s.id}
                href={s.baseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-2.5 transition hover:border-primary"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-medium">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="truncate">{s.name}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      className={isLive ? "font-medium text-success" : "text-muted-foreground"}
                    >
                      {isLive ? "live-api" : "待接入"}
                    </span>
                    <span className="truncate">· {s.domain}</span>
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary" />
              </a>
            );
          })}
        </div>
      </footer>

      <ProductModal
        item={selectedItem}
        savedAlertPrice={selectedItem ? alerts[selectedItem.product.id] : undefined}
        onClose={() => setSelectedId(null)}
        onSaveAlert={handleSaveAlert}
      />
    </div>
  );
}
