"use client";

import { useState } from "react";
import type { KitchenOrder } from "@/services/kitchen";

const CATEGORY_STYLES: Record<string, { bg: string; text: string; border: string; icon: string }> = {
  PASTRY: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", icon: "🥐" },
  BREAD:  { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200", icon: "🍞" },
  HOT_FOOD: { bg: "bg-red-50", text: "text-red-700", border: "border-red-200", icon: "🔥" },
};

function elapsed(createdAt: string): string {
  const diff = Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  return `${Math.floor(diff / 3600)}h`;
}

function isUrgent(createdAt: string): boolean {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000) > 300;
}

interface Props {
  order: KitchenOrder;
  onAccept: (id: string) => Promise<void>;
  onDone: (id: string) => Promise<void>;
}

export function KitchenOrderCard({ order, onAccept, onDone }: Props) {
  const [loading, setLoading] = useState(false);
  const urgent = isUrgent(order.createdAt);
  const cat = CATEGORY_STYLES[order.cookCategory] ?? { bg: "bg-zinc-50", text: "text-zinc-600", border: "border-zinc-200", icon: "🍽️" };

  const handleAction = async () => {
    setLoading(true);
    try {
      if (order.status === "PENDING") await onAccept(order.id);
      else if (order.status === "IN_PROGRESS") await onDone(order.id);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`flex flex-col rounded-2xl border bg-white shadow-sm transition-all ${
      urgent && order.status === "PENDING"
        ? "border-red-300 ring-1 ring-red-200"
        : order.status === "IN_PROGRESS"
        ? "border-amber-300"
        : "border-zinc-200"
    }`}>
      {/* Status bar */}
      <div className={`h-1 rounded-t-2xl ${
        order.status === "PENDING" ? "bg-blue-500" :
        order.status === "IN_PROGRESS" ? "bg-amber-500" : "bg-green-500"
      }`} />

      <div className="p-4">
        {/* Top: category + timer */}
        <div className="flex items-center justify-between mb-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cat.bg} ${cat.text} ${cat.border}`}>
            {cat.icon} {order.cookCategory}
          </span>
          <span className={`text-xs font-mono font-bold ${urgent ? "text-red-500" : "text-zinc-400"}`}>
            {elapsed(order.createdAt)} ago
          </span>
        </div>

        {/* Product + quantity */}
        <div className="mb-3">
          <h3 className="text-base font-bold text-zinc-900 leading-tight">{order.product.name}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl font-black text-amber-500">×{order.orderItem.quantity}</span>
            <span className="text-xs text-zinc-400">units</span>
          </div>
        </div>

        {/* Order details */}
        <div className="mb-4 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">Customer</span>
            <span className="text-xs font-semibold text-zinc-700">{order.order.customer.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">Order</span>
            <span className="text-xs font-mono text-zinc-500">#{order.order.id.slice(0, 8).toUpperCase()}</span>
          </div>
          {/* Assigned chef — prominently shown */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">Assigned Chef</span>
            {order.assignedChefName ? (
              <span className="text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                👨‍🍳 {order.assignedChefName}
              </span>
            ) : (
              <span className="text-xs text-zinc-400">Unassigned</span>
            )}
          </div>
          {order.acceptedAt && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400">Started</span>
              <span className="text-xs font-medium text-amber-600">
                {new Date(order.acceptedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          )}
        </div>

        {/* Action button */}
        {order.status !== "DONE" ? (
          <button
            onClick={handleAction}
            disabled={loading}
            className={`w-full rounded-xl py-2.5 text-sm font-bold transition-all disabled:opacity-50 ${
              order.status === "PENDING"
                ? "bg-blue-500 hover:bg-blue-600 text-white"
                : "bg-green-500 hover:bg-green-600 text-white"
            }`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Processing...
              </span>
            ) : order.status === "PENDING" ? "▶ Accept Order" : "✓ Mark as Done"}
          </button>
        ) : (
          <div className="w-full rounded-xl bg-green-50 border border-green-200 py-2.5 text-center text-sm font-bold text-green-600">
            ✓ Ready for Collection
          </div>
        )}
      </div>
    </div>
  );
}
