"use client";

import { useState } from "react";
import Link from "next/link";
import { posApi } from "@/services/pos";
import type { Customer } from "@/types/pos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/Spinner";
import { CUSTOMER_TYPE_LABELS } from "@/services/customerProfile";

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
    <Card className="flex-shrink-0">
      <CardContent className="py-2 px-3">
        {customer ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</span>
              <span className="font-semibold text-sm truncate">{customer.name}</span>
              <span className="text-xs text-muted-foreground">{customer.phone}</span>
              {customer.customerType && customer.customerType !== "NEW" && (() => {
                const t = CUSTOMER_TYPE_LABELS[customer.customerType] ?? CUSTOMER_TYPE_LABELS.DOUGH;
                return <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${t.color}`}>{t.emoji} {t.label}</span>;
              })()}
              {(customer.currentPoints ?? customer.loyaltyPoints ?? 0) > 0 && (
                <span className="text-xs text-amber-600 font-medium">{customer.currentPoints ?? customer.loyaltyPoints} pts</span>
              )}
            </div>
            <Button variant="outline" size="sm" className="h-7 text-xs flex-shrink-0" onClick={onClear}>
              Change
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex-shrink-0">Customer</span>
            <Input
              type="tel"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setNotFound(false); }}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Phone number..."
              className="flex-1 h-8 text-sm"
            />
            <Button
              onClick={handleSearch}
              disabled={loading || !phone.trim()}
              className="h-8 text-xs bg-amber-500 hover:bg-amber-600 text-white flex-shrink-0"
            >
              {loading ? <Spinner className="h-3 w-3" /> : "Search"}
            </Button>
            {notFound && (
              <Link href={`/customers?phone=${encodeURIComponent(phone.trim())}`} className="flex-shrink-0">
                <Button size="sm" className="h-8 bg-amber-500 hover:bg-amber-600 text-white text-xs">
                  + Register
                </Button>
              </Link>
            )}
          </div>
        )}
        {error && <p className="text-xs text-destructive mt-1">{error}</p>}
      </CardContent>
    </Card>
  );
}
