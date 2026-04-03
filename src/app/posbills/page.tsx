"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { posApi } from "@/services/pos";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import type { CartItem, Chef, Customer, Order, Product } from "@/types/pos";
import { CustomerPanel } from "@/components/pos/CustomerPanel";
import { ProductCard } from "@/components/pos/ProductCard";
import { CartPanel } from "@/components/pos/CartPanel";
import { ChefOrdersPanel } from "@/components/pos/ChefOrdersPanel";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { OrderSuccessModal } from "./OrderSuccessModal";
import { useKitchenSocket } from "@/hooks/useKitchenSocket";
import { customerProfileApi } from "@/services/customerProfile";

export default function PosBillsPage() {
  const { user, ready } = useRequireAuth();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [chefs, setChefs] = useState<Chef[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD">("CASH");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [search, setSearch] = useState("");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const hasFetched = useRef(false);


  useEffect(() => {
    if (!ready || !user) return;
    if (hasFetched.current) return;
    hasFetched.current = true;
    Promise.all([posApi.getProducts(), posApi.getChefs()])
      .then(([p, c]) => {
        setProducts(p ?? []);
        setChefs(c ?? []);
      })
      .catch(() => setError("Failed to load products or chefs."))
      .finally(() => setLoadingProducts(false));
  }, [ready, user]);

  const addToCart = useCallback((product: Product, chefId?: string, chefName?: string) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1, assignedChefId: chefId, assignedChefName: chefName }];
    });
  }, []);

  const changeQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) setCart((prev) => prev.filter((i) => i.product.id !== productId));
    else setCart((prev) => prev.map((i) => i.product.id === productId ? { ...i, quantity: qty } : i));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const handleSubmit = async () => {
    if (!customer || cart.length === 0) return;
    setSubmitting(true);
    setError("");
    try {
      const order = await posApi.createOrder({
        customerId: customer.id,
        items: cart.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          ...(i.assignedChefId ? { assignedChefId: i.assignedChefId } : {}),
        })),
        discount,
        loyaltyDiscount: customer.loyaltyDiscount ?? 0,
        paymentMethod,
      });
      setCompletedOrder(order);
      setCart([]);
      setDiscount(0);
      // Refresh chefs
      posApi.getChefs().then((c) => setChefs(c ?? [])).catch(() => {});
      // Refresh customer loyalty info (points updated after order)
      if (customer) {
        customerProfileApi.getPosCustomerInfo(customer.phone)
          .then((res) => { if (res.exists && res.data) setCustomer(res.data as typeof customer); })
          .catch(() => {});
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Failed to place order.";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  // Real-time product availability updates from inventory deductions
  useKitchenSocket({
    onNewOrder: () => {},
    onOrderUpdated: () => {},
    onOrderRemoved: () => {},
    onChefUpdated: () => {},
    onProductUpdated: (updated) => {
      setProducts((prev) =>
        prev.map((p) => p.id === updated.id ? { ...p, isAvailable: updated.isAvailable } : p)
      );
    },
  });
  const availableProducts = filteredProducts.filter((p) => p.isAvailable);
  const unavailableProducts = filteredProducts.filter((p) => !p.isAvailable);

  if (!ready || !user) return null;

  return (
    <div className="flex h-screen flex-col bg-zinc-50">
      {/* Top bar */}
      <header className="flex h-14 flex-shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-lg font-bold text-zinc-900">POS</span>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
            Point of Sale
          </span>
        </div>
        <span className="text-sm text-zinc-500">
          {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
        </span>
      </header>

      <div className="flex flex-1 gap-4 overflow-hidden p-4">
        {/* Left: customer + products */}
        <div className="flex flex-1 flex-col gap-2 overflow-hidden">
          <CustomerPanel
            customer={customer}
            onCustomerFound={setCustomer}
            onClear={() => setCustomer(null)}
          />

          {/* Kitchen queue — capped height so it never squeezes the product grid */}
          <ChefOrdersPanel onChefAvailable={() => posApi.getChefs().then((c) => setChefs(c ?? [])).catch(() => {})} />

          {error && (
            <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
              <span>{error}</span>
              <button onClick={() => setError("")} className="ml-2 text-red-400 hover:text-red-600">✕</button>
            </div>
          )}

          <div className="flex items-center gap-3">
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="flex-1"
            />
            <Badge variant="outline">{filteredProducts.length} items</Badge>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingProducts ? (
              <div className="flex h-40 items-center justify-center gap-2 text-sm text-zinc-400">
                <Spinner /> Loading products...
              </div>
            ) : (
              <div className="space-y-4">
                {availableProducts.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                      Available ({availableProducts.length})
                    </p>
                    <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
                      {availableProducts.map((p) => (
                        <ProductCard
                          key={p.id}
                          product={p}
                          chefs={chefs}
                          cartItem={cart.find((i) => i.product.id === p.id)}
                          onAdd={addToCart}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {unavailableProducts.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                      Made to Order — Assign Chef ({unavailableProducts.length})
                    </p>
                    <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
                      {unavailableProducts.map((p) => (
                        <ProductCard
                          key={p.id}
                          product={p}
                          chefs={chefs}
                          cartItem={cart.find((i) => i.product.id === p.id)}
                          onAdd={addToCart}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {filteredProducts.length === 0 && (
                  <div className="flex h-32 items-center justify-center text-sm text-zinc-400">
                    No products match your search
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: cart */}
        <div className="w-80 flex-shrink-0 xl:w-96">
          <CartPanel
            cart={cart}
            discount={discount}
            paymentMethod={paymentMethod}
            customer={customer}
            submitting={submitting}
            onQtyChange={changeQty}
            onRemove={removeFromCart}
            onDiscountChange={setDiscount}
            onPaymentChange={setPaymentMethod}
            onSubmit={handleSubmit}
          />
        </div>
      </div>

      {completedOrder && (
        <OrderSuccessModal
          order={completedOrder}
          onClose={() => setCompletedOrder(null)}
        />
      )}
    </div>
  );
}
