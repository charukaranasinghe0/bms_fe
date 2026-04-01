import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Middleware only handles static/Next.js internals passthrough.
// Auth protection is handled client-side via AuthContext + useRequireAuth.
// We cannot read localStorage in middleware (server-side), so we don't
// attempt cookie-based redirects here.

export function middleware(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
