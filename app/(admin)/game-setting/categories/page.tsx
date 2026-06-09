import { createClient } from "@/lib/supabase/server";
import { CategoryTable } from "./category-table";

export default async function CategoryPage() {
  const supabase = await createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Category Management</h1>
      <CategoryTable categories={categories ?? []} />
    </div>
  );
}
