"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Inbox,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import {
  acceptPhotoSuggestions,
  assignPhotoAssets,
  deletePhotoAssets,
  getPhotoAssets,
  ignorePhotoAssets,
  resuggestPhotoAssets,
  searchPhotoProducts,
  unassignPhotoAsset,
  uploadBrochure,
  uploadPhotoAssets,
  type PhotoAsset,
  type PhotoSummary,
} from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

type ProductResult = { id: number; name: string; brand: string; code: string };

const STATUS_TABS = [
  { key: "inbox", label: "Inbox" },
  { key: "suggested", label: "Suggested" },
  { key: "unassigned", label: "Unmatched" },
  { key: "assigned", label: "Assigned" },
  { key: "ignored", label: "Ignored" },
] as const;

type StatusTab = (typeof STATUS_TABS)[number]["key"];

function StatusPill({ status }: { status: PhotoAsset["status"] }) {
  const styles: Record<string, string> = {
    unassigned: "bg-slate-100 text-slate-600 border-slate-200",
    suggested: "bg-blue-50 text-blue-700 border-blue-200",
    assigned: "bg-emerald-50 text-emerald-700 border-emerald-200",
    ignored: "bg-gray-100 text-gray-500 border-gray-200",
  };
  return (
    <span
      className={`rounded border px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export default function PhotoInboxPage() {
  const { isAdmin, ready } = useAuth();

  const [summary, setSummary] = useState<PhotoSummary | null>(null);
  const [assets, setAssets] = useState<PhotoAsset[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [statusTab, setStatusTab] = useState<StatusTab>("inbox");
  const [source, setSource] = useState("");
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [productQuery, setProductQuery] = useState("");
  const [productResults, setProductResults] = useState<ProductResult[]>([]);
  const [chosenProduct, setChosenProduct] = useState<ProductResult | null>(null);

  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [ocrPhotos, setOcrPhotos] = useState(false);
  const [brochureFile, setBrochureFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "ok" | "error"; text: string } | null
  >(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const brochureInputRef = useRef<HTMLInputElement>(null);
  const pageSize = 60;

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await getPhotoAssets({
          status: statusTab,
          source: source || undefined,
          kind: kind || undefined,
          search: search.trim() || undefined,
          page,
          pageSize,
        });
        if (!cancelled) {
          setAssets(data.results);
          setCount(data.count);
          setSummary(data.summary);
        }
      } catch (err) {
        if (!cancelled) {
          setMessage({
            kind: "error",
            text: err instanceof Error ? err.message : "Could not load photos.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search ? 300 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [statusTab, source, kind, page, search, tick]);

  useEffect(() => {
    if (productQuery.trim().length < 2) {
      setProductResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setProductResults(await searchPhotoProducts(productQuery));
    }, 300);
    return () => clearTimeout(timer);
  }, [productQuery]);

  const toggleSelected = (id: number) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    setSelected((current) => {
      if (current.size === assets.length) return new Set();
      return new Set(assets.map((asset) => asset.id));
    });
  };

  const clearSelection = () => setSelected(new Set());

  const afterAction = (nextSummary?: PhotoSummary) => {
    if (nextSummary) setSummary(nextSummary);
    clearSelection();
    setChosenProduct(null);
    setProductQuery("");
    setProductResults([]);
    refresh();
  };

  const handleUploadPhotos = async () => {
    if (!photoFiles.length) return;
    setBusy("photos");
    setMessage(null);
    try {
      const result = await uploadPhotoAssets(photoFiles, ocrPhotos);
      setSummary(result.summary);
      setPhotoFiles([]);
      if (photoInputRef.current) photoInputRef.current.value = "";
      setMessage({
        kind: "ok",
        text: `Added ${result.result.created} photo(s). ${
          result.result.skipped ? `${result.result.skipped} skipped. ` : ""
        }Review the suggestions, then assign in bulk.`,
      });
      refresh();
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleBrochure = async () => {
    if (!brochureFile) return;
    setBusy("brochure");
    setMessage(null);
    try {
      const result = await uploadBrochure(brochureFile);
      setSummary(result.summary);
      setBrochureFile(null);
      if (brochureInputRef.current) brochureInputRef.current.value = "";
      setMessage({
        kind: "ok",
        text: `Brochure read: ${result.result.pages} page(s), ${result.result.images} product image(s). ${
          result.result.truncated
            ? "Only the first 150 pages were processed. "
            : ""
        }Page text was used to suggest products.`,
      });
      refresh();
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Brochure upload failed.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleAssignSelected = async () => {
    if (!selected.size || !chosenProduct) return;
    setBusy("assign");
    setMessage(null);
    try {
      const result = await assignPhotoAssets(
        Array.from(selected),
        chosenProduct.id
      );
      afterAction(result.summary);
      setMessage({
        kind: "ok",
        text: `Assigned ${result.assigned} photo(s) to ${result.product.name}.`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not assign photos.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleAcceptSelected = async () => {
    setBusy("accept");
    setMessage(null);
    try {
      const result = await acceptPhotoSuggestions(Array.from(selected), 0.9);
      afterAction(result.summary);
      setMessage({
        kind: "ok",
        text: `Accepted ${result.assigned} high-confidence suggestion(s).`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not accept suggestions.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleAcceptAll = async () => {
    setBusy("accept-all");
    setMessage(null);
    try {
      const result = await acceptPhotoSuggestions([], 0.9);
      afterAction(result.summary);
      setMessage({
        kind: "ok",
        text: `Accepted ${result.assigned} suggestion(s) with 90%+ confidence.`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not accept suggestions.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleResuggest = async () => {
    setBusy("resuggest");
    setMessage(null);
    try {
      const result = await resuggestPhotoAssets(
        selected.size ? Array.from(selected) : []
      );
      afterAction(result.summary);
      setMessage({
        kind: "ok",
        text: `Re-ran matching for ${result.updated} photo(s).`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not re-run suggestions.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleIgnoreSelected = async () => {
    if (!selected.size) return;
    setBusy("ignore");
    try {
      const result = await ignorePhotoAssets(Array.from(selected));
      afterAction(result.summary);
      setMessage({
        kind: "ok",
        text: `Ignored ${result.updated} photo(s).`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not ignore photos.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteSelected = async () => {
    if (!selected.size) return;
    if (!window.confirm(`Delete ${selected.size} photo(s)? This cannot be undone.`))
      return;
    setBusy("delete");
    try {
      const result = await deletePhotoAssets(Array.from(selected));
      afterAction(result.summary);
      setMessage({
        kind: "ok",
        text: `Deleted ${result.deleted} photo(s).`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not delete photos.",
      });
    } finally {
      setBusy(null);
    }
  };

  const assignSuggestion = async (asset: PhotoAsset, productId: number) => {
    setBusy(`asset-${asset.id}`);
    try {
      const result = await assignPhotoAssets([asset.id], productId);
      afterAction(result.summary);
      setMessage({
        kind: "ok",
        text: `Assigned ${asset.original_name} to ${result.product.name}.`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not assign photo.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleUnassign = async (asset: PhotoAsset) => {
    setBusy(`asset-${asset.id}`);
    try {
      const result = await unassignPhotoAsset(asset.id);
      afterAction(result.summary);
      setMessage({ kind: "ok", text: "Photo removed from the product." });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not unassign photo.",
      });
    } finally {
      setBusy(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  if (ready && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#fafafa] p-6 md:p-10">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight mb-4">
          Photo Inbox
        </h1>
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl px-4 py-3">
          You have read-only (Viewer) access. Photo uploads and assignment are
          disabled.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] p-6 md:p-10 space-y-6 pb-28">
      <div className="border-b border-gray-200 pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#005bae]">
            Product photos
          </p>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight mt-1">
            Photo Inbox
          </h1>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl">
            Upload phone photos or brand brochures without renaming anything.
            The inbox suggests products from filenames and brochure page text;
            you confirm in bulk.
          </p>
        </div>
        <button
          onClick={refresh}
          className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-gray-800"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2 ${
            message.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {message.kind === "ok" ? (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          ) : (
            <XCircle size={16} className="mt-0.5 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Upload cards */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <ImageIcon size={16} className="text-[#005bae]" />
            <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
              Phone photos / ZIP
            </h2>
          </div>
          <p className="text-[11px] text-gray-500 leading-relaxed">
            Select photos or a ZIP of folders. Filenames can be anything —{" "}
            <span className="font-mono">IMG_4821.jpg</span> is fine. If a name
            contains the item code or item name, the inbox suggests that
            product automatically.
          </p>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-6 cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition">
            <Upload size={24} className="text-gray-300" />
            <span className="mt-2 text-xs font-black text-gray-600 uppercase tracking-wide">
              {photoFiles.length
                ? `${photoFiles.length} file(s) selected`
                : "Choose photos or a .zip"}
            </span>
            <input
              ref={photoInputRef}
              type="file"
              multiple
              accept="image/*,.zip"
              className="hidden"
              onChange={(e) =>
                setPhotoFiles(Array.from(e.target.files || []))
              }
            />
          </label>
          <label className="flex items-center gap-2 text-[11px] text-gray-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={ocrPhotos}
              onChange={(e) => setOcrPhotos(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#005bae]"
            />
            Try OCR — useful for close-up photos of product labels
            <span className="text-gray-400">(first 40 per upload)</span>
          </label>
          <button
            onClick={handleUploadPhotos}
            disabled={!photoFiles.length || busy === "photos"}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#005bae] hover:bg-blue-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition disabled:opacity-40"
          >
            {busy === "photos" ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Upload size={13} />
            )}
            Add to inbox
          </button>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-[#005bae]" />
            <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
              Brand brochure PDF
            </h2>
          </div>
          <p className="text-[11px] text-gray-500 leading-relaxed">
            Upload the brochure as a PDF. The system extracts every product
            image, reads the page text, and suggests the matching products.
            Scanned brochures are OCR&apos;d when possible (first 15 pages).
          </p>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-6 cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition">
            <FileText size={24} className="text-gray-300" />
            <span className="mt-2 text-xs font-black text-gray-600 uppercase tracking-wide">
              {brochureFile ? brochureFile.name : "Choose a brochure .pdf"}
            </span>
            <input
              ref={brochureInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => setBrochureFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <button
            onClick={handleBrochure}
            disabled={!brochureFile || busy === "brochure"}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-gray-900 hover:bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition disabled:opacity-40"
          >
            {busy === "brochure" ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Sparkles size={13} />
            )}
            Extract brochure
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          {
            label: "Inbox",
            value: summary?.inbox ?? 0,
            hint: "unmatched + suggested",
            tone: "bg-blue-50 text-blue-800 border-blue-200",
          },
          {
            label: "Suggested",
            value: summary?.suggested ?? 0,
            hint: "ready to accept",
            tone: "bg-indigo-50 text-indigo-800 border-indigo-200",
          },
          {
            label: "Assigned",
            value: summary?.assigned ?? 0,
            hint: "attached to products",
            tone: "bg-emerald-50 text-emerald-800 border-emerald-200",
          },
          {
            label: "Ignored",
            value: summary?.ignored ?? 0,
            hint: "not used",
            tone: "bg-slate-50 text-slate-700 border-slate-200",
          },
        ].map((item) => (
          <div
            key={item.label}
            className={`rounded-2xl border px-4 py-3 ${item.tone}`}
          >
            <p className="text-[10px] font-black uppercase tracking-wider opacity-70">
              {item.label}
            </p>
            <p className="text-2xl font-black leading-tight">{item.value}</p>
            <p className="text-[10px] opacity-60">{item.hint}</p>
          </div>
        ))}
      </div>

      {(summary?.suggested ?? 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-gray-200 rounded-2xl px-5 py-3 shadow-sm">
          <p className="text-xs text-gray-600">
            <span className="font-black text-gray-900">
              {summary?.suggested} photo(s)
            </span>{" "}
            have a high-confidence product suggestion. Accepting them attaches
            the photos immediately.
          </p>
          <button
            onClick={handleAcceptAll}
            disabled={busy === "accept-all"}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white transition disabled:opacity-40"
          >
            {busy === "accept-all" ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Sparkles size={12} />
            )}
            Accept 90%+ image suggestions
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-2xl px-5 py-3 shadow-sm flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setStatusTab(tab.key);
                setPage(1);
                clearSelection();
              }}
              className={`rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition ${
                statusTab === tab.key
                  ? "bg-[#005bae] text-white"
                  : "bg-white border border-slate-200 text-slate-500 hover:border-blue-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600"
          >
            <option value="">All sources</option>
            <option value="zip">ZIP / folder</option>
            <option value="manual">Manual</option>
            <option value="brochure">Brochure</option>
          </select>
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600"
          >
            <option value="">Images + pages</option>
            <option value="image">Product images</option>
            <option value="page">Brochure pages</option>
          </select>
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search filename, page, product…"
              className="w-60 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={selectAll}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 hover:border-blue-300"
          >
            {selected.size === assets.length && assets.length
              ? "Clear"
              : "Select page"}
          </button>
          <button
            onClick={handleResuggest}
            disabled={busy === "resuggest"}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 hover:border-blue-300 disabled:opacity-40"
            title="Re-run matching after importing the catalogue"
          >
            {busy === "resuggest" ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              <RefreshCw size={11} />
            )}
            Re-match
          </button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-14 text-center text-gray-400">
          <Loader2 className="animate-spin mx-auto mb-2" size={22} />
          Loading photo inbox…
        </div>
      ) : assets.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-14 text-center text-gray-400">
          <Inbox size={34} className="mx-auto mb-3 text-gray-200" />
          <p className="text-sm font-bold">Nothing in this view.</p>
          <p className="text-xs mt-1">
            Upload photos or a brochure to start building the product gallery.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
          {assets.map((asset) => {
            const isSelected = selected.has(asset.id);
            const top = asset.suggested_products?.[0];
            return (
              <div
                key={asset.id}
                className={`group bg-white border rounded-2xl overflow-hidden shadow-sm transition ${
                  isSelected
                    ? "border-[#005bae] ring-2 ring-blue-100"
                    : "border-gray-200"
                }`}
              >
                <div className="relative aspect-square bg-slate-50">
                  <label className="absolute left-2 top-2 z-10 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/80 bg-white/90 shadow-sm">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelected(asset.id)}
                      className="h-3.5 w-3.5 accent-[#005bae]"
                    />
                  </label>
                  {asset.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={asset.thumbnail_url}
                      alt={asset.original_name}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-gray-300">
                      <ImageIcon size={28} />
                    </div>
                  )}
                  <div className="absolute right-2 top-2">
                    <StatusPill status={asset.status} />
                  </div>
                  {asset.kind === "page" && (
                    <span className="absolute bottom-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                      Page {asset.page_number}
                    </span>
                  )}
                </div>

                <div className="p-3 space-y-2">
                  <div>
                    <p
                      className="text-[11px] font-bold text-gray-800 truncate"
                      title={asset.original_name}
                    >
                      {asset.original_name.split("/").pop()}
                    </p>
                    <p className="text-[9px] text-gray-400 truncate">
                      {asset.source}
                      {asset.folder_hint ? ` · ${asset.folder_hint}` : ""}
                      {asset.brochure_name
                        ? ` · ${asset.brochure_name}`
                        : ""}
                    </p>
                  </div>

                  {asset.status === "assigned" ? (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-100 px-2 py-1.5">
                      <p className="text-[10px] font-bold text-emerald-800 line-clamp-2">
                        {asset.assigned_product_name}
                      </p>
                      <p className="text-[9px] text-emerald-600">
                        {asset.assigned_product_code || "attached"}
                      </p>
                      <button
                        onClick={() => handleUnassign(asset)}
                        disabled={busy === `asset-${asset.id}`}
                        className="mt-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  ) : asset.suggested_products?.length ? (
                    <div className="space-y-1">
                      {asset.suggested_products.slice(0, 2).map((suggestion) => (
                        <button
                          key={suggestion.id}
                          onClick={() =>
                            assignSuggestion(asset, suggestion.id)
                          }
                          disabled={busy === `asset-${asset.id}`}
                          className="w-full rounded-lg border border-blue-100 bg-blue-50/70 px-2 py-1.5 text-left hover:border-blue-300 hover:bg-blue-50 transition disabled:opacity-50"
                          title={`${suggestion.reason} (${Math.round(
                            suggestion.score * 100
                          )}%)`}
                        >
                          <span className="block text-[10px] font-bold text-blue-900 line-clamp-2">
                            {suggestion.name}
                          </span>
                          <span className="mt-0.5 flex items-center justify-between text-[9px] text-blue-600">
                            <span className="truncate">
                              {suggestion.brand || "—"} ·{" "}
                              {suggestion.reason}
                            </span>
                            <span className="font-black">
                              {Math.round(suggestion.score * 100)}%
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[9px] text-gray-400 italic">
                      No suggestion. Select and use bulk assign.
                    </p>
                  )}

                  {(asset.caption_text || asset.page_text) && (
                    <p
                      className="text-[9px] text-gray-400 line-clamp-2"
                      title={asset.caption_text || asset.page_text}
                    >
                      {(asset.caption_text || asset.page_text).slice(0, 140)}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {count > pageSize && (
        <div className="flex items-center justify-between bg-white border border-gray-200 rounded-2xl px-5 py-3 text-[11px] text-gray-500">
          <span>
            Page {page} of {totalPages} · {count.toLocaleString()} photo(s)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setPage((value) => Math.max(1, value - 1));
                clearSelection();
              }}
              disabled={page <= 1}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold disabled:opacity-40"
            >
              <ChevronLeft size={13} /> Prev
            </button>
            <button
              onClick={() => {
                setPage((value) => Math.min(totalPages, value + 1));
                clearSelection();
              }}
              disabled={page >= totalPages}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold disabled:opacity-40"
            >
              Next <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Bulk bar */}
      {selected.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur shadow-2xl lg:left-72">
          <div className="mx-auto max-w-[1400px] px-6 py-3 flex flex-wrap items-center gap-3">
            <span className="text-xs font-black text-gray-800">
              {selected.size} selected
            </span>
            <button
              onClick={clearSelection}
              className="text-[10px] font-bold text-gray-400 hover:text-gray-700"
            >
              clear
            </button>

            <div className="relative flex-1 min-w-[240px] max-w-md">
              {chosenProduct ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                  <span className="text-[11px] font-bold text-emerald-800 truncate">
                    {chosenProduct.name}
                  </span>
                  <button
                    onClick={() => setChosenProduct(null)}
                    className="text-emerald-600 hover:text-emerald-900"
                  >
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <>
                  <Search
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Search product by name or item code…"
                    className="w-full rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-blue-500"
                  />
                  {productResults.length > 0 && (
                    <div className="absolute bottom-full mb-1 max-h-56 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl">
                      {productResults.map((product) => (
                        <button
                          key={product.id}
                          onClick={() => {
                            setChosenProduct(product);
                            setProductQuery("");
                            setProductResults([]);
                          }}
                          className="w-full px-3 py-2 text-left hover:bg-blue-50/60 border-b border-gray-50 last:border-0"
                        >
                          <p className="text-[11px] font-bold text-gray-800 line-clamp-1">
                            {product.name}
                          </p>
                          <p className="text-[9px] text-gray-400">
                            {product.brand} · {product.code || "no code"}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <button
              onClick={handleAssignSelected}
              disabled={!chosenProduct || busy === "assign"}
              className="flex items-center gap-1.5 rounded-lg bg-[#005bae] hover:bg-blue-700 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-white disabled:opacity-40"
            >
              {busy === "assign" ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <CheckCircle2 size={12} />
              )}
              Assign
            </button>
            <button
              onClick={handleAcceptSelected}
              disabled={busy === "accept"}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-white disabled:opacity-40"
            >
              {busy === "accept" ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Sparkles size={12} />
              )}
              Accept suggestions
            </button>
            <button
              onClick={handleIgnoreSelected}
              disabled={busy === "ignore"}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-slate-500 hover:border-slate-400 disabled:opacity-40"
            >
              Ignore
            </button>
            <button
              onClick={handleDeleteSelected}
              disabled={busy === "delete"}
              className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-red-600 hover:bg-red-50 disabled:opacity-40"
            >
              <Trash2 size={12} /> Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
