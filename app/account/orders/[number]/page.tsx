"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  cancelOrder,
  downloadCustomerInvoice,
  getOrder,
  type OrderDetail,
} from "@/lib/orders";

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Pending payment",
  paid: "Paid",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  return_requested: "Return requested",
  returned: "Returned",
  refunded: "Refunded",
  rto: "Returned to origin",
  payment_failed: "Payment failed",
  pending: "Pending",
  picked_up: "Picked up",
  in_transit: "In transit",
  requested: "Return requested",
  approved: "Return approved",
  rejected: "Return rejected",
  pickup_scheduled: "Pickup scheduled",
  received: "Return received",
};

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function AccountOrderDetailPage() {
  const params = useParams<{ number: string }>();
  const number = params.number;
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    if (!number) return;
    getOrder(number)
      .then(setOrder)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load order.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [number]);

  const handleCancel = async () => {
    if (!order) return;
    if (!confirm(`Cancel order ${order.number}?`)) return;

    setAction(true);
    setError(null);
    try {
      const updated = await cancelOrder(order.number, "Cancelled by customer");
      setOrder(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel order.");
    } finally {
      setAction(false);
    }
  };

  const handleInvoice = async () => {
    if (!order) return;
    setAction(true);
    setError(null);
    try {
      await downloadCustomerInvoice(order.number);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download invoice.");
    } finally {
      setAction(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
        Loading order…
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-bold text-slate-800">{error || "Order not found."}</p>
        <Link
          href="/account/orders"
          className="mt-4 inline-block text-sm font-bold text-blue-600 hover:underline"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link
        href="/account/orders"
        className="text-sm font-bold text-slate-500 hover:text-blue-600"
      >
        ← All orders
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            {order.number}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Placed{" "}
            {new Date(order.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black uppercase tracking-wide text-blue-700">
          {STATUS_LABELS[order.status] || order.status}
        </span>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">
              Items
            </h2>
            <div className="mt-4 space-y-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-800">
                      {item.product_name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      SKU {item.sku || "—"} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="font-bold text-slate-800">
                    {inr(item.line_total)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">
              Status timeline
            </h2>
            <ol className="mt-4 space-y-4">
              {order.status_events.map((event) => (
                <li key={event.id} className="flex gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      {STATUS_LABELS[event.to_status] || event.to_status}
                    </p>
                    <p className="text-xs text-slate-400">
                      {new Date(event.created_at).toLocaleString("en-IN")}
                      {event.note ? ` · ${event.note}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {order.returns.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">
                Returns
              </h2>
              <div className="mt-4 space-y-3">
                {order.returns.map((ret) => (
                  <div
                    key={ret.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-bold text-slate-800">
                        {STATUS_LABELS[ret.status] || ret.status}
                      </span>
                      {Number(ret.refund_amount) > 0 && (
                        <span className="font-bold text-emerald-700">
                          {inr(ret.refund_amount)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-slate-600">{ret.reason}</p>
                    {ret.items.map((item) => (
                      <p key={item.id} className="mt-1 text-xs text-slate-400">
                        {item.product_name} × {item.quantity}
                      </p>
                    ))}
                    {ret.admin_note && (
                      <p className="mt-1 text-xs text-slate-500">
                        Note: {ret.admin_note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {order.shipment && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">
                Shipment tracking
              </h2>
              <p className="mt-3 text-sm font-bold text-slate-800">
                {order.shipment.carrier}
                {order.shipment.service ? ` · ${order.shipment.service}` : ""}
                {order.shipment.tracking_number
                  ? ` · ${order.shipment.tracking_number}`
                  : ""}
              </p>
              {order.shipment.events.length > 0 ? (
                <ol className="mt-4 space-y-4">
                  {order.shipment.events.map((event) => (
                    <li key={event.id} className="flex gap-3">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          {STATUS_LABELS[event.status] || event.status}
                        </p>
                        <p className="text-xs text-slate-400">
                          {new Date(event.created_at).toLocaleString("en-IN")}
                          {event.location ? ` · ${event.location}` : ""}
                          {event.note ? ` · ${event.note}` : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Tracking updates will appear here once the shipment moves.
                </p>
              )}
            </section>
          )}
        </div>

        <aside className="h-fit space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">
              Delivery
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {order.shipping_address.contact_name}
              <br />
              {order.shipping_address.line1}
              {order.shipping_address.line2
                ? `, ${order.shipping_address.line2}`
                : ""}
              <br />
              {order.shipping_address.city}, {order.shipping_address.state} —{" "}
              {order.shipping_address.pincode}
              <br />
              {order.shipping_address.phone}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="space-y-2 text-sm">
              <Row label="Subtotal" value={inr(order.subtotal)} />
              <Row label="GST included" value={inr(order.tax_total)} />
              {Number(order.discount_total) > 0 && (
                <Row
                  label={`Discount${order.coupon_code ? ` (${order.coupon_code})` : ""}`}
                  value={`- ${inr(order.discount_total)}`}
                />
              )}
              <Row label="Shipping" value={inr(order.shipping_total)} />
              {Number(order.cod_fee) > 0 && (
                <Row label="COD fee" value={inr(order.cod_fee)} />
              )}
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-black text-slate-900">
                <span>Total</span>
                <span>{inr(order.grand_total)}</span>
              </div>
            </div>
          </section>

          <div className="space-y-3">
            <button
              onClick={handleInvoice}
              disabled={action}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Download invoice
            </button>

            {order.can_return && (
              <Link
                href={`/account/orders/${order.number}/return`}
                className="block w-full rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-bold text-white hover:bg-black"
              >
                Request a return
              </Link>
            )}

            {order.is_cancellable && (
              <button
                onClick={handleCancel}
                disabled={action}
                className="w-full rounded-xl border border-red-200 px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {action ? "Working…" : "Cancel order"}
              </button>
            )}
          </div>
        </aside>
      </div>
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
