import { authFetch } from "./http";
import { CUSTOMER_BASE_URL, customerFetch } from "./customerAuth";
import type { ReturnRequest, ReturnableItem } from "./returns";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export type Price = {
  mrp: string;
  selling_price: string;
  discount_rate: string;
};

export type CartProduct = {
  id: number;
  name: string;
  slug: string;
  brand: { id: number; name: string; slug: string } | null;
  price: Price | null;
  thumbnail: string | null;
  stock: number;
  available_stock: number;
  is_in_stock: boolean;
  is_active: boolean;
  gst_rate: string;
  price_includes_tax: boolean;
};

export type CartItem = {
  id: number;
  quantity: number;
  unit_price: string;
  tax_amount: string;
  tax_rate: string;
  line_total: string;
  price_includes_tax: boolean;
  is_available: boolean;
  issue: string | null;
  available_stock: number;
  product: CartProduct;
};

export type Cart = {
  id: number;
  items: CartItem[];
  item_count: number;
  subtotal: string;
  tax_total: string;
  grand_total: string;
  currency: string;
  issues: string[];
};

export type ShippingOption = {
  type: "local_delivery" | "courier" | "pickup";
  label: string;
  fee: string;
  eta: string;
  note: string;
  zone_name: string;
  cod_available: boolean;
};

export type CheckoutOptions = {
  subtotal: string;
  item_count: number;
  options: ShippingOption[];
  issues: string[];
};

export type CheckoutQuote = {
  item_count: number;
  subtotal: string;
  tax_total: string;
  tax_payable: string;
  discount_total: string;
  coupon_code: string;
  coupon_description: string;
  shipping_total: string;
  cod_fee: string;
  grand_total: string;
  currency: string;
  shipping_option: ShippingOption;
  issues: string[];
};

export type CouponValidation = {
  valid: boolean;
  code: string;
  description: string;
  discount_total: string;
};

export type OrderItem = {
  id: number;
  product: number | null;
  product_name: string;
  sku: string;
  hsn_code: string;
  image_url: string;
  mrp: string;
  unit_price: string;
  quantity: number;
  tax_rate: string;
  price_includes_tax: boolean;
  tax_amount: string;
  line_total: string;
};

export type OrderStatusEvent = {
  id: number;
  from_status: string;
  to_status: string;
  note: string;
  created_at: string;
};

export type ShipmentEvent = {
  id: number;
  status: string;
  location: string;
  note: string;
  created_at: string;
};

export type Shipment = {
  id: number;
  carrier: string;
  service: string;
  tracking_number: string;
  status: string;
  shipped_at: string | null;
  delivered_at: string | null;
  notes: string;
  events: ShipmentEvent[];
  created_at: string;
  updated_at: string;
};

export type OrderShippingAddress = {
  contact_name: string;
  phone: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
};

export type OrderDetail = {
  id: number;
  number: string;
  email: string;
  phone: string;
  customer_name: string;
  customer_email: string;
  status: string;
  payment_status: string;
  payment_method: string;
  fulfillment_type: string;
  shipping_address: OrderShippingAddress;
  items: OrderItem[];
  status_events: OrderStatusEvent[];
  shipment: Shipment | null;
  returns: ReturnRequest[];
  can_return: boolean;
  returnable_items: ReturnableItem[];
  subtotal: string;
  discount_total: string;
  tax_total: string;
  shipping_total: string;
  cod_fee: string;
  grand_total: string;
  currency: string;
  coupon_code: string;
  customer_note: string;
  is_cancellable: boolean;
  placed_at: string;
  confirmed_at: string | null;
  cancelled_at: string | null;
  delivered_at: string | null;
  created_at: string;
};

export type OrderList = {
  id: number;
  number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  fulfillment_type: string;
  grand_total: string;
  currency: string;
  item_count: number;
  first_item: {
    product_name: string;
    image_url: string;
    quantity: number;
  } | null;
  placed_at: string;
  created_at: string;
};

export type AdminOrder = {
  id: number;
  number: string;
  customer_name: string;
  customer_email: string;
  status: string;
  payment_status: string;
  payment_method: string;
  fulfillment_type: string;
  grand_total: string;
  currency: string;
  item_count: number;
  created_at: string;
};

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data === "string") return data;
    if (data?.detail) return data.detail;
    if (data?.message) return data.message;
    return JSON.stringify(data);
  } catch {
    return `Request failed (${res.status}).`;
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await errorMessage(res));
  return (await res.json()) as T;
}

// ── Cart ─────────────────────────────────────────────────────────────────────

export async function getCart(): Promise<Cart | null> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/cart/`);
  if (res.status === 401) return null;
  return parse<Cart>(res);
}

export async function addCartItem(
  productId: number | string,
  quantity = 1
): Promise<Cart> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/cart/items/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product_id: Number(productId), quantity }),
  });
  return parse<Cart>(res);
}

export async function updateCartItem(
  itemId: number,
  quantity: number
): Promise<Cart> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/cart/items/${itemId}/`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    }
  );
  return parse<Cart>(res);
}

