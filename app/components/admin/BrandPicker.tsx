"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Plus, X } from "lucide-react";
import { createBrand, getBrands } from "@/lib/api";

type BrandOption = { id: string; name: string };

type Props = {
  value: string;
  onChange: (brandId: string) => void;
  placeholder?: string;
};

/**
 * Searchable brand picker that can create a brand on the spot.  Warehouse
 * staff often add a product for a brand that is not in the catalogue yet;
 * this keeps them on the same screen instead of sending them to Brands.
 */
export default function BrandPicker({
  value,
  onChange,
  placeholder = "Search or create a brand",
}: Props) {
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    const rows = await getBrands({ includeAll: true });
    setBrands(
      (rows || []).map((brand: { id: number | string; name: string }) => ({
        id: String(brand.id),
        name: brand.name,
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const current = brands.find((brand) => brand.id === value);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return brands;
    return brands.filter((brand) => brand.name.toLowerCase().includes(needle));
  }, [brands, query]);

  const exactMatch = useMemo(
    () =>
      brands.some(
        (brand) => brand.name.toLowerCase() === query.trim().toLowerCase()
      ),
    [brands, query]
  );

  const handleCreate = async () => {
    const name = query.trim();
    if (!name || creating) return;

    setCreating(true);
    setError(null);
    try {
      const result = await createBrand({ name });
      const brandId = String(result.brand_id ?? result.id);
      setBrands((prev) =>
        [...prev, { id: brandId, name }].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );
      onChange(brandId);
      setQuery("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the brand.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <div
        className="flex min-h-[42px] w-full items-center gap-1.5 rounded border border-slate-300 bg-white px-2 py-1.5 focus-within:border-blue-500"
        onClick={() => setOpen(true)}
      >
        {current ? (
          <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#005bae]">
            {current.name}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onChange("");
              }}
              className="text-blue-400 hover:text-blue-700"
              aria-label="Clear brand"
            >
              <X size={12} />
            </button>
          </span>
        ) : (
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (filtered.length === 1) {
                  onChange(filtered[0].id);
                  setQuery("");
                  setOpen(false);
                } else if (query.trim() && !exactMatch) {
                  handleCreate();
                }
              }
            }}
            placeholder={loading ? "Loading brands..." : placeholder}
            className="min-w-[140px] flex-1 border-0 bg-transparent p-1 text-sm outline-none"
          />
        )}
        {loading && <Loader2 size={14} className="animate-spin text-slate-400" />}
      </div>

      {open && (
        <div className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-xl">
          {filtered.map((brand) => {
            const checked = brand.id === value;
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => {
                  onChange(brand.id);
                  setQuery("");
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                      checked
                        ? "border-[#005bae] bg-[#005bae] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {checked && <Check size={11} />}
                  </span>
                  {brand.name}
                </span>
              </button>
            );
          })}

          {filtered.length === 0 && !query.trim() && (
            <p className="px-3 py-3 text-xs text-slate-400">
              No brands yet — type a name to create one.
            </p>
          )}

          {query.trim() && !exactMatch && (
            <button
              type="button"
              onClick={handleCreate}
              disabled={creating}
              className="flex w-full items-center gap-2 border-t border-slate-100 px-3 py-2 text-left text-sm font-semibold text-[#005bae] hover:bg-blue-50 disabled:opacity-50"
            >
              {creating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Plus size={14} />
              )}
              Create brand “{query.trim()}”
            </button>
          )}
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
