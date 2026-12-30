import { PriceDashboard } from "@/components/dashboard/price-dashboard";
import { searchComparisons } from "@/lib/adapters/registry";

export default async function HomePage() {
  const initialItems = await searchComparisons({ sort: "savingsPct" });
  return <PriceDashboard initialItems={initialItems} />;
}
