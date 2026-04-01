"use client";

import { useCallback, useEffect, useState } from "react";
import { posApi } from "@/services/pos";
import { useKitchenSocket } from "@/hooks/useKitchenSocket";
import type { ChefOrderPending } from "@/types/pos";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="border-amber-200 bg-amber-50">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm text-amber-800">
            Kitchen Queue
            {totalCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                {totalCount}
              </span>
            )}
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={fetchAll} disabled={loading}
            className="h-7 text-xs text-amber-600 hover:text-amber-800">
            {loading ? <Spinner className="h-3 w-3" /> : "↻"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        {ready.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
              ✓ Ready to collect ({ready.length})
            </p>
            {ready.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-green-300 bg-white px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-green-900">
                    {item.product.name} <span className="font-normal text-green-700">×{item.orderItem.quantity}</span>
                  </p>
                  <p className="text-xs text-green-700">
                    {item.order.customer.name} · #{item.order.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <Button size="sm" onClick={() => handleAcknowledge(item.id)}
                  disabled={acknowledging === item.id}
                  className="bg-green-600 hover:bg-green-700 text-white">
                  {acknowledging === item.id ? <Spinner className="h-3 w-3" /> : "✓ Done"}
                </Button>
              </div>
            ))}
          </div>
        )}

        {cooking.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              🍳 Being cooked ({cooking.length})
            </p>
            {cooking.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {item.product.name} <span className="text-muted-foreground">×{item.orderItem.quantity}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.order.customer.name} · #{item.order.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <Badge variant="secondary">Cooking</Badge>
              </div>
            ))}
          </div>
        )}

        <p className="text-center text-xs text-amber-600">orders update</p>
      </CardContent>
    </Card>
  );
}
