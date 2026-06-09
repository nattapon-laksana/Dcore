import { createClient } from "@/lib/supabase/server";
import { OrdersTable } from "./orders-table";

export default async function OrderManagementPage() {
  const supabase = await createClient();

  const { data: orders } = await supabase
    .from("orders")
    .select("*, buyer:profiles!orders_buyer_id_fkey(username), seller:profiles!orders_seller_id_fkey(username), order_proofs(id)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Order List</h1>
      <OrdersTable orders={orders ?? []} />
    </div>
  );
}
