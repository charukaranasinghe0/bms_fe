"use client";

import { useState } from "react";
import type { CartItem, Chef, Product } from "@/types/pos";
import { Badge } from "@/components/ui/badge";
import { fmt } from "@/utils/format";

interface Props {
  product: Product;
  chefs: Chef[];
  cartItem?: CartItem;
  onAdd: (product: Product, chefId?: string, chefName?: string) => void;
}

export function ProductCard({ product, chefs, cartItem, onAdd }: Props) {
  const [selectedChef, setSelectedChef] = useState("");
  const inCart = !!cartItem;
  const available = product.isAvailable;

  const handleAdd = () => {
    if (!available && !selectedChef) return;
    const chef = chefs.find((c) => c.id === selectedChef);
    onAdd(product, selectedChef || undefined, chef?.name);
    setSelectedChef("");
  };

  return (
    <div
      className={`flex flex-col rounded-xl border p-3 transition-all ${
        inCart
          ? "border-amber-300 bg-amber-50"
          : available
          ? "border-zinc-200 bg-white hover:border-amber-200 hover:shadow-sm"
          : "border-zinc-200 bg-zinc-50"
      }`}
    >
      {/* Product image */}
      {product.imageUrl && (
        <img
          src={product.imageUrl}
          alt={product.name}
          className="mb-2 h-24 w-full rounded-lg object-cover"
        />
      )}

      <div className="mb-1 flex items-start justify-between gap-1">
        <p className="text-sm font-semibold leading-tight text-zinc-900">
          {product.name}
        </p>
        <Badge variant={available ? "default" : "destructive"}>
          {available ? "Available" : "Unavailable"}
        </Badge>
      </div>

      {/* Cook category */}
      {product.cookCategory && (
        <p className="mb-1 text-xs text-zinc-400">{product.cookCategory}</p>
      )}

      <p className="mb-3 text-base font-bold text-amber-600">
        {fmt(product.price)}
      </p>

      {/* Chef assignment for unavailable or requiresCooking products */}
      {(!available || product.requiresCooking) && (
        <select
          value={selectedChef}
          onChange={(e) => setSelectedChef(e.target.value)}
          className="mb-2 w-full rounded-lg border border-zinc-200 px-2 py-1.5 text-xs outline-none focus:border-amber-400"
        >
          <option value="">
            {available ? "Assign chef (optional)..." : "Assign a chef..."}
          </option>
          {chefs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      )}

      <button
        onClick={handleAdd}
        disabled={!available && !selectedChef}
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
