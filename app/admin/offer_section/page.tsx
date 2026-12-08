"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  LayoutGrid,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { useAuth } from "@/hooks/useAuth";
import { BASE_URL, getAllProducts, liveSearch } from "@/lib/api";
import {
  createHomeSection,
  deleteHomeSection,
  getAdminBrands,
  getAdminCategories,
  getAdminHomeSections,
  reorderHomeSections,
  updateHomeSection,
  type AdminBrandOption,
  type AdminHomeSection,
  type HomeSectionPayload,
} from "@/lib/homepage";

const SECTION_TYPES = [
  { value: "products", label: "Products" },
  { value: "categories", label: "Categories" },
  { value: "brands", label: "Brands" },
] as const;

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual selection",
  bestsellers: "Bestsellers (by sales)",
  new_arrivals: "New arrivals",
  deals: "Deals (discounted)",
  category: "Products in a category",
  brand: "Products of a brand",
  all: "All active products",
};

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "bestsellers", label: "Bestselling first" },
  { value: "price_low", label: "Price: low to high" },
  { value: "price_high", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

function sourcesFor(type: string) {
  if (type === "products") {
    return [
      "manual",
      "bestsellers",
      "new_arrivals",
      "deals",
      "category",
      "brand",
      "all",
    ];
  }
  return ["manual", "all"];
}

function resolveImage(url?: string | null) {
  if (!url) return null;
  return url.startsWith("http") ? url : `${BASE_URL}${url}`;
}

type PickerProduct = {
  id: number;
  name: string;
  image?: string | null;
};

type ProductLite = {
  id: number;
  name: string;
  thumbnail?: string | null;
  image?: string | { url?: string }[] | null;
};

type OrderedItem = {
  id: number;
  name: string;
  image?: string | null;
};

export default function HomepageBuilderPage() {
  const { isAdmin, ready } = useAuth();
  const [sections, setSections] = useState<AdminHomeSection[]>([]);
  const [categories, setCategories] = useState<
    AdminHomeSection["categories"]
  >([]);
  const [brands, setBrands] = useState<AdminBrandOption[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("New section");
  const [newType, setNewType] = useState<"products" | "categories" | "brands">(
    "products"
  );
  const [newSource, setNewSource] = useState("manual");

  const selected = sections.find((section) => section.id === selectedId) ?? null;

  const load = async (keepSelection = true) => {
    setLoading(true);
    try {
      const [sectionRows, categoryRows, brandRows] = await Promise.all([
        getAdminHomeSections(),
        getAdminCategories(),
        getAdminBrands(),
      ]);
      setSections(sectionRows);
      setCategories(categoryRows);
      setBrands(brandRows);
      setError(null);

      if (!keepSelection || !sectionRows.some((row) => row.id === selectedId)) {
        setSelectedId(sectionRows[0]?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sections.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sections.findIndex((row) => row.id === active.id);
    const newIndex = sections.findIndex((row) => row.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const next = arrayMove(sections, oldIndex, newIndex);
    setSections(next);

    try {
      await reorderHomeSections(
        next.map((row, index) => ({ id: row.id, order: index + 1 }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reorder.");
      await load();
    }
  };

  const handleCreate = async () => {
    if (!isAdmin || !newTitle.trim()) return;
    setCreating(true);
    try {
      const created = await createHomeSection({
        title: newTitle.trim(),
        section_type: newType,
        source: newSource,
        layout: newType === "products" ? "rail" : "grid",
        limit: newType === "products" ? 10 : 12,
        order: sections.length + 1,
        is_active: false,
      });
      setNewTitle("New section");
      await load();
      setSelectedId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create section.");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (section: AdminHomeSection) => {
    if (!isAdmin) return;
    if (!confirm(`Delete "${section.title}"? This cannot be undone.`)) return;

    try {
      await deleteHomeSection(section.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete section.");
    }
  };

  const handleToggle = async (section: AdminHomeSection) => {
    if (!isAdmin) return;
    try {
      const updated = await updateHomeSection(section.id, {
        is_active: !section.is_active,
      });
      setSections((rows) =>
        rows.map((row) => (row.id === updated.id ? updated : row))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update section.");
    }
  };

  const handleSave = async (payload: HomeSectionPayload) => {
    if (!selected || !isAdmin) return;
    const updated = await updateHomeSection(selected.id, payload);
    setSections((rows) =>
      rows.map((row) => (row.id === updated.id ? updated : row))
    );
  };

  return (
    <div className="min-h-screen p-6 lg:p-8">
      <header className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
            Storefront
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
            Homepage sections
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Choose what appears on the homepage, where each section gets its
            products, and how many to show. Changes go live immediately.
          </p>
        </div>

        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-slate-700 transition hover:border-blue-600 hover:text-blue-700"
        >
          <Eye size={15} /> View homepage
        </Link>
      </header>

      {!ready || loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading sections…
        </div>
      ) : (
        <>
          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          {!isAdmin && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
              You have read-only access. Editing is disabled.
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-[330px_1fr]">
            {/* LEFT: list + create */}
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-700">
                  <Plus size={16} className="text-blue-600" /> Add section
                </h2>

                <div className="space-y-2.5">
                  <input
                    value={newTitle}
                    onChange={(event) => setNewTitle(event.target.value)}
                    placeholder="Section title"
                    className="input"
                    disabled={!isAdmin}
                  />
                  <select
                    value={newType}
                    onChange={(event) => {
                      const type = event.target.value as
                        | "products"
                        | "categories"
                        | "brands";
                      setNewType(type);
                      setNewSource(type === "products" ? "manual" : "all");
                    }}
                    className="input"
                    disabled={!isAdmin}
                  >
                    {SECTION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newSource}
                    onChange={(event) => setNewSource(event.target.value)}
                    className="input"
                    disabled={!isAdmin}
                  >
                    {sourcesFor(newType).map((source) => (
                      <option key={source} value={source}>
                        {SOURCE_LABELS[source]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleCreate}
                    disabled={!isAdmin || creating || !newTitle.trim()}
                    className="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-blue-800 disabled:opacity-50"
                  >
                    {creating ? "Creating…" : "Create section"}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-700">
                    <LayoutGrid size={16} className="text-blue-600" /> Sections
                  </h2>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Drag to reorder
                  </span>
                </div>

                <DndContext
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={sections.map((section) => section.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2">
                      {sections.map((section) => (
                        <SortableRow
                          key={section.id}
                          section={section}
                          selected={selectedId === section.id}
                          isAdmin={isAdmin}
                          onSelect={() => setSelectedId(section.id)}
                          onToggle={() => handleToggle(section)}
                          onDelete={() => handleDelete(section)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>

                {sections.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-400">
                    No sections yet. Add one above.
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT: editor */}
            <div>
              {selected ? (
                <SectionEditor
                  key={`${selected.id}-${selected.updated_at ?? ""}`}
                  section={selected}
                  categories={categories}
                  brands={brands}
                  isAdmin={isAdmin}
                  onSave={handleSave}
                />
              ) : (
                <div className="flex min-h-[480px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <LayoutGrid className="mb-4 text-slate-300" size={44} />
                  <h3 className="text-lg font-bold text-slate-900">
                    Select a section
                  </h3>
                  <p className="mt-2 max-w-sm text-sm text-slate-500">
                    Pick a section on the left to edit its heading, content
                    source and products.
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SortableRow({
  section,
  selected,
  isAdmin,
  onSelect,
  onToggle,
  onDelete,
}: {
  section: AdminHomeSection;
  selected: boolean;
  isAdmin: boolean;
  onSelect: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`cursor-pointer rounded-xl border px-3 py-2.5 transition ${
        selected
          ? "border-blue-300 bg-blue-50"
          : "border-slate-100 bg-white hover:border-slate-200"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="mt-0.5 cursor-grab text-slate-400 hover:text-slate-600"
          aria-label="Drag to reorder"
          onClick={(event) => event.stopPropagation()}
        >
          <GripVertical size={16} />
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-800">
            {section.title}
          </p>
          <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            {section.section_type} · {SOURCE_LABELS[section.source] ?? section.source}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onToggle();
            }}
            disabled={!isAdmin}
            title={section.is_active ? "Hide from homepage" : "Show on homepage"}
            className={`rounded-lg p-1.5 transition ${
              section.is_active
                ? "text-emerald-600 hover:bg-emerald-50"
                : "text-slate-400 hover:bg-slate-100"
            } disabled:opacity-40`}
          >
            {section.is_active ? <Eye size={15} /> : <EyeOff size={15} />}
          </button>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            disabled={!isAdmin}
            className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-50 disabled:opacity-40"
            title="Delete section"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionEditor({
  section,
  categories,
  brands,
  isAdmin,
  onSave,
}: {
  section: AdminHomeSection;
  categories: AdminHomeSection["categories"];
  brands: AdminBrandOption[];
  isAdmin: boolean;
  onSave: (payload: HomeSectionPayload) => Promise<void>;
}) {
  const [form, setForm] = useState({
    title: section.title,
    eyebrow: section.eyebrow,
    description: section.description,
    section_type: section.section_type,
    source: section.source,
    category: section.category ? String(section.category) : "",
    brand: section.brand ? String(section.brand) : "",
    limit: section.limit,
    sales_window_days: section.sales_window_days,
    min_discount_percent: section.min_discount_percent,
    sort_by: section.sort_by,
    layout: section.layout,
    cta_label: section.cta_label,
    cta_url: section.cta_url,
    order: section.order,
    is_active: section.is_active,
  });

  const [selectedProducts, setSelectedProducts] = useState<PickerProduct[]>(
    () => {
      const resolved = new Map(
        section.products.map((product) => [product.id, product])
      );
      const ids =
        section.manual_product_ids.length > 0
          ? section.manual_product_ids
          : section.products.map((product) => product.id);

      return ids.map((id) => {
        const product = resolved.get(id);
        return {
          id,
          name: product?.name ?? `Product #${id}`,
          image: product?.image ?? null,
        };
      });
    }
  );

  const [selectedCategories, setSelectedCategories] = useState<OrderedItem[]>(
    () => {
      const resolved = new Map(
        section.categories.map((category) => [category.id, category])
      );
      const ids =
        section.manual_category_ids.length > 0
          ? section.manual_category_ids
          : section.categories.map((category) => category.id);

      return ids.map((id) => {
        const category = resolved.get(id);
        return {
          id,
          name: category?.name ?? `Category #${id}`,
          image: category?.image ?? null,
        };
      });
    }
  );

  const [selectedBrands, setSelectedBrands] = useState<OrderedItem[]>(
    () => {
      const resolved = new Map(section.brands.map((brand) => [brand.id, brand]));
      const ids =
        section.manual_brand_ids.length > 0
          ? section.manual_brand_ids
          : section.brands.map((brand) => brand.id);

      return ids.map((id) => {
        const brand = resolved.get(id);
        return {
          id,
          name: brand?.name ?? `Brand #${id}`,
          image: brand?.image ?? null,
        };
      });
    }
  );

  const [productQuery, setProductQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PickerProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const availableSources = sourcesFor(form.section_type);
  const manualMode = form.source === "manual";

  useEffect(() => {
    if (form.section_type !== "products" || form.source !== "manual") {
      return;
    }

    let active = true;
    const run = async () => {
      setSearching(true);
      try {
        if (productQuery.trim().length >= 2) {
          const results = (await liveSearch(productQuery.trim())) as ProductLite[];
          if (active) {
            setSearchResults(
              (results ?? []).map((product) => ({
                id: product.id,
                name: product.name,
                image: null,
              }))
            );
          }
        } else {
          const data = await getAllProducts(1, { includeInactive: true });
          if (active) {
            setSearchResults(
              ((data.results ?? []) as ProductLite[]).map((product) => ({
                id: product.id,
                name: product.name,
                image: resolveImage(
                  product.thumbnail ??
                    (Array.isArray(product.image)
                      ? product.image[0]?.url
                      : product.image)
                ),
              }))
            );
          }
        }
      } catch {
        if (active) setSearchResults([]);
      } finally {
        if (active) setSearching(false);
      }
    };

    const timer = setTimeout(run, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [productQuery, form.section_type, form.source]);

  const move = <T,>(items: T[], index: number, direction: -1 | 1): T[] => {
    const next = [...items];
    const target = index + direction;
    if (target < 0 || target >= next.length) return items;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    setSaveError(null);

    try {
      await onSave({
        title: form.title,
        eyebrow: form.eyebrow,
        description: form.description,
        section_type: form.section_type,
        source: form.source,
        category: form.source === "category" ? Number(form.category) : null,
        brand: form.source === "brand" ? Number(form.brand) : null,
        limit: Number(form.limit),
        sales_window_days: Number(form.sales_window_days),
        min_discount_percent: Number(form.min_discount_percent),
        sort_by: form.sort_by,
        layout: form.layout as "rail" | "grid",
        cta_label: form.cta_label,
        cta_url: form.cta_url,
        order: Number(form.order),
        is_active: form.is_active,
        ...(form.section_type === "products" && form.source === "manual"
          ? { product_ids: selectedProducts.map((item) => item.id) }
          : {}),
        ...(form.section_type === "categories" && form.source === "manual"
          ? { category_ids: selectedCategories.map((item) => item.id) }
          : {}),
        ...(form.section_type === "brands" && form.source === "manual"
          ? { brand_ids: selectedBrands.map((item) => item.id) }
          : {}),
      });
      setMessage("Section saved.");
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save this section."
      );
    } finally {
      setSaving(false);
    }
  };

  const set = (field: keyof typeof form, value: string | number | boolean) =>
    setForm((current) => ({ ...current, [field]: value }));

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Editing section
          </p>
          <h2 className="mt-1 text-lg font-black text-slate-900">
            {form.title || "Untitled section"}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-600">
            <input
              type="checkbox"
              checked={form.is_active}
              disabled={!isAdmin}
              onChange={(event) => set("is_active", event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Live on homepage
          </label>

          <button
            type="button"
            onClick={save}
            disabled={!isAdmin || saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-blue-800 disabled:opacity-50"
          >
            <Save size={15} /> {saving ? "Saving…" : "Save section"}
          </button>
        </div>
      </div>

      {(message || saveError) && (
        <div
          className={`px-5 py-3 text-sm font-semibold ${
            saveError
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {saveError ?? message}
        </div>
      )}

      <div className="grid gap-6 p-5 lg:grid-cols-2">
        {/* Heading */}
        <Card title="Heading & call to action">
          <Field label="Title">
            <input
              value={form.title}
              onChange={(event) => set("title", event.target.value)}
              className="input"
              disabled={!isAdmin}
            />
          </Field>
          <Field label="Eyebrow (small label above the title)">
            <input
              value={form.eyebrow}
              onChange={(event) => set("eyebrow", event.target.value)}
              className="input"
              disabled={!isAdmin}
            />
          </Field>
          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(event) => set("description", event.target.value)}
              rows={3}
              className="input resize-none"
              disabled={!isAdmin}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Button label">
              <input
                value={form.cta_label}
                onChange={(event) => set("cta_label", event.target.value)}
                className="input"
                placeholder="View all"
                disabled={!isAdmin}
              />
            </Field>
            <Field label="Button link">
              <input
                value={form.cta_url}
                onChange={(event) => set("cta_url", event.target.value)}
                className="input"
                placeholder="/shop/all"
                disabled={!isAdmin}
              />
            </Field>
          </div>
        </Card>

        {/* Source */}
        <Card title="What this section shows">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Section type">
              <select
                value={form.section_type}
                onChange={(event) => {
                  const type = event.target.value;
                  set("section_type", type);
                  if (!sourcesFor(type).includes(form.source)) {
                    set("source", type === "products" ? "manual" : "all");
                  }
                  set(
                    "layout",
                    type === "products" ? form.layout : "grid"
                  );
                }}
                className="input"
                disabled={!isAdmin}
              >
                {SECTION_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Content source">
              <select
                value={form.source}
                onChange={(event) => set("source", event.target.value)}
                className="input"
                disabled={!isAdmin}
              >
                {availableSources.map((source) => (
                  <option key={source} value={source}>
                    {SOURCE_LABELS[source]}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {form.source === "category" && (
            <Field label="Category">
              <select
                value={form.category}
                onChange={(event) => set("category", event.target.value)}
                className="input"
                disabled={!isAdmin}
              >
                <option value="">Choose a category…</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {form.source === "brand" && (
            <Field label="Brand">
              <select
                value={form.brand}
                onChange={(event) => set("brand", event.target.value)}
                className="input"
                disabled={!isAdmin}
              >
                <option value="">Choose a brand…</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="How many items">
              <input
                type="number"
                min={1}
                max={48}
                value={form.limit}
                onChange={(event) => set("limit", Number(event.target.value))}
                className="input"
                disabled={!isAdmin}
              />
            </Field>

            <Field label="Layout">
              <select
                value={form.layout}
                onChange={(event) => set("layout", event.target.value)}
                className="input"
                disabled={!isAdmin}
              >
                <option value="rail">Horizontal rail</option>
                <option value="grid">Grid</option>
              </select>
            </Field>
          </div>

          {form.section_type === "products" &&
            ["category", "brand", "all"].includes(form.source) && (
              <Field label="Sort products by">
                <select
                  value={form.sort_by}
                  onChange={(event) => set("sort_by", event.target.value)}
                  className="input"
                  disabled={!isAdmin}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}

          {form.source === "bestsellers" && (
            <Field label="Sales window (days, 0 = all time)">
              <input
                type="number"
                min={0}
                value={form.sales_window_days}
                onChange={(event) =>
                  set("sales_window_days", Number(event.target.value))
                }
                className="input"
                disabled={!isAdmin}
              />
            </Field>
          )}

          {form.source === "deals" && (
            <Field label="Minimum discount %">
              <input
                type="number"
                min={0}
                max={99}
                value={form.min_discount_percent}
                onChange={(event) =>
                  set("min_discount_percent", Number(event.target.value))
                }
                className="input"
                disabled={!isAdmin}
              />
            </Field>
          )}

          <div className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">
            <p className="font-bold text-slate-700">How this is decided</p>
            <p className="mt-1">{sourceExplanation(form.source)}</p>
          </div>
        </Card>
      </div>

      {/* Manual pickers */}
      {form.section_type === "products" && form.source === "manual" && (
        <div className="border-t border-slate-100 p-5">
          <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
            Products in this section
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Exactly these products appear, in this order. Use the arrows to
            change the order.
          </p>

          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            <div>
              <div className="relative">
                {searching ? (
                  <Loader2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-blue-500" />
                ) : (
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                )}
                <input
                  value={productQuery}
                  onChange={(event) => setProductQuery(event.target.value)}
                  placeholder="Search products to add…"
                  className="input pl-9"
                  disabled={!isAdmin}
                />
              </div>

              <div className="mt-3 max-h-64 space-y-1 overflow-y-auto rounded-xl border border-slate-100 p-2">
                {searchResults.length === 0 ? (
                  <p className="p-3 text-center text-xs text-slate-400">
                    No products found.
                  </p>
                ) : (
                  searchResults.map((product) => {
                    const added = selectedProducts.some(
                      (item) => item.id === product.id
                    );
                    return (
                      <button
                        key={product.id}
                        type="button"
                        disabled={!isAdmin || added}
                        onClick={() =>
                          setSelectedProducts((items) => [
                            ...items,
                            {
                              id: product.id,
                              name: product.name,
                              image: product.image,
                            },
                          ])
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-blue-50 disabled:opacity-50"
                      >
                        <span className="truncate font-semibold text-slate-700">
                          {product.name}
                        </span>
                        <span className="shrink-0 text-blue-600">
                          {added ? "Added" : <Plus size={14} />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                Selected ({selectedProducts.length})
              </p>
              <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-slate-100 p-2">
                {selectedProducts.length === 0 ? (
                  <p className="p-3 text-center text-xs text-slate-400">
                    Search and add products from the left.
                  </p>
                ) : (
                  selectedProducts.map((product, index) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5"
                    >
                      <span className="w-5 text-center text-[10px] font-bold text-slate-400">
                        {index + 1}
                      </span>
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image}
                          alt=""
                          className="h-8 w-8 rounded bg-white object-contain"
                        />
                      ) : null}
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700">
                        {product.name}
                      </span>
                      <IconButton
                        label="Move up"
                        disabled={!isAdmin || index === 0}
                        onClick={() =>
                          setSelectedProducts((items) =>
                            move(items, index, -1)
                          )
                        }
                      >
                        <ArrowUp size={13} />
                      </IconButton>
                      <IconButton
                        label="Move down"
                        disabled={
                          !isAdmin || index === selectedProducts.length - 1
                        }
                        onClick={() =>
                          setSelectedProducts((items) =>
                            move(items, index, 1)
                          )
                        }
                      >
                        <ArrowDown size={13} />
                      </IconButton>
                      <IconButton
                        label="Remove"
                        disabled={!isAdmin}
                        danger
                        onClick={() =>
                          setSelectedProducts((items) =>
                            items.filter((item) => item.id !== product.id)
                          )
                        }
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {form.section_type === "categories" && manualMode && (
        <ManualCategoryPicker
          categories={categories}
          selected={selectedCategories}
          setSelected={setSelectedCategories}
          isAdmin={isAdmin}
        />
      )}

      {form.section_type === "brands" && manualMode && (
        <ManualBrandPicker
          brands={brands}
          selected={selectedBrands}
          setSelected={setSelectedBrands}
          isAdmin={isAdmin}
        />
      )}

      {/* Preview */}
      <div className="border-t border-slate-100 bg-slate-50/50 p-5">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Live preview · {section.resolved_count ?? 0} items currently resolved
        </p>

        {section.products.length > 0 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {section.products.slice(0, 8).map((product) => (
              <div
                key={product.id}
                className="w-24 shrink-0 rounded-lg border border-slate-200 bg-white p-2"
              >
                {product.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.image}
                    alt=""
                    className="h-16 w-full object-contain"
                  />
                ) : (
                  <div className="h-16" />
                )}
                <p className="mt-1 line-clamp-2 text-[10px] font-semibold text-slate-600">
                  {product.name}
                </p>
              </div>
            ))}
          </div>
        )}

        {section.categories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {section.categories.slice(0, 12).map((category) => (
              <span
                key={category.id}
                className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200"
              >
                {category.name}
              </span>
            ))}
          </div>
        )}

        {section.brands.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {section.brands.slice(0, 12).map((brand) => (
              <span
                key={brand.id}
                className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200"
              >
                {brand.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ManualCategoryPicker({
  categories,
  selected,
  setSelected,
  isAdmin,
}: {
  categories: AdminHomeSection["categories"];
  selected: { id: number; name: string; image?: string | null }[];
  setSelected: React.Dispatch<
    React.SetStateAction<{ id: number; name: string; image?: string | null }[]>
  >;
  isAdmin: boolean;
}) {
  const selectedIds = new Set(selected.map((item) => item.id));

  return (
    <div className="border-t border-slate-100 p-5">
      <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
        Categories in this section
      </h3>
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-100 p-2">
          {categories.map((category) => (
            <label
              key={category.id}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-blue-50"
            >
              <input
                type="checkbox"
                checked={selectedIds.has(category.id)}
                disabled={!isAdmin}
                onChange={(event) => {
                  if (event.target.checked) {
                    setSelected((items) => [
                      ...items,
                      { id: category.id, name: category.name },
                    ]);
                  } else {
                    setSelected((items) =>
                      items.filter((item) => item.id !== category.id)
                    );
                  }
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span className="flex-1 font-semibold text-slate-700">
                {category.name}
              </span>
              <span className="text-[10px] text-slate-400">
                {category.product_count}
              </span>
            </label>
          ))}
        </div>

        <OrderedList
          items={selected}
          isAdmin={isAdmin}
          setItems={setSelected}
          empty="Pick categories from the left."
        />
      </div>
    </div>
  );
}

function ManualBrandPicker({
  brands,
  selected,
  setSelected,
  isAdmin,
}: {
  brands: AdminBrandOption[];
  selected: { id: number; name: string; image?: string | null }[];
  setSelected: React.Dispatch<
    React.SetStateAction<{ id: number; name: string; image?: string | null }[]>
  >;
  isAdmin: boolean;
}) {
  const selectedIds = new Set(selected.map((item) => item.id));

  return (
    <div className="border-t border-slate-100 p-5">
      <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
        Brands in this section
      </h3>
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-100 p-2">
          {brands.map((brand) => (
            <label
              key={brand.id}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-blue-50"
            >
              <input
                type="checkbox"
                checked={selectedIds.has(brand.id)}
                disabled={!isAdmin}
                onChange={(event) => {
                  if (event.target.checked) {
                    setSelected((items) => [
                      ...items,
                      { id: brand.id, name: brand.name },
                    ]);
                  } else {
                    setSelected((items) =>
                      items.filter((item) => item.id !== brand.id)
                    );
                  }
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span className="flex-1 font-semibold text-slate-700">
                {brand.name}
              </span>
            </label>
          ))}
        </div>

        <OrderedList
          items={selected}
          isAdmin={isAdmin}
          setItems={setSelected}
          empty="Pick brands from the left."
        />
      </div>
    </div>
  );
}

function OrderedList({
  items,
  isAdmin,
  setItems,
  empty,
}: {
  items: { id: number; name: string }[];
  isAdmin: boolean;
  setItems: React.Dispatch<React.SetStateAction<{ id: number; name: string }[]>>;
  empty: string;
}) {
  const moveItem = (index: number, direction: -1 | 1) => {
    setItems((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  return (
    <div>
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
        Selected ({items.length})
      </p>
      <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-slate-100 p-2">
        {items.length === 0 ? (
          <p className="p-3 text-center text-xs text-slate-400">{empty}</p>
        ) : (
          items.map((item, index) => (
            <div
              key={item.id}
              className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5"
            >
              <span className="w-5 text-center text-[10px] font-bold text-slate-400">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700">
                {item.name}
              </span>
              <IconButton
                label="Move up"
                disabled={!isAdmin || index === 0}
                onClick={() => moveItem(index, -1)}
              >
                <ArrowUp size={13} />
              </IconButton>
              <IconButton
                label="Move down"
                disabled={!isAdmin || index === items.length - 1}
                onClick={() => moveItem(index, 1)}
              >
                <ArrowDown size={13} />
              </IconButton>
              <IconButton
                label="Remove"
                disabled={!isAdmin}
                danger
                onClick={() =>
                  setItems((current) =>
                    current.filter((entry) => entry.id !== item.id)
                  )
                }
              >
                <Trash2 size={13} />
              </IconButton>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function IconButton({
  children,
  label,
  onClick,
  disabled,
  danger = false,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md p-1 transition disabled:opacity-30 ${
        danger
          ? "text-red-500 hover:bg-red-50"
          : "text-slate-500 hover:bg-slate-200"
      }`}
    >
      {children}
    </button>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      {children}
    </label>
  );
}

function sourceExplanation(source: string) {
  switch (source) {
    case "manual":
      return "Only the items you pick below, in the order you arrange.";
    case "bestsellers":
      return "Ranked by units sold in the selected window. Empty slots fall back to the newest stock.";
    case "new_arrivals":
      return "Newest products first, using the product creation date.";
    case "deals":
      return "Products whose selling price is below MRP, ranked by discount, with an optional minimum discount.";
    case "category":
      return "Products from the chosen category, sorted by the secondary sort you choose.";
    case "brand":
      return "Products from the chosen brand, sorted by the secondary sort you choose.";
    case "all":
      return "All active products, sorted by the secondary sort you choose.";
    default:
      return "";
  }
}
