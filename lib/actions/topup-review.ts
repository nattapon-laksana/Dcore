"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function approveTopup(requestId: string, approvedAmount: number) {
  const { adminClient, userId } = await requireAdmin();

  const { data: req, error: reqErr } = await adminClient
    .from("deposit_requests")
    .select("*")
    .eq("id", requestId)
    .single();

  if (reqErr || !req) return { error: "Deposit request not found" };
  if (req.status !== "pending") return { error: "Request is not pending" };

  // Update deposit request
  await adminClient.from("deposit_requests").update({
    status: "approved",
    approved_amount: approvedAmount,
    reviewed_by: userId,
    reviewed_at: new Date().toISOString(),
  }).eq("id", requestId);

  // Credit user balance
  const { data: balance } = await adminClient
    .from("user_balances")
    .select("id, balance")
    .eq("user_id", req.user_id)
    .eq("currency", req.currency)
    .single();

  if (balance) {
    await adminClient.from("user_balances").update({ balance: balance.balance + approvedAmount, updated_at: new Date().toISOString() }).eq("id", balance.id);
  } else {
    await adminClient.from("user_balances").insert({ user_id: req.user_id, currency: req.currency, balance: approvedAmount });
  }

  // Send notification
  await adminClient.from("notifications").insert({
    user_id: req.user_id,
    type: "topup_approved",
    title: "Top-up Approved",
    body: `Your top-up of ${approvedAmount} ${req.currency} has been approved and credited to your account.`,
  });

  revalidatePath("/asset-management/topup");
  return { success: true };
}

export async function rejectTopup(requestId: string, reason: string) {
  const { adminClient, userId } = await requireAdmin();

  const { data: req, error: reqErr } = await adminClient
    .from("deposit_requests")
    .select("user_id, currency")
    .eq("id", requestId)
    .single();

  if (reqErr || !req) return { error: "Deposit request not found" };

  const { error } = await adminClient.from("deposit_requests").update({
    status: "rejected",
    note: reason,
    reviewed_by: userId,
    reviewed_at: new Date().toISOString(),
  }).eq("id", requestId).eq("status", "pending");

  if (error) return { error: error.message };

  // Send notification
  await adminClient.from("notifications").insert({
    user_id: req.user_id,
    type: "topup_rejected",
    title: "Top-up Rejected",
    body: `Your top-up request has been rejected. Reason: ${reason}`,
  });

  revalidatePath("/asset-management/topup");
  return { success: true };
}
