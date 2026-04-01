"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ordersApi } from "@/services/orders";
import { reportsApi, type ReportSummary } from "@/services/reports";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { fmt } from "@/utils/format";

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, icon, accent = false }: {
  label: string; value: string | number; sub?: string; icon: string; accent?: boolean;
}) {
  return (
    <Card className={`border-0 shadow-sm ${accent ? "bg-amber-500 text-white" : "bg-white"}`}>
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wide ${accent ? "text-amber-100" : "text-muted-foreground"}`}>{label}</p>
            <p className={`mt-1.5 text-3xl font-bold ${accent ? "text-white" : "text-foreground"}`}>{value}</p>
            {sub && <p className={`mt-0.5 text-xs ${accent ? "text-amber-100" : "text-muted-foreground"}`}>{sub}</p>}
          </div>
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${accent ? "bg-white/20" : "bg-amber-50"}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Quick action card ─────────────────────────────────────────────────────────
function ActionCard({ href, icon, label, desc, dark = false }: {
  href: string; icon: string; label: string; desc: string; dark?: boolean;
}) {
  return (
    <Link href={href}>
      <div className={`flex items-center gap-3 rounded-xl p-4 transition-all hover:scale-[1.02] cursor-pointer shadow-sm ${
        dark ? "bg-[#1c1a14] text-white" : "bg-amber-500 text-white"
      }`}>
        <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-xl ${
          dark ? "bg-white/10" : "bg-white/20"
        }`}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-sm leading-tight">{label}</p>
          <p className={`text-xs mt-0.5 ${dark ? "text-white/60" : "text-white/80"}`}>{desc}</p>
        </div>
      </div>
    </Link>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user, ready } = useRequireAuth();
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [recentOrders, setRecentOrders] = useState<{
    id: string; customer: { name: string }; total: number; createdAt: string; status: string; paymentMethod: string;
  }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready || !user) return;
    Promise.all([reportsApi.getSummary(), ordersApi.getOrders({ take: 5 })])
      .then(([s, o]) => {
        setSummary(s);
        setRecentOrders(o.orders as typeof recentOrders);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [ready, user]);

  if (!ready || !user) return null;

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="min-h-screen bg-zinc-50 p-6 space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1c1a14]">
            Welcome back, {user.name} 👋
          </h1>
          <p className="text-sm text-amber-700/70 mt-0.5">{today}</p>
        </div>
        <Link href="/posbills">
          <div className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-600 transition-colors">
            <span>🧾</span> New Order
          </div>
        </Link>
      </div>

      {/* Hero section — matches reference layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left: welcome banner */}
        <div className="lg:col-span-1 rounded-2xl bg-white p-6 shadow-sm flex flex-col justify-between min-h-[180px]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-500 mb-2">Bakery Management Suite</p>
            <h2 className="text-xl font-bold text-[#1c1a14] leading-snug">
              Streamlining Your Artisan Bakery Operations
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              A unified platform for managing products, customers, and staff performance.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-muted-foreground">System Online</span>
          </div>
        </div>

        {/* Middle: today's stats */}
        <div className="lg:col-span-1 rounded-2xl bg-amber-900 p-6 shadow-sm text-white">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-3">Today&apos;s Summary</p>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-32 bg-white/10" />
              <Skeleton className="h-6 w-24 bg-white/10" />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-white/60">Total Orders</span>
                <span className="text-xl font-bold text-amber-400">{summary?.totalOrders ?? 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-white/60">Revenue</span>
                <span className="text-xl font-bold text-amber-400">{fmt(summary?.totalRevenue ?? 0)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-white/60">Avg Order</span>
                <span className="text-xl font-bold text-white">{fmt(summary?.avgOrderValue ?? 0)}</span>
              </div>
              <div className="h-px bg-white/10 my-1" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-white/60">Discounts Given</span>
                <span className="text-sm font-semibold text-green-400">−{fmt(summary?.totalDiscount ?? 0)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right: quick actions */}
        <div className="lg:col-span-1 space-y-3">
          <ActionCard href="/products" icon="📦" label="Manage Products" desc="Update inventory, add new items, edit pricing" />
          <ActionCard href="/orders" icon="📋" label="View Orders" desc="Process customer purchases and track status" dark />
          <ActionCard href="/chefs" icon="👨‍🍳" label="Staff Portal" desc="Chef availability and kitchen queue" dark />
        </div>
      </div>

      {/* KPI stats row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="border-0 shadow-sm">
              <CardContent className="pt-5 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-8 w-28" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <StatCard label="Total Orders" value={summary?.totalOrders ?? 0} sub="all time" icon="🧾" accent />
            <StatCard label="Total Revenue" value={fmt(summary?.totalRevenue ?? 0)} sub="gross sales" icon="💰" />
            <StatCard label="Avg Order" value={fmt(summary?.avgOrderValue ?? 0)} sub="per transaction" icon="📊" />
            <StatCard label="Discounts" value={fmt(summary?.totalDiscount ?? 0)} sub="total given" icon="🏷️" />
          </>
        )}
      </div>

      {/* Bottom: recent orders + payment breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Recent orders */}
        <div className="lg:col-span-2 rounded-2xl bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h3 className="font-semibold text-sm text-foreground">Recent Orders</h3>
            <Link href="/orders" className="text-xs text-amber-600 hover:underline font-medium">View all →</Link>
          </div>
          <div className="divide-y divide-border">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-5 py-3">
                  <Skeleton className="h-4 w-full" />
                </div>
              ))
            ) : recentOrders.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm text-muted-foreground">No orders yet.</p>
                <Link href="/posbills" className="text-xs text-amber-600 hover:underline mt-1 block">Create your first order →</Link>
              </div>
            ) : (
              recentOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-50 text-sm">
                      {order.paymentMethod === "CASH" ? "💵" : "💳"}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{order.customer.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">#{order.id.slice(0, 8).toUpperCase()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={order.status === "PAID" ? "default" : "secondary"} className="text-xs">
                      {order.status}
                    </Badge>
                    <span className="font-bold text-amber-600 text-sm">{fmt(order.total)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Payment breakdown + top products */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white shadow-sm p-5">
            <h3 className="font-semibold text-sm mb-3">Payment Methods</h3>
            {loading ? <Skeleton className="h-16 w-full" /> : (
              <div className="space-y-3">
                {Object.entries(summary?.revenueByPayment ?? {}).map(([method, amount]) => {
                  const total = Object.values(summary?.revenueByPayment ?? {}).reduce((a, b) => a + b, 0);
                  const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
                  return (
                    <div key={method}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium">{method === "CASH" ? "💵 Cash" : "💳 Card"}</span>
                        <span className="text-amber-600 font-semibold">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-amber-100 overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                {Object.keys(summary?.revenueByPayment ?? {}).length === 0 && (
                  <p className="text-xs text-muted-foreground">No data yet</p>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white shadow-sm p-5">
            <h3 className="font-semibold text-sm mb-3">Top Products</h3>
            {loading ? <Skeleton className="h-24 w-full" /> : (
              <div className="space-y-2">
                {(summary?.topProducts ?? []).slice(0, 4).map((p, i) => (
                  <div key={p.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground w-4">{i + 1}.</span>
                      <span className="font-medium truncate max-w-[100px]">{p.name}</span>
                    </div>
                    <span className="text-amber-600 font-semibold">×{p.qty}</span>
                  </div>
                ))}
                {(summary?.topProducts ?? []).length === 0 && (
                  <p className="text-xs text-muted-foreground">No sales yet</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
