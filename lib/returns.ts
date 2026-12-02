import { authFetch } from "./http";
import { CUSTOMER_BASE_URL, customerFetch } from "./customerAuth";
import { API_BASE } from "./orders";

export type ReturnItem = {
  id: number;
  order_item: number;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: string;
  line_total: string;
};

export type ReturnRequest = {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  status: string;
  reason: string;
  customer_note: string;
  admin_note: string;
  refund_amount: string;
  requested_at: string;
  resolved_at: string | null;
  items: ReturnItem[];
};

export type ReturnableItem = {
  order_item_id: number;
  product_name: string;
  quantity: number;
  returnable_quantity: number;
  unit_price: string;
};

export type AdminReturnsPage = {
  count: number;
  next: string | null;
  previous: string | null;
  results: ReturnRequest[];
};

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data?.detail || `Request failed (${res.status}).`;
  } catch {
    return `Request failed (${res.status}).`;
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await errorMessage(res));
  return (await res.json()) as T;
}

export async function requestReturn(
  orderNumber: string,
  payload: {
    items: { order_item_id: number; quantity: number }[];
    reason: string;
    note?: string;
  }
): Promise<ReturnRequest> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/orders/${encodeURIComponent(orderNumber)}/returns/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parse<ReturnRequest>(res);
}

export async function getAdminReturns(params?: {
  status?: string;
  q?: string;
  page?: number;
}): Promise<AdminReturnsPage> {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.q) query.set("q", params.q);
  if (params?.page) query.set("page", String(params.page));

  const suffix = query.toString() ? `?${query.toString()}` : "";
  const res = await authFetch(`${API_BASE}/orders/admin/returns/${suffix}`, {
    cache: "no-store",
  });
  return parse<AdminReturnsPage>(res);
}

export async function getAdminReturn(
  id: number | string
): Promise<ReturnRequest> {
  const res = await authFetch(`${API_BASE}/orders/admin/returns/${id}/`, {
    cache: "no-store",
  });
  return parse<ReturnRequest>(res);
}

export async function updateAdminReturn(
  id: number | string,
  payload: { status: string; admin_note?: string; refund_amount?: string }
): Promise<ReturnRequest> {
  const res = await authFetch(`${API_BASE}/orders/admin/returns/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parse<ReturnRequest>(res);
}
