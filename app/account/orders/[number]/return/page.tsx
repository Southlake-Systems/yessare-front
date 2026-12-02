"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getOrder, type OrderDetail } from "@/lib/orders";
import { requestReturn } from "@/lib/returns";

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function RequestReturnPage() {
  const params = useParams<{ number: string }>();
  const router = useRouter();
  const number = params.number;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!number) return;
    getOrder(number)
      .then((data) => {
        setOrder(data);
        const initial: Record<number, number> = {};
        data.returnable_items.forEach((item) => {
          initial[item.order_item_id] = 0;
        });
        setQuantities(initial);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load order.")
      )
      .finally(() => setLoading(false));
  }, [number]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    const items = Object.entries(quantities)
      .map(([id, quantity]) => ({
        order_item_id: Number(id),
        quantity,
      }))
      .filter((item) => item.quantity > 0);

    if (items.length === 0) {
      setError("Select at least one item and quantity to return.");
      return;
    }
    if (reason.trim().length < 10) {
      setError("Please tell us why you are returning the item.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await requestReturn(order.number, { items, reason, note });
      router.push(`/account/orders/${order.number}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request return.");
    } finally {
      setSubmitting(false);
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

  if (!order.can_return) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-3xl font-black text-slate-900">Request a return</h1>
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This order is not eligible for a return right now. Returns are
          available after delivery and within the return window.
        </p>
        <Link
          href={`/account/orders/${order.number}`}
          className="mt-6 inline-block text-sm font-bold text-blue-600 hover:underline"
        >
          Back to order
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link
        href={`/account/orders/${order.number}`}
        className="text-sm font-bold text-slate-500 hover:text-blue-600"
      >
        ← Back to order
      </Link>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
        Request a return
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Order {order.number}. Select the items and quantities you want to return.
      </p>

      <form
        onSubmit={submit}
        className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="space-y-4">
          {order.returnable_items.map((item) => (
            <div
              key={item.order_item_id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <div>
                <p className="font-bold text-slate-800">{item.product_name}</p>
                <p className="text-xs text-slate-400">
                  {inr(item.unit_price)} · {item.returnable_quantity} eligible
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                Qty
                <input
                  type="number"
                  min={0}
                  max={item.returnable_quantity}
                  value={quantities[item.order_item_id] ?? 0}
                  onChange={(e) =>
                    setQuantities((current) => ({
                      ...current,
                      [item.order_item_id]: Math.max(
                        0,
                        Math.min(
                          item.returnable_quantity,
                          Number(e.target.value) || 0
                        )
                      ),
                    }))
                  }
                  className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-center"
                />
              </label>
            </div>
          ))}
        </div>

        <label className="block text-sm">
          <span className="mb-1 block font-semibold text-slate-600">
            Reason for return
          </span>
          <textarea
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            className="input resize-none"
            placeholder="Damaged, wrong item, not as described…"
          />
        </label>

        <label className="block text-sm">
          <span className="mb-1 block font-semibold text-slate-600">
            Additional note (optional)
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            className="input resize-none"
          />
        </label>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
        >
          {submitting ? "Submitting…" : "Submit return request"}
        </button>
      </form>
    </div>
  );
}
