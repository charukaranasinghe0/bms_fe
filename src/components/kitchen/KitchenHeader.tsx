"use client";

import { useEffect, useState } from "react";
import type { KitchenStats } from "@/services/kitchen";

interface Props {
  stats: KitchenStats | null;
  lastUpdated: Date | null;
  onRefresh: () => void;
  loading: boolean;
  connected?: boolean;
}

export function KitchenHeader({ stats, lastUpdated, onRefresh, loading, connected }: Props) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="flex items-center justify-between bg-white border-b border-zinc-200 px-6 py-4 shadow-sm">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-xl shadow-sm">
          🍳
        </div>
        <div>
          <h1 className="text-base font-bold text-zinc-900 leading-tight">Kitchen Display</h1>
          <p className="text-xs text-amber-600 font-medium">Bakery Management System</p>
        </div>
      </div>

      {/* Status counts */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2">
          <div className="h-2 w-2 rounded-full bg-blue-500" />
          <span className="text-sm font-bold text-blue-700">{stats?.pending ?? 0}</span>
          <span className="text-xs text-blue-500">New</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2">
          <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
          <span className="text-sm font-bold text-amber-700">{stats?.inProgress ?? 0}</span>
          <span className="text-xs text-amber-500">Cooking</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2">
          <div className="h-2 w-2 rounded-full bg-green-500" />
          <span className="text-sm font-bold text-green-700">{stats?.done ?? 0}</span>
          <span className="text-xs text-green-500">Ready</span>
        </div>
      </div>

      {/* Clock + refresh */}
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-lg font-bold text-zinc-900 tabular-nums">
            {time.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </p>
          <p className="text-xs text-zinc-400">
            {time.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
          </p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 transition-colors disabled:opacity-50"
          title="Refresh"
        >
          <svg className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
        {lastUpdated && (
          <p className="text-xs text-zinc-400 hidden sm:block">
            {lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </div>
    </header>
  );
}
