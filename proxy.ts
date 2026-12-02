import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const staffToken = request.cookies.get("yessare_token")?.value;
  const customerToken = request.cookies.get("yessare_customer_token")?.value;
  const { pathname } = request.nextUrl;

  // Staff admin panel — separate cookie from the storefront customer session.
  if (pathname.startsWith("/admin") && !staffToken) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname === "/login" && staffToken) {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }

  // Customer account, cart and checkout — login page stays public.
  const isLoginPage = pathname === "/account/login";
  const isCustomerArea =
    pathname.startsWith("/account") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/order");

  if (isCustomerArea && !isLoginPage && !customerToken) {
    const url = new URL("/account/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (isLoginPage && customerToken) {
    return NextResponse.redirect(new URL("/account", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/login",
    "/account/:path*",
    "/account",
    "/cart/:path*",
    "/cart",
    "/checkout/:path*",
    "/checkout",
    "/order/:path*",
    "/order",
  ],
};
