"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Plus, X } from "lucide-react";
import {
  createCategory,
  getCategories,
  type CategoryOption,
} from "@/lib/api";

type Props = {
  value: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
};

/**
 * Multi-select for product categories with inline creation, so staff never
 * have to leave the product form to add a missing category.
 */
export default function CategoryPicker({
  value,
  onChange,
  placeholder = "Search or create a category",
}: Props) {
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    getCategories({ includeAll: true }).then((rows) => {
      if (!mounted) return;
      setCategories(rows);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const selected = useMemo(
    () => categories.filter((category) => value.includes(category.id)),
    [categories, value]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return categories;
    return categories.filter((category) =>
      category.name.toLowerCase().includes(needle)
    );
  }, [categories, query]);

  const exactMatch = useMemo(
    () =>
      categories.some(
        (category) => category.name.toLowerCase() === query.trim().toLowerCase()
      ),
    [categories, query]
  );

  const toggle = (id: number) => {
    onChange(
      value.includes(id) ? value.filter((item) => item !== id) : [...value, id]
    );
  };

  const handleCreate = async () => {
    const name = query.trim();
    if (!name || creating) return;

    setCreating(true);
    setError(null);
    try {
      const category = await createCategory(name);
      setCategories((prev) =>
        [...prev, category].sort((a, b) => a.name.localeCompare(b.name))
      );
      onChange([...value, category.id]);
      setQuery("");
      setOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create the category."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <div
        className="flex min-h-[42px] w-full flex-wrap items-center gap-1.5 rounded border border-slate-300 bg-white px-2 py-1.5 focus-within:border-blue-500"
        onClick={() => setOpen(true)}
      >
        {selected.map((category) => (
          <span
            key={category.id}
            className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#005bae]"
          >
            {category.name}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                toggle(category.id);
              }}
              className="text-blue-400 hover:text-blue-700"
              aria-label={`Remove ${category.name}`}
            >
              <X size={12} />
            </button>
          </span>
        ))}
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
                toggle(filtered[0].id);
                setQuery("");
              } else if (query.trim() && !exactMatch) {
                handleCreate();
              }
            }
          }}
          placeholder={selected.length === 0 ? placeholder : ""}
          className="min-w-[140px] flex-1 border-0 bg-transparent p-1 text-sm outline-none"
        />
        {loading && <Loader2 size={14} className="animate-spin text-slate-400" />}
      </div>

      {open && (
        <div className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-xl">
          {filtered.map((category) => {
            const checked = value.includes(category.id);
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => toggle(category.id)}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      checked
                        ? "border-[#005bae] bg-[#005bae] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {checked && <Check size={11} />}
                  </span>
                  {category.name}
                </span>
                {typeof category.product_count === "number" && (
                  <span className="text-[10px] text-slate-400">
                    {category.product_count}
                  </span>
                )}
              </button>
            );
          })}

          {filtered.length === 0 && !query.trim() && (
            <p className="px-3 py-3 text-xs text-slate-400">
              No categories yet — type a name to create one.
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
              Create “{query.trim()}”
            </button>
          )}
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
