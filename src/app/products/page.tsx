"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { useAuth } from "@/contexts/AuthContext";
import { productsApi, type CreateProductInput } from "@/services/products";
import type { Product } from "@/types/pos";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fmt } from "@/utils/format";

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
  const [form, setForm] = useState<CreateProductInput>({
    name: product?.name ?? "",
    price: product?.price ?? 0,
    isAvailable: product?.isAvailable ?? true,
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (product) {
        await productsApi.update(product.id, form);
        toast.success("Product updated");
      } else {
        await productsApi.create(form);
        toast.success("Product created");
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? "Failed to save product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader>
          <CardTitle>{product ? "Edit Product" : "Add Product"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Name *</label>
              <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required placeholder="e.g. Croissant" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Price ($) *</label>
              <Input type="number" step="0.01" min="0" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: parseFloat(e.target.value) || 0 }))} required />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="avail" checked={form.isAvailable} onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))} className="h-4 w-4 rounded border-border" />
              <label htmlFor="avail" className="text-sm font-medium">Available for sale</label>
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={loading} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {loading ? "Saving..." : product ? "Update" : "Create"}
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
      toast.success(`${product.name} marked as ${product.isAvailable ? "unavailable" : "available"}`);
      load();
    } catch {
      toast.error("Failed to update availability");
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    try {
      await productsApi.remove(product.id);
      toast.success(`${product.name} deleted`);
      load();
    } catch {
      toast.error("Failed to delete product");
    }
  };

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: "name",
      header: "Product",
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => <span className="font-semibold text-amber-600">{fmt(row.original.price)}</span>,
    },
    {
      accessorKey: "cookCategory",
      header: "Category",
      cell: ({ row }) => row.original.cookCategory
        ? <Badge variant="outline">{row.original.cookCategory}</Badge>
        : <span className="text-muted-foreground text-xs">—</span>,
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
              <Button size="sm" variant="outline" onClick={() => { setModalProduct(row.original); setShowModal(true); }}>
                Edit
              </Button>
              <Button size="sm" variant="destructive" onClick={() => handleDelete(row.original)}>
                Delete
              </Button>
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
          <Button className="bg-amber-500 hover:bg-amber-600 text-white" onClick={() => { setModalProduct(undefined); setShowModal(true); }}>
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
    </div>
  );
}
