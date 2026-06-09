"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function approveKyc(submissionId: string, userId: string) {
  const { adminClient, userId: adminId } = await requireAdmin();

  const { error: kycErr } = await adminClient
    .from("kyc_submissions")
    .update({ status: "approved", reviewed_by: adminId, reviewed_at: new Date().toISOString() })
    .eq("id", submissionId);

  if (kycErr) return { error: kycErr.message };

  await adminClient.from("profiles").update({ kyc_status: "approved", role: "seller" }).eq("id", userId);

  revalidatePath("/user-management/kyc");
  return { success: true };
}

export async function rejectKyc(submissionId: string, userId: string, reason: string) {
  const { adminClient, userId: adminId } = await requireAdmin();

  const { error: kycErr } = await adminClient
    .from("kyc_submissions")
    .update({ status: "rejected", rejection_reason: reason, reviewed_by: adminId, reviewed_at: new Date().toISOString() })
    .eq("id", submissionId);

  if (kycErr) return { error: kycErr.message };

  await adminClient.from("profiles").update({ kyc_status: "rejected", role: "user" }).eq("id", userId);

  revalidatePath("/user-management/kyc");
  return { success: true };
}
