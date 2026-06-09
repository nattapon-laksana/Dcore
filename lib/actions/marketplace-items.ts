"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function updateListingStatus(listingId: string, status: string) {
  const { adminClient } = await requireAdmin();
  const { error } = await adminClient.from("listings").update({ status }).eq("id", listingId);
  if (error) return { error: error.message };
  revalidatePath("/market-management/items");
  return { success: true };
}

export async function deleteListing(listingId: string) {
  const { adminClient } = await requireAdmin();
  const { error } = await adminClient.from("listings").delete().eq("id", listingId);
  if (error) return { error: error.message };
  revalidatePath("/market-management/items");
  return { success: true };
}