export async function removeCartItem(itemId: number): Promise<Cart> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/cart/items/${itemId}/`,
    { method: "DELETE" }
  );
  return parse<Cart>(res);
}

export async function clearCart(): Promise<Cart> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/cart/`, {
    method: "DELETE",
  });
  return parse<Cart>(res);
}

// ── Checkout ─────────────────────────────────────────────────────────────────

export async function getCheckoutOptions(
  addressId: number
): Promise<CheckoutOptions> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/orders/checkout/options/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address_id: addressId }),
    }
  );
  return parse<CheckoutOptions>(res);
}

export async function getCheckoutQuote(payload: {
  address_id: number;
  fulfillment_type: string;
  payment_method?: string;
  coupon_code?: string;
}): Promise<CheckoutQuote> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/orders/checkout/quote/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment_method: "cod", ...payload }),
    }
  );
  return parse<CheckoutQuote>(res);
}

export async function validateCoupon(
  code: string,
  paymentMethod = "cod"
): Promise<CouponValidation> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/coupons/validate/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, payment_method: paymentMethod }),
  });
  return parse<CouponValidation>(res);
}

export async function placeOrder(payload: {
  address_id: number;
  fulfillment_type: string;
  payment_method: string;
  customer_note?: string;
  coupon_code?: string;
  idempotency_key: string;
}): Promise<OrderDetail> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/orders/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parse<OrderDetail>(res);
}

// ── Customer orders ──────────────────────────────────────────────────────────

export async function getOrders(): Promise<OrderList[]> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/orders/`);
  const data = await parse<{ response: OrderList[] }>(res);
  return data.response || [];
}

export async function getOrder(number: string): Promise<OrderDetail> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/orders/${encodeURIComponent(number)}/`
  );
  return parse<OrderDetail>(res);
}

export async function cancelOrder(
  number: string,
  reason: string
): Promise<OrderDetail> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/orders/${encodeURIComponent(number)}/cancel/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }
  );
  return parse<OrderDetail>(res);
}

async function downloadBlob(res: Response, filename: string) {
  if (!res.ok) throw new Error(await errorMessage(res));
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function downloadCustomerInvoice(number: string) {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/orders/${encodeURIComponent(number)}/invoice/`
  );
  await downloadBlob(res, `invoice-${number}.pdf`);
}

// ── Admin orders ─────────────────────────────────────────────────────────────

export type AdminOrdersPage = {
  count: number;
  next: string | null;
  previous: string | null;
  results: AdminOrder[];
};

export async function getAdminOrders(params?: {
  status?: string;
  q?: string;
  page?: number;
}): Promise<AdminOrdersPage> {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.q) query.set("q", params.q);
  if (params?.page) query.set("page", String(params.page));

  const suffix = query.toString() ? `?${query.toString()}` : "";
  const res = await authFetch(`${API_BASE}/orders/admin/${suffix}`, {
    cache: "no-store",
  });
  return parse<AdminOrdersPage>(res);
}

export async function getAdminOrder(id: number | string): Promise<OrderDetail> {
  const res = await authFetch(`${API_BASE}/orders/admin/${id}/`, {
    cache: "no-store",
  });
  return parse<OrderDetail>(res);
}

export async function updateAdminOrderStatus(
  id: number | string,
  status: string,
  note = ""
): Promise<OrderDetail> {
  const res = await authFetch(`${API_BASE}/orders/admin/${id}/status/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, note }),
  });
  return parse<OrderDetail>(res);
}

export async function downloadAdminInvoice(number: string) {
  const res = await authFetch(
    `${API_BASE}/orders/${encodeURIComponent(number)}/invoice/`
  );
  await downloadBlob(res, `invoice-${number}.pdf`);
}

export async function getAdminShipment(
  orderId: number | string
): Promise<Shipment | null> {
  const res = await authFetch(
    `${API_BASE}/orders/admin/${orderId}/shipment/`,
    { cache: "no-store" }
  );
  const data = await parse<{ shipment: Shipment | null }>(res);
  return data.shipment;
}

export async function saveAdminShipment(
  orderId: number | string,
  payload: {
    carrier?: string;
    service?: string;
    tracking_number?: string;
    status?: string;
    notes?: string;
  }
): Promise<Shipment> {
  const res = await authFetch(
    `${API_BASE}/orders/admin/${orderId}/shipment/`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  const data = await parse<{ shipment: Shipment }>(res);
  return data.shipment;
}

export async function addAdminShipmentEvent(
  orderId: number | string,
  payload: { status: string; location?: string; note?: string }
): Promise<Shipment> {
  const res = await authFetch(
    `${API_BASE}/orders/admin/${orderId}/shipment/events/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  const data = await parse<{ shipment: Shipment }>(res);
  return data.shipment;
}
