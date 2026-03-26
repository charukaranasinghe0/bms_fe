"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { posApi } from "@/services/pos";
import type { CartItem, Chef, Customer, Order, Product } from "@/types/pos";
import { OrderSuccessModal } from "./OrderSuccessModal";

// ── helpers ──────────────────────────────────────────────────────────────────
function fmt(n: number) {
  return `$${n.toFixed(2)}`;
}

// ── sub-components ────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin text-amber-500" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

function Badge({ children, color = "zinc" }: { children: React.ReactNode; color?: "green" | "red" | "amber" | "zinc" }) {
  const cls = {
    green: "bg-green-100 text-green-700",
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-700",
    zinc: "bg-zinc-100 text-zinc-600",
  }[color];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

// ── Customer Panel ────────────────────────────────────────────────────────────
function CustomerPanel({
  customer,
  onCustomerFound,
  onClear,
}: {
  customer: Customer | null;
  onCustomerFound: (c: Customer) => void;
  onClear: () => void;
}) {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async () => {
    const trimmed = phone.trim();
    if (!trimmed) return;
    setLoading(true);
    setError("");
    try {
      const result = await posApi.lookupCustomer(trimmed);
      if (result?.exists && result.data) {
        onCustomerFound(result.data);
      } else {
        setError("No customer found with that phone number.");
      }
    } catch {
      setError("Failed to look up customer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">Customer</h2>

      {customer ? (
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-zinc-900">{customer.name}</p>
            <p className="text-sm text-zinc-500">{customer.phone}</p>
            {customer.email && <p className="text-xs text-zinc-400">{customer.email}</p>}
          </div>
          <button
            onClick={onClear}
            className="rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-50"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Phone number..."
              className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
            />
            <button
              onClick={handleSearch}
              disabled={loading || !phone.trim()}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-50"
            >
              {loading ? <Spinner /> : "Search"}
            </button>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      )}
    </div>
  );
}

// ── Product Card ──────────────────────────────────────────────────────────────
function ProductCard({
  product,
  chefs,
  cartItem,
  onAdd,
}: {
  product: Product;
  chefs: Chef[];
  cartItem?: CartItem;
  onAdd: (product: Product, chefId?: string, chefName?: string) => void;
}) {
  const [selectedChef, setSelectedChef] = useState("");
  const inCart = !!cartItem;

  const handleAdd = () => {
    if (!product.availability && !selectedChef) return;
    const chef = chefs.find((c) => c.id === selectedChef);
    onAdd(product, selectedChef || undefined, chef?.name);
    setSelectedChef("");
  };

  return (
    <div
      className={`flex flex-col rounded-xl border p-3 transition-all ${
        inCart
          ? "border-amber-300 bg-amber-50"
          : product.availability
          ? "border-zinc-200 bg-white hover:border-amber-200 hover:shadow-sm"
          : "border-zinc-200 bg-zinc-50"
      }`}
    >
      <div className="mb-2 flex items-start justify-between gap-1">
        <p className="text-sm font-semibold leading-tight text-zinc-900">{product.name}</p>
        <Badge color={product.availability ? "green" : "red"}>
          {product.availability ? "Available" : "Unavailable"}
        </Badge>
      </div>

      <p className="mb-3 text-base font-bold text-amber-600">{fmt(product.price)}</p>

      {!product.availability && (
        <select
          value={selectedChef}
          onChange={(e) => setSelectedChef(e.target.value)}
          className="mb-2 w-full rounded-lg border border-zinc-200 px-2 py-1.5 text-xs outline-none focus:border-amber-400"
        >
          <option value="">Assign a chef...</option>
          {chefs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      )}

      <button
        onClick={handleAdd}
        disabled={!product.availability && !selectedChef}
        className={`mt-auto w-full rounded-lg py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
          inCart
            ? "bg-amber-500 text-white hover:bg-amber-600"
            : "bg-zinc-900 text-white hover:bg-zinc-700"
        }`}
      >
        {inCart ? `Add More (×${cartItem.quantity})` : "Add to Order"}
      </button>
    </div>
  );
}

// ── Cart Panel ────────────────────────────────────────────────────────────────
function CartPanel({
  cart,
  discount,
  paymentMethod,
  customer,
  submitting,
  onQtyChange,
  onRemove,
  onDiscountChange,
  onPaymentChange,
  onSubmit,
}: {
  cart: CartItem[];
  discount: number;
  paymentMethod: "CASH" | "CARD";
  customer: Customer | null;
  submitting: boolean;
  onQtyChange: (productId: string, qty: number) => void;
  onRemove: (productId: string) => void;
  onDiscountChange: (v: number) => void;
  onPaymentChange: (v: "CASH" | "CARD") => void;
  onSubmit: () => void;
}) {
  const subtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const discountAmt = parseFloat(((subtotal * discount) / 100).toFixed(2));
  const total = parseFloat((subtotal - discountAmt).toFixed(2));

  const canSubmit = customer && cart.length > 0 && !submitting;

  return (
    <div className="flex h-full flex-col rounded-xl border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-100 px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Order Cart</h2>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto px-4 py-2">
        {cart.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-sm text-zinc-400">
            No items added yet
          </div>
        ) : (
          <ul className="space-y-2">
            {cart.map((item) => (
              <li key={item.product.id} className="flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900">{item.product.name}</p>
                  <p className="text-xs text-zinc-500">{fmt(item.product.price)} each</p>
                  {item.assignedChefName && (
                    <p className="text-xs text-amber-600">Chef: {item.assignedChefName}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onQtyChange(item.product.id, item.quantity - 1)}
                    className="flex h-6 w-6 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                  >−</button>
                  <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => onQtyChange(item.product.id, item.quantity + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                  >+</button>
                </div>
                <p className="w-14 text-right text-sm font-semibold text-zinc-900">
                  {fmt(item.product.price * item.quantity)}
                </p>
                <button
                  onClick={() => onRemove(item.product.id)}
                  className="ml-1 text-zinc-300 hover:text-red-400"
                  title="Remove"
                >✕</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Totals + controls */}
      <div className="border-t border-zinc-100 px-4 py-3 space-y-3">
        {/* Discount */}
        <div className="flex items-center justify-between gap-3">
          <label className="text-sm text-zinc-600">Discount (%)</label>
          <input
            type="number"
            min={0}
            max={100}
            value={discount}
            onChange={(e) => onDiscountChange(Math.min(100, Math.max(0, Number(e.target.value))))}
            className="w-20 rounded-lg border border-zinc-200 px-2 py-1 text-right text-sm outline-none focus:border-amber-400"
          />
        </div>

        {/* Payment method */}
        <div className="flex gap-2">
          {(["CASH", "CARD"] as const).map((m) => (
            <button
              key={m}
              onClick={() => onPaymentChange(m)}
              className={`flex-1 rounded-lg border py-2 text-sm font-semibold transition-colors ${
                paymentMethod === m
                  ? "border-amber-400 bg-amber-50 text-amber-700"
                  : "border-zinc-200 text-zinc-500 hover:bg-zinc-50"
              }`}
            >
              {m === "CASH" ? "💵 Cash" : "💳 Card"}
            </button>
          ))}
        </div>

        {/* Summary */}
        <div className="space-y-1 rounded-lg bg-zinc-50 px-3 py-2 text-sm">
          <div className="flex justify-between text-zinc-600">
            <span>Subtotal</span><span>{fmt(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Discount ({discount}%)</span><span>−{fmt(discountAmt)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-zinc-200 pt-1 font-bold text-zinc-900">
            <span>Total</span><span className="text-amber-600">{fmt(total)}</span>
          </div>
        </div>

        {/* Submit */}
        <button
          onClick={onSubmit}
          disabled={!canSubmit}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? <><Spinner /> Processing...</> : `Place Order · ${fmt(total)}`}
        </button>

        {!customer && (
          <p className="text-center text-xs text-zinc-400">Search for a customer to place an order</p>
        )}
      </div>
    </div>
  );
}

// ── Main POS Page ─────────────────────────────────────────────────────────────
export default function PosBillsPage() {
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
    if (hasFetched.current) return;
    hasFetched.current = true;
    Promise.all([posApi.getProducts(), posApi.getChefs()])
      .then(([p, c]) => {
        setProducts(p ?? []);
        setChefs(c ?? []);
      })
      .catch(() => setError("Failed to load products or chefs."))
      .finally(() => setLoadingProducts(false));
  }, []);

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
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
    } else {
      setCart((prev) =>
        prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i))
      );
    }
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
        paymentMethod,
      });
      setCompletedOrder(order);
      setCart([]);
      setDiscount(0);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Failed to place order. Please try again.";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const availableProducts = filteredProducts.filter((p) => p.availability);
  const unavailableProducts = filteredProducts.filter((p) => !p.availability);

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
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <span>{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span>
        </div>
      </header>

      <div className="flex flex-1 gap-4 overflow-hidden p-4">
        {/* Left column: customer + product grid */}
        <div className="flex flex-1 flex-col gap-4 overflow-hidden">
          {/* Customer */}
          <CustomerPanel
            customer={customer}
            onCustomerFound={setCustomer}
            onClear={() => setCustomer(null)}
          />

          {/* Error banner */}
          {error && (
            <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
              <span>{error}</span>
              <button onClick={() => setError("")} className="ml-2 text-red-400 hover:text-red-600">✕</button>
            </div>
          )}

          {/* Product search */}
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
            />
            <Badge color="zinc">{filteredProducts.length} items</Badge>
          </div>

          {/* Product grid */}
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

        {/* Right column: cart */}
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

      {/* Success modal */}
      {completedOrder && (
        <OrderSuccessModal
          order={completedOrder}
          onClose={() => setCompletedOrder(null)}
        />
      )}
    </div>
  );
}
