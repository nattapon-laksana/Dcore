"use client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { DateRangePicker } from "@/components/date-range-picker";
import { getTxHashUrl } from "@/lib/get-tx-url";
import { approvePayout, rejectPayout, estimatePayoutFee } from "@/lib/actions/payout-approve";

interface PayoutRequest {
  id: string;
  seller_id: string;
  amount: number;
  currency: string;
  wallet_address: string;
  status: string;
  note: string | null;
  tx_hash?: string | null;
  created_at: string;
  seller: { username: string; wallet_address: string | null; wallet_network: string | null } | null;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-600",
  approved: "bg-green-500/20 text-green-600",
  rejected: "bg-red-500/20 text-red-600",
};

export function WithdrawTable({ requests }: { requests: PayoutRequest[] }) {
  const [seller, setSeller] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [networkFilter, setNetworkFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ seller: "", status: "", network: "", dateFrom: "", dateTo: "" });
  const [approveTarget, setApproveTarget] = useState<PayoutRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PayoutRequest | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [estimatedFee, setEstimatedFee] = useState<number | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    if (approveTarget) {
      setEstimatedFee(null);
      setEstimating(true);
      estimatePayoutFee(approveTarget.id).then((res) => {
        if ("estimatedFeeUsdt" in res) setEstimatedFee(res.estimatedFeeUsdt ?? null);
        setEstimating(false);
      });
    }
  }, [approveTarget]);

  function showToast(message: string, type: "success" | "error") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  }

  const filtered = requests.filter((r) => {
    const f = appliedFilters;
    if (f.seller && !(r.seller as unknown as { username: string })?.username?.toLowerCase().includes(f.seller.toLowerCase())) return false;
    if (f.status && r.status !== f.status) return false;
    if (f.network && (r.wallet_address.startsWith("0x") ? "ERC20" : "TRC20") !== f.network) return false;
    if (f.dateFrom && r.created_at < f.dateFrom) return false;
    if (f.dateTo && r.created_at > `${f.dateTo}T23:59:59`) return false;
    return true;
  });

  async function handleApprove() {
    if (!approveTarget) return;
    setLoading(true);
    const res = await approvePayout(approveTarget.id);
    setApproveTarget(null);
    setLoading(false);
    if (res.error) showToast(res.error, "error");
    else showToast(`Transfer success! Sent: ${res.netAmount} USDT (Gas: ${res.gasFee} USDT) TX: ${res.txHash}`, "success");
  }

  async function handleReject() {
    if (!rejectTarget || !reason.trim()) return;
    setLoading(true);
    const res = await rejectPayout(rejectTarget.id, reason.trim());
    if (res.error) alert(res.error);
    else { setRejectTarget(null); setReason(""); }
    setLoading(false);
  }

  const inputClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 items-end">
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
            <option value="rejected">REJECTED</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Network</label>
          <select value={networkFilter} onChange={(e) => setNetworkFilter(e.target.value)} className={inputClass}>
            <option value="">ALL</option>
            <option value="TRC20">TRC20</option>
            <option value="ERC20">ERC20</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Date Range</label>
          <DateRangePicker from={dateFrom} to={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
        </div>
        <div className="flex gap-2 items-end">
          <Button variant="outline" className="h-9" onClick={() => { setSeller(""); setStatusFilter(""); setNetworkFilter(""); setDateFrom(""); setDateTo(""); setAppliedFilters({ seller: "", status: "", network: "", dateFrom: "", dateTo: "" }); }}>Reset</Button>
          <Button className="h-9" onClick={() => setAppliedFilters({ seller, status: statusFilter, network: networkFilter, dateFrom, dateTo })}>Search</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Request ID</TableHead>
            <TableHead>Seller</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Currency</TableHead>
            <TableHead>Wallet</TableHead>
            <TableHead>Network</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>TX Hash</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-mono text-xs">{r.id.slice(0, 8)}</TableCell>
              <TableCell className="font-medium">{(r.seller as unknown as { username: string })?.username ?? "—"}</TableCell>
              <TableCell>{r.amount}</TableCell>
              <TableCell>{r.currency}</TableCell>
              <TableCell className="text-xs text-muted-foreground max-w-[120px] truncate">{r.wallet_address}</TableCell>
              <TableCell className="text-xs">{r.wallet_address.startsWith("0x") ? "ERC20" : "TRC20"}</TableCell>
              <TableCell>
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[r.status] ?? "bg-muted"}`}>{r.status.toUpperCase()}</span>
              </TableCell>
              <TableCell className="text-xs font-mono max-w-[100px] truncate">
                {r.status === "approved" && r.tx_hash ? (
                  <a href={getTxHashUrl(r.tx_hash, ((r.seller as unknown as { wallet_network: string })?.wallet_network as "TRC20" | "ERC20") ?? "TRC20")} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{r.tx_hash.slice(0, 12)}...</a>
                ) : "—"}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</TableCell>
              <TableCell className="flex gap-1">
                {r.status === "pending" && (
                  <>
                    <Button size="sm" onClick={() => setApproveTarget(r)}>Approve</Button>
                    <Button size="sm" variant="destructive" onClick={() => { setRejectTarget(r); setReason(""); }}>Reject</Button>
                  </>
                )}
              </TableCell>
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={10} className="text-center text-muted-foreground py-8">No payout requests</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <Dialog open={!!approveTarget} onOpenChange={(open) => { if (!open) setApproveTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approve & Transfer</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="text-sm space-y-1">
              <p><span className="text-muted-foreground">Seller:</span> {(approveTarget?.seller as unknown as { username: string })?.username}</p>
              <p><span className="text-muted-foreground">Amount:</span> {approveTarget?.amount} {approveTarget?.currency}</p>
              <p><span className="text-muted-foreground">Wallet:</span> <span className="font-mono text-xs">{approveTarget?.wallet_address}</span></p>
            </div>
            <p className="text-sm text-muted-foreground">This will transfer {approveTarget?.amount} {approveTarget?.currency} minus gas fee to the seller's wallet.</p>
            <div className="text-sm p-2 rounded bg-muted space-y-1">
              <div><span className="text-muted-foreground">Estimated Gas Fee: </span>
                {estimating ? <span>Calculating...</span> : (
                  <span className="font-medium">{estimatedFee !== null ? `~${estimatedFee.toFixed(4)} USDT` : "Unable to estimate"}</span>
                )}
              </div>
              {estimatedFee !== null && !estimating && (
                <div><span className="text-muted-foreground">Net Transfer: </span>
                  <span className="font-medium">{((approveTarget?.amount ?? 0) - estimatedFee).toFixed(4)} USDT</span>
                </div>
              )}
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setApproveTarget(null)}>Cancel</Button>
              <Button onClick={handleApprove} disabled={loading}>{loading ? "Transferring..." : "Confirm & Transfer"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectTarget} onOpenChange={(open) => { if (!open) setRejectTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Payout</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Rejection Reason</label>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter reason..." />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject} disabled={loading || !reason.trim()}>{loading ? "..." : "Reject"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium max-w-md break-all ${toast.type === "success" ? "bg-green-600 text-white" : "bg-rose-500 text-white"}`}>
          {toast.message}
        </div>
      )}
    </>
  );
}
