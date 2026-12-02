"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import { getOrder, type OrderDetail } from "@/lib/orders";

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function OrderConfirmationPage() {
  const params = useParams<{ number: string }>();
  const number = params.number;
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!number) return;
    getOrder(number)
      .then(setOrder)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load order.")
      )
      .finally(() => setLoading(false));
  }, [number]);

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Header />

      <main className="mx-auto max-w-3xl px-4 py-12">
        {loading ? (
          <p className="py-20 text-center text-sm text-slate-500">
            Loading your order…
          </p>
        ) : error || !order ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
            {error || "Order not found."}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">
              ✓
            </div>
            <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-900">
              Order placed
            </h1>
            <p className="mt-2 text-slate-600">
              Thank you, {order.shipping_address.contact_name}. We have
              received your order.
            </p>

            <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Order number</span>
                <span className="font-black text-slate-900">
                  {order.number}
                </span>
              </div>
              <div className="mt-2 flex justify-between">
                <span className="text-slate-500">Payment</span>
                <span className="font-bold text-slate-800">
                  Cash on delivery
                </span>
              </div>
              <div className="mt-2 flex justify-between">
                <span className="text-slate-500">Delivery</span>
                <span className="font-bold text-slate-800">
                  {order.fulfillment_type === "pickup"
                    ? "Store pickup"
                    : order.fulfillment_type === "courier"
                      ? "Courier"
                      : "Local delivery"}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <span className="text-slate-600">
                    {item.product_name} × {item.quantity}
                  </span>
                  <span className="font-bold text-slate-800">
                    {inr(item.line_total)}
                  </span>
                </div>
              ))}
              {Number(order.discount_total) > 0 && (
                <div className="flex justify-between text-sm font-semibold text-emerald-700">
                  <span>
                    Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}
                  </span>
                  <span>- {inr(order.discount_total)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-black text-slate-900">
                <span>Total</span>
                <span>{inr(order.grand_total)}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={`/account/orders/${order.number}`}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
              >
                View order
              </Link>
              <Link
                href="/shop"
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Continue shopping
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
