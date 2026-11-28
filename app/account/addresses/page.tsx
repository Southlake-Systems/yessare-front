"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CUSTOMER_BASE_URL,
  customerFetch,
} from "@/lib/customerAuth";

type Address = {
  id: number;
  label: "home" | "work" | "other";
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

const EMPTY_FORM = {
  label: "home" as Address["label"],
  contact_name: "",
  phone: "",
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  state: "Kerala",
  pincode: "",
  is_default: false,
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    const res = await customerFetch(
      `${CUSTOMER_BASE_URL}/customer/addresses/`
    );
    if (res.ok) {
      const data = await res.json();
      setAddresses(data.response || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      ...form,
      is_default: form.is_default || addresses.length === 0,
    };

    const res = await customerFetch(
      `${CUSTOMER_BASE_URL}/customer/addresses/`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    const data = await res.json().catch(() => null);
    setSaving(false);

    if (!res.ok) {
      const detail =
        data?.detail ||
        (data && Object.values(data).flat().join(" ")) ||
        "Could not save the address.";
      setError(String(detail));
      return;
    }

    setForm(EMPTY_FORM);
    setShowForm(false);
    await load();
  };

  const handleDelete = async (address: Address) => {
    if (!confirm(`Delete the ${address.label} address?`)) return;
    await customerFetch(
      `${CUSTOMER_BASE_URL}/customer/addresses/${address.id}/`,
      { method: "DELETE" }
    );
    await load();
  };

  const handleDefault = async (address: Address) => {
    await customerFetch(
      `${CUSTOMER_BASE_URL}/customer/addresses/${address.id}/default/`,
      { method: "POST" }
    );
    await load();
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
        Loading addresses…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Delivery addresses
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Saved addresses will be available at checkout.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
        >
          {showForm ? "Cancel" : "Add address"}
        </button>
      </div>

      {error && (
        <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
        >
          <Field label="Label">
            <select
              value={form.label}
              onChange={(e) =>
                setForm({ ...form, label: e.target.value as Address["label"] })
              }
              className="input"
            >
              <option value="home">Home</option>
              <option value="work">Work</option>
              <option value="other">Other</option>
            </select>
          </Field>

          <Field label="Contact name">
            <input
              required
              value={form.contact_name}
              onChange={(e) =>
                setForm({ ...form, contact_name: e.target.value })
              }
              className="input"
            />
          </Field>

          <Field label="Phone">
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input"
              placeholder="+91 99999 99999"
            />
          </Field>

          <Field label="Pincode">
            <input
              required
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="input"
              placeholder="691001"
            />
          </Field>

          <Field label="Address line 1" className="sm:col-span-2">
            <input
              required
              value={form.line1}
              onChange={(e) => setForm({ ...form, line1: e.target.value })}
              className="input"
            />
          </Field>

          <Field label="Address line 2" className="sm:col-span-2">
            <input
              value={form.line2}
              onChange={(e) => setForm({ ...form, line2: e.target.value })}
              className="input"
            />
          </Field>

          <Field label="Landmark">
            <input
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
              className="input"
            />
          </Field>

          <Field label="City">
            <input
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="input"
            />
          </Field>

          <Field label="State">
            <input
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="input"
            />
          </Field>

          <label className="flex items-center gap-2 self-end text-sm text-slate-600">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) =>
                setForm({ ...form, is_default: e.target.checked })
              }
            />
            Make this my default address
          </label>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save address"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-8 space-y-4">
        {addresses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No addresses saved yet.
          </div>
        ) : (
          addresses.map((address) => (
            <div
              key={address.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                    {address.label}
                    {address.is_default && (
                      <span className="ml-2 rounded bg-green-50 px-2 py-0.5 text-[10px] text-green-700">
                        Default
                      </span>
                    )}
                  </p>
                  <p className="mt-2 font-bold text-slate-900">
                    {address.contact_name}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {address.line1}
                    {address.line2 ? `, ${address.line2}` : ""}
                    {address.landmark ? `, near ${address.landmark}` : ""}
                    <br />
                    {address.city}, {address.state} — {address.pincode}
                    <br />
                    {address.phone}
                  </p>
                </div>

                <div className="flex gap-3 text-sm font-bold">
                  {!address.is_default && (
                    <button
                      onClick={() => handleDefault(address)}
                      className="text-blue-600 hover:underline"
                    >
                      Set default
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(address)}
                    className="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}
