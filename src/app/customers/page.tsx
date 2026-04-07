"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { customersApi } from "@/services/customers";
import { customerProfileApi, type LoyaltyConfig, type CustomerProfile, CUSTOMER_TYPE_LABELS } from "@/services/customerProfile";
import api from "@/services/axios";
import type { Customer } from "@/types/pos";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";
import { fmt } from "@/utils/format";
import { setCurrency } from "@/utils/format";

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive mt-0.5">{msg}</p> : null;
}

function apiErr(err: unknown) {
  return (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Something went wrong";
}

function CustomerTypeBadge({ type }: { type?: string }) {
  const t = CUSTOMER_TYPE_LABELS[type ?? "NEW"] ?? CUSTOMER_TYPE_LABELS.NEW;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${t.color}`}>
      {t.emoji} {t.label}
    </span>
  );
}

// ── Collapsible wrapper ───────────────────────────────────────────────────────
function CollapsibleLoyaltyConfig({ config, onSaved }: { config: LoyaltyConfig; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">Loyalty Rules</span>
          {!open && (
            <span className="text-xs text-muted-foreground">
              {config.pointsPerAmount} pt per {config.amountPerPoints} spent · {config.redeemThreshold} pts = {config.redeemDiscount} off · {config.currencyCode}
            </span>
          )}
        </div>
        <span className="text-muted-foreground text-xs">{open ? "▲ Hide" : "▼ Edit"}</span>
      </button>
      {open && (
        <div className="border-t px-4 pb-4 pt-2">
          <LoyaltyConfigPanel config={config} onSaved={() => { onSaved(); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}

// ── Loyalty Config Panel ──────────────────────────────────────────────────────
function LoyaltyConfigPanel({ config, onSaved }: { config: LoyaltyConfig; onSaved: () => void }) {
  const { register, handleSubmit, formState: { isSubmitting, isDirty } } = useForm<LoyaltyConfig>({
    defaultValues: config,
  });

  const onSubmit = async (data: LoyaltyConfig) => {
    try {
      await customerProfileApi.updateConfig({
        currencyCode: data.currencyCode,
        currencySymbol: data.currencySymbol,
        pointsPerAmount: data.pointsPerAmount,
        amountPerPoints: data.amountPerPoints,
        redeemThreshold: data.redeemThreshold,
        redeemDiscount: data.redeemDiscount,
        regularThreshold: data.regularThreshold,
        loyalThreshold: data.loyalThreshold,
        vipThreshold: data.vipThreshold,
      });
      // Update global currency formatter immediately
      setCurrency(data.currencySymbol, data.currencyCode);
      toast.success("Loyalty rules updated");
      onSaved();
    } catch (err) { toast.error(apiErr(err)); }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Loyalty Rules</CardTitle>
        <CardDescription>Configure currency, how points are earned and redeemed</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Currency */}
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Currency</label>
            <div className="flex items-center gap-3 mt-1">
              <div>
                <label className="text-xs text-muted-foreground">Code</label>
                <select {...register("currencyCode")}
                  className="mt-0.5 block rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="LKR">LKR — Sri Lankan Rupee</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="GBP">GBP — British Pound</option>
                  <option value="INR">INR — Indian Rupee</option>
                  <option value="AED">AED — UAE Dirham</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Symbol</label>
                <Input {...register("currencySymbol")} placeholder="Rs" className="mt-0.5 w-20" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Points earned</label>
              <div className="flex items-center gap-2 mt-1">
                <Input type="number" step="0.1" min="0.1" {...register("pointsPerAmount", { valueAsNumber: true })} className="w-20" />
                <span className="text-sm text-muted-foreground">pts per</span>
                <Input type="number" step="1" min="1" {...register("amountPerPoints", { valueAsNumber: true })} className="w-24" />
                <span className="text-sm text-muted-foreground">spent</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Redemption</label>
              <div className="flex items-center gap-2 mt-1">
                <Input type="number" min="1" {...register("redeemThreshold", { valueAsNumber: true })} className="w-20" />
                <span className="text-sm text-muted-foreground">pts =</span>
                <Input type="number" step="0.5" min="0" {...register("redeemDiscount", { valueAsNumber: true })} className="w-20" />
                <span className="text-sm text-muted-foreground">off</span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Customer tier thresholds (points)</label>
            <div className="grid grid-cols-3 gap-3 mt-2">
              <div>
                <label className="text-xs flex items-center gap-1 mb-1">⭐ Regular</label>
                <Input type="number" min="0" {...register("regularThreshold", { valueAsNumber: true })} />
              </div>
              <div>
                <label className="text-xs flex items-center gap-1 mb-1">🏆 Loyal</label>
                <Input type="number" min="0" {...register("loyalThreshold", { valueAsNumber: true })} />
              </div>
              <div>
                <label className="text-xs flex items-center gap-1 mb-1">💎 VIP</label>
                <Input type="number" min="0" {...register("vipThreshold", { valueAsNumber: true })} />
              </div>
            </div>
          </div>

          <Button type="submit" disabled={isSubmitting || !isDirty} className="bg-amber-500 hover:bg-amber-600 text-white">
            {isSubmitting ? "Saving..." : "Save Rules"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ── Customer Profile Modal ────────────────────────────────────────────────────
function CustomerProfileModal({ customerId, onClose, isAdmin }: { customerId: string; onClose: () => void; isAdmin: boolean }) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [adjusting, setAdjusting] = useState(false);
  const [pointsDelta, setPointsDelta] = useState("");

  useEffect(() => {
    customerProfileApi.getProfile(customerId)
      .then(setProfile)
      .catch(() => toast.error("Failed to load profile"))
      .finally(() => setLoading(false));
  }, [customerId]);

  const handleAdjust = async () => {
    const delta = parseInt(pointsDelta);
    if (isNaN(delta)) return;
    setAdjusting(true);
    try {
      await customerProfileApi.adjustPoints(customerId, delta);
      toast.success(`Points ${delta > 0 ? "added" : "deducted"}`);
      const updated = await customerProfileApi.getProfile(customerId);
      setProfile(updated);
      setPointsDelta("");
    } catch (err) { toast.error(apiErr(err)); }
    finally { setAdjusting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle>{loading ? "Loading..." : profile?.name}</CardTitle>
            {profile && <p className="text-sm text-muted-foreground mt-0.5">{profile.phone} {profile.email && `· ${profile.email}`}</p>}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>✕</Button>
        </CardHeader>
        <CardContent className="space-y-5">
          {loading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : profile ? (
            <>
              {/* Stats row */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-xs text-muted-foreground">Tier</p>
                  <div className="mt-1"><CustomerTypeBadge type={profile.tierStatus ?? profile.customerType} /></div>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-xs text-muted-foreground">Available Pts</p>
                  <p className="mt-1 text-xl font-bold text-amber-600">{profile.currentPoints ?? profile.loyaltyPoints}</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-xs text-muted-foreground">Total Spent</p>
                  <p className="mt-1 text-lg font-bold">{fmt(profile.totalSpent)}</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-xs text-muted-foreground">Orders</p>
                  <p className="mt-1 text-xl font-bold">{profile.totalOrders}</p>
                </div>
              </div>

              {/* Loyalty discount available */}
              {profile.availableDiscount > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-amber-800">🎁 Loyalty discount available</p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      {profile.currentPoints} pts → {fmt(profile.availableDiscount)} off
                      ({profile.redeemableBlocks} × ${profile.config?.redeemDiscount ?? 5})
                    </p>
                  </div>
                </div>
              )}

              {/* Tier progress */}
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Tier Progress (lifetime pts)</p>
                {[
                  { label: "🥐 Pastry",  threshold: profile.config?.regularThreshold ?? 200 },
                  { label: "👨‍🍳 Artisan", threshold: profile.config?.loyalThreshold  ?? 500 },
                ].map(({ label, threshold }) => {
                  const pct = Math.min(100, Math.round((profile.lifetimePoints / threshold) * 100));
                  return (
                    <div key={label} className="flex items-center gap-3">
                      <span className="w-24 text-xs">{label}</span>
                      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground w-20 text-right">{profile.lifetimePoints}/{threshold}</span>
                    </div>
                  );
                })}
              </div>

              {/* Admin: manual points adjustment */}
              {isAdmin && (
                <div className="rounded-lg border p-3 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Manual Points Adjustment</p>
                  <div className="flex gap-2">
                    <Input type="number" placeholder="e.g. +50 or -20" value={pointsDelta}
                      onChange={(e) => setPointsDelta(e.target.value)} className="w-40" />
                    <Button size="sm" onClick={handleAdjust} disabled={adjusting || !pointsDelta}
                      className="bg-amber-500 hover:bg-amber-600 text-white">
                      {adjusting ? <Spinner className="h-3 w-3" /> : "Apply"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Purchase history */}
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Purchase History</p>
                {profile.orders.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No orders yet.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {profile.orders.map((order) => (
                      <div key={order.id} className="rounded-lg border px-3 py-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs text-muted-foreground">#{order.id.slice(0, 8).toUpperCase()}</span>
                          <span className="font-bold text-amber-600">{fmt(order.total)}</span>
                        </div>
                        <div className="flex items-center justify-between mt-0.5">
                          <span className="text-xs text-muted-foreground">
                            {order.items.map((i) => `${i.product.name} ×${i.quantity}`).join(", ")}
                          </span>
                          <span className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

// ── Register Form ─────────────────────────────────────────────────────────────
interface RegisterFields { name: string; phone: string; email: string }

function RegisterForm({ onRegistered }: { onRegistered?: () => void }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [success, setSuccess] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<RegisterFields>({ defaultValues: { name: "", phone: searchParams.get("phone") ?? "", email: "" } });

  const onSubmit = async (data: RegisterFields) => {
    try {
      const name = data.name.trim() || undefined;
      const payload: Record<string, string> = { phone: data.phone.trim() };
      if (name) payload.name = name;
      if (data.email.trim()) payload.email = data.email.trim();
      await api.post("/customers", payload);
      const label = name ?? data.phone.trim();
      toast.success(`${label} registered`);
      setSuccess(label);
      onRegistered?.();
    } catch (err) { toast.error(apiErr(err)); }
  };

  if (success) return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <div className="text-3xl">✓</div>
      <p className="font-semibold text-green-700">{success} registered!</p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => router.back()}>← Back to POS</Button>
        <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white" onClick={() => { reset(); setSuccess(null); }}>Register Another</Button>
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <label className="text-sm font-medium">Full Name <span className="text-xs text-muted-foreground">(optional)</span></label>
        <Input {...register("name")} placeholder="Sarah Ahmed" className="mt-1" />
      </div>
      <div>
        <label className="text-sm font-medium">Phone *</label>
        <Input {...register("phone", { required: "Required", pattern: { value: /^\d{7,15}$/, message: "Digits only" } })} type="tel" placeholder="0501234567" className="mt-1" />
        <FieldError msg={errors.phone?.message} />
      </div>
      <div>
        <label className="text-sm font-medium">Email <span className="text-xs text-muted-foreground">(optional)</span></label>
        <Input {...register("email", { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Invalid email" } })} type="email" placeholder="sarah@email.com" className="mt-1" />
        <FieldError msg={errors.email?.message} />
      </div>
      <div className="flex gap-2 pt-1">
        <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
          {isSubmitting ? <><Spinner className="h-4 w-4 mr-1" />Registering...</> : "Register"}
        </Button>
      </div>
    </form>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function CustomersPage() {
  const { user, ready } = useRequireAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<LoyaltyConfig | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const isAdmin = user?.role === "ADMIN";

  const load = useCallback(async () => {
    try {
      const [data, cfg] = await Promise.all([customersApi.list(), customerProfileApi.getConfig()]);
      setCustomers(data);
      setConfig(cfg);
    } catch { toast.error("Failed to load customers"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (ready && user) load(); }, [ready, user, load]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await customersApi.remove(deleteTarget.id);
      toast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
      load();
    } catch { toast.error("Failed to delete"); setDeleteTarget(null); }
  };

  const columns: ColumnDef<Customer>[] = [
    {
      accessorKey: "name", header: "Name",
      cell: ({ row }) => (
        <div>
          <span className="font-medium">{row.original.name}</span>
          <div className="mt-0.5"><CustomerTypeBadge type={row.original.customerType} /></div>
        </div>
      ),
    },
    { accessorKey: "phone", header: "Phone" },
    {
      accessorKey: "loyaltyPoints", header: "Points",
      cell: ({ row }) => (
        <span className="font-semibold text-amber-600">{row.original.loyaltyPoints ?? 0} pts</span>
      ),
    },
    {
      accessorKey: "email", header: "Email",
      cell: ({ row }) => row.original.email
        ? <span className="text-sm">{row.original.email}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      accessorKey: "createdAt", header: "Registered",
      cell: ({ row }) => row.original.createdAt
        ? <span className="text-xs text-muted-foreground">{new Date(row.original.createdAt).toLocaleDateString()}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      id: "actions", header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => setProfileId(row.original.id)}>Profile</Button>
          {isAdmin && (
            <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(row.original)}>Delete</Button>
          )}
        </div>
      ),
    },
  ];

  if (!ready || !user) return null;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Customers</h1>
        <p className="text-sm text-muted-foreground mt-1">Customer profiles, loyalty points and purchase history</p>
      </div>

      {/* Loyalty config — admin only, collapsed by default */}
      {isAdmin && config && (
        <CollapsibleLoyaltyConfig config={config} onSaved={load} />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Register New Customer</CardTitle>
            <CardDescription>Add a customer to the system</CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Spinner />}>
              <RegisterForm onRegistered={load} />
            </Suspense>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <DataTable columns={columns} data={customers} loading={loading}
            searchColumn="name" searchPlaceholder="Search customers..."
            emptyMessage="No customers registered yet." />
        </div>
      </div>

      {profileId && (
        <CustomerProfileModal customerId={profileId} onClose={() => setProfileId(null)} isAdmin={isAdmin} />
      )}

      {editCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setEditCustomer(null)}>
          <Card className="w-full max-w-sm shadow-xl">
            <CardHeader><CardTitle>Edit Customer</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Use the Profile button to manage this customer.</p>
              <Button className="mt-3 w-full" variant="outline" onClick={() => setEditCustomer(null)}>Close</Button>
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Customer"
        description={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete" destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
