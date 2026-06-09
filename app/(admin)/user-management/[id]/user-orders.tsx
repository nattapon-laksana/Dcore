import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

interface Order {
  id: string;
  amount: number;
  status: string;
  payment_network: string | null;
  created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  awaiting_payment: "bg-yellow-500/20 text-yellow-600",
  paid_escrow: "bg-amber-500/20 text-amber-700",
  delivered: "bg-teal-500/20 text-teal-600",
  completed: "bg-green-500/20 text-green-600",
  disputed: "bg-orange-500/20 text-orange-600",
  cancelled: "bg-red-500/20 text-red-600",
};

export function UserOrders({ orders }: { orders: Order[] }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Orders (last 20)</CardTitle></CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>
                  <Link href={`/market-management/${o.id}`} className="font-mono text-xs text-primary hover:underline">{o.id.slice(0, 8)}</Link>
                </TableCell>
                <TableCell>{o.amount} {o.payment_network ?? ""}</TableCell>
                <TableCell>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[o.status] ?? "bg-muted"}`}>{o.status.toUpperCase()}</span>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString()}</TableCell>
              </TableRow>
            ))}
            {orders.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-4">No orders</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
