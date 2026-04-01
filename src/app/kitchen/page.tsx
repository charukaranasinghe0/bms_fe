"use client";

import { useCallback, useEffect, useState } from "react";
import { kitchenApi, type KitchenOrder, type KitchenStats, type KitchenChef } from "@/services/kitchen";
import { useKitchenSocket } from "@/hooks/useKitchenSocket";
import { KitchenHeader } from "@/components/kitchen/KitchenHeader";
import { KitchenColumn } from "@/components/kitchen/KitchenColumn";
import { KitchenChefRoster } from "@/components/kitchen/KitchenChefRoster";

export default function KitchenPage() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [chefs, setChefs] = useState<KitchenChef[]>([]);
  const [stats, setStats] = useState<KitchenStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [chefsLoading, setChefsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  // Initial data load
  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [ordersData, statsData, chefsData] = await Promise.all([
        kitchenApi.getActiveOrders(),
        kitchenApi.getStats(),
        kitchenApi.getChefs(),
      ]);
      setOrders(ordersData);
      setStats(statsData);
      setChefs(chefsData);
      setLastUpdated(new Date());
    } catch {
      setError("Failed to connect to kitchen server.");
    } finally {
      setLoading(false);
      setChefsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // WebSocket — real-time updates
  useKitchenSocket({
    onNewOrder: (order) => {
      setConnected(true);
      setOrders((prev) => {
        // Avoid duplicates
        if (prev.find((o) => o.id === order.id)) return prev;
        return [...prev, order];
      });
      setStats((prev) => prev ? { ...prev, pending: prev.pending + 1, total: prev.total + 1 } : prev);
      setLastUpdated(new Date());
    },

    onOrderUpdated: (order) => {
      setConnected(true);
      setOrders((prev) =>
        prev.map((o) => o.id === order.id ? { ...o, ...order } : o)
      );
      // Update stats based on status transition
      setStats((prev) => {
        if (!prev) return prev;
        if (order.status === "IN_PROGRESS") {
          return { ...prev, pending: Math.max(0, prev.pending - 1), inProgress: prev.inProgress + 1 };
        }
        if (order.status === "DONE") {
          return { ...prev, inProgress: Math.max(0, prev.inProgress - 1), done: prev.done + 1 };
        }
        return prev;
      });
      setLastUpdated(new Date());
    },

    onOrderRemoved: ({ id }) => {
      setConnected(true);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      setStats((prev) => prev ? { ...prev, done: Math.max(0, prev.done - 1), total: Math.max(0, prev.total - 1) } : prev);
      setLastUpdated(new Date());
    },

    onChefUpdated: (chef) => {
      setConnected(true);
      setChefs((prev) =>
        prev.map((c) => c.id === chef.id ? { ...c, status: chef.status } : c)
      );
      setLastUpdated(new Date());
    },
  });

  const handleAccept = async (id: string) => {
    await kitchenApi.acceptOrder(id);
    // Optimistic update — WS will confirm
    setOrders((prev) =>
      prev.map((o) => o.id === id ? { ...o, status: "IN_PROGRESS" as const, acceptedAt: new Date().toISOString() } : o)
    );
  };

  const handleDone = async (id: string) => {
    await kitchenApi.markDone(id);
    // Optimistic update — WS will confirm
    setOrders((prev) =>
      prev.map((o) => o.id === id ? { ...o, status: "DONE" as const, completedAt: new Date().toISOString() } : o)
    );
    // Remove after 3s — cashier will acknowledge on POS
    setTimeout(() => {
      setOrders((prev) => prev.filter((o) => o.id !== id));
    }, 3000);
  };

  const pending = orders.filter((o) => o.status === "PENDING");
  const inProgress = orders.filter((o) => o.status === "IN_PROGRESS");
  const done = orders.filter((o) => o.status === "DONE");

  return (
    <div className="flex h-screen flex-col bg-zinc-50 overflow-hidden">
      <KitchenHeader
        stats={stats}
        lastUpdated={lastUpdated}
        onRefresh={fetchAll}
        loading={loading}
        connected={connected}
      />

      {error && (
        <div className="bg-red-50 border-b border-red-200 px-6 py-2 text-sm text-red-600 text-center">
          {error}
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <KitchenChefRoster chefs={chefs} loading={chefsLoading} />

        {loading && orders.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-amber-500" />
              <p className="text-sm text-zinc-400">Loading kitchen orders...</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 gap-4 overflow-hidden p-4">
            <div className="flex-1 flex flex-col min-h-0">
              <KitchenColumn title="New Orders" status="PENDING" orders={pending}
                onAccept={handleAccept} onDone={handleDone}
                accentClass="bg-blue-500" emptyMessage="No new orders" />
            </div>
            <div className="flex-1 flex flex-col min-h-0">
              <KitchenColumn title="Cooking" status="IN_PROGRESS" orders={inProgress}
                onAccept={handleAccept} onDone={handleDone}
                accentClass="bg-amber-500" emptyMessage="Nothing cooking" />
            </div>
            <div className="flex-1 flex flex-col min-h-0">
              <KitchenColumn title="Ready for Collection" status="DONE" orders={done}
                onAccept={handleAccept} onDone={handleDone}
                accentClass="bg-green-600" emptyMessage="No ready items" />
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-zinc-200 bg-white px-6 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`h-2 w-2 rounded-full ${connected ? "bg-green-500 animate-pulse" : "bg-zinc-300"}`} />
          <p className="text-xs text-zinc-400">
            {connected ? "Live — real-time updates via WebSocket" : "Connecting..."}
          </p>
        </div>
        <p className="text-xs text-zinc-400">
          {orders.length === 0 && !loading ? "✓ All caught up" : `${orders.length} active order${orders.length !== 1 ? "s" : ""}`}
        </p>
      </div>
    </div>
  );
}
