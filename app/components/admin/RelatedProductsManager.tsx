"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { liveSearch } from "@/lib/api";
import {
  getRelatedManagement,
  saveRelatedProducts,
  type RelatedProductLite,
} from "@/lib/related";

type SearchResult = { id: number; name: string };

export default function RelatedProductsManager({
  productId,
  isAdmin,
}: {
  productId: number;
  isAdmin: boolean;
}) {
  const [manual, setManual] = useState<RelatedProductLite[]>([]);
  const [auto, setAuto] = useState<RelatedProductLite[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getRelatedManagement(productId)
      .then((data) => {
        if (!active) return;
        setManual(data.manual);
        setAuto(data.auto);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load related products."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    let active = true;
    setSearching(true);
    const timer = setTimeout(() => {
      liveSearch(query.trim())
        .then((rows) => {
          if (active) {
            setResults(
              (rows as SearchResult[]).map((row) => ({
                id: row.id,
                name: row.name,
              }))
            );
          }
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const move = (index: number, direction: -1 | 1) => {
    setManual((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const add = (row: SearchResult) => {
    if (manual.some((item) => item.id === row.id)) return;
    setManual((current) => [
      ...current,
      { id: row.id, name: row.name, image: null },
    ]);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const data = await saveRelatedProducts(
        productId,
        manual.map((item) => item.id)
      );
      setManual(data.manual);
      setAuto(data.auto);
      setMessage("Related products saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save related products."
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedIds = new Set(manual.map((item) => item.id));

  return (
    <div className="border border-slate-300 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2 font-bold">
        <span className="flex items-center gap-2">
          <Sparkles size={14} /> Related products
        </span>
        <button
          type="button"
          onClick={save}
          disabled={!isAdmin || saving || loading}
          className="inline-flex items-center gap-1.5 rounded bg-[#005bae] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          Save related
        </button>
      </div>

      <div className="space-y-4 p-4">
        <p className="text-xs leading-5 text-slate-500">
          Manual picks appear first, in this order. If you leave slots empty,
          the storefront fills them with products sharing a category or brand,
          then similar price and bestsellers.
        </p>

        {message && (
          <p className="rounded bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            {message}
          </p>
        )}
        {error && (
          <p className="rounded bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <p className="flex items-center gap-2 py-4 text-xs text-slate-400">
            <Loader2 size={14} className="animate-spin" /> Loading related products…
          </p>
        ) : (
          <>
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Find a product
              </p>
              <div className="relative">
                {searching ? (
                  <Loader2 className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-blue-500" />
                ) : (
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                )}
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Type at least 2 characters…"
                  className="w-full rounded border border-slate-300 py-2 pl-8 pr-2 text-xs outline-none focus:border-blue-500"
                  disabled={!isAdmin}
                />
              </div>

              {results.length > 0 && (
                <div className="mt-2 max-h-36 overflow-y-auto rounded border border-slate-200">
                  {results.map((row) => {
                    const added = selectedIds.has(row.id);
                    return (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => add(row)}
                        disabled={!isAdmin || added || row.id === productId}
                        className="flex w-full items-center justify-between gap-2 border-b border-slate-50 px-2.5 py-2 text-left text-xs last:border-0 hover:bg-blue-50 disabled:opacity-50"
                      >
                        <span className="truncate text-slate-700">{row.name}</span>
                        <span className="shrink-0 text-blue-600">
                          {added ? "Added" : <Plus size={13} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Manual picks ({manual.length})
              </p>
              {manual.length === 0 ? (
                <p className="rounded bg-slate-50 px-3 py-3 text-center text-xs text-slate-400">
                  None. Automatic recommendations will be used.
                </p>
              ) : (
                <div className="space-y-1">
                  {manual.map((item, index) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-2 py-1.5"
                    >
                      <span className="w-4 text-center text-[10px] font-bold text-slate-400">
                        {index + 1}
                      </span>
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt=""
                          className="h-7 w-7 rounded bg-white object-contain"
                        />
                      ) : null}
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700">
                        {item.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={!isAdmin || index === 0}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={!isAdmin || index === manual.length - 1}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setManual((current) =>
                            current.filter((row) => row.id !== item.id)
                          )
                        }
                        disabled={!isAdmin}
                        className="rounded p-1 text-red-500 hover:bg-red-50 disabled:opacity-30"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {auto.length > 0 && (
              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Automatic fallback
                </p>
                <ol className="space-y-1 rounded border border-dashed border-slate-200 p-2.5">
                  {auto.slice(0, 5).map((item, index) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-2 text-[11px] text-slate-500"
                    >
                      <span className="w-3 text-right text-[9px] font-bold text-slate-400">
                        {manual.length + index + 1}
                      </span>
                      <span className="truncate">{item.name}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
