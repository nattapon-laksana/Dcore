import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UserActions } from "./user-actions";
import { UserOrders } from "./user-orders";
import { UserBalances } from "./user-balances";

const KYC_COLORS: Record<string, string> = {
  none: "bg-muted text-muted-foreground",
  pending: "bg-yellow-500/20 text-yellow-600",
  approved: "bg-green-500/20 text-green-600",
  rejected: "bg-red-500/20 text-red-600",
};

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: user } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .single();

  if (!user) notFound();

  const [ordersRes, userBalRes, sellerBalRes] = await Promise.all([
    supabase.from("orders").select("id, amount, status, payment_network, created_at").or(`buyer_id.eq.${id},seller_id.eq.${id}`).order("created_at", { ascending: false }).limit(20),
    supabase.from("user_balances").select("*").eq("user_id", id),
    supabase.from("seller_balances").select("*").eq("seller_id", id),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">User Detail</h1>

      <UserActions userId={user.id} isBanned={user.is_banned ?? false} riskFlag={user.risk_flag ?? 0} />

      <Card>
        <CardHeader><CardTitle className="text-base">Profile</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div><span className="text-sm text-muted-foreground">Username:</span> {user.username ?? "—"}</div>
          <div><span className="text-sm text-muted-foreground">Email:</span> {user.email ?? "—"}</div>
          <div><span className="text-sm text-muted-foreground">Role:</span> {user.role}</div>
          <div>
            <span className="text-sm text-muted-foreground">KYC Status:</span>{" "}
            <span className={`text-xs px-2 py-0.5 rounded font-medium ${KYC_COLORS[user.kyc_status] ?? "bg-muted"}`}>
              {user.kyc_status.toUpperCase()}
            </span>
          </div>
          <div><span className="text-sm text-muted-foreground">Wallet:</span> {user.wallet_address ?? "—"} ({user.wallet_network ?? "—"})</div>
          <div><span className="text-sm text-muted-foreground">Risk Flag:</span> {user.risk_flag ? "⚠ Yes" : "No"}</div>
          <div><span className="text-sm text-muted-foreground">Banned:</span> {user.is_banned ? "Yes" : "No"}</div>
          <div><span className="text-sm text-muted-foreground">Created:</span> {new Date(user.created_at).toLocaleString()}</div>
        </CardContent>
      </Card>

      <UserBalances
        userId={user.id}
        role={user.role}
        userBalances={userBalRes.data ?? []}
        sellerBalances={sellerBalRes.data ?? []}
      />

      <UserOrders orders={ordersRes.data ?? []} />
    </div>
  );
}
