"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { reportsApi, type ReportSummary } from "@/services/reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { fmt } from "@/utils/format";

function StatCard({ label, value, sub, highlight }: { label: string; value: string | number; sub?: string; highlight?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className={`mt-1 text-2xl font-bold ${highlight ? "text-amber-600" : "text-foreground"}`}>{value}</p>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function ReportsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = async (f?: string, t?: string) => {
    setLoading(true);
    try {
      const data = await reportsApi.getSummary(f, t);
      setSummary(data);
    } catch {
      toast.error("Failed to load report data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) { router.replace("/auth"); return; }
    load();
  }, [user, router]);

  const handleFilter = () => load(from || undefined, to || undefined);
  const handleReset = () => { setFrom(""); setTo(""); load(); };

  if (!user) return null;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground mt-1">Sales analytics and business insights</p>
      </div>

      {/* Date filter */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">From</label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">To</label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            </div>
            <Button onClick={handleFilter} className="bg-amber-500 hover:bg-amber-600 text-white">Apply</Button>
            <Button variant="outline" onClick={handleReset}>Reset</Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="pt-5 space-y-2"><Skeleton className="h-3 w-20" /><Skeleton className="h-7 w-28" /></CardContent></Card>
          ))
        ) : (
          <>
            <StatCard label="Total Orders" value={summary?.totalOrders ?? 0} sub="in period" />
            <StatCard label="Total Revenue" value={fmt(summary?.totalRevenue ?? 0)} sub="gross sales" highlight />
            <StatCard label="Avg Order Value" value={fmt(summary?.avgOrderValue ?? 0)} sub="per transaction" />
            <StatCard label="Total Discounts" value={fmt(summary?.totalDiscount ?? 0)} sub="given out" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Revenue by payment */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Revenue by Payment Method</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-20 w-full" /> : (
              <div className="space-y-3">
                {Object.entries(summary?.revenueByPayment ?? {}).map(([method, amount]) => {
                  const total = Object.values(summary?.revenueByPayment ?? {}).reduce((a, b) => a + b, 0);
                  const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
                  return (
                    <div key={method}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{method === "CASH" ? "💵 Cash" : "💳 Card"}</span>
                        <span className="text-amber-600 font-semibold">{fmt(amount)} <span className="text-muted-foreground font-normal">({pct}%)</span></span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                {Object.keys(summary?.revenueByPayment ?? {}).length === 0 && (
                  <p className="text-sm text-muted-foreground">No data for this period</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Orders by status */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Orders by Status</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-20 w-full" /> : (
              <div className="space-y-2">
                {Object.entries(summary?.ordersByStatus ?? {}).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <Badge variant={status === "PAID" ? "default" : status === "CANCELLED" ? "destructive" : "secondary"}>
                      {status}
                    </Badge>
                    <span className="font-semibold">{count} orders</span>
                  </div>
                ))}
                {Object.keys(summary?.ordersByStatus ?? {}).length === 0 && (
                  <p className="text-sm text-muted-foreground">No data for this period</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top products */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Top 10 Products by Sales</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-40 w-full" /> : (
              <div className="space-y-2">
                {(summary?.topProducts ?? []).map((p, i) => (
                  <div key={p.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground w-5">{i + 1}.</span>
                      <span className="font-medium">{p.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">×{p.qty}</Badge>
                      <span className="text-amber-600 font-semibold w-20 text-right">{fmt(p.revenue)}</span>
                    </div>
                  </div>
                ))}
                {(summary?.topProducts ?? []).length === 0 && (
                  <p className="text-sm text-muted-foreground">No sales data for this period</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Daily revenue */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Daily Revenue</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-40 w-full" /> : (
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {(summary?.dailyRevenue ?? []).slice(-14).reverse().map((d) => {
                  const max = Math.max(...(summary?.dailyRevenue ?? []).map((x) => x.revenue), 1);
                  const pct = Math.round((d.revenue / max) * 100);
                  return (
                    <div key={d.date} className="flex items-center gap-3 text-sm">
                      <span className="text-xs text-muted-foreground w-24 flex-shrink-0">{d.date}</span>
                      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-amber-600 font-medium w-16 text-right">{fmt(d.revenue)}</span>
                    </div>
                  );
                })}
                {(summary?.dailyRevenue ?? []).length === 0 && (
                  <p className="text-sm text-muted-foreground">No daily data for this period</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
