import { createClient } from "@/lib/supabase/server";
import { TopupTable } from "./topup-table";

export default async function TopupPage() {
  const supabase = await createClient();

  const { data: deposits } = await supabase
    .from("deposit_requests")
    .select("*, user:profiles!deposit_requests_user_id_fkey(username, email)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Top-up Management</h1>
      <TopupTable deposits={deposits ?? []} />
    </div>
  );
}
