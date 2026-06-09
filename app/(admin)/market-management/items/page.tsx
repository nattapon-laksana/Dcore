import { createClient } from "@/lib/supabase/server";
import { ItemsTable } from "./items-table";

export default async function MarketplaceItemsPage() {
  const supabase = await createClient();

  const { data: listings } = await supabase
    .from("listings")
    .select("*, seller:profiles!listings_seller_id_fkey(username), game:games!listings_game_id_fkey(name)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Marketplace Items</h1>
      <ItemsTable listings={listings ?? []} />
    </div>
  );
}
