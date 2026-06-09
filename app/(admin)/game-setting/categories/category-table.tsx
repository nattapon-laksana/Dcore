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
import { createCategory, updateCategory, deleteCategory } from "@/lib/actions/category-setting";

interface Category {
  id: string;
  name: string;
  sort_order: number;
  active: boolean;
  created_at: string;
}

export function CategoryTable({ categories }: { categories: Category[] }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    if (!name.trim()) return;
    setLoading(true);
    const res = await createCategory(name.trim());
    if (res.error) alert(res.error);
    else { setShowAdd(false); setName(""); }
    setLoading(false);
  }

  async function handleEdit() {
    if (!editTarget || !name.trim()) return;
    setLoading(true);
    const res = await updateCategory(editTarget.id, name.trim(), active);
    if (res.error) alert(res.error);
    else { setEditTarget(null); setName(""); }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this category? (soft delete)")) return;
    const res = await deleteCategory(id);
    if (res.error) alert(res.error);
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => { setShowAdd(true); setName(""); }}>Add Category</Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map((cat) => (
            <TableRow key={cat.id}>
              <TableCell className="font-medium">{cat.name}</TableCell>
              <TableCell>
                <span className={`text-xs px-2 py-0.5 rounded ${cat.active ? "bg-green-500/20 text-green-600" : "bg-red-500/20 text-red-600"}`}>
                  {cat.active ? "Active" : "Inactive"}
                </span>
              </TableCell>
              <TableCell className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => { setEditTarget(cat); setName(cat.name); setActive(cat.active); }}>Edit</Button>
                {cat.active && (
                  <Button size="sm" variant="destructive" onClick={() => handleDelete(cat.id)}>Delete</Button>
                )}
              </TableCell>
            </TableRow>
          ))}
          {categories.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} className="text-center text-muted-foreground py-8">No categories</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Add Modal */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Category</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Category name..." />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button onClick={handleAdd} disabled={loading || !name.trim()}>{loading ? "..." : "Add"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={!!editTarget} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Category</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Category name..." />
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 rounded border-input" />
              <span className="text-sm">Active</span>
            </label>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button onClick={handleEdit} disabled={loading || !name.trim()}>{loading ? "..." : "Save"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
