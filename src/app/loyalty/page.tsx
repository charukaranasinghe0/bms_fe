"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  customerProfileApi,
  type CustomerProfile,
  type LoyaltyTransaction,
  CUSTOMER_TYPE_LABELS,
} from "@/services/customerProfile";
import { tierEngineApi, type LoyaltyTier } from "@/services/tierEngine";
import { customersApi } from "@/services/customers";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";
import { fmt } from "@/utils/format";
import type { Customer } from "@/types/pos";

// ── Tier Card — fully dynamic ─────────────────────────────────────────────────
const TIER_COLORS = [
  { bg: "bg-amber-50 border-amber-200",   text: "text-amber-700" },
  { bg: "bg-blue-50 border-blue-200",     text: "text-blue-700" },
  { bg: "bg-purple-50 border-purple-200", text: "text-purple-700" },
  { bg: "bg-green-50 border-green-200",   text: "text-green-700" },
  { bg: "bg-rose-50 border-rose-200",     text: "text-rose-700" },
];

function TierCard({ profile, tiers }: { profile: CustomerProfile; tiers: LoyaltyTier[] }) {
  const sorted = [...tiers].sort((a, b) => a.minPoints - b.minPoints);
  const currentIdx = sorted.findIndex((t) => t.name === (profile.tierName ?? profile.customerType));
  const current = sorted[currentIdx] ?? sorted[0];
  const next    = sorted[currentIdx + 1] ?? null;
  const color   = TIER_COLORS[currentIdx % TIER_COLORS.length] ?? TIER_COLORS[0];

  const pct = next
    ? Math.min(100, Math.round((profile.lifetimePoints / next.minPoints) * 100))
    : 100;

  const perks = current?.perksConfig as { free_coffee?: boolean; birthday_discount?: number } | undefined;

  return (
    <Card className={`border ${color.bg}`}>
      <CardContent className="pt-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Current Tier</p>
            <p className={`text-2xl font-bold ${color.text}`}>{current?.name ?? "—"}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Multiplier</p>
            <p className={`text-xl font-bold ${color.text}`}>{Number(current?.pointMultiplier ?? 1)}×</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border bg-white/60 p-3 text-center">
            <p className="text-xs text-muted-foreground">Available Points</p>
            <p className="text-2xl font-bold text-amber-600">{profile.currentPoints}</p>
          </div>
          <div className="rounded-lg border bg-white/60 p-3 text-center">
            <p className="text-xs text-muted-foreground">Lifetime Points</p>
            <p className="text-2xl font-bold">{profile.lifetimePoints}</p>
          </div>
        </div>

        {perks?.free_coffee && (
          <div className="flex items-center gap-2 rounded-lg border border-purple-200 bg-purple-50 px-3 py-2">
            <span>☕</span>
            <p className="text-sm font-semibold text-purple-700">Free daily coffee — {current?.name} perk</p>
          </div>
        )}
        {perks?.birthday_discount ? (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2">
            <span>🎂</span>
            <p className="text-sm font-semibold text-green-700">{perks.birthday_discount}% birthday discount</p>
          </div>
        ) : null}

        {profile.availableDiscount > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
            <p className="text-sm font-semibold text-amber-800">🎁 Redeemable discount</p>
            <p className="text-xs text-amber-700">
              {profile.redeemableBlocks} × {profile.redeemableBlocks > 0 ? Math.round(profile.availableDiscount / profile.redeemableBlocks) : 0} = {fmt(profile.availableDiscount)} off
            </p>
          </div>
        )}

        {next && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progress to {next.name}</span>
              <span>{profile.lifetimePoints} / {next.minPoints} pts</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${color.text.replace("text-", "bg-")}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground text-right">
              {Math.max(0, next.minPoints - profile.lifetimePoints)} pts to go
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Transaction History Table ─────────────────────────────────────────────────
const TX_TYPE_STYLES: Record<string, { label: string; color: string }> = {
  EARNED:   { label: "Earned",   color: "bg-green-100 text-green-700" },
  REDEEMED: { label: "Redeemed", color: "bg-red-100 text-red-700" },
  ADJUSTED: { label: "Adjusted", color: "bg-blue-100 text-blue-700" },
};

const txColumns: ColumnDef<LoyaltyTransaction>[] = [
  {
    accessorKey: "createdAt",
    header: "Date",
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground">
        {new Date(row.original.createdAt).toLocaleString()}
      </span>
    ),
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }) => {
      const s = TX_TYPE_STYLES[row.original.type] ?? { label: row.original.type, color: "" };
      return (
        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${s.color}`}>
          {s.label}
        </span>
      );
    },
  },
  {
    accessorKey: "points",
    header: "Points",
    cell: ({ row }) => {
      const pts = row.original.points;
      return (
        <span className={`font-bold ${pts > 0 ? "text-green-600" : "text-red-600"}`}>
          {pts > 0 ? `+${pts}` : pts}
        </span>
      );
    },
  },
  {
    accessorKey: "note",
    header: "Note",
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">{row.original.note ?? "—"}</span>
    ),
  },
  {
    accessorKey: "orderId",
    header: "Order",
    cell: ({ row }) =>
      row.original.orderId ? (
        <span className="font-mono text-xs">#{row.original.orderId.slice(0, 8).toUpperCase()}</span>
      ) : (
        <span className="text-muted-foreground text-xs">—</span>
      ),
  },
];

// ── Customer Selector ─────────────────────────────────────────────────────────
function CustomerSelector({
  onSelect,
}: {
  onSelect: (c: Customer) => void;
}) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!search.trim()) return;
    setLoading(true);
    try {
      const all = await customersApi.list();
      setResults(
        all.filter(
          (c) =>
            c.name.toLowerCase().includes(search.toLowerCase()) ||
            c.phone.includes(search),
        ),
      );
    } catch {
      toast.error("Search failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="flex-1"
        />
        <Button
          onClick={handleSearch}
          disabled={loading}
          className="bg-amber-500 hover:bg-amber-600 text-white"
        >
          {loading ? <Spinner className="h-4 w-4" /> : "Search"}
        </Button>
      </div>
      {results.length > 0 && (
        <ul className="rounded-lg border divide-y">
          {results.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between px-4 py-2 hover:bg-muted/50 cursor-pointer"
              onClick={() => onSelect(c)}
            >
              <div>
                <p className="font-medium text-sm">{c.name}</p>
                <p className="text-xs text-muted-foreground">{c.phone}</p>
              </div>
              <Badge variant="outline">{c.loyaltyPoints ?? 0} pts</Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function LoyaltyPage() {
  const { user, ready } = useRequireAuth();
  const isAdmin = user?.role === "ADMIN";

  const [activeTiers, setActiveTiers]     = useState<LoyaltyTier[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [profile, setProfile]             = useState<CustomerProfile | null>(null);
  const [transactions, setTransactions]   = useState<LoyaltyTransaction[]>([]);
  const [txTotal, setTxTotal]             = useState(0);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [adjustDelta, setAdjustDelta]     = useState("");
  const [adjusting, setAdjusting]         = useState(false);

  useEffect(() => {
    if (ready && user) {
      tierEngineApi.listTiers().then(setActiveTiers).catch(() => {});
    }
  }, [ready, user]);

  const loadProfile = useCallback(async (id: string) => {
    setLoadingProfile(true);
    try {
      const [p, txData] = await Promise.all([
        customerProfileApi.getProfile(id),
        customerProfileApi.getTransactions(id, 0, 50),
      ]);
      setProfile(p);
      setTransactions(txData.transactions);
      setTxTotal(txData.total);
    } catch {
      toast.error("Failed to load loyalty profile");
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    if (selectedCustomer) loadProfile(selectedCustomer.id);
  }, [selectedCustomer, loadProfile]);

  const handleAdjust = async () => {
    if (!selectedCustomer) return;
    const delta = parseInt(adjustDelta);
    if (isNaN(delta)) return;
    setAdjusting(true);
    try {
      await customerProfileApi.adjustPoints(selectedCustomer.id, delta);
      toast.success(`Points ${delta > 0 ? "added" : "deducted"} successfully`);
      setAdjustDelta("");
      loadProfile(selectedCustomer.id);
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Failed";
      toast.error(msg);
    } finally {
      setAdjusting(false);
    }
  };

  if (!ready || !user) return null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Loyalty & Tiers</h1>
          <p className="text-sm text-muted-foreground mt-1">
            View customer tier status, point balances, and transaction history
          </p>
        </div>
        {isAdmin && (
          <a href="/tier-builder" className="text-xs text-amber-600 hover:underline">
            ⚙️ Manage Tiers →
          </a>
        )}
      </div>

      {/* Dynamic tier legend */}
      {activeTiers.length > 0 && (
        <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(activeTiers.length, 4)}, minmax(0, 1fr))` }}>
          {[...activeTiers].sort((a, b) => a.minPoints - b.minPoints).map((tier, i) => {
            const color = TIER_COLORS[i % TIER_COLORS.length];
            const perks = tier.perksConfig as { free_coffee?: boolean; birthday_discount?: number };
            return (
              <div key={tier.id} className={`rounded-xl border p-4 ${color.bg}`}>
                <p className={`font-bold ${color.text}`}>{tier.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {tier.minPoints}–{tier.maxPoints ?? "∞"} pts
                </p>
                <p className="text-xs font-semibold mt-1">{Number(tier.pointMultiplier)}× points</p>
                {perks.free_coffee && <p className="text-xs mt-0.5">☕ Free coffee</p>}
                {perks.birthday_discount ? <p className="text-xs mt-0.5">🎂 {perks.birthday_discount}% birthday</p> : null}
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: customer search */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Find Customer</CardTitle>
            <CardDescription>Search by name or phone number</CardDescription>
          </CardHeader>
          <CardContent>
            <CustomerSelector onSelect={setSelectedCustomer} />
            {selectedCustomer && (
              <div className="mt-3 rounded-lg border bg-muted/30 px-3 py-2 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{selectedCustomer.name}</p>
                  <p className="text-xs text-muted-foreground">{selectedCustomer.phone}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => { setSelectedCustomer(null); setProfile(null); setTransactions([]); }}>
                  ✕
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: profile + transactions */}
        <div className="lg:col-span-2 space-y-4">
          {loadingProfile ? (
            <div className="flex h-40 items-center justify-center"><Spinner /></div>
          ) : profile ? (
            <>
              <TierCard profile={profile} tiers={activeTiers} />

              {isAdmin && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">Manual Points Adjustment</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex gap-2">
                      <Input type="number" placeholder="e.g. +50 or -20" value={adjustDelta}
                        onChange={(e) => setAdjustDelta(e.target.value)} className="w-40" />
                      <Button onClick={handleAdjust} disabled={adjusting || !adjustDelta}
                        className="bg-amber-500 hover:bg-amber-600 text-white">
                        {adjusting ? <Spinner className="h-4 w-4" /> : "Apply"}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Positive = add. Negative = deduct (won't go below 0). Lifetime only increases.
                    </p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">
                    Transaction History
                    <span className="ml-2 text-xs font-normal text-muted-foreground">({txTotal} total)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DataTable columns={txColumns} data={transactions} pageSize={10} emptyMessage="No transactions yet." />
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="flex h-40 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
              Select a customer to view their loyalty profile
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
