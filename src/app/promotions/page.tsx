"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  promotionsApi,
  type Promotion,
  type CreatePromotionInput,
  type DiscountType,
  type PromotionScope,
} from "@/services/promotions";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// ── Constants ─────────────────────────────────────────────────────────────────
const DISCOUNT_TYPE_LABELS: Record<DiscountType, string> = {
  PERCENTAGE: "Percentage (%)",
  FIXED_AMOUNT: "Fixed Amount",
};

const SCOPE_LABELS: Record<PromotionScope, string> = {
  ORDER: "Whole Order",
  PRODUCT: "Specific Products",
  CATEGORY: "Product Category",
};

const COOK_CATEGORIES = ["PASTRY", "BREAD", "HOT_FOOD"] as const;
const COOK_CATEGORY_LABELS: Record<string, string> = {
  PASTRY: "Pastry",
  BREAD: "Bread",
  HOT_FOOD: "Hot Food",
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive mt-0.5">{msg}</p> : null;
}

function apiErr(err: unknown) {
  return (
    (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
    "Something went wrong"
  );
}

function toLocalDatetimeValue(iso: string) {
  // Convert ISO string to "YYYY-MM-DDTHH:mm" for datetime-local input
  return iso ? iso.slice(0, 16) : "";
}

function isActive(p: Promotion) {
  const now = Date.now();
  return p.isActive && new Date(p.startsAt).getTime() <= now && new Date(p.endsAt).getTime() >= now;
}

// ── Promotion Form Modal ──────────────────────────────────────────────────────
function PromotionFormModal({
  promotion,
  onClose,
  onSaved,
}: {
  promotion?: Promotion;
  onClose: () => void;
  onSaved: () => void;
}) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePromotionInput>({
    defaultValues: {
      name: promotion?.name ?? "",
      description: promotion?.description ?? "",
      discountType: promotion?.discountType ?? "PERCENTAGE",
      discountValue: promotion?.discountValue ?? 10,
      scope: promotion?.scope ?? "ORDER",
      productIds: promotion?.productIds ?? [],
      category: promotion?.category ?? "",
      startsAt: promotion?.startsAt ? toLocalDatetimeValue(promotion.startsAt) : "",
      endsAt: promotion?.endsAt ? toLocalDatetimeValue(promotion.endsAt) : "",
      isActive: promotion?.isActive ?? true,
      minOrderAmount: promotion?.minOrderAmount ?? undefined,
    },
  });

  const scope = watch("scope");
  const discountType = watch("discountType");

  const onSubmit = async (data: CreatePromotionInput) => {
    const payload: CreatePromotionInput = {
      ...data,
      description: data.description || undefined,
      // Convert local datetime to ISO
      startsAt: new Date(data.startsAt).toISOString(),
      endsAt: new Date(data.endsAt).toISOString(),
      productIds: scope === "PRODUCT"
        ? String(data.productIds ?? "").split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      category: scope === "CATEGORY" ? data.category : undefined,
      minOrderAmount: data.minOrderAmount ? Number(data.minOrderAmount) : undefined,
    };

    try {
      if (promotion) {
        await promotionsApi.update(promotion.id, payload);
        toast.success("Promotion updated");
      } else {
        await promotionsApi.create(payload);
        toast.success("Promotion created");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(apiErr(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm overflow-y-auto py-8"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader>
          <CardTitle>{promotion ? "Edit Promotion" : "New Promotion"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Name */}
            <div>
              <label className="text-sm font-medium">Name *</label>
              <Input
                {...register("name", { required: "Name is required" })}
                placeholder="e.g. Weekend Pastry Deal"
                className="mt-1"
              />
              <FieldError msg={errors.name?.message} />
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-medium">Description</label>
              <Input
                {...register("description")}
                placeholder="Optional description"
                className="mt-1"
              />
            </div>

            {/* Discount Type + Value */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Discount Type *</label>
                <select
                  {...register("discountType", { required: true })}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {(Object.keys(DISCOUNT_TYPE_LABELS) as DiscountType[]).map((k) => (
                    <option key={k} value={k}>{DISCOUNT_TYPE_LABELS[k]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">
                  Value {discountType === "PERCENTAGE" ? "(%)" : "(amount)"} *
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  {...register("discountValue", {
                    required: "Value is required",
                    min: { value: 0.01, message: "Must be > 0" },
                    max: discountType === "PERCENTAGE"
                      ? { value: 100, message: "Max 100%" }
                      : undefined,
                    valueAsNumber: true,
                  })}
                  className="mt-1"
                />
                <FieldError msg={errors.discountValue?.message} />
              </div>
            </div>

            {/* Scope */}
            <div>
              <label className="text-sm font-medium">Applies To *</label>
              <select
                {...register("scope")}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {(Object.keys(SCOPE_LABELS) as PromotionScope[]).map((k) => (
                  <option key={k} value={k}>{SCOPE_LABELS[k]}</option>
                ))}
              </select>
            </div>

            {/* Product IDs — only for PRODUCT scope */}
            {scope === "PRODUCT" && (
              <div>
                <label className="text-sm font-medium">Product IDs (comma-separated) *</label>
                <Input
                  {...register("productIds", { required: scope === "PRODUCT" ? "At least one product ID required" : false })}
                  placeholder="uuid1, uuid2, ..."
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-0.5">
                  Paste product UUIDs from the Products page
                </p>
                <FieldError msg={errors.productIds?.message} />
              </div>
            )}

            {/* Category — only for CATEGORY scope */}
            {scope === "CATEGORY" && (
              <div>
                <label className="text-sm font-medium">Category *</label>
                <select
                  {...register("category", { required: scope === "CATEGORY" ? "Category is required" : false })}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Select category</option>
                  {COOK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{COOK_CATEGORY_LABELS[c]}</option>
                  ))}
                </select>
                <FieldError msg={errors.category?.message} />
              </div>
            )}

            {/* Validity window */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Starts At *</label>
                <Input
                  type="datetime-local"
                  {...register("startsAt", { required: "Start date required" })}
                  className="mt-1"
                />
                <FieldError msg={errors.startsAt?.message} />
              </div>
              <div>
                <label className="text-sm font-medium">Ends At *</label>
                <Input
                  type="datetime-local"
                  {...register("endsAt", { required: "End date required" })}
                  className="mt-1"
                />
                <FieldError msg={errors.endsAt?.message} />
              </div>
            </div>

            {/* Min order amount */}
            <div>
              <label className="text-sm font-medium">
                Minimum Order Amount <span className="text-xs text-muted-foreground">(optional)</span>
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                {...register("minOrderAmount", { valueAsNumber: true })}
                placeholder="e.g. 500"
                className="mt-1"
              />
            </div>

            {/* Active */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                {...register("isActive")}
                className="h-4 w-4 rounded border-border"
              />
              <label htmlFor="isActive" className="text-sm font-medium">
                Active
              </label>
            </div>

            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white"
              >
                {isSubmitting ? "Saving..." : promotion ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function PromotionsPage() {
  const { user, ready } = useRequireAuth();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editPromotion, setEditPromotion] = useState<Promotion | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<Promotion | null>(null);
  const isAdmin = user?.role === "ADMIN";

  const load = async () => {
    try {
      const data = await promotionsApi.list();
      setPromotions(data);
    } catch {
      toast.error("Failed to load promotions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ready && user) load();
  }, [ready, user]);

  const handleToggle = async (p: Promotion) => {
    try {
      await promotionsApi.toggle(p.id);
      toast.success(`"${p.name}" ${p.isActive ? "disabled" : "enabled"}`);
      load();
    } catch {
      toast.error("Failed to toggle promotion");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await promotionsApi.remove(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete promotion");
      setDeleteTarget(null);
    }
  };

  const columns: ColumnDef<Promotion>[] = [
    {
      accessorKey: "name",
      header: "Promotion",
      cell: ({ row }) => (
        <div>
          <span className="font-medium">{row.original.name}</span>
          {row.original.description && (
            <p className="text-xs text-muted-foreground mt-0.5">{row.original.description}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "discountType",
      header: "Discount",
      cell: ({ row }) => {
        const p = row.original;
        return (
          <span className="font-semibold text-amber-600">
            {p.discountType === "PERCENTAGE"
              ? `${p.discountValue}%`
              : `Rs ${p.discountValue.toFixed(2)}`}
          </span>
        );
      },
    },
    {
      accessorKey: "scope",
      header: "Scope",
      cell: ({ row }) => (
        <Badge variant="outline">{SCOPE_LABELS[row.original.scope]}</Badge>
      ),
    },
    {
      accessorKey: "startsAt",
      header: "Validity",
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="text-xs text-muted-foreground">
            <p>{new Date(p.startsAt).toLocaleDateString()}</p>
            <p>→ {new Date(p.endsAt).toLocaleDateString()}</p>
          </div>
        );
      },
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => {
        const p = row.original;
        const active = isActive(p);
        if (!p.isActive) return <Badge variant="destructive">Disabled</Badge>;
        if (active) return <Badge className="bg-green-100 text-green-700 border-green-200">Live</Badge>;
        const now = Date.now();
        if (new Date(p.startsAt).getTime() > now) return <Badge variant="outline">Scheduled</Badge>;
        return <Badge variant="secondary">Expired</Badge>;
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => handleToggle(row.original)}>
            {row.original.isActive ? "Disable" : "Enable"}
          </Button>
          {isAdmin && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditPromotion(row.original);
                  setShowModal(true);
                }}
              >
                Edit
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setDeleteTarget(row.original)}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (!ready || !user) return null;

  // Summary stats
  const liveCount = promotions.filter(isActive).length;
  const scheduledCount = promotions.filter(
    (p) => p.isActive && new Date(p.startsAt).getTime() > Date.now(),
  ).length;
  const expiredCount = promotions.filter(
    (p) => new Date(p.endsAt).getTime() < Date.now(),
  ).length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Promotions</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage discounts and promotional campaigns
          </p>
        </div>
        {isAdmin && (
          <Button
            className="bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => {
              setEditPromotion(undefined);
              setShowModal(true);
            }}
          >
            + New Promotion
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Total</p>
            <p className="text-2xl font-bold mt-1">{promotions.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Live Now</p>
            <p className="text-2xl font-bold mt-1 text-green-600">{liveCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Scheduled</p>
            <p className="text-2xl font-bold mt-1 text-amber-600">{scheduledCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Expired</p>
            <p className="text-2xl font-bold mt-1 text-muted-foreground">{expiredCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={promotions}
        loading={loading}
        searchColumn="name"
        searchPlaceholder="Search promotions..."
        emptyMessage="No promotions yet. Create your first one."
      />

      {/* Form modal */}
      {showModal && (
        <PromotionFormModal
          promotion={editPromotion}
          onClose={() => setShowModal(false)}
          onSaved={load}
        />
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Promotion"
        description={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
