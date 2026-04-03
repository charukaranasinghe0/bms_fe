"use client";

import { useEffect } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { customerProfileApi } from "@/services/customerProfile";
import { setCurrency } from "@/utils/format";

function CurrencyLoader() {
  useEffect(() => {
    customerProfileApi.getConfig()
      .then((cfg) => setCurrency(cfg.currencySymbol, cfg.currencyCode))
      .catch(() => {}); // silently fall back to default Rs/LKR
  }, []);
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
