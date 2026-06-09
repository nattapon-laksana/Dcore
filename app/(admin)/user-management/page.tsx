import { createClient } from "@/lib/supabase/server";
import { UsersTable } from "./users-table";

export default async function UserManagementPage() {
  const supabase = await createClient();

  const { data: users } = await supabase
    .from("profiles")
    .select("*")
    .neq("role", "admin")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">User Management</h1>
      <UsersTable users={users ?? []} />
    </div>
  );
}
