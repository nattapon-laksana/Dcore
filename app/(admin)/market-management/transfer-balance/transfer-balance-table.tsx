"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip, TooltipContent, TooltipTrigger,
} from "@/components/ui/tooltip";
import { approveTransferBalance } from "@/lib/actions/transfer-balance";

interface Transaction {
  id: string;
  seller_id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  note: string | null;
  hold_released: boolean | null;
  created_at: string;
  seller: { username: string } | null;
  order: { id: string; status: string } | null;
}

export function TransferBalanceTable({ transactions }: { transactions: Transaction[] }) {
  const [seller, setSeller] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ seller: "", status: "" });
  const [approveTarget, setApproveTarget] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const filtered = transactions.filter((tx) => {
    const f = appliedFilters;
    if (f.seller && !(tx.seller as unknown as { username: string })?.username?.toLowerCase().includes(f.seller.toLowerCase())) return false;
    if (f.status === "approved" && !tx.hold_released) return false;
    if (f.status === "pending" && tx.hold_released) return false;
    return true;
  });

  function showToast(message: string, type: "success" | "error") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleApprove() {
    if (!approveTarget) return;
    setLoading(true);
    const res = await approveTransferBalance(approveTarget.id);
    setApproveTarget(null);
    setLoading(false);
    if (res.error) showToast(res.error, "error");
    else showToast("Transfer approved. Balance moved to Available.", "success");
  }

  const inputClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Seller</label>
          <input value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="Seller username..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputClass}>
            <option value="">ALL</option>
            <option value="pending">PENDING</option>
            <option value="approved">APPROVED</option>
          </select>
        </div>
        <div className="flex gap-2 items-end">
          <Button variant="outline" className="h-9" onClick={() => { setSeller(""); setStatusFilter(""); setAppliedFilters({ seller: "", status: "" }); }}>Reset</Button>
          <Button className="h-9" onClick={() => setAppliedFilters({ seller, status: statusFilter })}>Search</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Seller</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>
              <span className="flex items-center gap-1">
                Coin
                <Tooltip>
                  <TooltipTrigger>
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="cursor-help"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
                  </TooltipTrigger>
                  <TooltipContent>AMB Coin is used for withdrawing into USDT.</TooltipContent>
                </Tooltip>
              </span>
            </TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>
              <span className="flex items-center gap-1">
                Action
                <Tooltip>
                  <TooltipTrigger>
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="cursor-help"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
                  </TooltipTrigger>
                  <TooltipContent>This will move AMB coin from Pending to Available balance.</TooltipContent>
                </Tooltip>
              </span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((tx) => (
            <TableRow key={tx.id}>
              <TableCell className="font-mono text-xs">{tx.order_id?.slice(0, 8) ?? "—"}</TableCell>
              <TableCell className="font-medium">{(tx.seller as unknown as { username: string })?.username ?? "—"}</TableCell>
              <TableCell>{tx.amount}</TableCell>
              <TableCell>{tx.currency === "USDT" ? "AMB" : tx.currency}</TableCell>
              <TableCell className="text-xs text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()}</TableCell>
              <TableCell>
                {tx.hold_released ? (
                  <span className="text-xs px-2 py-0.5 rounded font-medium bg-green-500/20 text-green-600">APPROVED</span>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded font-medium bg-yellow-500/20 text-yellow-600">PENDING</span>
                )}
              </TableCell>
              <TableCell>
                {!tx.hold_released && (
                  <Button size="sm" onClick={() => setApproveTarget(tx)}>Approve</Button>
                )}
              </TableCell>
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground py-8">No completed order transactions</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Approve Modal */}
      <Dialog open={!!approveTarget} onOpenChange={(open) => { if (!open) setApproveTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approve Transfer</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="text-sm space-y-1">
              <p><span className="text-muted-foreground">Seller:</span> {(approveTarget?.seller as unknown as { username: string })?.username}</p>
              <p><span className="text-muted-foreground">Amount:</span> {approveTarget?.amount} AMB</p>
              <p><span className="text-muted-foreground">Order:</span> <span className="font-mono">{approveTarget?.order_id?.slice(0, 8)}</span></p>
            </div>
            <p className="text-sm text-muted-foreground">This will move {approveTarget?.amount} AMB from Pending to Available balance.</p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setApproveTarget(null)}>Cancel</Button>
              <Button onClick={handleApprove} disabled={loading}>{loading ? "..." : "Approve"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${toast.type === "success" ? "bg-green-600 text-white" : "bg-rose-500 text-white"}`}>
          {toast.message}
        </div>
      )}
    </>
  );
}
