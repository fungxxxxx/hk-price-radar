# HK 格價雷達 (HK Price Radar)

一站式比較 5 大香港網店價格嘅 **Next.js (App Router) + Tailwind CSS v4 + shadcn/ui + Motion + Magic UI / Cult/UI** 專案，內置乾淨嘅 **Adapter 架構**、**PostgreSQL / Prisma 資料庫 Schema** 及 **示範／快取數據**。

## 覆蓋商戶

- 惠康 Wellcome (`wellcome.com.hk`)
- 百佳 PNS (`pns.hk`)
- 萬寧 Mannings (`mannings.com.hk`)
- 屈臣氏 Watsons (`watsons.com.hk`)
- CU eShop (`eshop.cuapp.com`)

> **註**：目前所有 adapter 預設運行於 `demo-cache` 模式（示範數據），尚未直接向 5 間網店發送即時爬取請求。

## 專案結構

```text
hk-price-radar/
├── db/schema.sql                     # PostgreSQL DDL: products, store_listings, price_history, alerts
├── prisma/schema.prisma              # Prisma ORM schema
├── components.json                   # shadcn/ui config
└── src/
    ├── app/
    │   ├── api/search/route.ts       # GET /api/search?q=&category=&stores=&sort=
    │   ├── api/products/[id]/route.ts# GET /api/products/:id
    │   ├── api/alerts/route.ts       # GET/POST /api/alerts
    │   └── page.tsx                  # Server Component 載入初始格價數據
    ├── components/
    │   ├── ui/                       # shadcn/ui 基礎元件 (Button, Badge, Card, Input)
    │   ├── magicui/                  # NumberTicker, BorderBeamCard
    │   ├── cult/                     # SpotlightCard
    │   └── dashboard/                # PriceDashboard + ProductModal (Recharts 30日走勢圖)
    └── lib/
        ├── types.ts                  # 核心領域型別
        ├── stores.ts                 # 5 間網店設定
        ├── data/demo-catalog.ts      # 示範／快取資料集
        └── adapters/
            ├── types.ts              # StoreAdapter 統一介面 + RawOfferSchema (Zod)
            ├── base-adapter.ts       # 預設 demo-cache fallback 基底類別
            ├── wellcome.ts           # Wellcome adapter
            ├── pns.ts                # PNS adapter
            ├── mannings.ts           # Mannings adapter
            ├── watsons.ts            # Watsons adapter
            ├── cuapp.ts              # CU eShop adapter
            └── registry.ts           # 並行聚合與單店故障隔離 (Promise.allSettled)
```

## 啟動方式

```bash
npm install
npm run dev
```

開啟 `http://localhost:3000`。

## 接入真實數據／資料庫

1. **資料庫**：將 `db/schema.sql` 套用到 PostgreSQL（或設定 `DATABASE_URL` 後使用 `prisma/schema.prisma`）。
2. **網店 Adapter**：在 `src/lib/adapters/<store>.ts` 內覆寫 `fetchLiveSearch()` 與 `fetchLiveBySku()`，回傳符合 `RawOfferSchema` 的資料即可，無須改動前端與 API 路由。
3. **提醒持久化**：將 `src/app/api/alerts/route.ts` 的 `memoryAlerts` 替換為 PostgreSQL `alerts` 表讀寫。
