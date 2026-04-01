"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { ordersApi } from "@/services/orders";
import { reportsApi, type ReportSummary } from "@/services/reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { fmt } from "@/utils/format";

function StatCard({ label, value, sub, color = "" }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className={`mt-1 text-3xl font-bold ${color || "text-foreground"}`}>{value}</p>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function StatSkeleton() {
  return (
    <Card>
      <CardContent className="pt-5 space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-3 w-16" />
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [recentOrders, setRecentOrders] = useState<{ id: string; customer: { name: string }; total: number; createdAt: string; status: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { router.replace("/auth"); return; }

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const from = today.toISOString();

    Promise.all([
      reportsApi.getSummary(),
      ordersApi.getOrders({ take: 5 }),
    ])
      .then(([s, o]) => {
        setSummary(s);
        setRecentOrders(o.orders as typeof recentOrders);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, router]);

  if (!user) return null;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Welcome back, {user.name} — here&apos;s your bakery at a glance
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Total Orders" value={summary?.totalOrders ?? 0} sub="all time" />
            <StatCard label="Total Revenue" value={fmt(summary?.totalRevenue ?? 0)} sub="all time" color="text-amber-600" />
            <StatCard label="Avg Order Value" value={fmt(summary?.avgOrderValue ?? 0)} sub="per order" />
            <StatCard label="Total Discounts" value={fmt(summary?.totalDiscount ?? 0)} sub="given out" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Payment breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Revenue by Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(summary?.revenueByPayment ?? {}).map(([method, amount]) => (
                  <div key={method} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span>{method === "CASH" ? "💵" : "💳"}</span>
                      <span className="text-sm font-medium">{method}</span>
                    </div>
                    <span className="font-semibold text-amber-600">{fmt(amount)}</span>
                  </div>
                ))}
                {Object.keys(summary?.revenueByPayment ?? {}).length === 0 && (
                  <p className="text-sm text-muted-foreground">No orders yet</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top products */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Top Products</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-6 w-full" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {(summary?.topProducts ?? []).slice(0, 5).map((p, i) => (
                  <div key={p.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground w-4">{i + 1}.</span>
                      <span className="font-medium">{p.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">×{p.qty}</Badge>
                      <span className="text-amber-600 font-medium">{fmt(p.revenue)}</span>
                    </div>
                  </div>
                ))}
                {(summary?.topProducts ?? []).length === 0 && (
                  <p className="text-sm text-muted-foreground">No sales data yet</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm">Recent Orders</CardTitle>
          <Link href="/orders" className="text-xs text-amber-600 hover:underline">View all →</Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : recentOrders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet. <Link href="/posbills" className="text-amber-600 hover:underline">Create one →</Link></p>
          ) : (
            <div className="space-y-2">
              {recentOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2 text-sm">
                  <div>
                    <span className="font-medium">{order.customer.name}</span>
                    <span className="ml-2 font-mono text-xs text-muted-foreground">#{order.id.slice(0, 8).toUpperCase()}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{order.status}</Badge>
                    <span className="font-semibold text-amber-600">{fmt(order.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { href: "/posbills", label: "🧾 New Order", desc: "Open POS" },
          { href: "/products", label: "📦 Products", desc: "Manage catalog" },
          { href: "/customers", label: "👥 Customers", desc: "Register customer" },
          { href: "/reports", label: "📊 Reports", desc: "View analytics" },
        ].map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="hover:border-amber-300 hover:shadow-sm transition-all cursor-pointer">
              <CardContent className="pt-4 pb-3">
                <p className="font-semibold text-sm">{link.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{link.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
