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
    <Card className="flex-shrink-0 border-amber-200 bg-amber-50">
      <CardHeader className="py-1.5 px-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-xs text-amber-800 uppercase tracking-wide">
            Kitchen Queue
            {totalCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                {totalCount}
              </span>
            )}
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={fetchAll} disabled={loading}
            className="h-6 w-6 p-0 text-xs text-amber-600 hover:text-amber-800">
            {loading ? <Spinner className="h-3 w-3" /> : "↻"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-1.5 pt-0 pb-2 px-3 overflow-y-auto max-h-32">
        {ready.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
              ✓ Ready ({ready.length})
            </p>
            {ready.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded border border-green-300 bg-white px-2 py-1">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-green-900">
                    {item.product.name} <span className="font-normal text-green-700">×{item.orderItem.quantity}</span>
                    <span className="ml-1 text-green-600">· {item.order.customer.name}</span>
                  </p>
                </div>
                <Button size="sm" onClick={() => handleAcknowledge(item.id)}
                  disabled={acknowledging === item.id}
                  className="h-6 text-xs bg-green-600 hover:bg-green-700 text-white px-2">
                  {acknowledging === item.id ? <Spinner className="h-3 w-3" /> : "✓ Done"}
                </Button>
              </div>
            ))}
          </div>
        )}

        {cooking.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              🍳 Cooking ({cooking.length})
            </p>
            {cooking.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded border border-amber-200 bg-white px-2 py-1">
                <p className="truncate text-xs font-medium">
                  {item.product.name} <span className="text-muted-foreground">×{item.orderItem.quantity}</span>
                  <span className="ml-1 text-muted-foreground">· {item.order.customer.name}</span>
                </p>
                <Badge variant="secondary" className="text-xs h-5">Cooking</Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
