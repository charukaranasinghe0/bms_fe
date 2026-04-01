"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ordersApi } from "@/services/orders";
import { toast } from "sonner";
import { posApi } from "@/services/pos";
import type { Order } from "@/types/pos";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/Spinner";
import { Card, CardContent } from "@/components/ui/card";
import { fmt } from "@/utils/format";
import { useAuth } from "@/contexts/AuthContext";

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    PAID: "default",
    PENDING: "secondary",
    CANCELLED: "destructive",
  };
  return <Badge variant={map[status] ?? "outline"}>{status}</Badge>;
}

// ── Payment badge ─────────────────────────────────────────────────────────────
function PaymentBadge({ method }: { method: string }) {
  return (
    <Badge variant={method === "CASH" ? "secondary" : "outline"}>
      {method === "CASH" ? "💵 Cash" : "💳 Card"}
    </Badge>
  );
}

// ── Column definitions ────────────────────────────────────────────────────────
const columns: ColumnDef<Order>[] = [
  {
    accessorKey: "id",
    header: "Order ID",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">
        #{row.original.id.slice(0, 8).toUpperCase()}
      </span>
    ),
  },
  {
    id: "customer",
    header: "Customer",
    accessorFn: (row) => row.customer?.name ?? "",
    cell: ({ row }) => (
      <div>
        <p className="font-medium text-foreground">{row.original.customer?.name}</p>
        <p className="text-xs text-muted-foreground">{row.original.customer?.phone}</p>
      </div>
    ),
  },
  {
    accessorKey: "items",
    header: "Items",
    cell: ({ row }) => (
      <span className="text-sm">{row.original.items.length} item{row.original.items.length !== 1 ? "s" : ""}</span>
    ),
  },
  {
    accessorKey: "subtotal",
    header: "Subtotal",
    cell: ({ row }) => <span className="text-sm">{fmt(row.original.subtotal)}</span>,
  },
  {
    accessorKey: "discount",
    header: "Discount",
    cell: ({ row }) =>
      row.original.discount > 0 ? (
        <span className="text-sm text-green-600">−{fmt(row.original.discount)}</span>
      ) : (
        <span className="text-sm text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "total",
    header: "Total",
    cell: ({ row }) => (
      <span className="font-semibold text-amber-600">{fmt(row.original.total)}</span>
    ),
  },
  {
    accessorKey: "paymentMethod",
    header: "Payment",
    cell: ({ row }) => <PaymentBadge method={row.original.paymentMethod} />,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "createdAt",
    header: "Date",
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground">
        {new Date(row.original.createdAt).toLocaleString()}
      </span>
    ),
  },
  {
    id: "bill",
    header: "",
    cell: ({ row }) => (
      <DownloadBillButton orderId={row.original.id} />
    ),
  },
];

// ── Download bill button ──────────────────────────────────────────────────────
function DownloadBillButton({ orderId }: { orderId: string }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setLoading(true);
    try {
      await posApi.downloadBill(orderId);
      toast.success("Bill downloaded");
    } catch {
      toast.error("Failed to download bill.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDownload}
      disabled={loading}
      className="flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100 transition-colors disabled:opacity-50"
    >
      {loading ? <Spinner className="h-3 w-3" /> : (
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
        </svg>
      )}
      Bill
    </button>
  );
}

// ── Stats cards ───────────────────────────────────────────────────────────────
function StatsCards({ orders }: { orders: Order[] }) {
  const total = orders.reduce((s, o) => s + o.total, 0);
  const cash = orders.filter((o) => o.paymentMethod === "CASH").length;
  const card = orders.filter((o) => o.paymentMethod === "CARD").length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[
        { label: "Total Orders", value: orders.length, sub: "all time" },
        { label: "Total Revenue", value: fmt(total), sub: "all orders" },
        { label: "Cash Orders", value: cash, sub: "payments" },
        { label: "Card Orders", value: card, sub: "payments" },
      ].map((s) => (
        <Card key={s.label}>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.sub}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function OrdersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) { router.replace("/auth"); return; }
    ordersApi.getOrders({ take: 100 })
      .then((res) => setOrders(res.orders))
      .catch(() => {
        setError("Failed to load orders.");
        toast.error("Failed to load orders");
      })
      .finally(() => setLoading(false));
  }, [user, router]);

  if (!user) return null;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          All orders created through the POS system
        </p>
      </div>

      {/* Stats */}
      {!loading && !error && <StatsCards orders={orders} />}

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Table */}
      <DataTable
        columns={columns}
        data={orders}
        loading={loading}
        searchColumn="customer"
        searchPlaceholder="Search by customer name..."
        pageSize={10}
        emptyMessage="No orders yet. Create one from the POS system."
      />
    </div>
  );
}
