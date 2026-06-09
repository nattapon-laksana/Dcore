import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EvidenceSection } from "./evidence-section";

const STATUS_COLORS: Record<string, string> = {
  awaiting_payment: "bg-yellow-500/20 text-yellow-600",
  paid_escrow: "bg-amber-500/20 text-amber-700",
  delivered: "bg-teal-500/20 text-teal-600",
  completed: "bg-green-500/20 text-green-600",
  disputed: "bg-orange-500/20 text-orange-600",
  cancelled: "bg-red-500/20 text-red-600",
};

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("*, buyer:profiles!orders_buyer_id_fkey(username, email), seller:profiles!orders_seller_id_fkey(username, email)")
    .eq("id", id)
    .single();

  if (!order) notFound();

  // Check if evidence exists
  const { data: proofs } = await supabase
    .from("order_proofs")
    .select("id, screenshot_urls")
    .eq("order_id", id);

  const hasEvidence = (proofs ?? []).length > 0;

  // Get dispute info
  const { data: dispute } = await supabase
    .from("disputes")
    .select("id, reason, status")
    .eq("order_id", id)
    .single();

  // Get conversation messages
  const { data: conversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("order_id", id)
    .single();

  let messages: { id: string; sender_id: string | null; body: string; created_at: string }[] = [];
  if (conversation) {
    const { data: msgs } = await supabase
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: true });
    messages = msgs ?? [];
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Order Detail</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order Info</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div><span className="text-sm text-muted-foreground">Order ID:</span> <span className="font-mono text-sm">{order.id}</span></div>
          <div><span className="text-sm text-muted-foreground">Status:</span> <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[order.status] ?? "bg-muted"}`}>{order.status.toUpperCase()}</span></div>
          <div><span className="text-sm text-muted-foreground">Buyer:</span> {order.buyer?.username ?? "—"} ({order.buyer?.email})</div>
          <div><span className="text-sm text-muted-foreground">Seller:</span> {order.seller?.username ?? "—"} ({order.seller?.email})</div>
          <div><span className="text-sm text-muted-foreground">Amount:</span> {order.amount} {order.payment_network ?? ""}</div>
          <div><span className="text-sm text-muted-foreground">Platform Fee:</span> {order.platform_fee_pct}%</div>
          <div><span className="text-sm text-muted-foreground">TX Hash:</span> <span className="font-mono text-xs">{order.payment_tx_hash ?? "—"}</span></div>
          <div><span className="text-sm text-muted-foreground">Created:</span> {new Date(order.created_at).toLocaleString()}</div>
        </CardContent>
      </Card>

      {/* Messages */}
      {messages.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Conversation</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {messages.map((msg) => (
                <div key={msg.id} className={`p-2 rounded text-sm ${msg.sender_id === null ? "bg-muted text-muted-foreground italic" : msg.sender_id === order.buyer_id ? "bg-primary/10" : "bg-secondary"}`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium">
                      {msg.sender_id === null ? "System" : msg.sender_id === order.buyer_id ? "Buyer" : "Seller"}
                    </span>
                    <span className="text-xs text-muted-foreground">{new Date(msg.created_at).toLocaleString()}</span>
                  </div>
                  <p>{msg.body}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Evidence Section - only show if evidence exists */}
      {hasEvidence && (
        <EvidenceSection
          orderId={id}
          orderStatus={order.status}
          disputeStatus={dispute?.status ?? null}
          proofs={proofs ?? []}
        />
      )}
    </div>
  );
}
