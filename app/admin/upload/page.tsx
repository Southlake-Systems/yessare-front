"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  DollarSign,
  FileSpreadsheet,
  Hash,
  Image as ImageIcon,
  Info,
  List,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Truck,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { createProductWithImages, getProductDetails } from "@/lib/api";
import BrandPicker from "@/app/components/admin/BrandPicker";
import CategoryPicker from "@/app/components/admin/CategoryPicker";
import ImageCropperModal from "@/app/components/admin/ImageCropperModal";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type Spec = { name: string; spec: string };
type Feature = { name: string };
type LocalImage = { key: string; file: File; url: string };

type FormState = {
  name: string;
  brand: string;
  categories: number[];
  description: string;
  model_number: string;
  supplier_code: string;
  sku: string;
  stock: string;
  low_stock_threshold: string;
  warranty: string;
  mrp: string;
  selling_price: string;
  discount_rate: string;
  hsn_code: string;
  gst_rate: string;
  price_includes_tax: boolean;
  weight_grams: string;
  length_cm: string;
  width_cm: string;
  height_cm: string;
  is_active: boolean;
  specs: Spec[];
  features: Feature[];
};

const DEFAULT_FORM: FormState = {
  name: "",
  brand: "",
  categories: [],
  description: "",
  model_number: "",
  supplier_code: "",
  sku: "",
  stock: "0",
  low_stock_threshold: "5",
  warranty: "No Warranty",
  mrp: "",
  selling_price: "",
  discount_rate: "",
  hsn_code: "",
  gst_rate: "18",
  price_includes_tax: true,
  weight_grams: "0",
  length_cm: "0",
  width_cm: "0",
  height_cm: "0",
  is_active: true,
  specs: [{ name: "", spec: "" }],
  features: [{ name: "" }],
};

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function discountFromPrices(mrp: string, selling: string): string {
  const m = Number(mrp);
  const s = Number(selling);
  if (!m || m <= 0 || !Number.isFinite(s)) return "";
  const discount = ((m - s) / m) * 100;
  return String(Math.max(0, Math.min(100, roundTwo(discount))));
}

function sellingFromDiscount(mrp: string, discount: string): string {
  const m = Number(mrp);
  const d = Number(discount);
  if (!m || m <= 0 || !Number.isFinite(d)) return "";
  return String(roundTwo(m * (1 - d / 100)));
}

function flattenErrors(errors: Record<string, unknown> | null): string[] {
  if (!errors) return [];
  const lines: string[] = [];

  for (const [field, value] of Object.entries(errors)) {
    if (Array.isArray(value)) {
      value.forEach((entry) =>
        lines.push(`${field}: ${typeof entry === "string" ? entry : JSON.stringify(entry)}`)
      );
    } else if (value && typeof value === "object") {
      for (const [subField, messages] of Object.entries(value as Record<string, unknown>)) {
        const list = Array.isArray(messages) ? messages : [messages];
        list.forEach((message) =>
          lines.push(`${field} → ${subField}: ${String(message)}`)
        );
      }
    } else {
      lines.push(`${field}: ${String(value)}`);
    }
  }

  return lines;
}

