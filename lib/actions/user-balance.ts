"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function holdUserBalance(userId: string, type: "coin" | "usdt", amount: number) {
  const { adminClient } = await requireAdmin();

  if (type === "coin") {
    // AMO: deduct from user_balances.balance
    const { data: bal } = await adminClient.from("user_balances").select("id, balance").eq("user_id", userId).eq("currency", "USDT").single();
    if (!bal) return { error: "Balance not found" };
    if (bal.balance < amount) return { error: "Insufficient AMO balance to hold" };
    const { error } = await adminClient.from("user_balances").update({ balance: bal.balance - amount }).eq("id", bal.id);
    if (error) return { error: error.message };
  } else {
    // AMB: move from available_amount to pending_amount (hold)
    const { data: bal } = await adminClient.from("seller_balances").select("id, available_amount, pending_amount").eq("seller_id", userId).eq("currency", "USDT").single();
    if (!bal) return { error: "Seller balance not found" };
    if ((bal.available_amount ?? 0) < amount) return { error: "Insufficient available AMB to hold" };
    const { error } = await adminClient.from("seller_balances").update({
      available_amount: (bal.available_amount ?? 0) - amount,
      pending_amount: (bal.pending_amount ?? 0) + amount,
    }).eq("id", bal.id);
    if (error) return { error: error.message };
  }

  revalidatePath(`/user-management/${userId}`);
  return { success: true };
}

export async function unholdUserBalance(userId: string, type: "coin" | "usdt", amount: number) {
  const { adminClient } = await requireAdmin();

  if (type === "coin") {
    // AMO: add back to user_balances.balance
    const { data: bal } = await adminClient.from("user_balances").select("id, balance").eq("user_id", userId).eq("currency", "USDT").single();
    if (!bal) return { error: "Balance not found" };
    const { error } = await adminClient.from("user_balances").update({ balance: bal.balance + amount }).eq("id", bal.id);
    if (error) return { error: error.message };
  } else {
    // AMB: move from pending_amount back to available_amount (unhold)
    const { data: bal } = await adminClient.from("seller_balances").select("id, available_amount, pending_amount").eq("seller_id", userId).eq("currency", "USDT").single();
    if (!bal) return { error: "Seller balance not found" };
    if ((bal.pending_amount ?? 0) < amount) return { error: "Insufficient held AMB to unhold" };
    const { error } = await adminClient.from("seller_balances").update({
      available_amount: (bal.available_amount ?? 0) + amount,
      pending_amount: (bal.pending_amount ?? 0) - amount,
    }).eq("id", bal.id);
    if (error) return { error: error.message };
  }

  revalidatePath(`/user-management/${userId}`);
  return { success: true };
}
