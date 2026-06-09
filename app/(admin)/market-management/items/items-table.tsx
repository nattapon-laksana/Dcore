"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { DateRangePicker } from "@/components/date-range-picker";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { updateListingStatus, deleteListing } from "@/lib/actions/marketplace-items";

interface Listing {
  id: string;
  title: string;
  price_amount: number;
  price_currency: string;
  status: string;
  created_at: string;
  seller: { username: string } | null;
  game: { name: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-500/20 text-green-600",
  sold: "bg-gray-500/20 text-gray-600",
  cancelled: "bg-red-500/20 text-red-600",
};

export function ItemsTable({ listings }: { listings: Listing[] }) {
  const [title, setTitle] = useState("");
  const [game, setGame] = useState("");
  const [seller, setSeller] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ title: "", game: "", seller: "", dateFrom: "", dateTo: "", status: "" });
  const [loading, setLoading] = useState("");

  const filtered = listings.filter((l) => {
    const f = appliedFilters;
    if (f.title && !l.title.toLowerCase().includes(f.title.toLowerCase())) return false;
    if (f.game && !(l.game as unknown as { name: string })?.name?.toLowerCase().includes(f.game.toLowerCase())) return false;
    if (f.seller && !(l.seller as unknown as { username: string })?.username?.toLowerCase().includes(f.seller.toLowerCase())) return false;
    if (f.dateFrom && l.created_at < f.dateFrom) return false;
    if (f.dateTo && l.created_at > `${f.dateTo}T23:59:59`) return false;
    if (f.status && l.status !== f.status) return false;
    return true;
  });

  const [actionTarget, setActionTarget] = useState<{ id: string; action: "cancelled" | "active" } | null>(null);

  async function handleStatusChange() {
    if (!actionTarget) return;
    setLoading(actionTarget.id);
    const res = await updateListingStatus(actionTarget.id, actionTarget.action);
    setActionTarget(null);
    setLoading("");
    if (res.error) alert(res.error);
  }

  const inputClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 items-end">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Item title..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Game</label>
          <input value={game} onChange={(e) => setGame(e.target.value)} placeholder="Game name..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Seller</label>
          <input value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="Seller username..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Date Range</label>
          <DateRangePicker from={dateFrom} to={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputClass}>
            <option value="">ALL</option>
            <option value="active">ACTIVE</option>
            <option value="sold">SOLD</option>
            <option value="cancelled">CANCELLED</option>
          </select>
        </div>
        <div className="flex gap-2 items-end">
          <Button variant="outline" className="h-9" onClick={() => { setTitle(""); setGame(""); setSeller(""); setDateFrom(""); setDateTo(""); setStatusFilter(""); setAppliedFilters({ title: "", game: "", seller: "", dateFrom: "", dateTo: "", status: "" }); }}>Reset</Button>
          <Button className="h-9" onClick={() => setAppliedFilters({ title, game, seller, dateFrom, dateTo, status: statusFilter })}>Search</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Game</TableHead>
            <TableHead>Seller</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((l) => (
            <TableRow key={l.id}>
              <TableCell className="font-medium max-w-[200px] truncate">{l.title}</TableCell>
              <TableCell>{(l.game as unknown as { name: string })?.name ?? "—"}</TableCell>
              <TableCell>{(l.seller as unknown as { username: string })?.username ?? "—"}</TableCell>
              <TableCell>{l.price_amount} {l.price_currency}</TableCell>
              <TableCell>
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[l.status] ?? "bg-muted"}`}>{l.status.toUpperCase()}</span>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleDateString()}</TableCell>
              <TableCell className="flex gap-1">
                {l.status === "active" && (
                  <Button size="sm" variant="outline" onClick={() => setActionTarget({ id: l.id, action: "cancelled" })}>Cancel</Button>
                )}
                {l.status === "cancelled" && (
                  <Button size="sm" variant="outline" onClick={() => setActionTarget({ id: l.id, action: "active" })}>Reactivate</Button>
                )}
              </TableCell>
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground py-8">No listings found</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Action Confirmation Modal */}
      <Dialog open={!!actionTarget} onOpenChange={(open) => { if (!open) setActionTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{actionTarget?.action === "cancelled" ? "Cancel Listing" : "Reactivate Listing"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm">Are you sure you want to {actionTarget?.action === "cancelled" ? "cancel" : "reactivate"} this listing?</p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setActionTarget(null)}>Close</Button>
              <Button variant={actionTarget?.action === "cancelled" ? "destructive" : "default"} onClick={handleStatusChange} disabled={!!loading}>
                {loading ? "..." : actionTarget?.action === "cancelled" ? "Cancel Listing" : "Reactivate"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
