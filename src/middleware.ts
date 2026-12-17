import { seg } from "@/lib/backend-request";
import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_LOCALE } from "@/lib/i18n";

const COOKIE_NAME = "auth-token";

function decodeJwtRole(token: string): "ADMIN" | "SALES" | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded));
    // Must match getServerSession(): an expired token counts as logged out, otherwise
    // middleware (dashboard) and layout (login) redirect to each other forever.
    if (decoded.exp && decoded.exp * 1000 < Date.now()) return null;
    if (!decoded.id || !decoded.email) return null;
    return decoded.role ?? null;
  } catch {
    return null;
  }
}

function decodeSegment(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

/**
 * True only when the backend positively says the session is no longer valid (revoked by a password
 * change, deactivated or deleted user). A backend outage does not sign anyone out.
 */
async function isRevoked(token: string) {
  const backend = process.env.BACKEND_URL ?? "http://localhost:3001";
  try {
    const res = await fetch(`${backend}/user/profile`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return res.status === 401 || res.status === 403;
  } catch {
    return false;
  }
}

/**
 * True only when the backend positively says the product is not public (deleted or deactivated).
 * Uncached, so a deactivation from 1C takes effect at once. A backend outage is not treated as a 404.
 */
async function isMissingProduct(id: string) {
  const backend = process.env.BACKEND_URL ?? "http://localhost:3001";
  try {
    const res = await fetch(`${backend}/products/${seg(decodeSegment(id))}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return res.status === 404;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Done here because the page cannot set the status itself: StoreProvider's PersistGate
  // renders nothing during SSR, so notFound() inside a page still responds with 200.
  const product = pathname.match(/^\/(?:az|en|ru)\/shop\/([^/]+)\/?$/);
  if (product) {
    return (await isMissingProduct(product[1]))
      ? NextResponse.rewrite(request.nextUrl, { status: 404 })
      : NextResponse.next();
  }

  // Redirect bare root to default locale
  if (pathname === "/") {
    return NextResponse.redirect(new URL(`/${DEFAULT_LOCALE}`, request.url));
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  let role = token ? decodeJwtRole(token) : null;
  // The cookie is only decoded above. Ask the backend too, otherwise a revoked session would be
  // treated as signed in here and the user could reach neither the dashboard nor the login form.
  const revoked = !!token && !!role && (await isRevoked(token));
  if (revoked) role = null;

  // Detect dashboard/login/register paths
  const isDashboard = /^\/[^/]+\/dashboard/.test(pathname);
  const isLogin = /^\/[^/]+\/login/.test(pathname);
  const isRegister = /^\/[^/]+\/register/.test(pathname);

  const langMatch = pathname.match(/^\/([^/]+)/);
  const lang = langMatch ? langMatch[1] : DEFAULT_LOCALE;

  // Redirect unauthenticated users away from dashboard
  if (isDashboard && !role) {
    const response = NextResponse.redirect(new URL(`/${lang}/login`, request.url));
    if (revoked) response.cookies.delete(COOKIE_NAME);
    return response;
  }
  if (revoked) {
    const response = NextResponse.next();
    response.cookies.delete(COOKIE_NAME);
    return response;
  }

  // Redirect authenticated users from login/register to dashboard
  if ((isLogin || isRegister) && role) {
    return NextResponse.redirect(new URL(`/${lang}/dashboard`, request.url));
  }

  // Role-based dashboard access
  if (isDashboard && role) {
    const isAdminPath = pathname.includes("/dashboard/admin");
    const isSalesPath = pathname.includes("/dashboard/sales");
    const isDashboardRoot = /^\/[^/]+\/dashboard\/?$/.test(pathname);

    // Redirect from dashboard root to role-specific
    if (isDashboardRoot) {
      if (role === "ADMIN") {
        return NextResponse.redirect(new URL(`/${lang}/dashboard/admin`, request.url));
      } else {
        return NextResponse.redirect(new URL(`/${lang}/dashboard/sales`, request.url));
      }
    }

    // Prevent SALES from accessing admin pages
    if (isAdminPath && role !== "ADMIN") {
      return NextResponse.redirect(new URL(`/${lang}/dashboard/sales`, request.url));
    }

    // Prevent ADMIN from accessing sales pages (optional: redirect to admin)
    if (isSalesPath && role === "ADMIN") {
      return NextResponse.redirect(new URL(`/${lang}/dashboard/admin`, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/(az|en|ru)/dashboard/:path*",
    "/(az|en|ru)/login",
    "/(az|en|ru)/register",
    "/(az|en|ru)/shop/:id",
  ],
};
