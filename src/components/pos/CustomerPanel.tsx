"use client";

import { useState } from "react";
import Link from "next/link";
import { posApi } from "@/services/pos";
import type { Customer } from "@/types/pos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm uppercase tracking-wide text-muted-foreground">
          Customer
        </CardTitle>
      </CardHeader>
      <CardContent>
        {customer ? (
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-foreground">{customer.name}</p>
              <p className="text-sm text-muted-foreground">{customer.phone}</p>
              {customer.email && (
                <p className="text-xs text-muted-foreground">{customer.email}</p>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={onClear}>
              Change
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                type="tel"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setNotFound(false); }}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Phone number..."
                className="flex-1"
              />
              <Button
                onClick={handleSearch}
                disabled={loading || !phone.trim()}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                {loading ? <Spinner className="h-4 w-4" /> : "Search"}
              </Button>
            </div>

            {notFound && (
              <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                <p className="text-xs text-amber-700">
                  No customer found for{" "}
                  <span className="font-semibold">{phone}</span>
                </p>
                <Link href={`/customers?phone=${encodeURIComponent(phone.trim())}`}>
                  <Button size="sm" className="ml-2 bg-amber-500 hover:bg-amber-600 text-white text-xs">
                    + Register
                  </Button>
                </Link>
              </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
