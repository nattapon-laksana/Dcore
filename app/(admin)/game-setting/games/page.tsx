import { createClient } from "@/lib/supabase/server";
import { GameTable } from "./game-table";

export default async function GamePage() {
  const supabase = await createClient();

  const [gamesRes, categoriesRes] = await Promise.all([
    supabase.from("games").select("*, listings(count)").order("name"),
    supabase.from("categories").select("id, name").eq("active", true).order("name"),
  ]);

  const categories = categoriesRes.data ?? [];
  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  const games = (gamesRes.data ?? []).map((g) => ({
    ...g,
    category: g.category_id ? { name: categoryMap[g.category_id] ?? "—" } : null,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Game Management</h1>
      <GameTable games={games} categories={categories} />
    </div>
  );
}
