import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Public routes that don't require authentication
const PUBLIC_ROUTES = ["/auth"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Check for token in cookies (set by auth flow)
  // Note: We use localStorage for the token, so middleware can only check cookies.
  // The per-page redirect in AuthContext handles the actual auth guard.
  // This middleware handles the cookie-based refresh token presence as a hint.
  const refreshToken = request.cookies.get("refresh_token");

  // If no refresh token cookie and trying to access protected route, redirect to auth
  if (!refreshToken && pathname !== "/auth") {
    const url = request.nextUrl.clone();
    url.pathname = "/auth";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
