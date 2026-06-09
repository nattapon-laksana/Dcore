"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { resolveDisputeSellerCheated, resolveDisputeBuyerCheated } from "@/lib/actions/order-resolve";

interface Proof {
  id: string;
  screenshot_urls: string[];
}

export function EvidenceSection({ orderId, orderStatus, disputeStatus, proofs }: {
  orderId: string;
  orderStatus: string;
  disputeStatus: string | null;
  proofs: Proof[];
}) {
  const [confirmAction, setConfirmAction] = useState<"seller" | "buyer" | null>(null);
  const [loading, setLoading] = useState("");
  const [result, setResult] = useState<{ success?: boolean; message?: string } | null>(null);

  async function handleConfirm() {
    if (!confirmAction) return;
    setLoading(confirmAction);
    setConfirmAction(null);

    if (confirmAction === "seller") {
      const res = await resolveDisputeSellerCheated(orderId);
      if (res.error) setResult({ message: res.error });
      else setResult({ success: true, message: "Order cancelled. Buyer refunded. Seller risk flag incremented." });
    } else {
      const res = await resolveDisputeBuyerCheated(orderId);
      if (res.error) setResult({ message: res.error });
      else setResult({ success: true, message: "Payment released to seller." });
    }
    setLoading("");
  }

  if (result?.success) {
    return (
      <Card className="border-green-500/30 bg-green-500/5">
        <CardContent className="py-4">
          <p className="text-sm font-medium text-green-600">✓ {result.message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader><CardTitle className="text-base">Evidence</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {/* Screenshots inline */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {proofs.flatMap((proof) =>
              (proof.screenshot_urls ?? []).map((url: string, i: number) => (
                <a key={`${proof.id}-${i}`} href={url} target="_blank" rel="noopener noreferrer">
                  <img src={url} alt={`Evidence ${i + 1}`} className="rounded border w-full h-48 object-cover hover:opacity-80 transition" />
                </a>
              ))
            )}
          </div>

          {/* Resolution actions */}
          {result?.message && <p className="text-sm text-destructive">{result.message}</p>}
          {orderStatus === "disputed" && disputeStatus === "open" && (
            <div className="flex gap-3 pt-2">
              <Button variant="destructive" onClick={() => setConfirmAction("seller")} disabled={!!loading}>
                {loading === "seller" ? "Processing..." : "Seller Cheated"}
              </Button>
              <Button variant="outline" onClick={() => setConfirmAction("buyer")} disabled={!!loading}>
                {loading === "buyer" ? "Processing..." : "Buyer Cheated"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirm Action Modal */}
      <Dialog open={!!confirmAction} onOpenChange={(open) => { if (!open) setConfirmAction(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirmAction === "seller" ? "Confirm: Seller Cheated" : "Confirm: Buyer Cheated"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {confirmAction === "seller" ? (
              <p className="text-sm">This will cancel the order, refund buyer, and increment seller's risk flag. If risk flag reaches 3, seller will be auto-banned.</p>
            ) : (
              <p className="text-sm">This will release payment to seller and complete the order.</p>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
              <Button variant={confirmAction === "seller" ? "destructive" : "default"} onClick={handleConfirm}>Confirm</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
