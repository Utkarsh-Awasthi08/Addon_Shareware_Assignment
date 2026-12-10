import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  verifyAdminSessionToken,
  verifySessionToken,
} from "@/lib/jwt";
import {
  clearAdminSessionCookie,
  clearSessionCookie,
} from "@/lib/session-cookies";

const AUTH_PAGES = new Set(["/login", "/register"]);
const PUBLIC_ORG_API_ROUTES = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
]);
const PUBLIC_ADMIN_API_ROUTES = new Set([
  "/api/admin/auth/login",
  "/api/admin/auth/logout",
]);

function isProtectedDashboardRoute(pathname: string): boolean {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

function isAdminRoute(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function isProtectedOrgApiRoute(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/api/") || pathname.startsWith("/api/admin/")) {
    return false;
  }
  if (
    PUBLIC_ORG_API_ROUTES.has(pathname) ||
    pathname.startsWith("/api/public/")
  ) {
    return false;
  }
  if (request.method === "GET" && pathname.startsWith("/api/uploads/")) {
    return false;
  }
  return true;
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  const orgToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const orgSession = orgToken ? await verifySessionToken(orgToken) : null;

  const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  const adminSession = adminToken
    ? await verifyAdminSessionToken(adminToken)
    : null;

  // 1. Admin API routes
  if (pathname.startsWith("/api/admin/")) {
    if (PUBLIC_ADMIN_API_ROUTES.has(pathname)) {
      return NextResponse.next();
    }
    if (!adminSession) {
      return NextResponse.json(
        {
          error: orgSession
            ? "Forbidden. Platform administrator access required."
            : "Admin authentication required.",
        },
        { status: orgSession ? 403 : 401 }
      );
    }
    return NextResponse.next();
  }

  // 2. Organization & Upload API routes
  if (isProtectedOrgApiRoute(request)) {
    if (!orgSession) {
      return NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // 3. Admin UI routes
  if (isAdminRoute(pathname)) {
    if (pathname === "/admin/login") {
      if (searchParams.get("reason") === "session_expired") {
        const res = NextResponse.next();
        clearAdminSessionCookie(res, request);
        return res;
      }
      if (adminSession) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      return NextResponse.next();
    }

    if (!adminSession) {
      const adminLoginUrl = new URL("/admin/login", request.url);
      if (pathname !== "/admin") {
        adminLoginUrl.searchParams.set("redirect", pathname);
      }
      return NextResponse.redirect(adminLoginUrl);
    }

    return NextResponse.next();
  }

  // 4. Organization Dashboard UI routes
  if (isProtectedDashboardRoute(pathname) && !orgSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 5. Organization Auth Pages
  if (pathname === "/login") {
    const reason = searchParams.get("reason");
    if (reason === "deactivated" || reason === "session_expired") {
      const res = NextResponse.next();
      clearSessionCookie(res, request);
      return res;
    }
  }

  if (AUTH_PAGES.has(pathname) && orgSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/register",
    "/admin/:path*",
    "/api/:path*",
  ],
};
