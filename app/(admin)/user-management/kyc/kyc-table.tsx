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
import { approveKyc, rejectKyc } from "@/lib/actions/kyc-review";

interface Submission {
  id: string;
  user_id: string;
  phone: string;
  id_card_url: string;
  status: string;
  created_at: string;
  profile: { username: string; email: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-600",
  approved: "bg-green-500/20 text-green-600",
  rejected: "bg-red-500/20 text-red-600",
};

export function KycTable({ submissions }: { submissions: Submission[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ search: "", status: "" });
  const [loading, setLoading] = useState("");
  const [rejectTarget, setRejectTarget] = useState<Submission | null>(null);
  const [evidenceTarget, setEvidenceTarget] = useState<Submission | null>(null);
  const [reason, setReason] = useState("");

  const filtered = submissions.filter((sub) => {
    const f = appliedFilters;
    if (f.search) {
      const s = f.search.toLowerCase();
      const profile = sub.profile as unknown as { username: string; email: string } | null;
      if (!profile?.username?.toLowerCase().includes(s) && !profile?.email?.toLowerCase().includes(s)) return false;
    }
    if (f.status && sub.status !== f.status) return false;
    return true;
  });

  const [approveTarget, setApproveTarget] = useState<Submission | null>(null);

  async function handleApprove() {
    if (!approveTarget) return;
    setLoading(approveTarget.id);
    const res = await approveKyc(approveTarget.id, approveTarget.user_id);
    if (res.error) alert(res.error);
    setApproveTarget(null);
    setLoading("");
  }

  async function handleReject() {
    if (!rejectTarget || !reason.trim()) return;
    setLoading(rejectTarget.id);
    const res = await rejectKyc(rejectTarget.id, rejectTarget.user_id, reason.trim());
    if (res.error) alert(res.error);
    setRejectTarget(null);
    setReason("");
    setLoading("");
  }

  const inputClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <>
      {/* Search Section */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Username / Email</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className={inputClass} />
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
        <div className="flex gap-2 items-end">
          <Button variant="outline" className="h-9" onClick={() => { setSearch(""); setStatusFilter(""); setAppliedFilters({ search: "", status: "" }); }}>Reset</Button>
          <Button className="h-9" onClick={() => setAppliedFilters({ search, status: statusFilter })}>Search</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Username</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Submitted At</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Evidence</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((sub) => {
            const profile = sub.profile as unknown as { username: string; email: string } | null;
            return (
              <TableRow key={sub.id}>
                <TableCell className="font-medium">{profile?.username ?? "—"}</TableCell>
                <TableCell className="text-sm">{profile?.email ?? "—"}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{new Date(sub.created_at).toLocaleString()}</TableCell>
                <TableCell>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[sub.status] ?? "bg-muted"}`}>{sub.status.toUpperCase()}</span>
                </TableCell>
                <TableCell>
                  <Button size="sm" variant="outline" onClick={() => setEvidenceTarget(sub)}>View</Button>
                </TableCell>
                <TableCell className="flex gap-1">
                  {sub.status === "pending" && (
                    <>
                      <Button size="sm" onClick={() => setApproveTarget(sub)} disabled={loading === sub.id}>
                        {loading === sub.id ? "..." : "Approve"}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => { setRejectTarget(sub); setReason(""); }} disabled={loading === sub.id}>
                        Reject
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground py-8">No KYC submissions</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Approve Modal */}
      <Dialog open={!!approveTarget} onOpenChange={(open) => { if (!open) setApproveTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approve KYC</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm">Approve KYC for <span className="font-medium">{(approveTarget?.profile as unknown as { username: string })?.username}</span>?</p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setApproveTarget(null)}>Cancel</Button>
              <Button onClick={handleApprove} disabled={!!loading}>{loading ? "..." : "Approve"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Evidence Popup - near fullscreen */}
      <Dialog open={!!evidenceTarget} onOpenChange={(open) => { if (!open) setEvidenceTarget(null); }}>
        <DialogContent className="max-w-[90vw] max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>KYC Evidence — {(evidenceTarget?.profile as unknown as { username: string })?.username}</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center min-h-[60vh]">
            {evidenceTarget?.id_card_url && (
              <img src={evidenceTarget.id_card_url} alt="KYC ID Card" className="max-w-full max-h-[75vh] object-contain rounded" />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={!!rejectTarget} onOpenChange={(open) => { if (!open) setRejectTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject KYC — {(rejectTarget?.profile as unknown as { username: string })?.username}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Rejection Reason</label>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter reason..." />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject} disabled={!reason.trim() || !!loading}>
                {loading ? "..." : "Reject"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
