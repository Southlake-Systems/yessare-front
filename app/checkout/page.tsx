"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import { useCart } from "@/app/components/cart/CartProvider";
import { CUSTOMER_BASE_URL, customerFetch } from "@/lib/customerAuth";
import {
  getCheckoutOptions,
  getCheckoutQuote,
  placeOrder,
  validateCoupon,
  type CheckoutQuote,
  type ShippingOption,
} from "@/lib/orders";

type Address = {
  id: number;
  label: string;
  contact_name: string;
  phone: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, loading, refresh } = useCart();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [options, setOptions] = useState<ShippingOption[]>([]);
  const [fulfillment, setFulfillment] = useState<string>("");
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [loadingCheckout, setLoadingCheckout] = useState(true);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponDescription, setCouponDescription] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const idempotencyKey = useRef<string>("");

  if (!idempotencyKey.current) {
    idempotencyKey.current =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  const loadAddresses = useCallback(async () => {
    setLoadingCheckout(true);
    try {
      const res = await customerFetch(
        `${CUSTOMER_BASE_URL}/customer/addresses/`
      );
      const data = await res.json();
      const list: Address[] = data.response || [];
      setAddresses(list);
      const preferred = list.find((a) => a.is_default) || list[0];
      setAddressId(preferred?.id ?? null);
    } catch {
      setError("Could not load your addresses.");
    } finally {
      setLoadingCheckout(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    if (!addressId) return;

    let cancelled = false;
    getCheckoutOptions(addressId)
      .then((data) => {
        if (cancelled) return;
        setOptions(data.options);
        setFulfillment((current) => {
          if (current && data.options.some((o) => o.type === current)) {
            return current;
          }
          return data.options[0]?.type ?? "";
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load delivery options.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [addressId]);

  useEffect(() => {
    if (!addressId || !fulfillment) return;

    let cancelled = false;
    setLoadingQuote(true);
    getCheckoutQuote({
      address_id: addressId,
      fulfillment_type: fulfillment,
      payment_method: "cod",
      coupon_code: appliedCoupon || undefined,
    })
      .then((data) => {
        if (!cancelled) {
          setQuote(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setQuote(null);
          setError(err instanceof Error ? err.message : "Could not calculate totals.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingQuote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [addressId, fulfillment, appliedCoupon]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    setCouponLoading(true);
    setCouponError(null);
    try {
      const data = await validateCoupon(code);
      setAppliedCoupon(data.code);
      setCouponDescription(data.description);
      setCouponInput(data.code);
    } catch (err) {
      setAppliedCoupon("");
      setCouponDescription("");
      setCouponError(err instanceof Error ? err.message : "Invalid coupon.");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon("");
    setCouponDescription("");
    setCouponInput("");
    setCouponError(null);
  };

  const handlePlaceOrder = async () => {
    if (!addressId || !fulfillment || !quote || placing) return;
    if (quote.shipping_option && !quote.shipping_option.cod_available) {
      setError("Cash on delivery is not available for this pincode.");
      return;
    }

    setPlacing(true);
    setError(null);

    try {
      const order = await placeOrder({
        address_id: addressId,
        fulfillment_type: fulfillment,
        payment_method: "cod",
        customer_note: note,
        coupon_code: appliedCoupon || undefined,
        idempotency_key: idempotencyKey.current,
      });
      await refresh();
      router.push(`/order/confirmation/${order.number}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order.");
    } finally {
      setPlacing(false);
    }
  };

  if ((loading && !cart) || loadingCheckout) {
    return (
      <div className="min-h-screen bg-[#fafafa]">
        <Header />
        <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
          Loading checkout…
        </div>
        <Footer />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-[#fafafa]">
        <Header />
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-3xl font-black text-slate-900">Checkout</h1>
          <p className="mt-4 text-slate-500">
            Your cart is empty. Add something before checking out.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-flex rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            Go to shop
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const selectedAddress = addresses.find((a) => a.id === addressId);
  const codAvailable = quote?.shipping_option?.cod_available ?? true;
  const canPlace = Boolean(
    quote && !quote.issues.length && addressId && codAvailable
  );

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">
          Checkout
        </h1>

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Address */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-slate-900">
                  1. Delivery address
                </h2>
                <Link
                  href="/account/addresses"
                  className="text-sm font-bold text-blue-600 hover:underline"
                >
                  Manage addresses
                </Link>
              </div>

              {addresses.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  No saved address.{" "}
                  <Link
                    href="/account/addresses"
                    className="font-bold text-blue-600 hover:underline"
                  >
                    Add one
                  </Link>
                  .
                </div>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {addresses.map((address) => (
                    <button
                      key={address.id}
                      type="button"
                      onClick={() => setAddressId(address.id)}
                      className={`rounded-xl border p-4 text-left text-sm transition ${
                        addressId === address.id
                          ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        {address.label}
                        {address.is_default ? " · default" : ""}
                      </p>
                      <p className="mt-1 font-bold text-slate-900">
                        {address.contact_name}
                      </p>
                      <p className="mt-1 leading-5 text-slate-600">
                        {address.line1}
                        {address.line2 ? `, ${address.line2}` : ""}
                        <br />
                        {address.city}, {address.state} — {address.pincode}
                        <br />
                        {address.phone}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Delivery */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black text-slate-900">
                2. Delivery method
              </h2>

              <div className="mt-4 space-y-3">
                {options.map((option) => (
                  <label
                    key={option.type}
                    className={`flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 ${
                      fulfillment === option.type
                        ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500"
                        : "border-slate-200"
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="fulfillment"
                        value={option.type}
                        checked={fulfillment === option.type}
                        onChange={() => setFulfillment(option.type)}
                        className="mt-1"
                      />
                      <span>
                        <span className="block text-sm font-bold text-slate-900">
                          {option.label}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {option.eta}
                          {option.zone_name ? ` · ${option.zone_name}` : ""}
                          {option.note ? ` · ${option.note}` : ""}
                        </span>
                      </span>
                    </span>
                    <span className="text-sm font-black text-slate-900">
                      {Number(option.fee) === 0 ? "Free" : inr(option.fee)}
                    </span>
                  </label>
                ))}
              </div>
            </section>

            {/* Payment */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black text-slate-900">
                3. Payment
              </h2>

              {codAvailable ? (
                <label className="mt-4 flex items-start gap-3 rounded-xl border border-blue-500 bg-blue-50/50 p-4 ring-1 ring-blue-500">
                  <input type="radio" checked readOnly className="mt-1" />
                  <span>
                    <span className="block text-sm font-bold text-slate-900">
                      Cash on delivery
                    </span>
                    <span className="block text-xs text-slate-500">
                      Pay when your order is delivered or collected.
                    </span>
                  </span>
                </label>
              ) : (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  Cash on delivery is not available for this address. Online
                  payment is not configured yet, so this order cannot be placed
                  right now.
                </div>
              )}

              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                Online payment with Razorpay is coming next. For now, orders
                are confirmed with cash on delivery.
              </div>

              <label className="mt-5 block text-sm">
                <span className="mb-1 block font-semibold text-slate-600">
                  Order note (optional)
                </span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  className="input resize-none"
                  placeholder="Delivery instructions, landmark, etc."
                />
              </label>
            </section>
          </div>

          {/* Summary */}
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 lg:sticky lg:top-24">
            <h2 className="text-lg font-black text-slate-900">
              Order summary
            </h2>

            <div className="mt-4 space-y-3 border-b border-slate-100 pb-4">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <span className="min-w-0 text-slate-600">
                    <span className="line-clamp-2 font-semibold text-slate-800">
                      {item.product.name}
                    </span>
                    <span className="text-xs text-slate-400">
                      Qty {item.quantity}
                    </span>
                  </span>
                  <span className="shrink-0 font-bold text-slate-800">
                    {inr(item.line_total)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                Coupon
              </p>
              <div className="mt-2 flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) =>
                    setCouponInput(e.target.value.toUpperCase())
                  }
                  placeholder="Coupon code"
                  disabled={Boolean(appliedCoupon)}
                  className="input"
                  aria-label="Coupon code"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="shrink-0 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || !couponInput.trim()}
                    className="shrink-0 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white hover:bg-black disabled:opacity-50"
                  >
                    {couponLoading ? "Checking…" : "Apply"}
                  </button>
                )}
              </div>
              {appliedCoupon && (
                <p className="mt-2 text-xs font-semibold text-emerald-700">
                  {appliedCoupon} applied
                  {couponDescription ? ` · ${couponDescription}` : ""}
                </p>
              )}
              {couponError && (
                <p className="mt-2 text-xs text-red-600">{couponError}</p>
              )}
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <Row label="Subtotal" value={quote?.subtotal ?? cart.subtotal} />
              <Row label="GST included" value={quote?.tax_total ?? cart.tax_total} />
              {quote && Number(quote.discount_total) > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>
                    Discount{quote.coupon_code ? ` (${quote.coupon_code})` : ""}
                  </span>
                  <span>- {inr(quote.discount_total)}</span>
                </div>
              )}
              <Row
                label="Shipping"
                value={
                  quote ? (Number(quote.shipping_total) === 0 ? "Free" : inr(quote.shipping_total)) : "—"
                }
              />
              {quote && Number(quote.cod_fee) > 0 && (
                <Row label="COD fee" value={inr(quote.cod_fee)} />
              )}
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-black text-slate-900">
                <span>Total</span>
                <span>{quote ? inr(quote.grand_total) : "—"}</span>
              </div>
            </div>

            {loadingQuote && (
              <p className="mt-3 text-xs text-slate-400">
                Recalculating totals…
              </p>
            )}

            {quote?.issues?.length ? (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {quote.issues.join(" ")}
              </p>
            ) : null}

            {!selectedAddress && addresses.length > 0 && (
              <p className="mt-3 text-xs text-red-600">
                Select a delivery address.
              </p>
            )}

            <button
              onClick={handlePlaceOrder}
              disabled={!canPlace || placing}
              className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {placing ? "Placing order…" : "Place COD order"}
            </button>

            <p className="mt-3 text-center text-[11px] leading-4 text-slate-400">
              By placing the order you agree to the delivery and return
              policies.
            </p>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-slate-600">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
