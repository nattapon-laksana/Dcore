import { createClient } from "@/lib/supabase/server";
import { TransferBalanceTable } from "./transfer-balance-table";

export default async function TransferBalancePage() {
  const supabase = await createClient();

  // Get balance_transactions where linked order is completed
  const { data: transactions } = await supabase
    .from("balance_transactions")
    .select("*, seller:profiles!balance_transactions_seller_id_fkey(username), order:orders!balance_transactions_order_id_fkey(id, status)")
    .eq("type", "credit")
    .order("created_at", { ascending: false });

  // Filter to only completed orders + fallback if FK join fails
  const filtered = (transactions ?? []).filter((tx) => {
    const order = tx.order as unknown as { status: string } | null;
    return order?.status === "completed";
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Transfer Balance</h1>
      <TransferBalanceTable transactions={filtered} />
    </div>
  );
}
