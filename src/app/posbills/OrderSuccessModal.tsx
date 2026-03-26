"use client";

import { useEffect, useState } from "react";
import { posApi } from "@/services/pos";
import type { Order } from "@/types/pos";

function fmt(n: number) {
  return `$${n.toFixed(2)}`;
}

export function OrderSuccessModal({
  order,
  onClose,
}: {
  order: Order;
  onClose: () => void;
}) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const [downloading, setDownloading] = useState(false);

  const handleDownloadBill = async () => {
    setDownloading(true);
    try {
      await posApi.downloadBill(order.id);
    } catch {
      alert("Failed to download bill. Please try again.");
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
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="rounded-t-2xl bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-2xl">
              ✓
            </div>
            <div>
              <p className="text-lg font-bold">Order Placed!</p>
              <p className="text-sm text-amber-100">#{shortId}</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          {/* Customer */}
          <div className="flex items-center justify-between rounded-lg bg-zinc-50 px-4 py-3">
            <div>
              <p className="text-xs text-zinc-500">Customer</p>
              <p className="font-semibold text-zinc-900">{order.customer.name}</p>
              <p className="text-sm text-zinc-500">{order.customer.phone}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-500">Payment</p>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                order.paymentMethod === "CASH"
                  ? "bg-green-100 text-green-700"
                  : "bg-blue-100 text-blue-700"
              }`}>
                {order.paymentMethod === "CASH" ? "💵" : "💳"} {order.paymentMethod}
              </span>
            </div>
          </div>

          {/* Items */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">Items</p>
            <ul className="space-y-1">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between text-sm">
                  <span className="text-zinc-700">
                    {item.product?.name ?? `Product`} × {item.quantity}
                  </span>
                  <span className="font-medium text-zinc-900">
                    {fmt(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Totals */}
          <div className="space-y-1 rounded-lg border border-zinc-100 bg-zinc-50 px-4 py-3 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span><span>{fmt(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span><span>−{fmt(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-zinc-200 pt-1 font-bold text-zinc-900">
              <span>Total Paid</span>
              <span className="text-amber-600 text-base">{fmt(order.total)}</span>
            </div>
          </div>

          {/* Notification note */}
          <p className="text-center text-xs text-zinc-400">
            Receipt sent to customer via email & SMS (if configured)
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 border-t border-zinc-100 px-6 py-4">
          <button
            onClick={handleDownloadBill}
            disabled={downloading}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-100 transition-colors disabled:opacity-50"
          >
            {downloading ? (
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
              </svg>
            )}
            {downloading ? "Downloading..." : "Download Bill"}
          </button>
          <button
            onClick={onClose}
            className="flex flex-1 items-center justify-center rounded-xl bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700 transition-colors"
          >
            New Order
          </button>
        </div>
      </div>
    </div>
  );
}
