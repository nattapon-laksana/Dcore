"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function updateSettings(entries: { key: string; value: string }[]) {
  const { adminClient } = await requireAdmin();

  for (const entry of entries) {
    const { error } = await adminClient
      .from("platform_settings")
      .upsert({ key: entry.key, value: entry.value }, { onConflict: "key" });
    if (error) return { error: error.message };
  }

  revalidatePath("/settings");
  return { success: true };
}
