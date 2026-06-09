import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AnalyticsCharts } from "./analytics-charts";
import { getTxUrl } from "@/lib/get-tx-url";
import { getErc20Balance, getTrc20Balance } from "@/lib/wallet-balance";

async function getData(days: number) {
  const supabase = await createClient();
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const [
    { data: orders },
    { data: newUsers },
    { data: listings },
    { data: topGames },
    { data: userBalances },
    { data: sellerBalances },
    { data: approvedDeposits },
    { data: platformRevenue },
    { data: balanceTransactions },
    { data: payoutsData },
  ] = await Promise.all([
    supabase.from("orders").select("id, amount, platform_fee_pct, status, created_at").gte("created_at", since),
    supabase.from("profiles").select("id, created_at").neq("role", "admin").gte("created_at", since),
    supabase.from("listings").select("seller_id").gte("created_at", since),
    supabase.from("games").select("id, name, listings(count)").order("name"),
    supabase.from("user_balances").select("balance"),
    supabase.from("seller_balances").select("pending_amount, available_amount"),
    supabase.from("deposit_requests").select("approved_amount, currency").eq("status", "approved"),
    supabase.from("platform_revenue").select("amount"),
    supabase.from("balance_transactions").select("amount").eq("type", "credit"),
    supabase.from("payouts").select("gas_fee, net_amount"),
  ]);

  // Overview numbers
  const allOrders = orders ?? [];
  const completed = allOrders.filter((o) => o.status === "completed");
  const cancelled = allOrders.filter((o) => o.status === "cancelled");
  const disputed = allOrders.filter((o) => o.status === "disputed");
  const totalRevenue = (userBalances ?? []).reduce(
    (sum, b) => sum + Number(b.balance),
    0
  );
  const newSellers = new Set((listings ?? []).map((l) => l.seller_id)).size;
  const ambCoin = (sellerBalances ?? []).reduce((sum, b) => sum + Number(b.pending_amount), 0);

  // New metrics
  const cumulativeTopupAMO = (approvedDeposits ?? []).reduce((sum, d) => sum + Number(d.approved_amount ?? 0), 0);
  const totalAMB = (balanceTransactions ?? []).reduce((sum, t) => sum + Number(t.amount ?? 0), 0);
  const balanceAMO = (userBalances ?? []).reduce((sum, b) => sum + Number(b.balance), 0);
  const balanceAMB = (sellerBalances ?? []).reduce((sum, b) => sum + Number(b.available_amount ?? 0) + Number(b.pending_amount ?? 0), 0);
  const commission = (platformRevenue ?? []).reduce((sum, r) => sum + Number(r.amount ?? 0), 0);
  const totalGasFee = (payoutsData ?? []).reduce((sum, p) => sum + Number(p.gas_fee ?? 0), 0);
  const totalWithdraw = (payoutsData ?? []).reduce((sum, p) => sum + Number(p.net_amount ?? 0), 0);

  // Time series
  const labels: string[] = [];
  const ordersPerDay: Record<string, number> = {};
  const revenuePerDay: Record<string, number> = {};
  const usersPerDay: Record<string, number> = {};

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().split("T")[0];
    labels.push(key.slice(5));
    ordersPerDay[key] = 0;
    revenuePerDay[key] = 0;
    usersPerDay[key] = 0;
  }

  allOrders.forEach((o) => {
    const key = o.created_at.split("T")[0];
    if (ordersPerDay[key] !== undefined) {
      ordersPerDay[key]++;
      if (o.status === "completed") {
        revenuePerDay[key] += Number(o.amount) * (Number(o.platform_fee_pct) / 100);
      }
    }
  });

  (newUsers ?? []).forEach((u) => {
    const key = u.created_at.split("T")[0];
    if (usersPerDay[key] !== undefined) usersPerDay[key]++;
  });

  // Top 10 games
  const topGamesList = (topGames ?? [])
    .map((g) => ({ name: g.name, count: g.listings?.[0]?.count ?? 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Top 10 sellers by completed orders
  const sellerCounts: Record<string, number> = {};
  const { data: completedOrders } = await supabase
    .from("orders")
    .select("seller_id, profiles!orders_seller_id_fkey(username)")
    .eq("status", "completed")
    .gte("created_at", since);

  (completedOrders ?? []).forEach((o) => {
    const name = (o.profiles as unknown as { username: string })?.username ?? o.seller_id.slice(0, 8);
    sellerCounts[name] = (sellerCounts[name] ?? 0) + 1;
  });

  const topSellers = Object.entries(sellerCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  return {
    overview: {
      totalOrders: allOrders.length,
      completed: completed.length,
      cancelled: cancelled.length,
      disputed: disputed.length,
      newUsers: (newUsers ?? []).length,
      cumulativeTopupAMO,
      balanceAMO,
      totalAMB,
      balanceAMB,
      commission,
      totalGasFee,
      totalWithdraw,
    },
    charts: {
      labels,
      orders: Object.values(ordersPerDay),
      revenue: Object.values(revenuePerDay),
      users: Object.values(usersPerDay),
    },
    topGames: topGamesList,
    topSellers,
  };
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const { days: daysStr } = await searchParams;
  const days = parseInt(daysStr ?? "30");

  const { overview, charts, topGames, topSellers } = await getData(days);

  const supabase = await createClient();
  const { data: settings } = await supabase.from("platform_settings").select("key, value");
  const settingsMap: Record<string, string> = {};
  (settings ?? []).forEach((s) => { settingsMap[s.key] = s.value; });

  const wallets = [
    { label: "Wallet ERC20", address: settingsMap["escrow_wallet_erc20_testnet"], network: "ERC20" as const },
    { label: "Wallet TRC20", address: settingsMap["escrow_wallet_trc20_testnet"], network: "TRC20" as const },
  ].filter((w) => w.address);

  // Fetch on-chain USDT balances
  const walletBalances = await Promise.all(
    wallets.map(async (w) => {
      const balance = w.network === "ERC20"
        ? await getErc20Balance(w.address)
        : await getTrc20Balance(w.address);
      return { ...w, balance };
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Analytics</h1>
        <div className="flex gap-1">
          {[7, 30, 90].map((d) => (
            <a
              key={d}
              href={`/analytics?days=${d}`}
              className={`px-3 py-1 rounded text-sm ${days === d ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent"}`}
            >
              {d}d
            </a>
          ))}
        </div>
      </div>

      {/* Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total AMO Coin</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{overview.cumulativeTopupAMO.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-muted-foreground">AMO</span></p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Balance AMO Coin</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{overview.balanceAMO.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-muted-foreground">AMO</span></p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Orders</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{overview.totalOrders}</p>
            <p className="text-xs text-muted-foreground">{overview.completed} completed · {overview.cancelled} cancelled · {overview.disputed} disputed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total AMB Coin</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{overview.totalAMB.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-muted-foreground">AMB</span></p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Balance AMB Coin</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{overview.balanceAMB.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-muted-foreground">AMB</span></p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Commission Platform</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{overview.commission.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-muted-foreground">USDT</span></p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Fee (Gas Used)</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{overview.totalGasFee.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 })} <span className="text-sm font-normal text-muted-foreground">USDT</span></p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Withdraw</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{overview.totalWithdraw.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-muted-foreground">USDT</span></p></CardContent>
        </Card>
      </div>

      {/* Platform Wallets */}
      <Card>
        <CardHeader><CardTitle className="text-base">Platform Wallet Balances (USDT)</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {walletBalances.map((w) => (
              <div key={w.label} className="p-3 rounded border space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{w.label}</p>
                  <a href={getTxUrl(w.address, w.network)} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary" title={w.address}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>
                  </a>
                </div>
                <p className="text-2xl font-bold">{w.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-muted-foreground">USDT</span></p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <AnalyticsCharts data={charts} />

      {/* Top Tables */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Top 10 Games by Listings</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Game</TableHead>
                  <TableHead>Listings</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topGames.map((g, i) => (
                  <TableRow key={g.name}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell>{g.name}</TableCell>
                    <TableCell>{g.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Top 10 Sellers by Orders</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Seller</TableHead>
                  <TableHead>Orders</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topSellers.map((s, i) => (
                  <TableRow key={s.name}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell>{s.name}</TableCell>
                    <TableCell>{s.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
