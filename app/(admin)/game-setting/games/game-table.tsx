"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { createGameSetting, updateGameSetting, deleteGameSetting } from "@/lib/actions/game-setting";

interface Game {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  category_id: string | null;
  category: { name: string } | null;
  listings: { count: number }[] | null;
}

interface Category {
  id: string;
  name: string;
}

const MAX_FILE_SIZE = 1.5 * 1024 * 1024;

function validateFiles(formData: FormData): string | null {
  const logo = formData.get("logo") as File | null;
  const banner = formData.get("banner") as File | null;
  if (logo && logo.size > MAX_FILE_SIZE) return "Logo file exceeds 1.5 MB limit";
  if (banner && banner.size > MAX_FILE_SIZE) return "Banner file exceeds 1.5 MB limit";
  return null;
}

export function GameTable({ games, categories }: { games: Game[]; categories: Category[] }) {
  const [searchName, setSearchName] = useState("");
  const [searchCategory, setSearchCategory] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ name: "", category: "" });
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState<Game | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Game | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  function showToast(message: string, type: "success" | "error") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  const filtered = games.filter((g) => {
    const f = appliedFilters;
    if (f.name && !g.name.toLowerCase().includes(f.name.toLowerCase())) return false;
    if (f.category && (g.category as unknown as { name: string })?.name !== f.category) return false;
    return true;
  });

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const fileErr = validateFiles(formData);
    if (fileErr) { alert(fileErr); return; }
    setLoading(true);
    const res = await createGameSetting(formData);
    if (res.error) alert(res.error);
    else setShowAdd(false);
    setLoading(false);
  }

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editTarget) return;
    const formData = new FormData(e.currentTarget);
    const fileErr = validateFiles(formData);
    if (fileErr) { alert(fileErr); return; }
    setLoading(true);
    const res = await updateGameSetting(editTarget.id, formData);
    if (res.error) alert(res.error);
    else setEditTarget(null);
    setLoading(false);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setLoading(true);
    const res = await deleteGameSetting(deleteTarget.id);
    setDeleteTarget(null);
    setLoading(false);
    if (res.error) showToast(res.error, "error");
    else showToast(`"${deleteTarget.name}" deleted`, "success");
  }

  const inputClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Game Name</label>
          <input value={searchName} onChange={(e) => setSearchName(e.target.value)} placeholder="Search game..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Category</label>
          <select value={searchCategory} onChange={(e) => setSearchCategory(e.target.value)} className={inputClass}>
            <option value="">ALL</option>
            {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex gap-2 items-end">
          <Button variant="outline" className="h-9" onClick={() => { setSearchName(""); setSearchCategory(""); setAppliedFilters({ name: "", category: "" }); }}>Reset</Button>
          <Button className="h-9" onClick={() => setAppliedFilters({ name: searchName, category: searchCategory })}>Search</Button>
          <Button className="h-9" onClick={() => setShowAdd(true)}>Add Game</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Logo</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Listings</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((game) => (
            <TableRow key={game.id}>
              <TableCell>
                {game.logo_url ? (
                  <img src={game.logo_url} alt={game.name} className="h-8 w-8 rounded object-cover" />
                ) : (
                  <div className="h-8 w-8 rounded bg-muted" />
                )}
              </TableCell>
              <TableCell className="font-medium">{game.name}</TableCell>
              <TableCell>{(game.category as unknown as { name: string })?.name ?? "—"}</TableCell>
              <TableCell className="text-muted-foreground text-sm">{game.slug}</TableCell>
              <TableCell>{game.listings?.[0]?.count ?? 0}</TableCell>
              <TableCell className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => setEditTarget(game)}>Edit</Button>
                <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(game)}>Delete</Button>
              </TableCell>
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground py-8">No games</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Add Modal */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Game</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-1"><Label>Name</Label><Input name="name" required /></div>
              <div className="space-y-1"><Label>Slug</Label><Input name="slug" required /></div>
              <div className="space-y-1">
                <Label>Category</Label>
                <select name="category_id" className={inputClass}>
                  <option value="">— None —</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1"><Label>Logo <span className="text-xs text-muted-foreground">(max 1.5 MB)</span></Label><Input name="logo" type="file" accept="image/*" /></div>
              <div className="space-y-1"><Label>Banner <span className="text-xs text-muted-foreground">(max 1.5 MB)</span></Label><Input name="banner" type="file" accept="image/*" /></div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "..." : "Add"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      {editTarget && (
      <Dialog open onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Game</DialogTitle></DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-1"><Label>Name</Label><Input name="name" required defaultValue={editTarget?.name ?? ""} /></div>
              <div className="space-y-1"><Label>Slug</Label><Input name="slug" required defaultValue={editTarget?.slug ?? ""} /></div>
              <div className="space-y-1">
                <Label>Category</Label>
                <select name="category_id" defaultValue={editTarget?.category_id ?? ""} className={inputClass}>
                  <option value="">— None —</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1"><Label>Logo <span className="text-xs text-muted-foreground">(max 1.5 MB)</span></Label><Input name="logo" type="file" accept="image/*" /></div>
              <div className="space-y-1"><Label>Banner <span className="text-xs text-muted-foreground">(max 1.5 MB)</span></Label><Input name="banner" type="file" accept="image/*" /></div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "..." : "Save"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      )}

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Game</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm">Are you sure you want to delete <span className="font-medium">"{deleteTarget?.name}"</span>? This cannot be undone.</p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={loading}>{loading ? "..." : "Delete"}</Button>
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
