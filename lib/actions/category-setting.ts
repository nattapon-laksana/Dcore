"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function createCategory(name: string) {
  const { adminClient } = await requireAdmin();
  const { error } = await adminClient.from("categories").insert({ name });
  if (error) return { error: error.message };
  revalidatePath("/game-setting/categories");
  return { success: true };
}

export async function updateCategory(id: string, name: string, active: boolean) {
  const { adminClient } = await requireAdmin();
  const { error } = await adminClient.from("categories").update({ name, active }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/game-setting/categories");
  return { success: true };
}

export async function deleteCategory(id: string) {
  const { adminClient } = await requireAdmin();
  const { error } = await adminClient.from("categories").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/game-setting/categories");
  return { success: true };
}
