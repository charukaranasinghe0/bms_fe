"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { productsApi, type CreateProductInput } from "@/services/products";
import type { Product, CookCategory } from "@/types/pos";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fmt } from "@/utils/format";

// ── Constants ─────────────────────────────────────────────────────────────────
const COOK_CATEGORIES: CookCategory[] = ["PASTRY", "BREAD", "HOT_FOOD"];
const COOK_CATEGORY_LABELS: Record<CookCategory, string> = {
  PASTRY: "Pastry",
  BREAD: "Bread",
  HOT_FOOD: "Hot Food",
};

// ── Types ─────────────────────────────────────────────────────────────────────
type ProductFormFields = CreateProductInput;

// ── Helpers ───────────────────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive mt-0.5">{msg}</p> : null;
}

function apiErrorMessage(err: unknown): string {
  return (
    (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
    "Something went wrong"
  );
}

// ── Product Form Modal ────────────────────────────────────────────────────────
function ProductFormModal({
  product,
  onClose,
  onSaved,
}: {
  product?: Product;
  onClose: () => void;
  onSaved: () => void;
}) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormFields>({
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      sku: product?.sku ?? "",
      price: product?.price ?? 0,
      unit: product?.unit ?? "piece",
      stockQty: product?.stockQty ?? 0,
      lowStockThreshold: product?.lowStockThreshold ?? 0,
      isAvailable: product?.isAvailable ?? true,
      requiresCooking: product?.requiresCooking ?? false,
      cookCategory: product?.cookCategory ?? undefined,
    },
  });

  const requiresCooking = watch("requiresCooking");

  const onSubmit = async (data: ProductFormFields) => {
    // Strip empty optional strings so backend doesn't get ""
    const payload: ProductFormFields = {
      ...data,
      description: data.description || undefined,
      sku: data.sku || undefined,
      cookCategory: requiresCooking ? data.cookCategory : null,
    };

    try {
      if (product) {
        await productsApi.update(product.id, payload);
        toast.success("Product updated");
      } else {
        await productsApi.create(payload);
        toast.success("Product created");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm overflow-y-auto py-8"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader>
          <CardTitle>{product ? "Edit Product" : "Add Product"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Name */}
            <div>
              <label className="text-sm font-medium">Name *</label>
              <Input
                {...register("name", { required: "Product name is required" })}
                placeholder="e.g. Croissant"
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

            {/* SKU */}
            <div>
              <label className="text-sm font-medium">SKU</label>
              <Input
                {...register("sku")}
                placeholder="e.g. CRS-001"
                className="mt-1"
              />
            </div>

            {/* Price + Unit */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Price ($) *</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  {...register("price", {
                    required: "Price is required",
                    min: { value: 0.01, message: "Must be > 0" },
                    valueAsNumber: true,
                  })}
                  className="mt-1"
                />
                <FieldError msg={errors.price?.message} />
              </div>
              <div>
                <label className="text-sm font-medium">Unit</label>
                <Input
                  {...register("unit")}
                  placeholder="piece"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Stock + Low Stock Threshold */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Stock Qty</label>
                <Input
                  type="number"
                  min="0"
                  {...register("stockQty", { valueAsNumber: true, min: 0 })}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Low Stock Alert</label>
                <Input
                  type="number"
                  min="0"
                  {...register("lowStockThreshold", { valueAsNumber: true, min: 0 })}
                  className="mt-1"
                />
              </div>
            </div>

            {/* Requires Cooking */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="requiresCooking"
                {...register("requiresCooking")}
                className="h-4 w-4 rounded border-border"
              />
              <label htmlFor="requiresCooking" className="text-sm font-medium">
                Requires cooking
              </label>
            </div>

            {/* Cook Category — only shown when requiresCooking is checked */}
            {requiresCooking && (
              <div>
                <label className="text-sm font-medium">Cook Category *</label>
                <select
                  {...register("cookCategory", {
                    required: requiresCooking ? "Cook category is required" : false,
                  })}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Select category</option>
                  {COOK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {COOK_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
                <FieldError msg={errors.cookCategory?.message} />
              </div>
            )}

            {/* Available */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isAvailable"
                {...register("isAvailable")}
                className="h-4 w-4 rounded border-border"
              />
              <label htmlFor="isAvailable" className="text-sm font-medium">
                Available for sale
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
                {isSubmitting ? "Saving..." : product ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ProductsPage() {
  const { user, ready } = useRequireAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalProduct, setModalProduct] = useState<Product | undefined>();
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const isAdmin = user?.role === "ADMIN";

  const load = async () => {
    try {
      const res = await productsApi.list();
      setProducts(res.data);
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ready && user) load();
  }, [ready, user]);

  const handleToggle = async (product: Product) => {
    try {
      await productsApi.toggle(product.id);
      toast.success(`${product.name} ${product.isAvailable ? "disabled" : "enabled"}`);
      load();
    } catch {
      toast.error("Failed to update availability");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await productsApi.remove(deleteTarget.id);
      toast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete product");
      setDeleteTarget(null);
    }
  };

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: "name",
      header: "Product",
      cell: ({ row }) => (
        <div>
          <span className="font-medium">{row.original.name}</span>
          {row.original.sku && (
            <p className="text-xs text-muted-foreground">{row.original.sku}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => (
        <span className="font-semibold text-amber-600">{fmt(row.original.price)}</span>
      ),
    },
    {
      accessorKey: "stockQty",
      header: "Stock",
      cell: ({ row }) => {
        const qty = row.original.stockQty ?? 0;
        const threshold = row.original.lowStockThreshold ?? 0;
        const isLow = threshold > 0 && qty <= threshold;
        return (
          <span className={isLow ? "text-destructive font-medium" : ""}>
            {qty} {row.original.unit ?? ""}
          </span>
        );
      },
    },
    {
      accessorKey: "cookCategory",
      header: "Category",
      cell: ({ row }) =>
        row.original.cookCategory ? (
          <Badge variant="outline">
            {COOK_CATEGORY_LABELS[row.original.cookCategory]}
          </Badge>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      accessorKey: "isAvailable",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.isAvailable ? "default" : "destructive"}>
          {row.original.isAvailable ? "Available" : "Unavailable"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => handleToggle(row.original)}>
            {row.original.isAvailable ? "Disable" : "Enable"}
          </Button>
          {isAdmin && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setModalProduct(row.original);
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

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your bakery product catalog
          </p>
        </div>
        {isAdmin && (
          <Button
            className="bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => {
              setModalProduct(undefined);
              setShowModal(true);
            }}
          >
            + Add Product
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={products}
        loading={loading}
        searchColumn="name"
        searchPlaceholder="Search products..."
        emptyMessage="No products found. Add your first product."
      />

      {showModal && (
        <ProductFormModal
          product={modalProduct}
          onClose={() => setShowModal(false)}
          onSaved={load}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Product"
        description={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
