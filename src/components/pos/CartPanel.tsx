"use client";

import type { CartItem, Customer } from "@/types/pos";
import { Spinner } from "@/components/ui/Spinner";
import { fmt } from "@/utils/format";

interface Props {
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
}

export function CartPanel({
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
}: Props) {
  const subtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const discountAmt = parseFloat(((subtotal * discount) / 100).toFixed(2));
  const total = parseFloat((subtotal - discountAmt).toFixed(2));
  const canSubmit = customer && cart.length > 0 && !submitting;

  return (
    <div className="flex h-full flex-col rounded-xl border border-zinc-200 bg-white shadow-sm">
      {/* Header */}
      <div className="border-b border-zinc-100 px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Order Cart
        </h2>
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
              <li
                key={item.product.id}
                className="flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {item.product.name}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {fmt(item.product.price)} each
                  </p>
                  {item.assignedChefName && (
                    <p className="text-xs text-amber-600">
                      Chef: {item.assignedChefName}
                    </p>
                  )}
                </div>

                {/* Qty controls */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onQtyChange(item.product.id, item.quantity - 1)}
                    className="flex h-6 w-6 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => onQtyChange(item.product.id, item.quantity + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                  >
                    +
                  </button>
                </div>

                <p className="w-14 text-right text-sm font-semibold text-zinc-900">
                  {fmt(item.product.price * item.quantity)}
                </p>

                <button
                  onClick={() => onRemove(item.product.id)}
                  className="ml-1 text-zinc-300 hover:text-red-400"
                  title="Remove"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer: discount, payment, totals, submit */}
      <div className="space-y-3 border-t border-zinc-100 px-4 py-3">
        {/* Discount */}
        <div className="flex items-center justify-between gap-3">
          <label className="text-sm text-zinc-600">Discount (%)</label>
          <input
            type="number"
            min={0}
            max={100}
            value={discount}
            onChange={(e) =>
              onDiscountChange(Math.min(100, Math.max(0, Number(e.target.value))))
            }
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
            <span>Subtotal</span>
            <span>{fmt(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Discount ({discount}%)</span>
              <span>−{fmt(discountAmt)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-zinc-200 pt-1 font-bold text-zinc-900">
            <span>Total</span>
            <span className="text-amber-600">{fmt(total)}</span>
          </div>
        </div>

        {/* Submit */}
        <button
          onClick={onSubmit}
          disabled={!canSubmit}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? (
            <>
              <Spinner className="h-4 w-4" /> Processing...
            </>
          ) : (
            `Place Order · ${fmt(total)}`
          )}
        </button>

        {!customer && (
          <p className="text-center text-xs text-zinc-400">
            Search for a customer to place an order
          </p>
        )}
      </div>
    </div>
  );
}