function Section({
  icon,
  title,
  hint,
  action,
  children,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 rounded-t-xl border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">{icon}</span>
          <h2 className="text-sm font-bold text-slate-700">{title}</h2>
          {hint && <span className="hidden text-xs text-slate-400 md:inline">· {hint}</span>}
        </div>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="text-xs font-bold text-slate-600">
          {label}
          {required && <span className="ml-1 text-red-500">*</span>}
        </label>
        {hint && <span className="text-[10px] text-slate-400">{hint}</span>}
      </div>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

const inputClass =
  "w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500";

export default function AddProductPage() {
  const router = useRouter();
  const { isAdmin, ready } = useAuth();

  const [form, setForm] = useState<FormState>(() => {
    // Deep link from the brand screen: /admin/upload?brand=12 preselects the
    // brand that was just created.
    const base: FormState = {
      ...DEFAULT_FORM,
      specs: [{ name: "", spec: "" }],
      features: [{ name: "" }],
    };
    if (typeof window === "undefined") return base;
    const brand = new URLSearchParams(window.location.search).get("brand");
    return brand ? { ...base, brand } : base;
  });
  const [images, setImages] = useState<LocalImage[]>([]);
  const [cropTarget, setCropTarget] = useState<LocalImage | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverErrors, setServerErrors] = useState<Record<string, unknown> | null>(null);
  const [banner, setBanner] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalStockValue = useMemo(() => {
    const stock = toNumber(form.stock);
    const price = toNumber(form.selling_price || form.mrp);
    return stock * price;
  }, [form.stock, form.selling_price, form.mrp]);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(timer);
  }, [banner]);

  // "Duplicate" from the products list: /admin/upload?from=42 copies the
  // selling details of an existing product but starts with a clean SKU,
  // stock count and photo set.
  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get("from");
    if (!from) return;

    getProductDetails(from).then((product) => {
      if (!product) return;
      setForm({
        ...DEFAULT_FORM,
        name: `${product.name} (Copy)`,
        brand: String(product.brand?.id ?? ""),
        categories: Array.isArray(product.categories)
          ? product.categories.map((category: { id: number }) => category.id)
          : [],
        description: product.description ?? "",
        model_number: product.model_number ?? "",
        supplier_code: product.supplier_code ?? "",
        sku: "",
        stock: "0",
        low_stock_threshold: String(product.low_stock_threshold ?? 5),
        warranty: product.warranty ?? "No Warranty",
        mrp: String(product.price?.mrp ?? ""),
        selling_price: String(product.price?.selling_price ?? ""),
        discount_rate: String(product.price?.discount_rate ?? ""),
        hsn_code: product.hsn_code ?? "",
        gst_rate: String(product.gst_rate ?? "18"),
        price_includes_tax: product.price_includes_tax ?? true,
        weight_grams: String(product.weight_grams ?? 0),
        length_cm: String(product.length_cm ?? 0),
        width_cm: String(product.width_cm ?? 0),
        height_cm: String(product.height_cm ?? 0),
        is_active: false,
        specs: product.specification?.length
          ? product.specification.map((spec: { name: string; spec: string }) => ({
              name: spec.name,
              spec: spec.spec,
            }))
          : [{ name: "", spec: "" }],
        features: product.features?.length
          ? product.features.map((feature: { name: string }) => ({ name: feature.name }))
          : [{ name: "" }],
      });
      setDirty(true);
    });
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty || saving) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  const update = (patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  // ---------------------------------------------------------------- images
  const addFiles = (files: FileList | File[]) => {
    const incoming = Array.from(files);
    if (!incoming.length) return;

    const accepted: LocalImage[] = [];
    const problems: string[] = [];

    incoming.forEach((file, index) => {
      if (!file.type.startsWith("image/")) {
        problems.push(`${file.name} is not an image`);
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        problems.push(`${file.name} is larger than 5MB`);
        return;
      }
      accepted.push({
        key: `${Date.now()}-${index}-${file.name}`,
        file,
        url: URL.createObjectURL(file),
      });
    });

    if (accepted.length) {
      setImages((prev) => [...prev, ...accepted]);
      setDirty(true);
    }
    if (problems.length) {
      setBanner({ tone: "error", text: problems.join(" · ") });
    }
  };

  const removeImage = (target: LocalImage) => {
    setImages((prev) => prev.filter((image) => image.key !== target.key));
    URL.revokeObjectURL(target.url);
    setDirty(true);
  };

  const makeCover = (target: LocalImage) => {
    setImages((prev) => [
      target,
      ...prev.filter((image) => image.key !== target.key),
    ]);
    setDirty(true);
  };

  const handleCropConfirm = (file: File) => {
    if (!cropTarget) return;
    const url = URL.createObjectURL(file);
    setImages((prev) =>
      prev.map((image) =>
        image.key === cropTarget.key ? { ...image, file, url } : image
      )
    );
    URL.revokeObjectURL(cropTarget.url);
    setCropTarget(null);
    setDirty(true);
  };

  // ------------------------------------------------------------- validation
  const validate = () => {
    const next: Record<string, string> = {};
    const mrp = Number(form.mrp);
    const selling = Number(form.selling_price || form.mrp);
    const stock = Number(form.stock);

    if (!form.name.trim()) next.name = "Give the product a name.";
    else if (form.name.trim().length > 300) next.name = "Keep the name under 300 characters.";

    if (!form.brand) next.brand = "Choose a brand or create one.";

    if (!form.mrp || !Number.isFinite(mrp) || mrp <= 0) {
      next.mrp = "Enter an MRP greater than 0.";
    }

    if (!Number.isFinite(selling) || selling < 0) {
      next.selling_price = "Enter a valid selling price.";
    } else if (mrp > 0 && selling > mrp) {
      next.selling_price = "Selling price cannot be more than MRP.";
    }

    if (!Number.isInteger(stock) || stock < 0) {
      next.stock = "Stock must be a whole number, 0 or more.";
    }

    const gst = Number(form.gst_rate);
    if (form.gst_rate !== "" && (!Number.isFinite(gst) || gst < 0 || gst > 100)) {
      next.gst_rate = "GST must be between 0 and 100.";
    }

    return next;
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    brand: Number(form.brand),
    description: form.description.trim(),
    model_number: form.model_number.trim(),
    supplier_code: form.supplier_code.trim(),
    sku: form.sku.trim() || undefined,
    stock: toNumber(form.stock),
    low_stock_threshold: toNumber(form.low_stock_threshold),
    warranty: form.warranty.trim() || "No Warranty",
    is_active: form.is_active,
    category_ids: form.categories,
    price: {
      mrp: toNumber(form.mrp),
      selling_price: toNumber(form.selling_price || form.mrp),
      discount_rate: toNumber(
        form.discount_rate || discountFromPrices(form.mrp, form.selling_price || form.mrp)
      ),
    },
    hsn_code: form.hsn_code.trim(),
    gst_rate: toNumber(form.gst_rate),
    price_includes_tax: form.price_includes_tax,
    weight_grams: toNumber(form.weight_grams),
    length_cm: toNumber(form.length_cm),
    width_cm: toNumber(form.width_cm),
    height_cm: toNumber(form.height_cm),
    specifications: form.specs.filter((spec) => spec.name.trim() && spec.spec.trim()),
    features: form.features.filter((feature) => feature.name.trim()),
  });

  const resetForNext = () => {
    // Keep the brand and categories: staff usually enter a batch from one
    // stockist/warehouse before moving on.
    setForm((prev) => ({
      ...DEFAULT_FORM,
      brand: prev.brand,
      categories: prev.categories,
      warranty: prev.warranty,
      gst_rate: prev.gst_rate,
      price_includes_tax: prev.price_includes_tax,
      is_active: prev.is_active,
      specs: [{ name: "", spec: "" }],
      features: [{ name: "" }],
    }));
    setErrors({});
    setServerErrors(null);
    setDirty(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (mode: "stay" | "another") => {
    if (saving) return;

    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      setBanner({ tone: "error", text: "Please fix the highlighted fields." });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSaving(true);
    setServerErrors(null);

    const result = await createProductWithImages(
      buildPayload(),
      images.map((image) => image.file)
    );

    setSaving(false);

    if (!result.ok) {
      setServerErrors(result.errors);
      setBanner({ tone: "error", text: result.message });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setDirty(false);

    if (mode === "another") {
      const savedName = form.name;
      images.forEach((image) => URL.revokeObjectURL(image.url));
      setImages([]);
      resetForNext();
      setBanner({
        tone: "success",
        text: `Saved “${savedName}”. Add the next product — brand and category were kept.`,
      });
      return;
    }

    router.push(`/admin/products/${result.product_id}`);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        handleSave("stay");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (ready && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#f4f6f8] p-8">
        <div className="max-w-xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You have read-only (Viewer) access. Adding products is disabled.
        </div>
      </div>
    );
  }

  const serverErrorLines = flattenErrors(serverErrors);
  const errorCount = Object.keys(errors).length;

  return (
    <div className="min-h-screen bg-[#f4f6f8] pb-16 text-sm text-slate-700">
      <header className="sticky top-14 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:top-0 lg:z-40">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/admin/products")}
              className="flex items-center gap-1 text-slate-500 hover:text-slate-800"
            >
              <ChevronLeft size={16} /> Products
            </button>
            <div className="border-l border-slate-200 pl-3">
              <h1 className="text-lg font-bold text-slate-800">Add product</h1>
              <p className="text-[11px] text-slate-400">
                Product details, photos and stock save together in one go.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/bulk-upload"
              className="hidden items-center gap-1.5 rounded border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 md:flex"
            >
              <FileSpreadsheet size={14} /> Bulk import
            </Link>
            <button
              onClick={() => handleSave("another")}
              disabled={saving}
              className="rounded border border-[#005bae] px-3 py-2 text-xs font-bold text-[#005bae] hover:bg-blue-50 disabled:opacity-50"
            >
              Save & add another
            </button>
            <button
              onClick={() => handleSave("stay")}
              disabled={saving}
              className="flex items-center gap-2 rounded bg-[#005bae] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? "Saving…" : "Save product"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-5 max-w-7xl px-4">
        {banner && (
          <div
            className={`mb-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 ${
              banner.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <div className="flex items-start gap-2">
              {banner.tone === "success" ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
              )}
              <p className="text-sm font-medium">{banner.text}</p>
            </div>
            <button onClick={() => setBanner(null)} className="opacity-70 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {(errorCount > 0 || serverErrorLines.length > 0) && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
            <p className="flex items-center gap-2 text-sm font-bold">
              <AlertCircle size={16} /> Nothing was saved yet
            </p>
            <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs">
              {serverErrorLines.length > 0
                ? serverErrorLines.map((line, index) => <li key={index}>{line}</li>)
                : Object.entries(errors).map(([field, message]) => (
                    <li key={field}>{message}</li>
                  ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-12 gap-5">
          {/* ------------------------------------------------ left column */}
          <div className="col-span-12 space-y-5 lg:col-span-8">
            <Section
              icon={<ImageIcon size={15} />}
              title="Photos"
              hint="The first photo is the cover"
            >
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  addFiles(event.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
                  dragging
                    ? "border-blue-500 bg-blue-50"
                    : "border-slate-300 bg-slate-50/60"
                }`}
              >
                <div className="mb-2 rounded-full bg-white p-2 shadow-sm">
                  <Upload size={20} className="text-slate-400" />
                </div>
                <p className="text-sm font-semibold text-slate-600">
                  Drag photos here, or{" "}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[#005bae] underline underline-offset-2"
                  >
                    browse files
                  </button>
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  JPG, PNG or WebP · up to 5MB each · add as many as you like
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files) addFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>

              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                  {images.map((image, index) => (
                    <div
                      key={image.key}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={image.url}
                        alt={`Product photo ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute left-1 top-1 rounded bg-[#005bae] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Cover
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/55 p-1 opacity-0 transition group-hover:opacity-100">
                        {index !== 0 && (
                          <button
                            type="button"
                            onClick={() => makeCover(image)}
                            title="Use as cover"
                            className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-white"
                          >
                            Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setCropTarget(image)}
                          title="Crop"
                          className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-white"
                        >
                          Crop
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(image)}
                          title="Remove"
                          className="rounded bg-white/90 p-0.5 text-red-500 hover:bg-white"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section icon={<Info size={15} />} title="Product details">
              <div className="space-y-4">
                <Field
                  label="Product name"
                  required
                  hint={`${form.name.length}/300`}
                  error={errors.name}
                >
                  <input
                    value={form.name}
                    onChange={(event) => update({ name: event.target.value })}
                    maxLength={300}
                    autoFocus
                    className={inputClass}
                    placeholder="e.g. Bosch GSB 550 Impact Drill 13mm"
                  />
                </Field>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field label="Brand" required error={errors.brand}>
                    <BrandPicker
                      value={form.brand}
                      onChange={(brandId) => update({ brand: brandId })}
                    />
                  </Field>
                  <Field label="Category" hint="Pick more than one if needed">
                    <CategoryPicker
                      value={form.categories}
                      onChange={(categories) => update({ categories })}
                    />
                  </Field>
                </div>

                <Field
                  label="Description"
                  hint={`${form.description.length}/300`}
                >
                  <textarea
                    rows={4}
                    maxLength={300}
                    value={form.description}
                    onChange={(event) => update({ description: event.target.value })}
                    className={`${inputClass} resize-none`}
                    placeholder="Power, chuck size, what it is used for, box contents…"
                  />
                </Field>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Field label="Model number">
                    <input
                      value={form.model_number}
                      maxLength={200}
                      onChange={(event) => update({ model_number: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. GSB 550"
                    />
                  </Field>
                  <Field label="Supplier / stockist code" hint="From their price list">
                    <input
                      value={form.supplier_code}
                      maxLength={64}
                      onChange={(event) => update({ supplier_code: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. BOS-550"
                    />
                  </Field>
                  <Field label="Warranty">
                    <input
                      value={form.warranty}
                      maxLength={100}
                      onChange={(event) => update({ warranty: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. 6 Months"
                    />
                  </Field>
                </div>
              </div>
            </Section>

            <Section
              icon={<List size={15} />}
              title="Specifications & features"
              hint="Optional, shown on the product page"
            >
              <div className="space-y-5">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Specifications
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        update({ specs: [...form.specs, { name: "", spec: "" }] })
                      }
                      className="flex items-center gap-1 text-xs font-bold text-[#005bae] hover:underline"
                    >
                      <Plus size={12} /> Add specification
                    </button>
                  </div>
                  <div className="space-y-2">
                    {form.specs.map((spec, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          value={spec.name}
                          onChange={(event) => {
                            const next = [...form.specs];
                            next[index] = { ...next[index], name: event.target.value };
                            update({ specs: next });
                          }}
                          className={`${inputClass} max-w-[40%]`}
                          placeholder="Label (Power)"
                        />
                        <input
                          value={spec.spec}
                          onChange={(event) => {
                            const next = [...form.specs];
                            next[index] = { ...next[index], spec: event.target.value };
                            update({ specs: next });
                          }}
                          className={inputClass}
                          placeholder="Value (550W)"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            update({
                              specs: form.specs.filter((_, item) => item !== index),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-red-500"
                          title="Remove row"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Features
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        update({ features: [...form.features, { name: "" }] })
                      }
                      className="flex items-center gap-1 text-xs font-bold text-[#005bae] hover:underline"
                    >
                      <Plus size={12} /> Add feature
                    </button>
                  </div>
                  <div className="space-y-2">
                    {form.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          value={feature.name}
                          onChange={(event) => {
                            const next = [...form.features];
                            next[index] = { name: event.target.value };
                            update({ features: next });
                          }}
                          className={inputClass}
                          placeholder="e.g. Variable speed trigger"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            update({
                              features: form.features.filter((_, item) => item !== index),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-red-500"
                          title="Remove feature"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Section>
          </div>

          {/* ----------------------------------------------- right column */}
          <div className="col-span-12 space-y-5 lg:col-span-4">
            <Section icon={<Sparkles size={15} />} title="Status">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">
                    {form.is_active ? "Active" : "Draft"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {form.is_active
                      ? "Visible in the shop and search right away."
                      : "Hidden from customers until you publish it."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.is_active}
                  onClick={() => update({ is_active: !form.is_active })}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    form.is_active ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                      form.is_active ? "left-[22px]" : "left-0.5"
                    }`}
                  />
                </button>
              </div>
            </Section>

            <Section icon={<DollarSign size={15} />} title="Pricing">
              <div className="space-y-3">
                <Field label="MRP (₹)" required error={errors.mrp}>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.mrp}
                    onChange={(event) => {
                      const mrp = event.target.value;
                      const selling =
                        !form.selling_price || form.selling_price === form.mrp
                          ? mrp
                          : form.selling_price;
                      update({
                        mrp,
                        selling_price: selling,
                        discount_rate: discountFromPrices(mrp, selling),
                      });
                    }}
                    className={inputClass}
                    placeholder="0.00"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Selling price (₹)" error={errors.selling_price}>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={form.selling_price}
                      onChange={(event) => {
                        const selling = event.target.value;
                        update({
                          selling_price: selling,
                          discount_rate: discountFromPrices(form.mrp, selling),
                        });
                      }}
                      className={inputClass}
                      placeholder={form.mrp || "0.00"}
                    />
                  </Field>
                  <Field label="Discount %">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={form.discount_rate}
                      onChange={(event) => {
                        const discount = event.target.value;
                        update({
                          discount_rate: discount,
                          selling_price: sellingFromDiscount(form.mrp, discount),
                        });
                      }}
                      className={inputClass}
                      placeholder="0"
                    />
                  </Field>
                </div>

                {Number(form.discount_rate) > 0 && (
                  <p className="rounded bg-emerald-50 px-2 py-1.5 text-[11px] text-emerald-700">
                    Customer saves ₹
                    {(Number(form.mrp) - Number(form.selling_price || form.mrp)).toLocaleString("en-IN")}{" "}
                    ({form.discount_rate || "0"}% off)
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <Field label="GST %" error={errors.gst_rate}>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={form.gst_rate}
                      onChange={(event) => update({ gst_rate: event.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="HSN code">
                    <input
                      value={form.hsn_code}
                      maxLength={8}
                      onChange={(event) => update({ hsn_code: event.target.value })}
                      className={inputClass}
                      placeholder="e.g. 8467"
                    />
                  </Field>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={form.price_includes_tax}
                    onChange={(event) =>
                      update({ price_includes_tax: event.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Prices include GST
                </label>
              </div>
            </Section>

            <Section icon={<Hash size={15} />} title="Inventory">
              <div className="space-y-3">
                <Field label="SKU" hint="Leave blank to auto-generate">
                  <input
                    value={form.sku}
                    maxLength={64}
                    onChange={(event) => update({ sku: event.target.value })}
                    className={inputClass}
                    placeholder="YS-XXXXXXXXXX"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Stock quantity" error={errors.stock}>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={form.stock}
                      onChange={(event) => update({ stock: event.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Low stock alert at">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={form.low_stock_threshold}
                      onChange={(event) =>
                        update({ low_stock_threshold: event.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>

                <p className="rounded bg-slate-50 px-2 py-1.5 text-[11px] text-slate-500">
                  Stock value at selling price:{" "}
                  <span className="font-bold text-slate-700">
                    ₹{totalStockValue.toLocaleString("en-IN")}
                  </span>
                </p>
              </div>
            </Section>

            <Section icon={<Truck size={15} />} title="Shipping">
              <div className="space-y-3">
                <Field label="Weight (grams)">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={form.weight_grams}
                    onChange={(event) => update({ weight_grams: event.target.value })}
                    className={inputClass}
                    placeholder="0"
                  />
                </Field>
                <div>
                  <p className="mb-1 text-xs font-bold text-slate-600">
                    Package size (cm)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ["length_cm", "Length"],
                        ["width_cm", "Width"],
                        ["height_cm", "Height"],
                      ] as const
                    ).map(([key, label]) => (
                      <input
                        key={key}
                        type="number"
                        min={0}
                        step="0.1"
                        value={form[key]}
                        onChange={(event) => update({ [key]: event.target.value })}
                        className={inputClass}
                        placeholder={label}
                        aria-label={label}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </Section>

            <p className="px-1 text-[11px] text-slate-400">
              Adding a whole catalogue? Use{" "}
              <Link href="/admin/bulk-upload" className="font-semibold text-[#005bae]">
                template import
              </Link>{" "}
              or{" "}
              <Link href="/admin/stock-import" className="font-semibold text-[#005bae]">
                stock import
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-4">
          <button
            onClick={() => router.push("/admin/products")}
            className="rounded border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={() => handleSave("another")}
            disabled={saving}
            className="rounded border border-[#005bae] px-4 py-2 text-xs font-bold text-[#005bae] hover:bg-blue-50 disabled:opacity-50"
          >
            Save & add another
          </button>
          <button
            onClick={() => handleSave("stay")}
            disabled={saving}
            className="flex items-center gap-2 rounded bg-[#005bae] px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? "Saving…" : "Save product"}
          </button>
        </div>
      </main>

      {cropTarget && (
        <ImageCropperModal
          src={cropTarget.url}
          fileName={cropTarget.file.name}
          onConfirm={handleCropConfirm}
          onCancel={() => setCropTarget(null)}
        />
      )}
    </div>
  );
}
