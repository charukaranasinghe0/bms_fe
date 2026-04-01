"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { productsApi } from "@/services/products";
import type { Product } from "@/types/pos";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fmt } from "@/utils/format";

export default function InventoryPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await productsApi.list();
      setProducts(res.data);
    } catch {
      toast.error("Failed to load inventory");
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
      toast.success(`${product.name} ${product.isAvailable ? "marked unavailable" : "marked available"}`);
      load();
    } catch {
      toast.error("Failed to update");
    }
  };

  const available = products.filter((p) => p.isAvailable);
  const unavailable = products.filter((p) => !p.isAvailable);

  if (!user) return null;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Inventory</h1>
        <p className="text-sm text-muted-foreground mt-1">Product availability and stock status</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Products</p>
            <p className="mt-1 text-3xl font-bold">{loading ? "—" : products.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Available</p>
            <p className="mt-1 text-3xl font-bold text-green-600">{loading ? "—" : available.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Unavailable</p>
            <p className="mt-1 text-3xl font-bold text-destructive">{loading ? "—" : unavailable.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Product list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Product Availability</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between rounded-lg border px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-2.5 w-2.5 rounded-full ${product.isAvailable ? "bg-green-500" : "bg-red-400"}`} />
                    <div>
                      <p className="font-medium text-sm">{product.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground">{fmt(product.price)}</span>
                        {product.cookCategory && (
                          <Badge variant="outline" className="text-xs py-0">{product.cookCategory}</Badge>
                        )}
                        {product.requiresCooking && (
                          <span className="text-xs text-amber-600">🍳 Requires cooking</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={product.isAvailable ? "default" : "destructive"}>
                      {product.isAvailable ? "In Stock" : "Out of Stock"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggle(product)}
                    >
                      {product.isAvailable ? "Mark Out" : "Mark In"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
