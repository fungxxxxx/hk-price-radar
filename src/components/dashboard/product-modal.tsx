"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, ExternalLink, X } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { STORES } from "@/lib/stores";
import type { ProductComparison } from "@/lib/types";
import { formatHKD } from "@/lib/utils";

interface ProductModalProps {
  item: ProductComparison | null;
  savedAlertPrice?: number;
  onClose: () => void;
  onSaveAlert: (productId: string, targetPrice: number) => Promise<void>;
}

export function ProductModal({
  item,
  savedAlertPrice,
  onClose,
  onSaveAlert,
}: ProductModalProps) {
  const defaultTarget = useMemo(() => {
    if (!item?.lowestListing) return 20;
    return Math.max(1, Number((item.lowestListing.currentPrice - 2).toFixed(1)));
  }, [item]);

  const [targetPrice, setTargetPrice] = useState(defaultTarget);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTargetPrice(savedAlertPrice ?? defaultTarget);
  }, [savedAlertPrice, defaultTarget, item?.product.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [item, onClose]);

  const chartData = useMemo(() => {
    if (!item) return [];
    return item.history.map((pt) => ({
      date: pt.date,
      ...pt.prices,
    }));
  }, [item]);

  const activeChartStores = useMemo(() => {
    if (!item) return [];
    return STORES.filter((s) =>
      item.history.some((pt) => pt.prices[s.id] != null)
    );
  }, [item]);

  const handleSave = async () => {
    if (!item) return;
    setSaving(true);
    try {
      await onSaveAlert(item.product.id, targetPrice);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6"
        >
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-border bg-card/95 p-4 backdrop-blur sm:p-5">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{item.product.category}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.product.specText}
                  </span>
                  {item.product.barcodeEan && (
                    <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
                      EAN: {item.product.barcodeEan}
                    </span>
                  )}
                </div>
                <h2 className="text-base font-bold leading-snug sm:text-lg">
                  {item.product.name}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {item.product.brand}
                </p>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={onClose}
                aria-label="關閉詳情"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-5 p-4 sm:p-5">
              {/* Summary metrics */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-background p-3">
                  <div className="text-xs text-muted-foreground">全網最低價</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-success">
                    {item.lowestListing
                      ? formatHKD(item.lowestListing.currentPrice)
                      : "—"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {item.lowestListing
                      ? STORES.find((s) => s.id === item.lowestListing?.store)
                          ?.name
                      : "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-background p-3">
                  <div className="text-xs text-muted-foreground">單位價錢</div>
                  <div className="mt-0.5 font-mono text-xl font-bold">
                    {item.unitPrice != null ? `$${item.unitPrice}` : "—"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    每 {item.product.unitLabel}
                  </div>
                </div>
                <div className="col-span-2 rounded-xl border border-border bg-background p-3 sm:col-span-1">
                  <div className="text-xs text-muted-foreground">最高差價</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-primary">
                    慳 {formatHKD(item.diffAmt)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    比最貴平 {item.diffPct}%
                  </div>
                </div>
              </div>

              {/* 30-day Recharts Price History */}
              <div className="space-y-3 rounded-xl border border-border bg-background p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold">
                    過去 30 日價格走勢 (HK$)
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {activeChartStores.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        {s.shortName}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                        axisLine={{ stroke: "var(--border)" }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tickFormatter={(v) => `$${v}`}
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          borderRadius: "0.75rem",
                          fontSize: "12px",
                          color: "var(--foreground)",
                        }}
                        formatter={(value) =>
                          typeof value === "number" ? formatHKD(value) : String(value ?? "")
                        }
                      />
                      {activeChartStores.map((s) => (
                        <Line
                          key={s.id}
                          type="monotone"
                          dataKey={s.id}
                          name={s.shortName}
                          stroke={s.color}
                          strokeWidth={2.2}
                          dot={{ r: 3 }}
                          activeDot={{ r: 5 }}
                          connectNulls
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 5-Store Breakdown */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-muted-foreground">
                  5 大商戶報價對比
                </h3>
                <div className="space-y-2">
                  {STORES.map((store) => {
                    const listing = item.listings[store.id];
                    if (!listing) {
                      return (
                        <div
                          key={store.id}
                          className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-xs opacity-60"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: store.color }}
                            />
                            <span>{store.name}</span>
                          </div>
                          <span className="text-muted-foreground">
                            未有上架資料
                          </span>
                        </div>
                      );
                    }
                    const isLowest =
                      item.lowestListing?.store === store.id && listing.inStock;
                    return (
                      <div
                        key={store.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2.5 ${
                          isLowest ? "border-success/70" : "border-border"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: store.color }}
                          />
                          <span className="text-xs font-medium">
                            {store.name}
                          </span>
                          {isLowest && <Badge variant="success">最低價</Badge>}
                          {listing.promoTag && (
                            <Badge variant="secondary">
                              {listing.promoTag}
                            </Badge>
                          )}
                          {!listing.inStock && (
                            <Badge variant="warning">暫時缺貨</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono text-sm font-bold tabular-nums ${
                              isLowest
                                ? "text-success"
                                : listing.inStock
                                ? "text-foreground"
                                : "text-muted-foreground line-through"
                            }`}
                          >
                            {formatHKD(listing.currentPrice)}
                          </span>
                          <a
                            href={listing.productUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-primary transition hover:border-primary"
                          >
                            原網
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Price Alert Form (calls POST /api/alerts) */}
              <div className="space-y-2.5 rounded-xl border border-border bg-background p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Bell className="h-3.5 w-3.5 text-warning" />
                    到價提醒設定 (POST /api/alerts)
                  </div>
                  <Badge variant={savedAlertPrice != null ? "warning" : "outline"}>
                    {savedAlertPrice != null
                      ? `已設定 ${formatHKD(savedAlertPrice)}`
                      : "未設定"}
                  </Badge>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="flex flex-1 items-center gap-2 text-xs text-muted-foreground">
                    <span className="shrink-0">目標價</span>
                    <input
                      type="range"
                      min={Math.max(
                        1,
                        Math.floor((item.lowestListing?.currentPrice ?? 10) * 0.65)
                      )}
                      max={Math.ceil(
                        (item.highestListing?.currentPrice ?? 100) * 1.1
                      )}
                      step={0.5}
                      value={targetPrice}
                      onChange={(e) => setTargetPrice(parseFloat(e.target.value))}
                      className="flex-1 accent-primary"
                    />
                    <span className="w-16 text-right font-mono font-semibold text-foreground tabular-nums">
                      {formatHKD(targetPrice)}
                    </span>
                  </label>
                  <Button onClick={handleSave} disabled={saving}>
                    {saving ? "儲存中..." : "儲存提醒"}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
