"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function approveTransferBalance(transactionId: string) {
  const { adminClient } = await requireAdmin();

  // Get the balance_transaction
  const { data: tx, error: txErr } = await adminClient
    .from("balance_transactions")
    .select("id, seller_id, amount, currency, hold_released")
    .eq("id", transactionId)
    .single();

  if (txErr || !tx) return { error: "Transaction not found" };
  if (tx.hold_released) return { error: "Already approved" };

  // Get seller balance
  const { data: bal } = await adminClient
    .from("seller_balances")
    .select("id, available_amount, pending_amount")
    .eq("seller_id", tx.seller_id)
    .eq("currency", tx.currency)
    .single();

  if (!bal) return { error: "Seller balance not found" };
  if ((bal.pending_amount ?? 0) < tx.amount) return { error: "Insufficient pending balance" };

  // Move from pending to available
  const { error: updateErr } = await adminClient.from("seller_balances").update({
    pending_amount: (bal.pending_amount ?? 0) - tx.amount,
    available_amount: (bal.available_amount ?? 0) + tx.amount,
  }).eq("id", bal.id);

  if (updateErr) return { error: updateErr.message };

  // Mark transaction as released
  await adminClient.from("balance_transactions").update({ hold_released: true }).eq("id", transactionId);

  revalidatePath("/market-management/transfer-balance");
  return { success: true };
}
