"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DateRangePicker } from "@/components/date-range-picker";
import Link from "next/link";
import { forceRefund } from "@/lib/actions/order-resolve";

interface Order {
  id: string;
  amount: number;
  status: string;
  payment_network: string | null;
  created_at: string;
  buyer: { username: string } | null;
  seller: { username: string } | null;
  order_proofs?: { id: string }[] | null;
}

const STATUS_COLORS: Record<string, string> = {
  awaiting_payment: "bg-yellow-500/20 text-yellow-600",
  paid_escrow: "bg-amber-500/20 text-amber-700",
  delivered: "bg-teal-500/20 text-teal-600",
  completed: "bg-green-500/20 text-green-600",
  disputed: "bg-orange-500/20 text-orange-600",
  cancelled: "bg-red-500/20 text-red-600",
};

export function OrdersTable({ orders }: { orders: Order[] }) {
  const [buyer, setBuyer] = useState("");
  const [seller, setSeller] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ buyer: "", seller: "", status: "", dateFrom: "", dateTo: "" });

  const filtered = orders.filter((o) => {
    const f = appliedFilters;
    if (f.buyer && !o.buyer?.username?.toLowerCase().includes(f.buyer.toLowerCase())) return false;
    if (f.seller && !o.seller?.username?.toLowerCase().includes(f.seller.toLowerCase())) return false;
    if (f.status && o.status !== f.status) return false;
    if (f.dateFrom && o.created_at < f.dateFrom) return false;
    if (f.dateTo && o.created_at > `${f.dateTo}T23:59:59`) return false;
    return true;
  });

  const inputClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 items-end">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Buyer</label>
          <input value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder="Buyer username..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Seller</label>
          <input value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="Seller username..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
            <option value="">ALL</option>
            {Object.keys(STATUS_COLORS).map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Date Range</label>
          <DateRangePicker from={dateFrom} to={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
        </div>
        <div className="flex gap-2 items-end">
          <Button variant="outline" className="h-9" onClick={() => { setBuyer(""); setSeller(""); setStatus(""); setDateFrom(""); setDateTo(""); setAppliedFilters({ buyer: "", seller: "", status: "", dateFrom: "", dateTo: "" }); }}>Reset</Button>
          <Button className="h-9" onClick={() => setAppliedFilters({ buyer, seller, status, dateFrom, dateTo })}>Search</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Buyer</TableHead>
            <TableHead>Seller</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created At</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((order) => (
            <TableRow key={order.id}>
              <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}</TableCell>
              <TableCell>{order.buyer?.username ?? "—"}</TableCell>
              <TableCell>{order.seller?.username ?? "—"}</TableCell>
              <TableCell>{order.amount} {order.payment_network ?? ""}</TableCell>
              <TableCell>
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[order.status] ?? "bg-muted"}`}>
                  {order.status.toUpperCase()}
                </span>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {new Date(order.created_at).toLocaleDateString()}
              </TableCell>
              <TableCell className="flex gap-1">
                <Link href={`/market-management/${order.id}`} className={`inline-flex items-center justify-center rounded-lg px-2 py-1 text-xs font-medium ${(order.order_proofs?.length ?? 0) > 0 && order.status === "disputed" ? "bg-yellow-400 text-yellow-900 hover:bg-yellow-500" : "border border-border hover:bg-muted"}`}>View</Link>
              </TableCell>
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground py-8">No orders found</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </>
  );
}
