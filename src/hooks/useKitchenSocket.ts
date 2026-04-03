"use client";

import { useEffect, useRef, useCallback } from "react";
import { io, type Socket } from "socket.io-client";
import type { KitchenOrder, KitchenChef } from "@/services/kitchen";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ?? "http://localhost:4000";

interface KitchenSocketEvents {
  onNewOrder: (order: KitchenOrder) => void;
  onOrderUpdated: (order: KitchenOrder) => void;
  onOrderRemoved: (data: { id: string }) => void;
  onChefUpdated: (chef: KitchenChef) => void;
  onProductUpdated?: (product: { id: string; name: string; isAvailable: boolean }) => void;
}

export function useKitchenSocket(events: KitchenSocketEvents) {
  const socketRef = useRef<Socket | null>(null);
  const eventsRef = useRef(events);

  // Keep events ref up to date without reconnecting
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  const connect = useCallback(() => {
    if (socketRef.current?.connected) return;

    const socket = io(`${SOCKET_URL}/kitchen`, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socket.on("connect", () => {
      console.log("[Kitchen WS] Connected:", socket.id);
    });

    socket.on("disconnect", (reason) => {
      console.log("[Kitchen WS] Disconnected:", reason);
    });

    socket.on("kitchen:order:new", (order: KitchenOrder) => {
      eventsRef.current.onNewOrder(order);
    });

    socket.on("kitchen:order:updated", (order: KitchenOrder) => {
      eventsRef.current.onOrderUpdated(order);
    });

    socket.on("kitchen:order:removed", (data: { id: string }) => {
      eventsRef.current.onOrderRemoved(data);
    });

    socket.on("kitchen:chef:updated", (chef: KitchenChef) => {
      eventsRef.current.onChefUpdated(chef);
    });

    socket.on("kitchen:product:updated", (product: { id: string; name: string; isAvailable: boolean }) => {
      eventsRef.current.onProductUpdated?.(product);
    });

    socketRef.current = socket;
  }, []);

  useEffect(() => {
    connect();
    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [connect]);

  return {
    isConnected: () => socketRef.current?.connected ?? false,
  };
}
