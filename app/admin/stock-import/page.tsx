"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Image as ImageIcon,
  Layers,
  Loader2,
  PackageCheck,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import {
  commitCatalogImport,
  createCatalogImport,
  getBrands,
  getCatalogImport,
  getCatalogImportRows,
  getCatalogImports,
  mapCatalogBrand,
  updateCatalogRow,
  uploadCatalogImages,
  type CatalogImportJob,
  type CatalogImportRow,
} from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

type BrandOption = { id: number; name: string };

const FILTERS: {
  key: "all" | "unbranded" | "no_price" | "ready";
  label: string;
}[] = [
  { key: "all", label: "All" },
  { key: "unbranded", label: "Brand needed" },
  { key: "no_price", label: "No price" },
  { key: "ready", label: "Ready" },
];

function StatusBadge({ status }: { status: CatalogImportJob["status"] }) {
  const map: Record<string, string> = {
    parsing: "bg-yellow-50 text-yellow-700 border-yellow-200",
    preview_ready: "bg-blue-50 text-blue-700 border-blue-200",
    committing: "bg-indigo-50 text-indigo-700 border-indigo-200",
    done: "bg-emerald-50 text-emerald-700 border-emerald-200",
    failed: "bg-red-50 text-red-700 border-red-200",
  };
  const label = status.replace("_", " ");
  return (
    <span
      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border ${
        map[status] || "bg-slate-50 text-slate-600 border-slate-200"
      }`}
    >
      {label}
    </span>
  );
}

function Stat({
  label,
  value,
  tone = "slate",
  hint,
}: {
  label: string;
  value: number | string;
  tone?: "slate" | "emerald" | "red" | "blue" | "amber";
  hint?: string;
}) {
  const tones: Record<string, string> = {
    slate: "bg-slate-50 text-slate-800 border-slate-200",
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
    red: "bg-red-50 text-red-700 border-red-200",
    blue: "bg-blue-50 text-blue-800 border-blue-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
  };
  return (
    <div className={`border rounded-2xl px-4 py-3 ${tones[tone]}`}>
      <p className="text-[10px] font-black uppercase tracking-wider opacity-70">
        {label}
      </p>
      <p className="text-2xl font-black leading-tight">{value}</p>
      {hint && <p className="text-[10px] opacity-60 mt-0.5">{hint}</p>}
    </div>
  );
}

function formatQty(value: string | number) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return n % 1 === 0 ? n.toLocaleString("en-IN") : n.toLocaleString("en-IN");
}

function formatRate(value: string | null) {
  if (value === null || value === undefined) return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return value;
  return n > 0 ? `₹${n.toLocaleString("en-IN")}` : "—";
}

export default function StockImportPage() {
  const { isAdmin, ready } = useAuth();

  const [jobs, setJobs] = useState<CatalogImportJob[]>([]);
  const [job, setJob] = useState<CatalogImportJob | null>(null);
  const [brands, setBrands] = useState<BrandOption[]>([]);

  const [reportFile, setReportFile] = useState<File | null>(null);
  const [imageZip, setImageZip] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [commitBusy, setCommitBusy] = useState(false);
  const [message, setMessage] = useState<
    { kind: "ok" | "error"; text: string } | null
  >(null);

  const [rows, setRows] = useState<CatalogImportRow[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [rowPage, setRowPage] = useState(1);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [search, setSearch] = useState("");
  const [rowsLoading, setRowsLoading] = useState(false);
  const [rowsVersion, setRowsVersion] = useState(0);

  const [mapping, setMapping] = useState<string | null>(null);
  const [brandChoice, setBrandChoice] = useState<Record<string, string>>({});
  const [newBrand, setNewBrand] = useState<Record<string, string>>({});

  const reportInputRef = useRef<HTMLInputElement>(null);
  const uploadImageInputRef = useRef<HTMLInputElement>(null);
  const photoZipInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pageSize = 50;

  const refreshJobs = useCallback(async () => {
    const data = await getCatalogImports();
    setJobs(data);
  }, []);

  const refreshBrands = useCallback(async () => {
    const data = await getBrands({ includeAll: true });
    setBrands(
      (data as BrandOption[]).map((brand) => ({
        id: brand.id,
        name: brand.name,
      }))
    );
  }, []);

  useEffect(() => {
    refreshJobs();
    refreshBrands();
  }, [refreshJobs, refreshBrands]);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback(
    (id: number) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const latest = await getCatalogImport(id);
          setJob(latest);
          setJobs((current) =>
            current.map((item) => (item.id === latest.id ? latest : item))
          );
          if (latest.status === "done" || latest.status === "failed") {
            stopPolling();
            setRowsVersion((v) => v + 1);
            refreshJobs();
            if (latest.status === "done") {
              setMessage({
                kind: "ok",
                text: `Import finished: ${latest.created_count} created, ${latest.updated_count} updated, ${latest.failed_count} failed.`,
              });
            } else {
              setMessage({
                kind: "error",
                text: "The commit failed. Check the error list and retry.",
              });
            }
          }
        } catch {
          stopPolling();
        }
      }, 2000);
    },
    [refreshJobs, stopPolling]
  );

  useEffect(() => () => stopPolling(), [stopPolling]);

  useEffect(() => {
    if (!job) return;
    let cancelled = false;
    setRowsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await getCatalogImportRows(job.id, {
          status:
            filter === "all" || filter === "unbranded" ? undefined : filter,
          unbranded: filter === "unbranded",
          search: search.trim() || undefined,
          page: rowPage,
          pageSize,
        });
        if (!cancelled) {
          setRows(data.results);
          setRowCount(data.count);
        }
      } catch (err) {
        if (!cancelled) {
          setMessage({
            kind: "error",
            text: err instanceof Error ? err.message : "Could not load rows.",
          });
        }
      } finally {
        if (!cancelled) setRowsLoading(false);
      }
    }, search ? 300 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [job?.id, filter, rowPage, search, rowsVersion]);

  const handleUpload = async () => {
    if (!reportFile) return;
    setUploading(true);
    setMessage(null);
    try {
      const result = await createCatalogImport(reportFile, imageZip);
      setJob(result.job);
      setRowPage(1);
      setFilter("all");
      setSearch("");
      setRowsVersion((v) => v + 1);
      await refreshJobs();
      setReportFile(null);
      setImageZip(null);
      if (reportInputRef.current) reportInputRef.current.value = "";
      if (uploadImageInputRef.current) uploadImageInputRef.current.value = "";
      if (photoZipInputRef.current) photoZipInputRef.current.value = "";
      setMessage({
        kind: "ok",
        text: `Parsed ${result.job.product_count.toLocaleString()} products from ${result.job.valid_rows.toLocaleString()} rows. Review the brands, then commit.${
          result.image_message ? ` ${result.image_message}` : ""
        }`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleMapBrand = async (candidate: string) => {
    if (!job) return;
    const chosen = brandChoice[candidate];
    const typed = (newBrand[candidate] || "").trim();
    if (!chosen && !typed) {
      setMessage({
        kind: "error",
        text: `Choose a brand or type a new name for "${candidate}".`,
      });
      return;
    }
    setMapping(candidate);
    setMessage(null);
    try {
      const result = await mapCatalogBrand(job.id, {
        candidate,
        brand_id: typed ? undefined : Number(chosen),
        brand_name: typed || undefined,
      });
      setJob(result.job);
      setBrandChoice((current) => ({ ...current, [candidate]: "" }));
      setNewBrand((current) => ({ ...current, [candidate]: "" }));
      setRowsVersion((v) => v + 1);
      await refreshBrands();
      setMessage({
        kind: "ok",
        text: `Assigned ${result.updated} product(s) to ${result.brand.name}.`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not map brand.",
      });
    } finally {
      setMapping(null);
    }
  };

  const handleRowBrand = async (row: CatalogImportRow, brandId: string) => {
    if (!job) return;
    try {
      const updated = await updateCatalogRow(job.id, row.id, {
        brand_id: brandId ? Number(brandId) : null,
      });
      setRows((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      const latest = await getCatalogImport(job.id);
      setJob(latest);
      setRowsVersion((v) => v + 1);
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not update row.",
      });
    }
  };

  const handleCommit = async () => {
    if (!job) return;
    const confirmed = window.confirm(
      `Commit ${job.product_count.toLocaleString()} products?\n\n` +
        `• ${job.unbranded_count.toLocaleString()} unbranded products will go under "Generic".\n` +
        `• ${job.missing_price_count.toLocaleString()} zero-price products will be imported inactive.\n` +
        `• Existing products are matched by supplier code, so re-importing updates instead of duplicating.`
    );
    if (!confirmed) return;

    setCommitBusy(true);
    setMessage(null);
    try {
      const result = await commitCatalogImport(job.id);
      setJob(result.job);
      startPolling(job.id);
      setMessage({
        kind: "ok",
        text:
          result.mode === "synchronous"
            ? "Import committed."
            : "Import queued. This page will update as products are created.",
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not start commit.",
      });
    } finally {
      setCommitBusy(false);
    }
  };

  const handleImageUpload = async () => {
    if (!job || !imageZip) return;
    setImageBusy(true);
    setMessage(null);
    try {
      const result = await uploadCatalogImages(job.id, imageZip);
      setJob(result.job);
      setImageZip(null);
      if (photoZipInputRef.current) photoZipInputRef.current.value = "";
      if (uploadImageInputRef.current) uploadImageInputRef.current.value = "";
      setRowsVersion((v) => v + 1);
      setMessage({
        kind: "ok",
        text: `Matched ${result.job.image_rows_matched.toLocaleString()} products to photos (${result.job.images_total.toLocaleString()} files).${
          result.job.status === "done" ? " Photos were attached." : ""
        }`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not match photos.",
      });
    } finally {
      setImageBusy(false);
    }
  };

  const loadJob = (selected: CatalogImportJob) => {
    stopPolling();
    setJob(selected);
    setRowPage(1);
    setFilter("all");
    setSearch("");
    setRowsVersion((v) => v + 1);
    if (selected.status === "committing") startPolling(selected.id);
  };

  const totalPages = Math.max(1, Math.ceil(rowCount / pageSize));
  const canCommit =
    job?.status === "preview_ready" || job?.status === "failed";
  const isRunning = job?.status === "committing";
  const topBrands = job?.brand_summary.slice(0, 14) ?? [];
  const reviewBrands = job?.unmatched_brands.slice(0, 20) ?? [];

  if (ready && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#fafafa] p-6 md:p-10">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight mb-4">
          Stock Import
        </h1>
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl px-4 py-3">
          You have read-only (Viewer) access. Stock imports are disabled.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] p-6 md:p-10 space-y-8">
      <div className="border-b border-gray-200 pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#005bae]">
            Supplier catalogue
          </p>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight mt-1">
            Stock Import
          </h1>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl">
            Upload the vendor&apos;s stock report as-is. We stage every row,
            merge duplicate item codes, parse brands from item names, and let
            you review before anything goes live. Photos go in the{" "}
            <a
              href="/admin/photo-inbox"
              className="font-bold text-[#005bae] hover:underline"
            >
              Photo Inbox
            </a>{" "}
            — no renaming needed.
          </p>
        </div>
        <button
          onClick={() => {
            refreshJobs();
            if (job) getCatalogImport(job.id).then(setJob);
          }}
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
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Upload */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-black flex items-center justify-center">
              1
            </span>
            <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
              Upload the supplier report
            </h2>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">
            The report can be the raw stock-report spreadsheet — no template
            needed. Columns are detected automatically (
            <span className="font-mono">Item Code</span>,{" "}
            <span className="font-mono">Item Name</span>,{" "}
            <span className="font-mono">Quantity</span>,{" "}
            <span className="font-mono">SRate</span>). Title rows, separators,
            totals and footers are ignored.
          </p>

          <label className="group relative flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-7 cursor-pointer hover:bg-blue-50/30 hover:border-blue-400 transition-all">
            <FileSpreadsheet
              size={30}
              className="text-gray-300 group-hover:text-blue-500 transition-colors"
            />
            <span className="mt-2 text-xs font-black text-gray-600 uppercase tracking-wide">
              {reportFile ? reportFile.name : "Choose .xlsx or .csv stock report"}
            </span>
            {reportFile && (
              <span className="text-[10px] text-gray-400 mt-0.5">
                {(reportFile.size / 1024).toFixed(1)} KB
              </span>
            )}
            <input
              ref={reportInputRef}
              type="file"
              accept=".xlsx,.xlsm,.csv"
              className="hidden"
              onChange={(e) => setReportFile(e.target.files?.[0] ?? null)}
            />
          </label>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="border border-gray-200 rounded-xl p-4 cursor-pointer hover:border-blue-300 transition">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-gray-700">
                <ImageIcon size={14} /> Photos already named by code? (optional)
              </div>
              <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                Only if the files are already named like{" "}
                <span className="font-mono">20234.jpg</span>. For normal phone
                photos or brochures, use the{" "}
                <a
                  href="/admin/photo-inbox"
                  className="font-bold text-[#005bae] hover:underline"
                >
                  Photo Inbox
                </a>{" "}
                instead.
              </p>
              <p className="text-[10px] text-blue-700 font-bold mt-2 truncate">
                {imageZip ? imageZip.name : "Choose .zip"}
              </p>
              <input
                ref={uploadImageInputRef}
                type="file"
                accept=".zip,application/zip"
                className="hidden"
                onChange={(e) => setImageZip(e.target.files?.[0] ?? null)}
              />
            </label>

            <div className="border border-gray-200 rounded-xl p-4 bg-slate-50/60">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-gray-700">
                <Sparkles size={14} /> What happens next
              </div>
              <ul className="mt-2 space-y-1 text-[11px] text-gray-500">
                <li>• Duplicate item codes are merged and quantities summed.</li>
                <li>• Brands are matched from the item name; unknown ones wait for review.</li>
                <li>• Nothing is written to the live catalogue until you commit.</li>
              </ul>
            </div>
          </div>

          <button
            onClick={handleUpload}
            disabled={!reportFile || uploading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-[#005bae] hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            {uploading ? "Parsing report…" : "Stage & preview"}
          </button>
        </div>

        {/* Recent jobs */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
            <h2 className="font-black text-xs uppercase tracking-wider text-gray-900">
              Recent imports
            </h2>
          </div>
          {jobs.length === 0 ? (
            <p className="p-6 text-xs text-gray-400 font-bold">
              No imports yet.
            </p>
          ) : (
            <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-50">
              {jobs.map((item) => (
                <button
                  key={item.id}
                  onClick={() => loadJob(item)}
                  className={`w-full text-left px-5 py-3 hover:bg-blue-50/40 transition ${
                    job?.id === item.id ? "bg-blue-50/60" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-800 truncate">
                      #{item.id} {item.original_name}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">
                    {item.product_count.toLocaleString()} products ·{" "}
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {!job && (
        <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-gray-400">
          <PackageCheck size={34} className="mx-auto mb-3 text-gray-200" />
          <p className="text-sm font-bold">
            Upload a stock report to start a staged import.
          </p>
        </div>
      )}

      {job && (
        <>
          {/* Summary */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-black flex items-center justify-center">
                  2
                </span>
                <div>
                  <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
                    Review #{job.id} · {job.original_name}
                  </h2>
                  <p className="text-[11px] text-gray-400">
                    {job.valid_rows.toLocaleString()} rows parsed ·{" "}
                    {job.skipped_rows.toLocaleString()} skipped ·{" "}
                    {job.duplicate_rows.toLocaleString()} duplicate rows merged
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={job.status} />
                {job.status === "done" && (
                  <a
                    href="/admin/photo-inbox"
                    className="flex items-center gap-2 px-4 py-2.5 bg-[#005bae] hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition"
                  >
                    <ImageIcon size={14} />
                    Add photos
                  </a>
                )}
                {canCommit && (
                  <button
                    onClick={handleCommit}
                    disabled={commitBusy || !job.product_count}
                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition disabled:opacity-40"
                  >
                    {commitBusy ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <PackageCheck size={14} />
                    )}
                    Commit {job.product_count.toLocaleString()} products
                  </button>
                )}
              </div>
            </div>

            {isRunning && (
              <div>
                <div className="flex justify-between text-[10px] font-bold text-gray-500 mb-1">
                  <span>
                    {job.products_processed.toLocaleString()} /{" "}
                    {job.product_count.toLocaleString()} products
                  </span>
                  <span>{job.progress}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className="bg-[#005bae] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${job.progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              <Stat label="Products" value={job.product_count.toLocaleString()} tone="blue" />
              <Stat
                label="Branded"
                value={job.branded_count.toLocaleString()}
                tone="emerald"
                hint={`${Math.round(
                  (job.branded_count / Math.max(job.product_count, 1)) * 100
                )}% auto-matched`}
              />
              <Stat
                label="Brand needed"
                value={job.unbranded_count.toLocaleString()}
                tone="amber"
                hint="will use Generic"
              />
              <Stat
                label="Missing price"
                value={job.missing_price_count.toLocaleString()}
                tone="red"
                hint="imported inactive"
              />
              <Stat
                label="Duplicate rows"
                value={job.duplicate_rows.toLocaleString()}
                tone="slate"
                hint="merged by item code"
              />
              <Stat
                label="Photos matched"
                value={
                  job.image_rows_matched
                    ? `${job.image_rows_matched.toLocaleString()}`
                    : "—"
                }
                tone="slate"
                hint={
                  job.images_total
                    ? `${job.images_total.toLocaleString()} files`
                    : "no photo pack"
                }
              />
            </div>

            {job.status === "done" && (
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Created" value={job.created_count.toLocaleString()} tone="emerald" />
                <Stat label="Updated" value={job.updated_count.toLocaleString()} tone="blue" />
                <Stat label="Failed" value={job.failed_count.toLocaleString()} tone="red" />
              </div>
            )}

            {topBrands.length > 0 && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-2">
                  Parsed brands
                </p>
                <div className="flex flex-wrap gap-2">
                  {topBrands.map((entry) => (
                    <span
                      key={entry.brand}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                        entry.brand === "Unbranded"
                          ? "bg-slate-50 text-slate-500 border-slate-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {entry.brand}
                      <span className="opacity-60">{entry.count}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Brand review */}
          {canCommit && reviewBrands.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                <Layers size={15} className="text-[#005bae]" />
                <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
                  Brands needing review
                </h2>
                <span className="text-[10px] text-gray-400 font-bold">
                  {job.unbranded_count.toLocaleString()} products unmatched
                </span>
              </div>
              <p className="px-6 pt-3 text-[11px] text-gray-500">
                These prefixes look like brands but are not in the catalogue.
                Map a prefix once — it is saved as an alias and matched
                automatically on the next import.
              </p>
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-y border-gray-100">
                    <tr>
                      {["Prefix", "Items", "Examples", "Assign brand", ""].map(
                        (heading) => (
                          <th
                            key={heading}
                            className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-wider text-gray-500"
                          >
                            {heading}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {reviewBrands.map((entry) => (
                      <tr key={entry.candidate} className="hover:bg-blue-50/30">
                        <td className="px-4 py-2.5 font-mono text-xs font-bold text-gray-800">
                          {entry.candidate}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-600">
                          {entry.count}
                        </td>
                        <td className="px-4 py-2.5 text-[10px] text-gray-400 max-w-[280px] truncate">
                          {entry.samples.join(" · ")}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-col gap-1.5 min-w-[190px]">
                            <select
                              value={brandChoice[entry.candidate] || ""}
                              onChange={(e) =>
                                setBrandChoice((current) => ({
                                  ...current,
                                  [entry.candidate]: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-500"
                            >
                              <option value="">Select existing…</option>
                              {brands.map((brand) => (
                                <option key={brand.id} value={brand.id}>
                                  {brand.name}
                                </option>
                              ))}
                            </select>
                            <input
                              value={newBrand[entry.candidate] || ""}
                              onChange={(e) =>
                                setNewBrand((current) => ({
                                  ...current,
                                  [entry.candidate]: e.target.value,
                                }))
                              }
                              placeholder="…or type a new brand"
                              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <button
                            onClick={() => handleMapBrand(entry.candidate)}
                            disabled={mapping === entry.candidate}
                            className="flex items-center gap-1.5 rounded-lg bg-gray-900 hover:bg-black px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white transition disabled:opacity-40"
                          >
                            {mapping === entry.candidate ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <CheckCircle2 size={11} />
                            )}
                            Map
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Images */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-black flex items-center justify-center">
                3
              </span>
              <div>
                <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
                  Photos
                </h2>
                <p className="text-[11px] text-gray-400">
                  {job.image_rows_matched
                    ? `${job.image_rows_matched.toLocaleString()} matched · ${job.image_rows_unmatched.toLocaleString()} without a photo`
                    : "Upload a ZIP named by item code. You can do this before or after committing."}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-2.5 cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition">
                <ImageIcon size={15} className="text-slate-400" />
                <span className="text-xs font-bold text-slate-600">
                  {imageZip ? imageZip.name : "Choose photo ZIP"}
                </span>
                <input
                  ref={photoZipInputRef}
                  type="file"
                  accept=".zip,application/zip"
                  className="hidden"
                  onChange={(e) => setImageZip(e.target.files?.[0] ?? null)}
                />
              </label>
              <button
                onClick={handleImageUpload}
                disabled={!imageZip || imageBusy}
                className="flex items-center gap-2 rounded-xl bg-gray-900 hover:bg-black px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-white transition disabled:opacity-40"
              >
                {imageBusy ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Upload size={12} />
                )}
                Match photos
              </button>
              {job.unmatched_images.length > 0 && (
                <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  {job.unmatched_images.length} unmatched file(s), e.g.{" "}
                  {job.unmatched_images.slice(0, 2).join(", ")}
                </span>
              )}
            </div>
          </div>

          {/* Row review */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
                  Staged products
                </h2>
                <p className="text-[10px] text-gray-400">
                  {rowCount.toLocaleString()} rows in this filter
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {FILTERS.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => {
                      setFilter(item.key);
                      setRowPage(1);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition ${
                      filter === item.key
                        ? "bg-[#005bae] text-white"
                        : "bg-white border border-slate-200 text-slate-500 hover:border-blue-300"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setRowPage(1);
                    }}
                    placeholder="Search code or name…"
                    className="w-56 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {rowsLoading ? (
              <div className="p-10 text-center text-gray-400 text-sm">
                <Loader2 className="animate-spin mx-auto mb-2" size={18} />
                Loading staged rows…
              </div>
            ) : rows.length === 0 ? (
              <div className="p-10 text-center text-gray-300 text-sm font-bold">
                No rows match this filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {[
                        "Code",
                        "Item name",
                        "Brand",
                        "Qty",
                        "Rate",
                        "Rows",
                        "Photo",
                        "Status",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-wider text-gray-500"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {rows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-2.5 font-mono text-[11px] text-gray-600 whitespace-nowrap">
                          {row.item_code || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-800 max-w-[360px]">
                          <span className="line-clamp-2">{row.item_name}</span>
                          {row.issues.length > 0 && (
                            <span className="block text-[10px] text-amber-600 mt-0.5">
                              {row.issues.join(" · ")}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          {canCommit ? (
                            <select
                              value={row.brand_id ?? ""}
                              onChange={(e) =>
                                handleRowBrand(row, e.target.value)
                              }
                              className={`max-w-[150px] rounded-lg border px-2 py-1 text-[11px] font-bold outline-none ${
                                row.brand_id
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                              }`}
                            >
                              <option value="">
                                {row.brand_candidate
                                  ? `Unbranded (${row.brand_candidate})`
                                  : "Unbranded"}
                              </option>
                              {brands.map((brand) => (
                                <option key={brand.id} value={brand.id}>
                                  {brand.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`inline-block rounded px-2 py-1 text-[11px] font-bold ${
                                row.brand_id
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {row.brand_name || "Generic"}
                              {!row.brand_id && row.brand_candidate
                                ? ` (${row.brand_candidate})`
                                : ""}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-700">
                          {formatQty(row.quantity)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-700 whitespace-nowrap">
                          {formatRate(row.rate)}
                          {row.rate_min &&
                            row.rate_max &&
                            row.rate_min !== row.rate_max && (
                              <span className="block text-[9px] text-amber-600">
                                {formatRate(row.rate_min)}–{formatRate(row.rate_max)}
                              </span>
                            )}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-500">
                          {row.source_rows}
                        </td>
                        <td className="px-4 py-2.5">
                          {row.image_matched ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                              <CheckCircle2 size={11} /> {row.image_count}
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`text-[9px] font-black uppercase rounded px-2 py-0.5 border ${
                              row.status === "ready"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : row.status === "unbranded"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : row.status === "no_price"
                                    ? "bg-red-50 text-red-600 border-red-200"
                                    : "bg-slate-50 text-slate-500 border-slate-200"
                            }`}
                          >
                            {row.status.replace("_", " ")}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
              <span>
                Page {rowPage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRowPage((page) => Math.max(1, page - 1))}
                  disabled={rowPage <= 1}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold disabled:opacity-40"
                >
                  <ChevronLeft size={13} /> Prev
                </button>
                <button
                  onClick={() =>
                    setRowPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={rowPage >= totalPages}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold disabled:opacity-40"
                >
                  Next <ChevronRight size={13} />
                </button>
              </div>
            </div>
          </div>

          {job.errors.length > 0 && (
            <div className="bg-white border border-red-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-red-100 bg-red-50/50 flex items-center gap-2">
                <XCircle size={15} className="text-red-600" />
                <h2 className="font-black text-sm uppercase tracking-wider text-red-700">
                  Errors
                </h2>
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-red-50">
                {job.errors.map((error, index) => (
                  <div key={index} className="px-6 py-2 text-[11px]">
                    <span className="font-bold text-red-700">
                      {error.item || `Row ${error.row ?? "?"}`}:
                    </span>{" "}
                    <span className="text-red-600">{error.error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
