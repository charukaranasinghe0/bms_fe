"use client";

import { useCallback, useEffect, useState } from "react";
import { posApi } from "@/services/pos";
import { useKitchenSocket } from "@/hooks/useKitchenSocket";
import type { ChefOrderPending } from "@/types/pos";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "sonner";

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

  // Initial load
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // WebSocket — real-time updates from kitchen
  useKitchenSocket({
    onNewOrder: () => {
      // New order placed — refresh cooking list
      fetchAll();
    },
    onOrderUpdated: (order) => {
      if (order.status === "DONE") {
        // Chef marked done — move to ready
        fetchAll();
      } else if (order.status === "IN_PROGRESS") {
        // Chef accepted — update cooking list
        fetchAll();
      }
    },
    onOrderRemoved: () => {
      // Acknowledged — refresh both lists
      fetchAll();
    },
    onChefUpdated: () => {
      // Chef status changed — trigger parent refresh
      onChefAvailable?.();
    },
  });

  const handleAcknowledge = async (id: string) => {
    setAcknowledging(id);
    try {
      await posApi.completeChefOrder(id);
      setReady((prev) => prev.filter((i) => i.id !== id));
      onChefAvailable?.();
    } catch {
      toast.error("Failed to acknowledge. Please try again.");
    } finally {
      setAcknowledging(null);
    }
  };

  const totalCount = cooking.length + ready.length;
  if (totalCount === 0 && !loading) return null;

  return (
    <Card className="shrink-0 border-amber-200 bg-amber-50 flex flex-col h-full overflow-hidden">
      {/* Compact header — single line, minimal height */}
      <div className="flex items-center justify-between px-3 py-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-800">Kitchen Queue</span>
          {totalCount > 0 && (
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-white leading-none">
              {totalCount}
            </span>
          )}
        </div>
        <button onClick={fetchAll} disabled={loading}
          className="text-amber-500 hover:text-amber-700 transition-colors disabled:opacity-50">
          {loading ? <Spinner className="h-2.5 w-2.5" /> : <span className="text-xs">↻</span>}
        </button>
      </div>

      {/* Items — ultra-compact rows */}
      <div className="overflow-y-auto flex-1 px-2 py-1 space-y-0.5">
        {ready.length > 0 && (
          <>
            <p className="text-[9px] font-bold uppercase tracking-wider text-green-700 px-1 pt-0.5">
              ✓ Ready ({ready.length})
            </p>
            {ready.map((item) => (
              <div key={item.id} className="flex items-center gap-1.5 rounded border border-green-200 bg-white px-2 py-0.5">
                <div className="min-w-0 flex-1 leading-tight">
                  <span className="text-[11px] font-semibold text-zinc-900">{item.product.name}</span>
                  <span className="text-[10px] text-zinc-400"> ×{item.orderItem.quantity}</span>
                  <span className="text-[10px] text-zinc-400"> · {item.order.customer.name}</span>
                </div>
                <Button size="sm" onClick={() => handleAcknowledge(item.id)}
                  disabled={acknowledging === item.id}
                  className="h-5 shrink-0 text-[10px] bg-green-600 hover:bg-green-700 text-white px-1.5 py-0">
                  {acknowledging === item.id ? <Spinner className="h-2.5 w-2.5" /> : "✓"}
                </Button>
              </div>
            ))}
          </>
        )}

        {cooking.length > 0 && (
          <>
            <p className="text-[9px] font-bold uppercase tracking-wider text-amber-700 px-1 pt-0.5">
              🍳 Cooking ({cooking.length})
            </p>
            {cooking.map((item) => (
              <div key={item.id} className="flex items-center gap-1.5 rounded border border-amber-200 bg-white px-2 py-0.5">
                <div className="min-w-0 flex-1 leading-tight">
                  <span className="text-[11px] font-medium text-zinc-900">{item.product.name}</span>
                  <span className="text-[10px] text-zinc-400"> ×{item.orderItem.quantity}</span>
                  <span className="text-[10px] text-zinc-400"> · {item.order.customer.name}</span>
                </div>
                <Badge variant="secondary" className="text-[9px] h-4 px-1 shrink-0">cooking</Badge>
              </div>
            ))}
          </>
        )}
      </div>
    </Card>
  );
}
