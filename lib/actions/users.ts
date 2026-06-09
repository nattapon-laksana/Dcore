"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function updateUserRole(userId: string, role: "user" | "admin") {
  const { adminClient } = await requireAdmin();

  const { error } = await adminClient
    .from("profiles")
    .update({ role })
    .eq("id", userId);

  if (error) return { error: error.message };
  revalidatePath(`/users/${userId}`);
  return { success: true };
}

export async function toggleBanUser(userId: string, isBanned: boolean) {
  const { adminClient } = await requireAdmin();

  const { error } = await adminClient
    .from("profiles")
    .update({ is_banned: isBanned })
    .eq("id", userId);

  if (error) return { error: error.message };
  revalidatePath(`/users/${userId}`);
  return { success: true };
}
