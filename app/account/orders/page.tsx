"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getOrders, type OrderList } from "@/lib/orders";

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
};

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "delivered"
      ? "bg-green-50 text-green-700"
      : status === "cancelled" || status === "payment_failed"
        ? "bg-red-50 text-red-700"
        : "bg-blue-50 text-blue-700";

  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${tone}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState<OrderList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load orders.")
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-black tracking-tight text-slate-900">
        Your orders
      </h1>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm text-slate-500">
          Loading orders…
        </p>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-bold text-slate-800">No orders yet.</p>
          <p className="mt-2 text-sm text-slate-500">
            Your completed checkouts will appear here.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/account/orders/${order.number}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-black text-slate-900">{order.number}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(order.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    · {order.item_count} item{order.item_count === 1 ? "" : "s"}
                  </p>
                </div>
                <StatusBadge status={order.status} />
                <p className="font-black text-slate-900">
                  {inr(order.grand_total)}
                </p>
              </div>

              {order.first_item && (
                <p className="mt-3 line-clamp-1 text-sm text-slate-600">
                  {order.first_item.product_name}
                  {order.item_count > order.first_item.quantity
                    ? ` + ${order.item_count - order.first_item.quantity} more`
                    : ""}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
