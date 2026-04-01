"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useAuth } from "@/contexts/AuthContext";
import { productsApi } from "@/services/products";
import type { Product } from "@/types/pos";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fmt } from "@/utils/format";

interface ProductFields { name: string; price: number; isAvailable: boolean }

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive mt-0.5">{msg}</p> : null;
}

// ── Product Form Modal ────────────────────────────────────────────────────────
function ProductFormModal({ product, onClose, onSaved }: { product?: Product; onClose: () => void; onSaved: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<ProductFields>({
      defaultValues: { name: product?.name ?? "", price: product?.price ?? 0, isAvailable: product?.isAvailable ?? true },
    });

  const onSubmit = async (data: ProductFields) => {
    try {
      if (product) {
        await productsApi.update(product.id, data);
        toast.success("Product updated");
      } else {
        await productsApi.create(data);
        toast.success("Product created");
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? "Failed to save product");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader><CardTitle>{product ? "Edit Product" : "Add Product"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Name *</label>
              <Input {...register("name", { required: "Product name is required" })} placeholder="e.g. Croissant" className="mt-1" />
              <FieldError msg={errors.name?.message} />
            </div>
            <div>
              <label className="text-sm font-medium">Price ($) *</label>
              <Input type="number" step="0.01" min="0.01"
                {...register("price", {
                  required: "Price is required",
                  min: { value: 0.01, message: "Price must be greater than 0" },
                  valueAsNumber: true,
                })}
                className="mt-1"
              />
              <FieldError msg={errors.price?.message} />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="avail" {...register("isAvailable")} className="h-4 w-4 rounded border-border" />
              <label htmlFor="avail" className="text-sm font-medium">Available for sale</label>
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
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
  const { user } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalProduct, setModalProduct] = useState<Product | undefined>();
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const isAdmin = (user as { role?: string } | null)?.role === "ADMIN";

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
    if (!user) { router.replace("/auth"); return; }
    load();
  }, [user, router]);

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
    { accessorKey: "name", header: "Product", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: "price", header: "Price", cell: ({ row }) => <span className="font-semibold text-amber-600">{fmt(row.original.price)}</span> },
    {
      accessorKey: "cookCategory", header: "Category",
      cell: ({ row }) => row.original.cookCategory
        ? <Badge variant="outline">{row.original.cookCategory}</Badge>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      accessorKey: "isAvailable", header: "Status",
      cell: ({ row }) => <Badge variant={row.original.isAvailable ? "default" : "destructive"}>{row.original.isAvailable ? "Available" : "Unavailable"}</Badge>,
    },
    {
      id: "actions", header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => handleToggle(row.original)}>
            {row.original.isAvailable ? "Disable" : "Enable"}
          </Button>
          {isAdmin && (
            <>
              <Button size="sm" variant="outline" onClick={() => { setModalProduct(row.original); setShowModal(true); }}>Edit</Button>
              <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(row.original)}>Delete</Button>
            </>
          )}
        </div>
      ),
    },
  ];

  if (!user) return null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your bakery product catalog</p>
        </div>
        {isAdmin && (
          <Button className="bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => { setModalProduct(undefined); setShowModal(true); }}>
            + Add Product
          </Button>
        )}
      </div>

      <DataTable columns={columns} data={products} loading={loading}
        searchColumn="name" searchPlaceholder="Search products..."
        emptyMessage="No products found. Add your first product." />

      {showModal && (
        <ProductFormModal product={modalProduct} onClose={() => setShowModal(false)} onSaved={load} />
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
