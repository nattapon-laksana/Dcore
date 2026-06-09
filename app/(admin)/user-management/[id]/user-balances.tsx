"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { holdUserBalance, unholdUserBalance } from "@/lib/actions/user-balance";

interface UserBalance {
  id: string;
  user_id: string;
  currency: string;
  balance: number;
  hold_amount?: number;
}

interface SellerBalance {
  id: string;
  seller_id: string;
  currency: string;
  available_amount?: number;
  pending_amount: number;
  hold_amount?: number;
}

export function UserBalances({ userId, role, userBalances, sellerBalances }: {
  userId: string;
  role: string;
  userBalances: UserBalance[];
  sellerBalances: SellerBalance[];
}) {
  const [holdTarget, setHoldTarget] = useState(false);
  const [holdType, setHoldType] = useState<"coin" | "usdt">("coin");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const amoCoin = userBalances.find((b) => b.currency === "USDT");

  function showToast(message: string, type: "success" | "error") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleHold() {
    if (!amount) return;
    setLoading(true);
    const res = await holdUserBalance(userId, holdType, parseFloat(amount));
    setHoldTarget(false);
    setAmount("");
    setLoading(false);
    if (res.error) showToast(res.error, "error");
    else showToast(`Hold ${amount} ${holdType === "coin" ? "AMO" : "AMB"} success`, "success");
  }

  async function handleUnhold() {
    if (!amount) return;
    setLoading(true);
    const res = await unholdUserBalance(userId, holdType, parseFloat(amount));
    setHoldTarget(false);
    setAmount("");
    setLoading(false);
    if (res.error) showToast(res.error, "error");
    else showToast(`Unhold ${amount} ${holdType === "coin" ? "AMO" : "AMB"} success`, "success");
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Balances</CardTitle>
          <Button size="sm" variant="outline" onClick={() => { setHoldTarget(true); setHoldType("coin"); setAmount(""); }}>
            Hold / Unhold
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 grid-cols-3">
            {/* AMO Coin (Available) */}
            <div className="p-3 rounded border">
              <p className="text-sm font-medium">AMO Coin (Available)</p>
              <p className="text-2xl font-bold">{amoCoin?.balance ?? 0}</p>
            </div>

            {/* AMB Coin (Available) - seller only */}
            {role === "seller" && (
              <div className="p-3 rounded border">
                <p className="text-sm font-medium">AMB Coin (Available)</p>
                <p className="text-2xl font-bold">{sellerBalances[0]?.available_amount ?? 0}</p>
              </div>
            )}

            {/* AMB Coin (On Hold) - seller only */}
            {role === "seller" && (
              <div className="p-3 rounded border">
                <p className="text-sm font-medium text-orange-600">AMB Coin (On Hold)</p>
                <p className="text-2xl font-bold text-orange-600">{sellerBalances[0]?.pending_amount ?? 0}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hold/Unhold Modal */}
      <Dialog open={holdTarget} onOpenChange={(open) => { if (!open) setHoldTarget(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hold / Unhold</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Coin Type</label>
              <select value={holdType} onChange={(e) => setHoldType(e.target.value as "coin" | "usdt")} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                <option value="coin">AMO Coin</option>
                {role === "seller" && <option value="usdt">AMB Coin</option>}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount</label>
              <Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount..." />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setHoldTarget(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleHold} disabled={loading || !amount}>
                {loading ? "..." : "Hold"}
              </Button>
              <Button onClick={handleUnhold} disabled={loading || !amount}>
                {loading ? "..." : "Unhold"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${toast.type === "success" ? "bg-green-600 text-white" : "bg-rose-500 text-white"}`}>
          {toast.message}
        </div>
      )}
    </>
  );
}
