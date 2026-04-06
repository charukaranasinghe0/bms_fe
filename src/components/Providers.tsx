"use client";

import { useEffect } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { useAuth } from "@/contexts/AuthContext";
import { tierEngineApi } from "@/services/tierEngine";
import { setCurrency } from "@/utils/format";

function CurrencyLoader() {
  const { token } = useAuth();
  useEffect(() => {
    if (!token) return;
    // Load currency from LoyaltySettings — single source of truth for the whole system
    tierEngineApi.getSettings()
      .then((s) => setCurrency(s.currencySymbol, s.currencyCode))
      .catch(() => {}); // silently fall back to default
  }, [token]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CurrencyLoader />
      {children}
    </AuthProvider>
  );
}
