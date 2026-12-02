"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  getAdminReturn,
  updateAdminReturn,
  type ReturnRequest,
} from "@/lib/returns";
import { useAuth } from "@/hooks/useAuth";

const STATUS_LABELS: Record<string, string> = {
  requested: "Requested",
  approved: "Approved",
  rejected: "Rejected",
  pickup_scheduled: "Pickup scheduled",
  received: "Received",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

const NEXT_STATUSES: Record<string, string[]> = {
  requested: ["approved", "rejected", "cancelled"],
  approved: ["pickup_scheduled", "received", "cancelled"],
  pickup_scheduled: ["received", "cancelled"],
  received: ["refunded"],
};

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminReturnDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { isAdmin, ready } = useAuth();

  const [request, setRequest] = useState<ReturnRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [refundAmount, setRefundAmount] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getAdminReturn(id);
      setRequest(data);
      setNextStatus(NEXT_STATUSES[data.status]?.[0] || "");
      setAdminNote(data.admin_note || "");
      setRefundAmount(data.refund_amount || "");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load return.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!request || !nextStatus) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateAdminReturn(request.id, {
        status: nextStatus,
        admin_note: adminNote,
        refund_amount: refundAmount || undefined,
      });
      setRequest(updated);
      setNextStatus(NEXT_STATUSES[updated.status]?.[0] || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update return.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafafa] text-sm text-slate-500">
        Loading return…
      </div>
    );
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-[#fafafa] p-10 text-center">
        <p className="font-bold text-slate-800">{error || "Return not found."}</p>
        <Link
          href="/admin/returns"
          className="mt-4 inline-block text-sm font-bold text-blue-600 hover:underline"
        >
          Back to returns
        </Link>
      </div>
    );
  }

  const options = NEXT_STATUSES[request.status] || [];

  return (
    <div className="min-h-screen bg-[#f4f6f8] p-6 text-sm text-slate-700 md:p-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin/returns"
          className="text-xs font-bold text-slate-500 hover:text-blue-600"
        >
          ← All returns
        </Link>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Return #{request.id}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Order {request.order_number} ·{" "}
              {new Date(request.requested_at).toLocaleString("en-IN")}
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black uppercase tracking-wide text-blue-700">
            {STATUS_LABELS[request.status] || request.status}
          </span>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-black uppercase tracking-wide text-slate-500">
                Customer
              </h2>
              <p className="mt-2 font-bold text-slate-800">
                {request.customer_name}
              </p>
              <p className="text-xs text-slate-500">{request.customer_email}</p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-black uppercase tracking-wide text-slate-500">
                Items
              </h2>
              <div className="mt-3 divide-y divide-slate-100">
                {request.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 py-3"
                  >
                    <div>
                      <p className="font-bold text-slate-800">
                        {item.product_name}
                      </p>
                      <p className="text-xs text-slate-400">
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

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-black uppercase tracking-wide text-slate-500">
                Reason
              </h2>
              <p className="mt-2 text-slate-700">{request.reason}</p>
              {request.customer_note && (
                <p className="mt-2 text-xs text-slate-500">
                  Customer note: {request.customer_note}
                </p>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-black uppercase tracking-wide text-slate-500">
                Refund
              </h2>

              <label className="mt-3 block text-xs font-bold uppercase tracking-wide text-slate-400">
                Refund amount
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                disabled={ready && !isAdmin}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50"
              />

              <label className="mt-3 block text-xs font-bold uppercase tracking-wide text-slate-400">
                Admin note
              </label>
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                rows={3}
                disabled={ready && !isAdmin}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50"
              />
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-black uppercase tracking-wide text-slate-500">
                Status
              </h2>

              {ready && !isAdmin ? (
                <p className="mt-2 text-xs text-amber-800">
                  Viewer access is read-only.
                </p>
              ) : options.length > 0 ? (
                <div className="mt-3 space-y-3">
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
                  <button
                    onClick={save}
                    disabled={saving}
                    className="w-full rounded-lg bg-[#005bae] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? "Updating…" : "Update return"}
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  No further status updates for this return.
                </p>
              )}

              {Number(request.refund_amount) > 0 && (
                <p className="mt-3 text-sm font-bold text-emerald-700">
                  Refunded: {inr(request.refund_amount)}
                </p>
              )}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
