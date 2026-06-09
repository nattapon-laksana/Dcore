import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EvidenceActions } from "./evidence-actions";

export default async function EvidencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("id, status, amount, platform_fee_pct, buyer:profiles!orders_buyer_id_fkey(username), seller:profiles!orders_seller_id_fkey(username)")
    .eq("id", id)
    .single();

  if (!order) notFound();

  const buyer = order.buyer as unknown as { username: string } | null;
  const seller = order.seller as unknown as { username: string } | null;

  const { data: proofs } = await supabase
    .from("order_proofs")
    .select("id, screenshot_urls, uploaded_at")
    .eq("order_id", id)
    .order("uploaded_at", { ascending: false });

  const { data: dispute } = await supabase
    .from("disputes")
    .select("id, reason, opened_by, status, created_at")
    .eq("order_id", id)
    .single();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Evidence Review</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Order Info</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-muted-foreground">Order ID:</span> <span className="font-mono">{order.id.slice(0, 8)}</span></p>
            <p><span className="text-muted-foreground">Buyer:</span> {buyer?.username ?? "—"}</p>
            <p><span className="text-muted-foreground">Seller:</span> {seller?.username ?? "—"}</p>
            <p><span className="text-muted-foreground">Amount:</span> {order.amount}</p>
            <p><span className="text-muted-foreground">Status:</span> <span className="font-medium text-orange-600">{order.status.toUpperCase()}</span></p>
          </CardContent>
        </Card>

        {dispute && (
          <Card>
            <CardHeader><CardTitle className="text-base">Dispute Info</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">Reason:</span> {dispute.reason}</p>
              <p><span className="text-muted-foreground">Status:</span> {dispute.status.toUpperCase()}</p>
              <p><span className="text-muted-foreground">Created:</span> {new Date(dispute.created_at).toLocaleString()}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Evidence screenshots */}
      <Card>
        <CardHeader><CardTitle className="text-base">Screenshots</CardTitle></CardHeader>
        <CardContent>
          {(!proofs || proofs.length === 0) ? (
            <p className="text-muted-foreground text-sm">No evidence uploaded.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {proofs.flatMap((proof) =>
                (proof.screenshot_urls ?? []).map((url: string, i: number) => (
                  <a key={`${proof.id}-${i}`} href={url} target="_blank" rel="noopener noreferrer" className="block">
                    <img src={url} alt={`Evidence ${i + 1}`} className="rounded border w-full h-48 object-cover hover:opacity-80 transition" />
                  </a>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resolution Actions */}
      {order.status === "disputed" && dispute?.status === "open" && (
        <EvidenceActions orderId={id} />
      )}
    </div>
  );
}
