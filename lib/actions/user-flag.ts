"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function incrementRiskFlag(userId: string) {
  const { adminClient } = await requireAdmin();

  const { data: profile } = await adminClient.from("profiles").select("risk_flag").eq("id", userId).single();
  if (!profile) return { error: "Profile not found" };

  const newFlag = ((profile.risk_flag as number) ?? 0) + 1;
  const updates: Record<string, unknown> = { risk_flag: newFlag };
  if (newFlag >= 3) updates.is_banned = true;

  const { error } = await adminClient.from("profiles").update(updates).eq("id", userId);
  if (error) return { error: error.message };

  revalidatePath(`/user-management/${userId}`);
  return { success: true };
}

export async function clearRiskFlag(userId: string) {
  const { adminClient } = await requireAdmin();

  const { error } = await adminClient.from("profiles").update({ risk_flag: 0 }).eq("id", userId);
  if (error) return { error: error.message };

  revalidatePath(`/user-management/${userId}`);
  return { success: true };
}

// Legacy export for backward compatibility
export const toggleRiskFlag = incrementRiskFlag;
