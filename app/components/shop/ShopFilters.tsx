import Link from "next/link";
import type { StoreCategory } from "@/lib/storefront";

type Brand = {
  id: number;
  name: string;
  slug?: string;
};

type Props = {
  categories: StoreCategory[];
  brands: Brand[];
  basePath?: string;
  current: {
    category?: string;
    brand?: string;
    minPrice?: string;
    maxPrice?: string;
    inStock?: boolean;
    deals?: boolean;
    sort?: string;
  };
};

export default function ShopFilters({
  categories,
  brands,
  basePath = "/shop/all",
  current,
}: Props) {
  return (
    <form
      action={basePath}
      method="get"
      className="rounded-2xl border border-slate-200 bg-white p-5"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
          Filters
        </h2>
        <Link
          href={basePath}
          className="text-[11px] font-bold uppercase tracking-wide text-blue-700 hover:underline"
        >
          Clear all
        </Link>
      </div>

      {current.sort && <input type="hidden" name="sort" value={current.sort} />}

      <div className="mt-5 space-y-5">
        <Field label="Category">
          <select name="category" defaultValue={current.category ?? ""} className="input">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name} ({category.product_count})
              </option>
            ))}
          </select>
        </Field>

        <Field label="Brand">
          <select name="brand" defaultValue={current.brand ?? ""} className="input">
            <option value="">All brands</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.slug ?? brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Price range">
          <div className="flex items-center gap-2">
            <input
              type="number"
              name="min_price"
              min={0}
              placeholder="Min"
              defaultValue={current.minPrice ?? ""}
              className="input"
            />
            <span className="text-slate-400">–</span>
            <input
              type="number"
              name="max_price"
              min={0}
              placeholder="Max"
              defaultValue={current.maxPrice ?? ""}
              className="input"
            />
          </div>
        </Field>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5">
          <input
            type="checkbox"
            name="in_stock"
            value="true"
            defaultChecked={current.inStock}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm font-semibold text-slate-700">
            In stock only
          </span>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5">
          <input
            type="checkbox"
            name="deals"
            value="true"
            defaultChecked={current.deals}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm font-semibold text-slate-700">
            On sale only
          </span>
        </label>

        <button
          type="submit"
          className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-blue-700"
        >
          Apply filters
        </button>
      </div>
    </form>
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
    <div>
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      {children}
    </div>
  );
}
