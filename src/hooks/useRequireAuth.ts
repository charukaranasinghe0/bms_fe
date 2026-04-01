"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Redirects to /auth if the user is not authenticated once auth state is ready.
 * Returns { user, ready } for use in the page.
 */
export function useRequireAuth() {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) {
      router.replace("/auth");
    }
  }, [ready, user, router]);

  return { user, ready };
}
