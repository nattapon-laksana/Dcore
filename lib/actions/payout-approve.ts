"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";
import { transferErc20, transferTrc20, estimateGasFee } from "@/lib/crypto-transfer";

export async function approvePayout(requestId: string) {
  const { adminClient, userId } = await requireAdmin();

  // 1. Get payout request
  const { data: req, error: reqErr } = await adminClient
    .from("payout_requests")
    .select("*, seller:profiles!payout_requests_seller_id_fkey(wallet_network)")
    .eq("id", requestId)
    .single();

  if (reqErr || !req) return { error: "Payout request not found" };
  if (req.status !== "pending") return { error: "Request is not pending" };

  // 2. Validate seller has enough available balance
  const { data: balance } = await adminClient
    .from("seller_balances")
    .select("id, available_amount")
    .eq("seller_id", req.seller_id)
    .eq("currency", req.currency)
    .single();

  if (!balance) return { error: "Seller balance not found" };
  if ((balance.available_amount ?? 0) < req.amount) return { error: `Insufficient available balance. Available: ${balance.available_amount ?? 0} ${req.currency}, Requested: ${req.amount} ${req.currency}` };

  // 3. Estimate gas fee first
  const network = (req.seller as unknown as { wallet_network: string })?.wallet_network ?? (req.wallet_address.startsWith("0x") ? "ERC20" : "TRC20");
  const feeEstimate = await estimateGasFee(req.wallet_address, req.amount, network as "ERC20" | "TRC20");
  const estimatedFee = "estimatedFeeUsdt" in feeEstimate ? feeEstimate.estimatedFeeUsdt : 0;

  // 4. Calculate net amount (deduct gas fee from transfer amount)
  const netAmount = req.amount - estimatedFee;
  if (netAmount <= 0) return { error: `Gas fee (${estimatedFee} USDT) exceeds requested amount (${req.amount} USDT)` };

  // 5. Transfer net_amount to seller
  let transferResult: { txHash: string; gasFeeUsdt: number } | { error: string };
  if (network === "ERC20") {
    transferResult = await transferErc20(req.wallet_address, netAmount);
  } else {
    transferResult = await transferTrc20(req.wallet_address, netAmount);
  }

  if ("error" in transferResult) return { error: `Transfer failed: ${transferResult.error}` };

  const { txHash, gasFeeUsdt } = transferResult as { txHash: string; gasFeeUsdt: number };

  // 6. Deduct full requested amount from seller balance
  await adminClient.from("seller_balances").update({
    available_amount: (balance.available_amount ?? 0) - req.amount,
  }).eq("id", balance.id);

  // 7. Create payout record with tx hash and gas fee
  const { data: payout, error: payoutErr } = await adminClient.from("payouts").insert({
    seller_id: req.seller_id,
    amount: req.amount,
    currency: req.currency,
    wallet_address: req.wallet_address,
    network,
    tx_hash: txHash,
    gas_fee: gasFeeUsdt,
    net_amount: netAmount,
    processed_by: userId,
    processed_at: new Date().toISOString(),
  }).select("id").single();

  if (payoutErr) return { error: payoutErr.message };

  // 6. Update request status
  await adminClient.from("payout_requests").update({
    status: "approved",
    reviewed_by: userId,
    reviewed_at: new Date().toISOString(),
    payout_id: payout?.id,
  }).eq("id", requestId);

  revalidatePath("/asset-management/withdraw");
  return { success: true, txHash, netAmount, gasFee: gasFeeUsdt };
}

export async function rejectPayout(requestId: string, reason: string) {
  const { adminClient, userId } = await requireAdmin();

  const { error } = await adminClient.from("payout_requests").update({
    status: "rejected",
    note: reason,
    reviewed_by: userId,
    reviewed_at: new Date().toISOString(),
  }).eq("id", requestId).eq("status", "pending");

  if (error) return { error: error.message };
  revalidatePath("/asset-management/withdraw");
  return { success: true };
}

export async function estimatePayoutFee(requestId: string) {
  const { adminClient } = await requireAdmin();

  const { data: req } = await adminClient
    .from("payout_requests")
    .select("*, seller:profiles!payout_requests_seller_id_fkey(wallet_network)")
    .eq("id", requestId)
    .single();

  if (!req) return { error: "Request not found" };

  const network = (req.seller as unknown as { wallet_network: string })?.wallet_network ?? "TRC20";
  const result = await estimateGasFee(req.wallet_address, req.amount, network as "ERC20" | "TRC20");

  if ("error" in result) return { error: result.error };
  return { estimatedFeeUsdt: result.estimatedFeeUsdt, network };
}
