"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { posApi } from "@/services/pos";
import type { Order } from "@/types/pos";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/Spinner";
import { fmt } from "@/utils/format";

export function OrderSuccessModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleDownloadBill = async () => {
    setDownloading(true);
    try {
      await posApi.downloadBill(order.id);
      toast.success("Bill downloaded successfully");
    } catch {
      toast.error("Failed to download bill. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const shortId = order.id.slice(0, 8).toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-md rounded-2xl bg-background shadow-2xl">
        {/* Header */}
        <div className="rounded-t-2xl bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-2xl">✓</div>
            <div>
              <p className="text-lg font-bold">Order Placed!</p>
              <p className="text-sm text-amber-100">#{shortId}</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-4">
          {/* Customer + Payment */}
          <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
            <div>
              <p className="text-xs text-muted-foreground">Customer</p>
              <p className="font-semibold">{order.customer.name}</p>
              <p className="text-sm text-muted-foreground">{order.customer.phone}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Payment</p>
              <Badge variant={order.paymentMethod === "CASH" ? "secondary" : "outline"}>
                {order.paymentMethod === "CASH" ? "💵" : "💳"} {order.paymentMethod}
              </Badge>
            </div>
          </div>

          {/* Items */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Items</p>
            <ul className="space-y-1">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between text-sm">
                  <span className="text-foreground">{item.product?.name ?? "Product"} × {item.quantity}</span>
                  <span className="font-medium">{fmt(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Totals */}
          <div className="space-y-1 rounded-lg border bg-muted/30 px-4 py-3 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span><span>{fmt(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span><span>−{fmt(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-1 font-bold">
              <span>Total Paid</span>
              <span className="text-amber-600 text-base">{fmt(order.total)}</span>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Receipt sent to customer via email & SMS (if configured)
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 border-t px-6 py-4">
          <Button
            variant="outline"
            onClick={handleDownloadBill}
            disabled={downloading}
            className="flex-1 border-amber-300 text-amber-700 hover:bg-amber-50"
          >
            {downloading ? (
              <><Spinner className="h-4 w-4 mr-2" /> Downloading...</>
            ) : (
              <>
                <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
                </svg>
                Download Bill
              </>
            )}
          </Button>
          <Button onClick={onClose} className="flex-1 bg-zinc-900 hover:bg-zinc-700 text-white">
            New Order
          </Button>
        </div>
      </div>
    </div>
  );
}
