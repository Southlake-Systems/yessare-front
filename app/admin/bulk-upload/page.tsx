"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Images,
  Loader2,
  PackagePlus,
  RefreshCw,
  Search,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import {
  commitImportJob,
  downloadBulkTemplate,
  getImportJob,
  getImportJobs,
  uploadBulkFile,
  type ImportJob,
  type ImportRowResult,
} from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

// ── helpers ──────────────────────────────────────────────────────────────────

const MAX_SPREADSHEET_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_ZIP_BYTES = 200 * 1024 * 1024;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusBadge({ status }: { status: ImportJob["status"] }) {
  const map: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    processing: "bg-blue-50 text-blue-700 border-blue-200",
    done: "bg-emerald-50 text-emerald-700 border-emerald-200",
    failed: "bg-red-50 text-red-700 border-red-200",
  };
  return (
    <span
      className={`rounded border px-2 py-0.5 text-[10px] font-black uppercase ${
        map[status] || "bg-slate-50 text-slate-600 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone: "emerald" | "blue" | "red" | "amber";
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    red: "bg-red-50 text-red-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return (
    <div className={`rounded-xl p-2.5 text-center ${tones[tone]}`}>
      <p className="text-xl font-black leading-tight">{value}</p>
      <p className="text-[9px] font-black uppercase tracking-wide opacity-70">
        {label}
      </p>
    </div>
  );
}

function ProgressBar({ processed, total }: { processed: number; total: number }) {
  const pct = total > 0 ? Math.round((processed / total) * 100) : 0;
  return (
    <div className="h-2 w-full rounded-full bg-slate-100">
      <div
        className="h-2 rounded-full bg-[#005bae] transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function downloadErrorReport(job: ImportJob) {
  const nameByRow = new Map<number, string>();
  (job.results || []).forEach((row) => {
    if (row.name) nameByRow.set(row.row, row.name);
  });

  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = ["Row,Product,Problem"];
  (job.errors || []).forEach((error) => {
    const name = error.row ? nameByRow.get(error.row) || "" : "";
    lines.push(
      `${error.row ?? ""},${escape(name)},${escape(String(error.error ?? ""))}`
    );
  });

  const blob = new Blob([lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `import-${job.id}-errors.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function DropZone({
  accept,
  icon,
  title,
  hint,
  file,
  onFile,
  disabled,
}: {
  accept: string;
  icon: ReactNode;
  title: string;
  hint: string;
  file: File | null;
  onFile: (file: File | null) => void;
  disabled?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <label
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (disabled) return;
          const dropped = event.dataTransfer.files?.[0];
          if (dropped) onFile(dropped);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
          dragging
            ? "border-blue-500 bg-blue-50"
            : "border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/40"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <span className="text-slate-400">{icon}</span>
        <span className="mt-1.5 text-xs font-bold text-slate-600">
          {file ? file.name : title}
        </span>
        <span className="mt-0.5 text-[10px] text-slate-400">
          {file ? formatBytes(file.size) : hint}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          disabled={disabled}
          className="hidden"
          onChange={(event) => {
            onFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
      </label>
      {file && (
        <button
          type="button"
          onClick={() => {
            onFile(null);
            if (inputRef.current) inputRef.current.value = "";
          }}
          className="mt-1 flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-red-600"
        >
          <X size={11} /> Remove file
        </button>
      )}
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

export default function BulkUploadPage() {
  const { isAdmin, ready } = useAuth();

  const [file, setFile] = useState<File | null>(null);
  const [imagesZip, setImagesZip] = useState<File | null>(null);
  const [previewMode, setPreviewMode] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [activeJob, setActiveJob] = useState<ImportJob | null>(null);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [resultFilter, setResultFilter] = useState<"all" | "created" | "updated">(
    "all"
  );
  const [showUnmatched, setShowUnmatched] = useState(false);
  const [resultQuery, setResultQuery] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshJobs = useCallback(async () => {
    const data = await getImportJobs();
    setJobs(data);
    setJobsLoading(false);
  }, []);

  useEffect(() => {
    refreshJobs();
  }, [refreshJobs]);

  // Poll the running job; stop as soon as it finishes.
  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback(
    (jobId: number) => {
      stopPolling();
      setElapsed(0);
      pollRef.current = setInterval(async () => {
        try {
          const job = await getImportJob(jobId);
          setActiveJob(job);
          if (job.status === "done" || job.status === "failed") {
            stopPolling();
            refreshJobs();
          }
        } catch {
          stopPolling();
        }
      }, 1500);
    },
    [refreshJobs, stopPolling]
  );

  useEffect(() => stopPolling, [stopPolling]);

  const activeJobId = activeJob?.id;
  const activeJobStatus = activeJob?.status;

  // Show how long a queued job has been waiting so an offline worker is
  // obvious instead of an endless spinner.
  useEffect(() => {
    const running =
      activeJobStatus === "pending" || activeJobStatus === "processing";
    if (!activeJobId || !running) return;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [activeJobId, activeJobStatus]);

  const handleDownloadTemplate = async () => {
    try {
      const blob = await downloadBulkTemplate();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "product_import_template.xlsx";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMessage({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to download template",
      });
    }
  };

  const handleFile = (selected: File | null) => {
    if (!selected) {
      setFile(null);
      return;
    }
    if (
      !/\.(xlsx|xls|csv)$/i.test(selected.name) ||
      selected.size > MAX_SPREADSHEET_BYTES
    ) {
      setMessage({
        tone: "error",
        text:
          selected.size > MAX_SPREADSHEET_BYTES
            ? "That spreadsheet is larger than 20MB. Split it into smaller files."
            : "Use an .xlsx, .xls or .csv file. Download the template if you are unsure.",
      });
      return;
    }
    setFile(selected);
    setMessage(null);
  };

  const handleImagesZip = (selected: File | null) => {
    if (!selected) {
      setImagesZip(null);
      return;
    }
    if (!/\.zip$/i.test(selected.name) || selected.size > MAX_IMAGE_ZIP_BYTES) {
      setMessage({
        tone: "error",
        text:
          selected.size > MAX_IMAGE_ZIP_BYTES
            ? "The photos ZIP is larger than 200MB."
            : "Photos must be uploaded as a .zip file.",
      });
      return;
    }
    setImagesZip(selected);
    setMessage(null);
  };

  const handleUpload = async () => {
    if (!file || uploading) return;

    setUploading(true);
    setMessage(null);
    setActiveJob(null);
    stopPolling();

    try {
      const result = await uploadBulkFile(file, previewMode, imagesZip);
      const job = await getImportJob(result.job_id);
      setActiveJob(job);
      if (job.status === "pending" || job.status === "processing") {
        startPolling(result.job_id);
      }
      setFile(null);
      setImagesZip(null);
      setResultFilter("all");
      setResultQuery("");
    } catch (err) {
      setMessage({
        tone: "error",
        text: err instanceof Error ? err.message : "Upload failed",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async () => {
    if (!activeJob || committing) return;

    setCommitting(true);
    setMessage(null);

    try {
      const result = await commitImportJob(activeJob.id);
      const job = await getImportJob(result.job_id);
      setActiveJob(job);
      setResultFilter("all");
      setResultQuery("");
      if (job.status === "pending" || job.status === "processing") {
        startPolling(result.job_id);
      }
      setMessage({
        tone: "success",
        text: result.already_committed
          ? `This preview was already imported as job #${result.job_id}.`
          : "Preview confirmed. The products are being imported now.",
      });
    } catch (err) {
      setMessage({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not start the import",
      });
    } finally {
      setCommitting(false);
    }
  };

  const openJob = async (id: number) => {
    stopPolling();
    try {
      const job = await getImportJob(id);
      setActiveJob(job);
      setResultFilter("all");
      setResultQuery("");
      setShowUnmatched(false);
      if (job.status === "pending" || job.status === "processing") {
        startPolling(job.id);
      }
    } catch (err) {
      setMessage({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not load the job",
      });
    }
  };

  const results = useMemo<ImportRowResult[]>(
    () => activeJob?.results ?? [],
    [activeJob]
  );

  const filteredResults = useMemo(() => {
    const needle = resultQuery.trim().toLowerCase();
    return results.filter((row) => {
      if (resultFilter !== "all" && row.status !== resultFilter) return false;
      if (!needle) return true;
      return [row.name, row.brand, row.sku]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [results, resultFilter, resultQuery]);

  const isRunning =
    activeJob?.status === "pending" || activeJob?.status === "processing";
  const isPreviewReady =
    Boolean(activeJob?.dry_run) && activeJob?.status === "done";
  const isLiveDone =
    Boolean(activeJob) && !activeJob?.dry_run && activeJob?.status === "done";
  const errorRows = activeJob?.errors ?? [];
  const warnings = activeJob?.warnings ?? [];
  const planned = (activeJob?.created_count ?? 0) + (activeJob?.updated_count ?? 0);

  if (ready && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#f4f6f8] p-6 md:p-10">
        <h1 className="text-2xl font-black text-slate-900">Bulk import</h1>
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You have read-only (Viewer) access. Bulk import is disabled.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f8] pb-16 text-sm text-slate-700">
      <header className="border-b border-slate-200 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              Bulk import
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Preview a spreadsheet, fix problems, then import products — with
              photos — in one go.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/upload"
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              <PackagePlus size={14} /> Add one product
            </Link>
            <Link
              href="/admin/stock-import"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Supplier stock report
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-5 max-w-7xl space-y-5 px-4">
        {message && (
          <div
            className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 ${
              message.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <div className="flex items-start gap-2">
              {message.tone === "success" ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              )}
              <p className="text-sm font-medium">{message.text}</p>
            </div>
            <button
              onClick={() => setMessage(null)}
              className="opacity-70 hover:opacity-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          {/* 1 — Template */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[10px] font-black text-[#005bae]">
                1
              </span>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Get the template
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              The template has every column, an example row and a “How to fill
              this in” sheet. Keep its header row.
            </p>
            <button
              onClick={handleDownloadTemplate}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-xs font-black uppercase tracking-widest text-white transition hover:bg-black active:scale-95"
            >
              <Download size={14} /> Download template
            </button>

            <button
              onClick={() => setShowGuide((value) => !value)}
              className="mt-3 flex items-center gap-1 text-[11px] font-bold text-[#005bae] hover:underline"
            >
              {showGuide ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              What do the columns mean?
            </button>

            {showGuide && (
              <div className="mt-2 space-y-1.5 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
                <p>
                  <span className="font-bold text-slate-800">Required:</span>{" "}
                  <code>name</code>, <code>brand</code>
                </p>
                <p>
                  <span className="font-bold text-slate-800">Identity:</span>{" "}
                  <code>sku</code> updates a product on re-import. Without it,
                  name + brand is used.
                </p>
                <p>
                  <span className="font-bold text-slate-800">Price:</span> fill{" "}
                  <code>mrp</code> only, <code>selling_price</code> only, or
                  both. The missing side and the discount are calculated for
                  you.
                </p>
                <p>
                  <span className="font-bold text-slate-800">Categories:</span>{" "}
                  comma-separated, e.g. “Power Tools, Drills”. They replace the
                  product’s existing categories.
                </p>
                <p>
                  <span className="font-bold text-slate-800">Specs/features:</span>{" "}
                  one column each, e.g. <code>specification/Power</code> = 500W.
                </p>
              </div>
            )}
          </section>

          {/* 2 — Upload */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[10px] font-black text-[#005bae]">
                2
              </span>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Upload the file
              </h2>
            </div>

            <DropZone
              accept=".xlsx,.xls,.csv"
              icon={<FileSpreadsheet size={24} />}
              title="Drop or choose the spreadsheet"
              hint=".xlsx, .xls or .csv · up to 20MB"
              file={file}
              onFile={handleFile}
              disabled={uploading}
            />

            <div className="mt-3">
              <DropZone
                accept=".zip"
                icon={<Images size={20} />}
                title="Photos ZIP (optional)"
                hint="Named by SKU, supplier code or product name"
                file={imagesZip}
                onFile={handleImagesZip}
                disabled={uploading}
              />
              <p className="mt-1 text-[10px] text-slate-400">
                e.g. <code>DRL-1.jpg</code>, <code>DRL-1-2.jpg</code> for a
                second photo. Existing photos are kept.
              </p>
            </div>

            <div className="mt-4 flex select-none items-start gap-3">
              <button
                type="button"
                onClick={() => setPreviewMode((value) => !value)}
                className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${
                  previewMode ? "bg-[#005bae]" : "bg-slate-300"
                }`}
                aria-pressed={previewMode}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    previewMode ? "translate-x-4" : "translate-x-0.5"
                  }`}
                />
              </button>
              <span className="text-xs font-bold text-slate-600">
                Preview first (recommended)
                <span className="block text-[10px] font-normal text-slate-400">
                  Nothing is saved until you confirm. Turn off to import
                  immediately.
                </span>
              </span>
            </div>

            <button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#005bae] py-2.5 text-xs font-black uppercase tracking-widest text-white transition hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {uploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              {uploading
                ? "Uploading…"
                : previewMode
                  ? "Upload & preview"
                  : "Upload & import"}
            </button>
          </section>

          {/* 3 — Status / confirm */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[10px] font-black text-[#005bae]">
                3
              </span>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Review & import
              </h2>
            </div>

            {!activeJob ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-slate-300">
                <Upload size={28} />
                <p className="mt-3 text-xs font-bold">
                  Upload a file to see the preview
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  Errors appear row by row before anything is saved.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={activeJob.status} />
                  <span className="text-[10px] font-mono text-slate-400">
                    Job #{activeJob.id} ·{" "}
                    {activeJob.dry_run ? "preview" : "live import"}
                  </span>
                </div>

                {activeJob.total_rows > 0 && (
                  <div>
                    <div className="flex justify-between text-[10px] font-bold text-slate-500">
                      <span>
                        {activeJob.rows_processed} / {activeJob.total_rows} rows
                      </span>
                      <span>
                        {Math.round(
                          (activeJob.rows_processed / activeJob.total_rows) * 100
                        )}
                        %
                      </span>
                    </div>
                    <ProgressBar
                      processed={activeJob.rows_processed}
                      total={activeJob.total_rows}
                    />
                  </div>
                )}

                {isRunning && (
                  <div className="space-y-1">
                    <p className="flex items-center gap-2 text-xs font-bold text-blue-600">
                      <Loader2 size={14} className="animate-spin" />
                      {activeJob.status === "pending" ? "Queued…" : "Processing…"}
                    </p>
                    {elapsed >= 20 && activeJob.status === "pending" && (
                      <p className="rounded bg-amber-50 p-2 text-[10px] text-amber-700">
                        Still queued after {elapsed}s. The background worker may
                        be offline — start <code>celery -A config worker</code>.
                      </p>
                    )}
                  </div>
                )}

                {(isPreviewReady || isLiveDone) && (
                  <>
                    <div className="grid grid-cols-3 gap-1.5">
                      <Stat
                        label="Create"
                        value={activeJob.created_count ?? 0}
                        tone="emerald"
                      />
                      <Stat
                        label="Update"
                        value={activeJob.updated_count ?? 0}
                        tone="blue"
                      />
                      <Stat
                        label="Failed"
                        value={activeJob.failed_count ?? 0}
                        tone="red"
                      />
                    </div>

                    {activeJob.images_total ? (
                      <p className="rounded bg-slate-50 px-2 py-1.5 text-[11px] text-slate-600">
                        Photos: {activeJob.images_attached ?? 0} attached of{" "}
                        {activeJob.images_total} in the ZIP
                        {activeJob.images_matched !== undefined
                          ? ` · ${activeJob.images_matched} products matched`
                          : ""}
                      </p>
                    ) : null}

                    {isPreviewReady ? (
                      <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
                        <p className="text-xs font-bold text-blue-900">
                          Preview ready — nothing is saved yet.
                        </p>
                        <p className="text-[11px] text-blue-800">
                          {planned} product{planned === 1 ? "" : "s"} will be
                          created or updated.
                          {activeJob.failed_count > 0
                            ? ` ${activeJob.failed_count} row${
                                activeJob.failed_count === 1 ? "" : "s"
                              } will be skipped.`
                            : ""}
                        </p>
                        {activeJob.committed_job_id ? (
                          <div className="space-y-2">
                            <p className="text-[11px] font-bold text-blue-900">
                              Already imported as job #{activeJob.committed_job_id}.
                            </p>
                            <button
                              onClick={() => openJob(activeJob.committed_job_id!)}
                              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#005bae] py-2 text-xs font-black uppercase tracking-wider text-white hover:bg-blue-700"
                            >
                              Open that import <ExternalLink size={13} />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={handleConfirm}
                            disabled={committing || planned === 0}
                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2 text-xs font-black uppercase tracking-wider text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {committing ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <CheckCircle2 size={14} />
                            )}
                            {committing
                              ? "Starting…"
                              : `Confirm import (${planned})`}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                        <p className="text-xs font-bold text-emerald-900">
                          Import finished.
                        </p>
                        <p className="mt-0.5 text-[11px] text-emerald-800">
                          {activeJob.created_count ?? 0} created,{" "}
                          {activeJob.updated_count ?? 0} updated,{" "}
                          {activeJob.failed_count ?? 0} failed.
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {errorRows.length > 0 && (
                        <button
                          onClick={() => downloadErrorReport(activeJob)}
                          className="flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                        >
                          <Download size={12} /> Error report
                        </button>
                      )}
                      <button
                        onClick={() => {
                          stopPolling();
                          setActiveJob(null);
                          setMessage(null);
                        }}
                        className="rounded border border-slate-300 px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                      >
                        Import another
                      </button>
                    </div>
                  </>
                )}

                {activeJob.status === "failed" && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-[11px] text-red-700">
                    <p className="font-bold">The import could not run.</p>
                    {(activeJob.errors || []).map((error, index) => (
                      <p key={index} className="mt-1">
                        {error.error}
                      </p>
                    ))}
                  </div>
                )}

                {warnings.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800">
                    {warnings.map((warning, index) => (
                      <p key={index}>{warning}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Row results */}
        {activeJob?.status === "done" && results.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Rows in this import
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search
                    size={13}
                    className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={resultQuery}
                    onChange={(event) => setResultQuery(event.target.value)}
                    placeholder="Search product"
                    className="w-44 rounded border border-slate-300 py-1.5 pl-7 pr-2 text-xs outline-none focus:border-blue-500"
                  />
                </div>
                {(
                  [
                    ["all", `All ${results.length}`],
                    [
                      "created",
                      `Create ${activeJob.created_count ?? 0}`,
                    ],
                    [
                      "updated",
                      `Update ${activeJob.updated_count ?? 0}`,
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setResultFilter(key)}
                    className={`rounded px-2 py-1 text-[11px] font-bold ${
                      resultFilter === key
                        ? "bg-[#005bae] text-white"
                        : "border border-slate-300 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-96 overflow-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="sticky top-0 bg-slate-50 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Row</th>
                    <th className="px-3 py-2.5">Product</th>
                    <th className="px-3 py-2.5">Brand</th>
                    <th className="px-3 py-2.5">SKU</th>
                    <th className="px-3 py-2.5">Result</th>
                    <th className="px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredResults.map((row) => (
                    <tr key={`${row.row}-${row.product_id ?? row.name}`}>
                      <td className="px-5 py-2 font-mono text-[11px] text-slate-400">
                        {row.row}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-700">
                        {row.name || "—"}
                      </td>
                      <td className="px-3 py-2 text-slate-500">
                        {row.brand || "—"}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                        {row.sku || "—"}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                            row.status === "created"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.product_id && (
                          <Link
                            href={`/admin/products/${row.product_id}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#005bae] hover:underline"
                          >
                            Open <ExternalLink size={11} />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredResults.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-6 text-center text-xs text-slate-400">
                        No rows match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {(activeJob.unmatched_images?.length ?? 0) > 0 && (
              <div className="border-t border-amber-100 bg-amber-50/50 px-5 py-3">
                <button
                  onClick={() => setShowUnmatched((value) => !value)}
                  className="flex items-center gap-1.5 text-xs font-black text-amber-800"
                >
                  <Images size={13} />
                  {activeJob.unmatched_images?.length} photo
                  {activeJob.unmatched_images?.length === 1 ? "" : "s"} did not
                  match any product
                  {showUnmatched ? (
                    <ChevronUp size={12} />
                  ) : (
                    <ChevronDown size={12} />
                  )}
                </button>
                {showUnmatched && (
                  <ul className="mt-2 max-h-32 overflow-auto rounded border border-amber-100 bg-white p-2 text-[11px] text-slate-600">
                    {activeJob.unmatched_images?.map((name, index) => (
                      <li key={index} className="truncate font-mono">
                        {name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {errorRows.length > 0 && (
              <div className="border-t border-slate-100 bg-red-50/40">
                <div className="flex items-center justify-between px-5 py-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-black text-red-700">
                    <AlertTriangle size={13} />
                    {errorRows.length} row
                    {errorRows.length === 1 ? "" : "s"} could not be imported
                  </p>
                  <button
                    onClick={() => downloadErrorReport(activeJob)}
                    className="flex items-center gap-1 rounded border border-red-200 bg-white px-2 py-1 text-[11px] font-bold text-red-700 hover:bg-red-50"
                  >
                    <Download size={12} /> Download CSV
                  </button>
                </div>
                <div className="max-h-48 overflow-auto px-5 pb-3">
                  <ul className="space-y-1">
                    {errorRows.map((error, index) => (
                      <li
                        key={index}
                        className="rounded border border-red-100 bg-white px-2 py-1.5 text-[11px]"
                      >
                        {error.row ? (
                          <span className="font-black text-red-700">
                            Row {error.row}:{" "}
                          </span>
                        ) : null}
                        <span className="text-red-600">{error.error}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>
        )}

        {/* History */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-5 py-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
              Recent imports
            </h2>
            <button
              onClick={async () => {
                setJobsLoading(true);
                await refreshJobs();
              }}
              disabled={jobsLoading}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              <RefreshCw size={13} className={jobsLoading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {jobsLoading ? (
            <div className="p-10 text-center text-sm text-slate-400">
              <Loader2 className="mx-auto mb-2 animate-spin" size={20} />
              Loading imports…
            </div>
          ) : jobs.length === 0 ? (
            <div className="p-10 text-center text-sm font-bold text-slate-300">
              No imports yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Job</th>
                    <th className="px-4 py-2.5">File</th>
                    <th className="px-4 py-2.5">Mode</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Rows</th>
                    <th className="px-4 py-2.5">Created</th>
                    <th className="px-4 py-2.5">Updated</th>
                    <th className="px-4 py-2.5">Failed</th>
                    <th className="px-4 py-2.5">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {jobs.map((job) => (
                    <tr
                      key={job.id}
                      onClick={() => openJob(job.id)}
                      className={`cursor-pointer transition-colors hover:bg-blue-50/40 ${
                        activeJob?.id === job.id ? "bg-blue-50/60" : ""
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                        #{job.id}
                      </td>
                      <td
                        className="max-w-[220px] truncate px-4 py-2.5 text-xs text-slate-600"
                        title={job.original_name}
                      >
                        {job.original_name || "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                            job.dry_run
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {job.dry_run ? "Preview" : "Live"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          {job.status === "done" && (
                            <CheckCircle2 size={13} className="text-emerald-500" />
                          )}
                          {job.status === "failed" && (
                            <XCircle size={13} className="text-red-500" />
                          )}
                          {(job.status === "pending" ||
                            job.status === "processing") && (
                            <Loader2
                              size={13}
                              className="animate-spin text-blue-500"
                            />
                          )}
                          <StatusBadge status={job.status} />
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs font-bold text-slate-700">
                        {job.rows_processed ?? 0} / {job.total_rows || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-bold text-emerald-700">
                        {job.created_count ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-bold text-blue-700">
                        {job.updated_count ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-bold text-red-600">
                        {job.failed_count ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-slate-400">
                        {new Date(job.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
