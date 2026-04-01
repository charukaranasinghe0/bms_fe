"use client";

import { usePathname } from "next/navigation";
import { SideNav } from "@/components/SideNav";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useAuth } from "@/contexts/AuthContext";

// Routes that never show the sidebar — exact matches only
const PUBLIC_ROUTES = ["/auth", "/", "/kitchen"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { ready } = useAuth();
  const isPublic = PUBLIC_ROUTES.includes(pathname) || pathname.startsWith("/auth") || pathname.startsWith("/kitchen");

  // While restoring auth state from localStorage, show a minimal loader
  // Only block non-public routes to avoid flash on auth page
  if (!ready && !isPublic) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-200 border-t-amber-500" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Auth page — no sidebar, full screen
  if (isPublic) {
    return (
      <ErrorBoundary>
        <main className="min-h-screen">{children}</main>
      </ErrorBoundary>
    );
  }

  // App pages — with sidebar
  return (
    <div className="flex min-h-screen">
      <SideNav />
      <main className="flex-1 overflow-auto">
        <ErrorBoundary>{children}</ErrorBoundary>
      </main>
    </div>
  );
}
