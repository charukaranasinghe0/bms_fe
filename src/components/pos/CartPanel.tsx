"use client";

import type { CartItem, Customer } from "@/types/pos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  cart, discount, paymentMethod, customer, submitting,
  onQtyChange, onRemove, onDiscountChange, onPaymentChange, onSubmit,
}: Props) {
  const subtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const discountAmt = parseFloat(((subtotal * discount) / 100).toFixed(2));
  const loyaltyDiscount = customer?.loyaltyDiscount ?? 0;
  // Note: promotion discounts are calculated server-side; show estimated total
  const estimatedTotal = parseFloat(Math.max(0, subtotal - discountAmt - loyaltyDiscount).toFixed(2));
  const canSubmit = !!(customer && cart.length > 0 && !submitting);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="border-b pb-3">
        <CardTitle className="text-sm uppercase tracking-wide text-muted-foreground">
          Order Cart
        </CardTitle>
      </CardHeader>

      {/* Items */}
      <CardContent className="flex-1 overflow-y-auto py-3 px-4">
        {cart.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            No items added yet
          </div>
        ) : (
          <ul className="space-y-2">
            {cart.map((item) => (
              <li key={item.product.id} className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.product.name}</p>
                  <p className="text-xs text-muted-foreground">{fmt(item.product.price)} each</p>
                  {item.assignedChefName && (
                    <p className="text-xs text-amber-600">Chef: {item.assignedChefName}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon-xs"
                    onClick={() => onQtyChange(item.product.id, item.quantity - 1)}
                  >−</Button>
                  <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon-xs"
                    onClick={() => onQtyChange(item.product.id, item.quantity + 1)}
                  >+</Button>
                </div>
                <p className="w-14 text-right text-sm font-semibold">
                  {fmt(item.product.price * item.quantity)}
                </p>
                <button
                  onClick={() => onRemove(item.product.id)}
                  className="ml-1 text-muted-foreground/50 hover:text-destructive transition-colors"
                  title="Remove"
                >✕</button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {/* Footer */}
      <div className="space-y-3 border-t px-4 py-3">
        {/* Discount */}
        <div className="flex items-center justify-between gap-3">
          <label className="text-sm text-muted-foreground">Discount (%)</label>
          <Input
            type="number"
            min={0}
            max={100}
            value={discount}
            onChange={(e) => onDiscountChange(Math.min(100, Math.max(0, Number(e.target.value))))}
            className="w-20 text-right"
          />
        </div>

        {/* Payment method */}
        <div className="flex gap-2">
          {(["CASH", "CARD"] as const).map((m) => (
            <Button
              key={m}
              variant={paymentMethod === m ? "default" : "outline"}
              className={`flex-1 ${paymentMethod === m ? "bg-amber-500 hover:bg-amber-600 text-white" : ""}`}
              onClick={() => onPaymentChange(m)}
            >
              {m === "CASH" ? "💵 Cash" : "💳 Card"}
            </Button>
          ))}
        </div>

        {/* Summary */}
        <div className="space-y-1 rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span><span>{fmt(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Discount ({discount}%)</span><span>−{fmt(discountAmt)}</span>
            </div>
          )}
          {loyaltyDiscount > 0 && (
            <div className="flex justify-between text-amber-600">
              <span>🎁 Loyalty reward</span><span>−{fmt(loyaltyDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t pt-1 font-bold">
            <span>Total <span className="text-xs font-normal text-muted-foreground">(excl. promotions)</span></span>
            <span className="text-amber-600">{fmt(estimatedTotal)}</span>
          </div>
        </div>

        {/* Submit */}
        <Button
          onClick={onSubmit}
          disabled={!canSubmit}
          className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-6"
        >
          {submitting ? (
            <><Spinner className="h-4 w-4 mr-2" /> Processing...</>
          ) : (
            `Place Order · ${fmt(estimatedTotal)}`
          )}
        </Button>

        {!customer && (
          <p className="text-center text-xs text-muted-foreground">
            Search for a customer to place an order
          </p>
        )}
      </div>
    </Card>
  );
}
