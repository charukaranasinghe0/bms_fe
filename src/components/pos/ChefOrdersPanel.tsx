"use client";

import { useCallback, useEffect, useState } from "react";
import { posApi } from "@/services/pos";
import type { ChefOrderPending } from "@/types/pos";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/Spinner";

const POLL_INTERVAL = 15000;

export function ChefOrdersPanel({ onChefAvailable }: { onChefAvailable?: () => void }) {
  const [cooking, setCooking] = useState<ChefOrderPending[]>([]);
  const [ready, setReady] = useState<ChefOrderPending[]>([]);
  const [loading, setLoading] = useState(false);
  const [acknowledging, setAcknowledging] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [pendingData, readyData] = await Promise.all([
        posApi.getPendingChefOrders(),
        posApi.getReadyChefOrders(),
      ]);
      setCooking(pendingData);
      setReady(readyData);
    } catch {
      // non-critical
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchAll]);

  // Cashier acknowledges a ready item → chef becomes AVAILABLE
  const handleAcknowledge = async (id: string) => {
    setAcknowledging(id);
    try {
      await posApi.completeChefOrder(id);
      setReady((prev) => prev.filter((i) => i.id !== id));
      onChefAvailable?.();
    } catch {
      alert("Failed to acknowledge. Please try again.");
    } finally {
      setAcknowledging(null);
    }
  };

  const totalCount = cooking.length + ready.length;
  if (totalCount === 0 && !loading) return null;

  return (
    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-amber-800">Kitchen Queue</span>
          {totalCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
              {totalCount}
            </span>
          )}
        </div>
        <button
          onClick={fetchAll}
          disabled={loading}
          className="text-xs text-amber-600 hover:text-amber-800 disabled:opacity-50"
        >
          {loading ? <Spinner className="h-3 w-3" /> : "↻"}
        </button>
      </div>

      {/* Ready items — needs cashier action */}
      {ready.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
            ✓ Ready to collect ({ready.length})
          </p>
          {ready.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-green-300 bg-green-50 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-green-900">
                  {item.product.name}{" "}
                  <span className="font-normal text-green-700">×{item.orderItem.quantity}</span>
                </p>
                <p className="text-xs text-green-700">
                  {item.order.customer.name} · #{item.order.id.slice(0, 8).toUpperCase()}
                </p>
              </div>
              <button
                onClick={() => handleAcknowledge(item.id)}
                disabled={acknowledging === item.id}
                className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {acknowledging === item.id ? <Spinner className="h-3 w-3" /> : "✓ Done"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Cooking items — chef is working */}
      {cooking.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
            🍳 Being cooked ({cooking.length})
          </p>
          {cooking.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900">
                  {item.product.name}{" "}
                  <span className="text-zinc-400">×{item.orderItem.quantity}</span>
                </p>
                <p className="text-xs text-zinc-500">
                  {item.order.customer.name} · #{item.order.id.slice(0, 8).toUpperCase()}
                </p>
              </div>
              <Badge variant="secondary">Cooking</Badge>
            </div>
          ))}
        </div>
      )}

      <p className="text-center text-xs text-amber-600">
        Refreshes every 15s
      </p>
    </div>
  );
}
