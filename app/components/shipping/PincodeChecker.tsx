"use client";

import { useState } from "react";
import { checkServiceability, type Serviceability } from "@/lib/shipping";

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function PincodeChecker({
  subtotal = 0,
}: {
  subtotal?: number;
}) {
  const [pincode, setPincode] = useState("");
  const [result, setResult] = useState<Serviceability | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode)) {
      setError("Enter a valid 6-digit pincode.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await checkServiceability(pincode, subtotal));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check pincode.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">
        Delivery availability
      </h3>

      <form onSubmit={check} className="mt-3 flex gap-2">
        <input
          value={pincode}
          onChange={(e) =>
            setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          inputMode="numeric"
          placeholder="Enter pincode"
          className="input"
          aria-label="Pincode"
        />
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 rounded-lg bg-slate-900 px-4 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
        >
          {loading ? "Checking…" : "Check"}
        </button>
      </form>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      {result && (
        <div className="mt-3 text-sm">
          {result.serviceable ? (
            <>
              <p className="font-bold text-slate-800">
                Delivers to {result.pincode}
                {result.zone ? ` · ${result.zone.name}` : ""}
              </p>
              <div className="mt-2 space-y-1.5 text-slate-600">
                {result.options.map((option) => (
                  <div
                    key={option.type}
                    className="flex items-center justify-between gap-3"
                  >
                    <span>
                      {option.label}{" "}
                      <span className="text-xs text-slate-400">
                        ({option.eta})
                      </span>
                    </span>
                    <span className="font-bold text-slate-800">
                      {Number(option.fee) === 0 ? "Free" : inr(option.fee)}
                    </span>
                  </div>
                ))}
              </div>
              {result.zone && !result.zone.cod_available && (
                <p className="mt-2 text-xs font-semibold text-amber-700">
                  Cash on delivery is not available for this pincode.
                </p>
              )}
            </>
          ) : (
            <p className="font-semibold text-red-600">
              Delivery is not available for this pincode yet. Try store pickup.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
