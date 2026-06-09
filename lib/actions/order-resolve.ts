"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function resolveDisputeSellerCheated(orderId: string) {
  const { adminClient, userId } = await requireAdmin();

  // Get order + dispute info
  const { data: order, error: orderErr } = await adminClient
    .from("orders")
    .select("id, buyer_id, seller_id, amount, status")
    .eq("id", orderId)
    .single();

  if (orderErr || !order) return { error: "Order not found" };
  if (order.status !== "disputed") return { error: "Order is not in disputed status" };

  // 1. Increment risk_flag on seller, ban if >= 3
  const { data: sellerProfile } = await adminClient.from("profiles").select("risk_flag").eq("id", order.seller_id).single();
  const newRiskFlag = ((sellerProfile?.risk_flag as number) ?? 0) + 1;
  const updates: Record<string, unknown> = { risk_flag: newRiskFlag };
  if (newRiskFlag >= 3) updates.is_banned = true;
  await adminClient.from("profiles").update(updates).eq("id", order.seller_id);

  // 2. Cancel order
  await adminClient.from("orders").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", orderId);

  // 3. Refund buyer balance
  const { data: balance } = await adminClient
    .from("user_balances")
    .select("id, balance")
    .eq("user_id", order.buyer_id)
    .eq("currency", "USDT")
    .single();

  if (balance) {
    await adminClient.from("user_balances").update({ balance: balance.balance + order.amount, updated_at: new Date().toISOString() }).eq("id", balance.id);
  } else {
    await adminClient.from("user_balances").insert({ user_id: order.buyer_id, currency: "USDT", balance: order.amount });
  }

  // 4. Resolve dispute
  await adminClient
    .from("disputes")
    .update({ status: "resolved", resolution: "refund_to_buyer", resolved_by: userId, resolved_at: new Date().toISOString() })
    .eq("order_id", orderId);

  // 5. Insert system message
  const { data: conv } = await adminClient.from("conversations").select("id").eq("order_id", orderId).single();
  if (conv) {
    await adminClient.from("messages").insert({ conversation_id: conv.id, sender_id: null, body: "Order cancelled. Buyer has been refunded." });
  }

  revalidatePath(`/market-management/${orderId}`);
  return { success: true };
}

export async function resolveDisputeBuyerCheated(orderId: string) {
  const { adminClient, userId } = await requireAdmin();

  const { data: order, error: orderErr } = await adminClient
    .from("orders")
    .select("id, buyer_id, seller_id, amount, platform_fee_pct, status")
    .eq("id", orderId)
    .single();

  if (orderErr || !order) return { error: "Order not found" };
  if (order.status !== "disputed") return { error: "Order is not in disputed status" };

  const sellerAmount = order.amount - (order.amount * order.platform_fee_pct / 100);

  // 1. Release escrow to seller balance
  const { data: balance } = await adminClient
    .from("seller_balances")
    .select("id, pending_amount")
    .eq("seller_id", order.seller_id)
    .eq("currency", "USDT")
    .single();

  if (balance) {
    await adminClient.from("seller_balances").update({ pending_amount: balance.pending_amount + sellerAmount }).eq("id", balance.id);
  } else {
    await adminClient.from("seller_balances").insert({ seller_id: order.seller_id, currency: "USDT", pending_amount: sellerAmount });
  }

  // 2. Complete order
  await adminClient.from("orders").update({ status: "completed", updated_at: new Date().toISOString() }).eq("id", orderId);

  // 3. Resolve dispute
  await adminClient
    .from("disputes")
    .update({ status: "resolved", resolution: "release_to_seller", resolved_by: userId, resolved_at: new Date().toISOString() })
    .eq("order_id", orderId);

  // 4. Insert system message
  const { data: conv } = await adminClient.from("conversations").select("id").eq("order_id", orderId).single();
  if (conv) {
    await adminClient.from("messages").insert({ conversation_id: conv.id, sender_id: null, body: "Dispute resolved. Payment released to seller." });
  }

  revalidatePath(`/market-management/${orderId}`);
  return { success: true };
}

export async function forceRefund(orderId: string) {
  const { adminClient, userId } = await requireAdmin();

  const { data: order, error: orderErr } = await adminClient
    .from("orders")
    .select("id, buyer_id, amount, status")
    .eq("id", orderId)
    .single();

  if (orderErr || !order) return { error: "Order not found" };
  if (!["cancelled", "rejected"].includes(order.status)) return { error: "Order must be cancelled or rejected to force refund" };

  // Credit buyer balance
  const { data: balance } = await adminClient
    .from("user_balances")
    .select("id, balance")
    .eq("user_id", order.buyer_id)
    .eq("currency", "USDT")
    .single();

  if (balance) {
    await adminClient.from("user_balances").update({ balance: balance.balance + order.amount, updated_at: new Date().toISOString() }).eq("id", balance.id);
  } else {
    await adminClient.from("user_balances").insert({ user_id: order.buyer_id, currency: "USDT", balance: order.amount });
  }

  // Insert system message if conversation exists
  const { data: conv } = await adminClient.from("conversations").select("id").eq("order_id", orderId).single();
  if (conv) {
    await adminClient.from("messages").insert({ conversation_id: conv.id, sender_id: null, body: "Admin has force refunded the buyer." });
  }

  revalidatePath(`/market-management/${orderId}`);
  revalidatePath("/market-management");
  return { success: true };
}
