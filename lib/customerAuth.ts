// lib/customerAuth.ts
//
// Customer session for the storefront. This is intentionally separate from
// lib/auth.ts, which belongs to the staff admin panel. A customer token can
// never satisfy the admin gate in proxy.ts.
//
// NOTE: tokens are stored in JS-readable cookies for now to match the existing
// panel. Before taking real payments, move this behind a Next route handler
// that sets httpOnly cookies.

export const CUSTOMER_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

const ACCESS_COOKIE = "yessare_customer_token";
const REFRESH_COOKIE = "yessare_customer_refresh";
const PROFILE_COOKIE = "yessare_customer";
const ACCESS_MAX_AGE = 60 * 60 * 12; // matches ACCESS_TOKEN_LIFETIME
const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;

export type Customer = {
  id: number;
  email: string;
  username?: string;
  full_name: string;
  phone: string;
  phone_verified: boolean;
  avatar_url: string;
  created_at?: string;
};

function writeCookie(name: string, value: string, maxAge: number) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function deleteCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : null;
}

export function getCustomerToken(): string | null {
  return readCookie(ACCESS_COOKIE);
}

export function getCustomer(): Customer | null {
  const raw = readCookie(PROFILE_COOKIE);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Customer;
  } catch {
    return null;
  }
}

export function isCustomerLoggedIn(): boolean {
  return Boolean(getCustomerToken());
}

export function logoutCustomer() {
  deleteCookie(ACCESS_COOKIE);
  deleteCookie(REFRESH_COOKIE);
  deleteCookie(PROFILE_COOKIE);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("yessare:auth-changed"));
  }
}

export async function loginWithGoogle(credential: string): Promise<Customer> {
  const res = await fetch(`${CUSTOMER_BASE_URL}/customer/auth/google/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential }),
  });

  let data: {
    access?: string;
    refresh?: string;
    customer?: Customer;
    detail?: string;
  } | null = null;
  try {
    data = await res.json();
  } catch {
    // fall through to the generic error below
  }

  if (!res.ok) {
    throw new Error(
      data?.detail || `Google sign-in failed (${res.status}).`
    );
  }

  if (!data?.access || !data?.refresh || !data?.customer) {
    throw new Error("Google sign-in returned an incomplete session.");
  }

  writeCookie(ACCESS_COOKIE, data.access, ACCESS_MAX_AGE);
  writeCookie(REFRESH_COOKIE, data.refresh, REFRESH_MAX_AGE);
  writeCookie(PROFILE_COOKIE, JSON.stringify(data.customer), ACCESS_MAX_AGE);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("yessare:auth-changed"));
  }
  return data.customer;
}

export async function refreshCustomerSession(): Promise<boolean> {
  const refresh = readCookie(REFRESH_COOKIE);
  if (!refresh) return false;

  const res = await fetch(`${CUSTOMER_BASE_URL}/customer/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });

  if (!res.ok) return false;

  const data = await res.json();
  if (!data?.access) return false;

  writeCookie(ACCESS_COOKIE, data.access, ACCESS_MAX_AGE);
  return true;
}

export async function customerFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers || {});
  const token = getCustomerToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res = await fetch(input, { ...init, headers });

  if (res.status === 401) {
    const refreshed = await refreshCustomerSession();
    if (refreshed) {
      headers.set("Authorization", `Bearer ${getCustomerToken()}`);
      res = await fetch(input, { ...init, headers });
    }
  }

  if (res.status === 401 && typeof window !== "undefined") {
    logoutCustomer();
    if (!window.location.pathname.startsWith("/account/login")) {
      const next = encodeURIComponent(
        `${window.location.pathname}${window.location.search}`
      );
      window.location.href = `/account/login?next=${next}`;
    }
  }

  return res;
}

export async function getCustomerMe(): Promise<Customer | null> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/customer/me/`);
  if (!res.ok) return null;

  const customer = (await res.json()) as Customer;
  writeCookie(PROFILE_COOKIE, JSON.stringify(customer), ACCESS_MAX_AGE);
  return customer;
}
