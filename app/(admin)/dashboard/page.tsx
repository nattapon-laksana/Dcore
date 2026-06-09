import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Users, FileCheck, ShoppingCart, AlertTriangle, Coins, Wallet, Receipt } from "lucide-react";
import { DashboardCharts } from "@/components/dashboard-charts";

async function getStats() {
  const supabase = await createClient();

  const [
    { count: totalUsers },
    { count: kycPending },
    { count: totalOrders },
    { count: openDisputes },
    { data: userBalances },
    { data: sellerBalances },
    { data: platformRevenue },
    { data: payoutsGas },
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }).neq("role", "admin"),
    supabase.from("kyc_submissions").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase.from("disputes").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("user_balances").select("balance"),
    supabase.from("seller_balances").select("pending_amount, available_amount"),
    supabase.from("platform_revenue").select("amount"),
    supabase.from("payouts").select("gas_fee"),
  ]);

  const balanceAMO = (userBalances ?? []).reduce((sum, b) => sum + Number(b.balance), 0);
  const balanceAMB = (sellerBalances ?? []).reduce((sum, b) => sum + Number(b.available_amount ?? 0) + Number(b.pending_amount ?? 0), 0);
  const commission = (platformRevenue ?? []).reduce((sum, r) => sum + Number(r.amount ?? 0), 0);
  const totalGasFee = (payoutsGas ?? []).reduce((sum, p) => sum + Number(p.gas_fee ?? 0), 0);

  return {
    cards: [
      { title: "Balance AMO Coin", value: balanceAMO.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), unit: "AMO", icon: Coins },
      { title: "Balance AMB Coin", value: balanceAMB.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), unit: "AMB", icon: Wallet },
      { title: "Total Orders", value: totalOrders ?? 0, unit: "", icon: ShoppingCart },
      { title: "Commission Platform", value: commission.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), unit: "USDT", icon: Receipt },
      { title: "Fee (Gas Used)", value: totalGasFee.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 }), unit: "USDT", icon: Receipt },
      { title: "Total Users", value: totalUsers ?? 0, unit: "", icon: Users },
    ],
  };
}

async function getChartData() {
  const supabase = await createClient();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: orders } = await supabase
    .from("orders")
    .select("created_at, amount, platform_fee_pct, status")
    .gte("created_at", thirtyDaysAgo);

  const labels: string[] = [];
  const ordersPerDay: Record<string, number> = {};
  const revenuePerDay: Record<string, number> = {};

  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().split("T")[0];
    labels.push(key.slice(5));
    ordersPerDay[key] = 0;
    revenuePerDay[key] = 0;
  }

  (orders ?? []).forEach((o) => {
    const key = o.created_at.split("T")[0];
    if (ordersPerDay[key] !== undefined) {
      ordersPerDay[key]++;
      if (o.status === "completed") {
        revenuePerDay[key] += Number(o.amount) * (Number(o.platform_fee_pct) / 100);
      }
    }
  });

  return {
    labels,
    orders: Object.values(ordersPerDay),
    revenue: Object.values(revenuePerDay),
  };
}

export default async function DashboardPage() {
  const [{ cards }, chartData] = await Promise.all([getStats(), getChartData()]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 grid-cols-3">
        {cards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{stat.value} {stat.unit && <span className="text-sm font-normal text-muted-foreground">{stat.unit}</span>}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <DashboardCharts data={chartData} />
    </div>
  );
}
