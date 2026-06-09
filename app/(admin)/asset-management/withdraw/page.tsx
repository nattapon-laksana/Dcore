import { createClient } from "@/lib/supabase/server";
import { WithdrawTable } from "./withdraw-table";

export default async function WithdrawPage() {
  const supabase = await createClient();

  const { data: requests } = await supabase
    .from("payout_requests")
    .select("*, seller:profiles!payout_requests_seller_id_fkey(username, wallet_address, wallet_network), payout:payouts!payout_requests_payout_id_fkey(tx_hash)")
    .order("created_at", { ascending: false });

  // Flatten tx_hash from payout join
  const mapped = (requests ?? []).map((r) => ({
    ...r,
    tx_hash: (r.payout as unknown as { tx_hash: string } | null)?.tx_hash ?? null,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Withdraw Management</h1>
      <WithdrawTable requests={mapped} />
    </div>
  );
}
