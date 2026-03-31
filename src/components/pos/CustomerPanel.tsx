"use client";

import { useState } from "react";
import Link from "next/link";
import { posApi } from "@/services/pos";
import type { Customer } from "@/types/pos";
import { Spinner } from "@/components/ui/Spinner";

interface Props {
  customer: Customer | null;
  onCustomerFound: (c: Customer) => void;
  onClear: () => void;
}

export function CustomerPanel({ customer, onCustomerFound, onClear }: Props) {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async () => {
    const trimmed = phone.trim();
    if (!trimmed) return;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const result = await posApi.lookupCustomer(trimmed);
      if (result?.exists && result.data) {
        onCustomerFound(result.data);
      } else {
        setNotFound(true);
      }
    } catch {
      setError("Failed to look up customer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
        Customer
      </h2>

      {customer ? (
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-zinc-900">{customer.name}</p>
            <p className="text-sm text-zinc-500">{customer.phone}</p>
            {customer.email && (
              <p className="text-xs text-zinc-400">{customer.email}</p>
            )}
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
              onChange={(e) => {
                setPhone(e.target.value);
                setNotFound(false);
              }}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Phone number..."
              className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
            />
            <button
              onClick={handleSearch}
              disabled={loading || !phone.trim()}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-50"
            >
              {loading ? <Spinner className="h-4 w-4" /> : "Search"}
            </button>
          </div>

          {notFound && (
            <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <p className="text-xs text-amber-700">
                No customer found for{" "}
                <span className="font-semibold">{phone}</span>
              </p>
              <Link
                href={`/customers?phone=${encodeURIComponent(phone.trim())}`}
                className="ml-2 flex-shrink-0 rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-600 transition-colors"
              >
                + Register
              </Link>
            </div>
          )}

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      )}
    </div>
  );
}
