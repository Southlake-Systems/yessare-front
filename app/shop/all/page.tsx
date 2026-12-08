import Link from "next/link";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import ProductCard from "@/app/components/ProductCard";
import ShopFilters from "@/app/components/shop/ShopFilters";
import SortSelect from "@/app/components/shop/SortSelect";
import { getBrands } from "@/lib/api";
import {
  getCategories,
  getStorefrontProducts,
  type StoreCategory,
} from "@/lib/storefront";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function buildHref(
  params: SearchParams,
  overrides: Record<string, string | undefined>
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const raw = first(value);
    if (raw) query.set(key, raw);
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) query.delete(key);
    else query.set(key, value);
  }
  const string = query.toString();
  return string ? `/shop/all?${string}` : "/shop/all";
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const category = first(params.category);
  const brand = first(params.brand);
  const minPrice = first(params.min_price);
  const maxPrice = first(params.max_price);
  const inStock = first(params.in_stock) === "true";
  const deals = first(params.deals) === "true";
  const sort = first(params.sort) ?? "newest";
  const page = Math.max(1, Number(first(params.page) ?? 1) || 1);

  const [catalog, categories, brands] = await Promise.all([
    getStorefrontProducts({
      category,
      brand,
      minPrice,
      maxPrice,
      inStock,
      deals,
      sort,
      page,
      pageSize: 15,
    }),
    getCategories(),
    getBrands({ shopOnly: true }),
  ]);

  const brandList = (brands as { id: number; name: string; slug?: string }[]) ?? [];
  const activeCategory = categories.find(
    (item: StoreCategory) => item.slug === category || String(item.id) === category
  );
  const activeBrand = brandList.find(
    (item) => item.slug === brand || String(item.id) === brand
  );

  const title = deals
    ? "Deals & offers"
    : activeCategory
      ? activeCategory.name
      : activeBrand
        ? activeBrand.name
        : "All tools";

  const totalPages = Math.max(1, Math.ceil(catalog.count / catalog.pageSize));
  const start = catalog.count === 0 ? 0 : (page - 1) * catalog.pageSize + 1;
  const end = Math.min(page * catalog.pageSize, catalog.count);

  const activeFilters = [
    activeCategory && { label: activeCategory.name, href: buildHref(params, { category: undefined, page: undefined }) },
    activeBrand && { label: activeBrand.name, href: buildHref(params, { brand: undefined, page: undefined }) },
    deals && { label: "On sale", href: buildHref(params, { deals: undefined, page: undefined }) },
    inStock && { label: "In stock", href: buildHref(params, { in_stock: undefined, page: undefined }) },
    (minPrice || maxPrice) && {
      label: `₹${minPrice ?? "0"} – ₹${maxPrice ?? "any"}`,
      href: buildHref(params, { min_price: undefined, max_price: undefined, page: undefined }),
    },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav className="mb-4 flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Link href="/" className="hover:text-blue-700">
            Home
          </Link>
          <span>/</span>
          <span className="text-slate-900">{title}</span>
        </nav>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {catalog.count === 0
                ? "No products match these filters."
                : `Showing ${start}–${end} of ${catalog.count} products`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="hidden rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-600 hover:text-blue-700 sm:inline-flex"
            >
              Shop home
            </Link>
            <SortSelect value={sort} />
          </div>
        </div>

        {activeFilters.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Active:
            </span>
            {activeFilters.map((filter) => (
              <Link
                key={filter.label}
                href={filter.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:text-red-600"
              >
                {filter.label}
                <span aria-hidden="true">×</span>
              </Link>
            ))}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
          {/* Filters */}
          <aside className="hidden lg:block">
            <div className="sticky top-40">
              <ShopFilters
                categories={categories}
                brands={brandList}
                current={{
                  category,
                  brand,
                  minPrice,
                  maxPrice,
                  inStock,
                  deals,
                  sort,
                }}
              />
            </div>
          </aside>

          <details className="rounded-2xl border border-slate-200 bg-white p-4 lg:hidden">
            <summary className="cursor-pointer text-sm font-bold text-slate-900">
              Filters &amp; price range
            </summary>
            <div className="mt-4">
              <ShopFilters
                categories={categories}
                brands={brandList}
                current={{
                  category,
                  brand,
                  minPrice,
                  maxPrice,
                  inStock,
                  deals,
                  sort,
                }}
              />
            </div>
          </details>

          {/* Results */}
          <div>
            {catalog.results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
                <p className="text-lg font-bold text-slate-900">
                  No products found
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Try removing a filter or widening the price range.
                </p>
                <Link
                  href="/shop/all"
                  className="mt-5 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white hover:bg-blue-700"
                >
                  Clear filters
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {catalog.results.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <nav className="mt-8 flex flex-wrap items-center justify-center gap-2">
                {page > 1 && (
                  <Link
                    href={buildHref(params, { page: String(page - 1) })}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-700 hover:border-blue-600 hover:text-blue-700"
                  >
                    Previous
                  </Link>
                )}

                {Array.from({ length: totalPages }, (_, index) => index + 1)
                  .filter(
                    (number) =>
                      number === 1 ||
                      number === totalPages ||
                      Math.abs(number - page) <= 1
                  )
                  .map((number, index, list) => {
                    const previous = list[index - 1];
                    return (
                      <span key={number} className="flex items-center gap-2">
                        {previous && number - previous > 1 && (
                          <span className="text-slate-400">…</span>
                        )}
                        <Link
                          href={buildHref(params, { page: String(number) })}
                          className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-bold ${
                            number === page
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:border-blue-600 hover:text-blue-700"
                          }`}
                        >
                          {number}
                        </Link>
                      </span>
                    );
                  })}

                {page < totalPages && (
                  <Link
                    href={buildHref(params, { page: String(page + 1) })}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-700 hover:border-blue-600 hover:text-blue-700"
                  >
                    Next
                  </Link>
                )}
              </nav>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}