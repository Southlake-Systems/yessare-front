"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  getAdminReturns,
  type AdminReturnsPage,
  type ReturnRequest,
} from "@/lib/returns";

const STATUS_OPTIONS = [
  "requested",
  "approved",
  "rejected",
  "pickup_scheduled",
  "received",
  "refunded",
  "cancelled",
];

const STATUS_LABELS: Record<string, string> = {
  requested: "Requested",
  approved: "Approved",
  rejected: "Rejected",
  pickup_scheduled: "Pickup scheduled",
  received: "Received",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminReturnsPage() {
  const [data, setData] = useState<AdminReturnsPage | null>(null);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAdminReturns({
        status: status || undefined,
        q: query || undefined,
        page,
      });
      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load returns.");
    } finally {
      setLoading(false);
    }
  }, [status, query, page]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.count / 20)) : 1;

  return (
    <div className="min-h-screen bg-[#fafafa] p-6 md:p-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Returns
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {data ? `${data.count} total requests` : "Loading…"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search order, customer…"
            className="h-10 w-60 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
          <button
            onClick={load}
            className="h-10 rounded-lg bg-slate-900 px-4 text-sm font-bold text-white hover:bg-black"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Return</th>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Refund</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Open</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  Loading returns…
                </td>
              </tr>
            ) : !data || data.results.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  No return requests match this filter.
                </td>
              </tr>
            ) : (
              data.results.map((request: ReturnRequest) => (
                <tr key={request.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-black text-slate-900">#{request.id}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(request.requested_at).toLocaleDateString("en-IN")}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-700">
                    {request.order_number}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">
                      {request.customer_name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {request.customer_email}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {request.items.reduce((sum, item) => sum + item.quantity, 0)}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {inr(request.refund_amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-black uppercase text-blue-700">
                      {STATUS_LABELS[request.status] || request.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/returns/${request.id}`}
                      className="font-bold text-blue-600 hover:underline"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-sm text-slate-500">
          Page {page} / {totalPages}
        </span>
        <button
          onClick={() => setPage((p) => p + 1)}
          disabled={!data?.next}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
