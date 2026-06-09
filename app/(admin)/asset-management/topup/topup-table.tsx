"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { DateRangePicker } from "@/components/date-range-picker";
import { getTxUrl, getTxHashUrl } from "@/lib/get-tx-url";
import { approveTopup, rejectTopup } from "@/lib/actions/topup-review";

interface Deposit {
  id: string;
  user_id: string;
  tx_hash: string;
  sender_address: string | null;
  network: string;
  claimed_amount: number;
  currency: string;
  status: string;
  created_at: string;
  user: { username: string; email: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-600",
  approved: "bg-green-500/20 text-green-600",
  rejected: "bg-red-500/20 text-red-600",
  ops_review: "bg-purple-500/20 text-purple-600",
};

export function TopupTable({ deposits }: { deposits: Deposit[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [networkFilter, setNetworkFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ search: "", status: "", network: "", dateFrom: "", dateTo: "" });
  const [approveTarget, setApproveTarget] = useState<Deposit | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Deposit | null>(null);
  const [approvedAmount, setApprovedAmount] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const filtered = deposits.filter((d) => {
    const f = appliedFilters;
    if (f.search) {
      const s = f.search.toLowerCase();
      const user = d.user as unknown as { username: string; email: string } | null;
      if (!user?.username?.toLowerCase().includes(s) && !user?.email?.toLowerCase().includes(s)) return false;
    }
    if (f.status && d.status !== f.status) return false;
    if (f.network && d.network !== f.network) return false;
    if (f.dateFrom && d.created_at < f.dateFrom) return false;
    if (f.dateTo && d.created_at > `${f.dateTo}T23:59:59`) return false;
    return true;
  });

  async function handleApprove() {
    if (!approveTarget || !approvedAmount) return;
    setLoading(true);
    const res = await approveTopup(approveTarget.id, parseFloat(approvedAmount));
    if (res.error) alert(res.error);
    else { setApproveTarget(null); setApprovedAmount(""); }
    setLoading(false);
  }

  async function handleReject() {
    if (!rejectTarget || !reason.trim()) return;
    setLoading(true);
    const res = await rejectTopup(rejectTarget.id, reason.trim());
    if (res.error) alert(res.error);
    else { setRejectTarget(null); setReason(""); }
    setLoading(false);
  }

  const inputClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <>
      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 items-end">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">User</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Username or email..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputClass}>
            <option value="">ALL</option>
            <option value="pending">PENDING</option>
            <option value="approved">APPROVED</option>
            <option value="rejected">REJECTED</option>
            <option value="ops_review">OPS REVIEW</option>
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
          <Button variant="outline" className="h-9" onClick={() => { setSearch(""); setStatusFilter(""); setNetworkFilter(""); setDateFrom(""); setDateTo(""); setAppliedFilters({ search: "", status: "", network: "", dateFrom: "", dateTo: "" }); }}>Reset</Button>
          <Button className="h-9" onClick={() => setAppliedFilters({ search, status: statusFilter, network: networkFilter, dateFrom, dateTo })}>Search</Button>
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ref ID</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>TX Hash</TableHead>
            <TableHead>Network</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((d) => {
            const user = d.user as unknown as { username: string } | null;
            return (
              <TableRow key={d.id}>
                <TableCell className="font-mono text-xs">{d.id.slice(0, 8)}</TableCell>
                <TableCell>{user?.username ?? "—"}</TableCell>
                <TableCell>
                  {d.sender_address ? (
                    <a href={getTxUrl(d.sender_address, d.network as "TRC20" | "ERC20")} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline max-w-[80px] truncate block">{d.sender_address.slice(0, 10)}...</a>
                  ) : "—"}
                </TableCell>
                <TableCell>
                  {d.tx_hash ? (
                    <a href={getTxHashUrl(d.tx_hash, d.network as "TRC20" | "ERC20")} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline max-w-[80px] truncate block">{d.tx_hash.slice(0, 10)}...</a>
                  ) : "—"}
                </TableCell>
                <TableCell className="text-xs">{d.network}</TableCell>
                <TableCell>{d.claimed_amount} {d.currency}</TableCell>
                <TableCell>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[d.status] ?? "bg-muted"}`}>{d.status.toUpperCase()}</span>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{new Date(d.created_at).toLocaleDateString()}</TableCell>
                <TableCell className="flex gap-1">
                  {d.status === "pending" && (
                    <>
                      <Button size="sm" onClick={() => { setApproveTarget(d); setApprovedAmount(String(d.claimed_amount)); }}>Approve</Button>
                      <Button size="sm" variant="destructive" onClick={() => { setRejectTarget(d); setReason(""); }}>Reject</Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={9} className="text-center text-muted-foreground py-8">No deposit requests</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Approve Modal */}
      <Dialog open={!!approveTarget} onOpenChange={(open) => { if (!open) setApproveTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approve Top-up</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="text-sm space-y-1">
              <p><span className="text-muted-foreground">User:</span> {(approveTarget?.user as unknown as { username: string })?.username}</p>
              <p><span className="text-muted-foreground">Claimed:</span> {approveTarget?.claimed_amount} {approveTarget?.currency}</p>
              <p><span className="text-muted-foreground">Network:</span> {approveTarget?.network}</p>
            </div>

            {/* AI Risk Analysis Placeholder */}
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/30 p-3 space-y-2">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">🤖 AI Risk Analysis</p>
              <ul className="text-xs space-y-1.5 text-muted-foreground">
                <li className="flex gap-2"><span className="text-yellow-600 font-medium">Medium</span> Transfer pending on blockchain (network congestion)</li>
                <li className="flex gap-2"><span className="text-green-600 font-medium">Low</span> Incorrect destination address used</li>
                <li className="flex gap-2"><span className="text-yellow-600 font-medium">Medium</span> Amount mismatch between claimed and actual transfer</li>
              </ul>
              <p className="text-[10px] text-muted-foreground italic">AI analysis will be fully available when API key is configured.</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Approved Amount</label>
              <Input type="number" step="0.01" value={approvedAmount} onChange={(e) => setApprovedAmount(e.target.value)} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setApproveTarget(null)}>Cancel</Button>
              <Button onClick={handleApprove} disabled={loading || !approvedAmount}>{loading ? "..." : "Approve"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={!!rejectTarget} onOpenChange={(open) => { if (!open) setRejectTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Top-up</DialogTitle></DialogHeader>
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
    </>
  );
}
