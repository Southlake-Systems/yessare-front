"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  addAdminShipmentEvent,
  downloadAdminInvoice,
  getAdminOrder,
  saveAdminShipment,
  updateAdminOrderStatus,
  type OrderDetail,
} from "@/lib/orders";
import { useAuth } from "@/hooks/useAuth";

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
};

const NEXT_STATUSES: Record<string, string[]> = {
  paid: ["processing", "cancelled"],
  processing: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
};

const SHIPMENT_STATUSES = [
  "pending",
  "picked_up",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "rto",
  "cancelled",
];

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { isAdmin, ready } = useAuth();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [nextStatus, setNextStatus] = useState("");

  const [carrier, setCarrier] = useState("");
  const [service, setService] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [shipmentStatus, setShipmentStatus] = useState("pending");
  const [shipmentNotes, setShipmentNotes] = useState("");
  const [eventStatus, setEventStatus] = useState("in_transit");
  const [eventLocation, setEventLocation] = useState("");
  const [eventNote, setEventNote] = useState("");
  const [shipmentSaving, setShipmentSaving] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getAdminOrder(id);
      setOrder(data);
      setNextStatus(NEXT_STATUSES[data.status]?.[0] || "");
      setCarrier(data.shipment?.carrier ?? "");
      setService(data.shipment?.service ?? "");
      setTrackingNumber(data.shipment?.tracking_number ?? "");
      setShipmentStatus(data.shipment?.status ?? "pending");
      setShipmentNotes(data.shipment?.notes ?? "");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load order.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatus = async () => {
    if (!order || !nextStatus) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateAdminOrderStatus(
        order.id,
        nextStatus,
        note
      );
      setOrder(updated);
      setNextStatus(NEXT_STATUSES[updated.status]?.[0] || "");
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setSaving(false);
    }
  };

  const handleShipmentSave = async () => {
    if (!order) return;
    setShipmentSaving(true);
    setError(null);
    try {
      const updated = await saveAdminShipment(order.id, {
        carrier,
        service,
        tracking_number: trackingNumber,
        status: shipmentStatus,
        notes: shipmentNotes,
      });
      setOrder((current) =>
        current ? { ...current, shipment: updated } : current
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save shipment.");
    } finally {
      setShipmentSaving(false);
    }
  };

  const handleShipmentEvent = async () => {
    if (!order) return;
    setShipmentSaving(true);
    setError(null);
    try {
      const updated = await addAdminShipmentEvent(order.id, {
        status: eventStatus,
        location: eventLocation,
        note: eventNote,
      });
      setOrder((current) =>
        current ? { ...current, shipment: updated } : current
      );
      setShipmentStatus(updated.status);
      setEventLocation("");
      setEventNote("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not add tracking event."
      );
    } finally {
      setShipmentSaving(false);
    }
  };

  const handleInvoice = async () => {
    if (!order) return;
    setSaving(true);
    setError(null);
    try {
      await downloadAdminInvoice(order.number);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download invoice.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafafa] text-sm text-slate-500">
        Loading order…
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#fafafa] p-10 text-center">
        <p className="font-bold text-slate-800">{error || "Order not found."}</p>
        <Link
          href="/admin/orders"
          className="mt-4 inline-block text-sm font-bold text-blue-600 hover:underline"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  const options = NEXT_STATUSES[order.status] || [];

  return (
    <div className="min-h-screen bg-[#f4f6f8] p-6 text-sm text-slate-700 md:p-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-slate-500 hover:text-blue-600"
            >
              ← All orders
            </Link>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">
              {order.number}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {new Date(order.created_at).toLocaleString("en-IN")} ·{" "}
              {order.payment_method.toUpperCase()} ·{" "}
              {order.payment_status.replaceAll("_", " ")}
            </p>
          </div>

          <button
            onClick={handleInvoice}
            disabled={saving}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Download invoice
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-5 py-3 font-black uppercase tracking-wide text-slate-500">
                Items
              </div>
              <div className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 px-5 py-4"
                  >
                    <div>
                      <p className="font-bold text-slate-800">
                        {item.product_name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        SKU {item.sku || "—"} · HSN {item.hsn_code || "—"} · Qty{" "}
                        {item.quantity}
                      </p>
                    </div>
                    <p className="font-bold text-slate-800">
                      {inr(item.line_total)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-black uppercase tracking-wide text-slate-500">
                Status timeline
              </h2>
              <ol className="mt-4 space-y-4">
                {order.status_events.map((event) => (
                  <li key={event.id} className="flex gap-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    <div>
                      <p className="font-bold text-slate-800">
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
          </div>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-black uppercase tracking-wide text-slate-500">
                Fulfillment
              </h2>

              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Customer
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {order.customer_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.customer_email}
                  </p>
                  <p className="text-xs text-slate-500">{order.phone}</p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Ship to
                  </p>
                  <p className="mt-1 leading-5 text-slate-600">
                    {order.shipping_address.contact_name}
                    <br />
                    {order.shipping_address.line1}
                    {order.shipping_address.line2
                      ? `, ${order.shipping_address.line2}`
                      : ""}
                    <br />
                    {order.shipping_address.city},{" "}
                    {order.shipping_address.state} —{" "}
                    {order.shipping_address.pincode}
                    <br />
                    {order.shipping_address.phone}
                  </p>
                </div>

                {order.customer_note && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                      Customer note
                    </p>
                    <p className="mt-1 text-slate-600">{order.customer_note}</p>
                  </div>
                )}
              </div>

              {ready && !isAdmin ? (
                <p className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Viewer access is read-only.
                </p>
              ) : options.length > 0 ? (
                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-400">
                    Move to
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    {options.map((value) => (
                      <option key={value} value={value}>
                        {STATUS_LABELS[value] || value}
                      </option>
                    ))}
                  </select>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional note"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={handleStatus}
                    disabled={saving}
                    className="w-full rounded-lg bg-[#005bae] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? "Updating…" : "Update status"}
                  </button>
                </div>
              ) : (
                <p className="mt-5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
                  No further status updates for this order.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-black uppercase tracking-wide text-slate-500">
                Shipment / tracking
              </h2>

              {ready && !isAdmin ? (
                <div className="mt-3 text-sm text-slate-600">
                  {order.shipment ? (
                    <>
                      <p className="font-bold text-slate-800">
                        {order.shipment.carrier}
                        {order.shipment.tracking_number
                          ? ` · ${order.shipment.tracking_number}`
                          : ""}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {STATUS_LABELS[order.shipment.status] ||
                          order.shipment.status}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-slate-400">
                      No shipment created yet.
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  <input
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    placeholder="Carrier (e.g. Shiprocket, Delhivery)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                  <input
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                    placeholder="Service (optional)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                  <input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Tracking / AWB number"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                  <select
                    value={shipmentStatus}
                    onChange={(e) => setShipmentStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    {SHIPMENT_STATUSES.map((value) => (
                      <option key={value} value={value}>
                        {STATUS_LABELS[value] || value}
                      </option>
                    ))}
                  </select>
                  <textarea
                    value={shipmentNotes}
                    onChange={(e) => setShipmentNotes(e.target.value)}
                    rows={2}
                    placeholder="Shipment notes"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={handleShipmentSave}
                    disabled={shipmentSaving || !carrier}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
                  >
                    {shipmentSaving ? "Saving…" : "Save shipment"}
                  </button>

                  {order.shipment && (
                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                        Add tracking event
                      </p>
                      <select
                        value={eventStatus}
                        onChange={(e) => setEventStatus(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                      >
                        {SHIPMENT_STATUSES.map((value) => (
                          <option key={value} value={value}>
                            {STATUS_LABELS[value] || value}
                          </option>
                        ))}
                      </select>
                      <input
                        value={eventLocation}
                        onChange={(e) => setEventLocation(e.target.value)}
                        placeholder="Location"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                      />
                      <input
                        value={eventNote}
                        onChange={(e) => setEventNote(e.target.value)}
                        placeholder="Note"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                      />
                      <button
                        onClick={handleShipmentEvent}
                        disabled={shipmentSaving}
                        className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Add event
                      </button>
                    </div>
                  )}

                  {order.shipment && order.shipment.events.length > 0 && (
                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                        Events
                      </p>
                      {order.shipment.events.map((event) => (
                        <div key={event.id} className="text-xs text-slate-600">
                          <span className="font-bold text-slate-800">
                            {STATUS_LABELS[event.status] || event.status}
                          </span>
                          {event.location ? ` · ${event.location}` : ""}
                          {event.note ? ` · ${event.note}` : ""}
                          <span className="block text-slate-400">
                            {new Date(event.created_at).toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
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
          </aside>
        </div>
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
