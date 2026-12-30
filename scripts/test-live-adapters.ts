import { CuappAdapter } from "../src/lib/adapters/cuapp";

async function main() {
  const keyword = process.argv[2] ?? "維他";
  const adapter = new CuappAdapter();

  console.log("=== HK Price Radar · Live Adapter Test ===");
  console.log(`[CU eShop] Searching live for "${keyword}"...`);

  const offers = await adapter.searchLive(keyword, 5);
  console.log(`[CU eShop] Returned ${offers.length} Zod-validated offers:`);
  for (const o of offers) {
    console.log(
      `  - [${o.externalSku}] ${o.titleRaw} | HK$${o.currentPrice} | inStock=${o.inStock}` +
        (o.barcodeEan ? ` | EAN=${o.barcodeEan}` : "")
    );
  }

  const targetSku = offers.find((o) => o.barcodeEan)?.externalSku ?? offers[0]?.externalSku;
  if (targetSku) {
    console.log(`\n[CU eShop] Fetching live product JSON-LD for SKU ${targetSku}...`);
    const single = await adapter.fetchBySkuLive(targetSku);
    console.log("  Result:", single);
  }
}

main().catch((err) => {
  console.error("Live adapter test failed:", err);
  process.exit(1);
});
