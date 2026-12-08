import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Headphones,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import ProductRail from "@/app/components/ui/ProductRail";
import SectionHeader from "@/app/components/ui/SectionHeader";
import TrustStrip from "@/app/components/ui/TrustStrip";
import RatingStars from "@/app/components/ui/RatingStars";
import PriceBlock from "@/app/components/ui/PriceBlock";
import BrandSection from "@/app/components/brand/BrandSection";
import { getBrands } from "@/lib/api";
import {
  getCategories,
  getStorefrontProducts,
} from "@/lib/storefront";
import { STORE, whatsappLink } from "@/lib/storeConfig";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const CATALOG_KEYS = [
  "category",
  "brand",
  "deals",
  "sort",
  "page",
  "min_price",
  "max_price",
  "in_stock",
];

export default async function ShopLandingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  // Older links pointed filtered catalogue URLs at /shop. Keep them working.
  if (CATALOG_KEYS.some((key) => first(params[key]))) {
    const query = new URLSearchParams();
    for (const key of CATALOG_KEYS) {
      const value = first(params[key]);
      if (value) query.set(key, value);
    }
    redirect(`/shop/all?${query.toString()}`);
  }

  const [categories, bestsellers, newArrivals, deals, brands] =
    await Promise.all([
      getCategories(),
      getStorefrontProducts({ sort: "bestsellers", pageSize: 10 }),
      getStorefrontProducts({ sort: "newest", pageSize: 10 }),
      getStorefrontProducts({ deals: true, pageSize: 10 }),
      getBrands({ shopOnly: true }),
    ]);

  const activeCategories = categories.filter(
    (category) => category.product_count > 0
  );
  const topCategories = activeCategories.slice(0, 10);
  const featured = bestsellers.results[0] ?? newArrivals.results[0] ?? null;

  return (
    <div className="min-h-screen bg-white">
      <Header />

      {/* HERO */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-yellow-400/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_360px] lg:px-8 lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-yellow-400">
              The full Yessare catalogue
            </p>

            <h1 className="mt-5 text-4xl font-black leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
              Tools for the job.
              <br />
              <span className="text-yellow-400">All in one place.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
              Browse power tools, hand tools, industrial machinery and everyday
              essentials from 300+ trusted brands — with cash on delivery,
              genuine warranty support and expert advice.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/shop/all"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-yellow-400 px-6 text-sm font-bold text-slate-950 transition hover:bg-yellow-300"
              >
                Browse all products
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop/all?deals=true"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-white/25 px-6 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Today&apos;s deals
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-yellow-400" />
                {activeCategories.length} categories
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-yellow-400" />
                300+ brands
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-yellow-400" />
                COD available
              </span>
            </div>

            {topCategories.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {topCategories.slice(0, 6).map((category) => (
                  <Link
                    key={category.id}
                    href={`/shop/all?category=${encodeURIComponent(category.slug)}`}
                    className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-yellow-400 hover:text-yellow-400"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Featured product */}
          {featured && (
            <div className="rounded-3xl bg-white p-4 text-slate-900 shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <span className="rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                  Bestseller
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Featured tool
                </span>
              </div>

              <Link
                href={`/product/${featured.id}`}
                className="group block overflow-hidden rounded-2xl bg-slate-50"
              >
                <div className="flex aspect-square items-center justify-center">
                  {featured.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={featured.image}
                      alt={featured.name}
                      className="h-full w-full object-contain p-5 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <Wrench className="h-12 w-12 text-slate-300" />
                  )}
                </div>
              </Link>

              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  {featured.brandName}
                </p>
                <Link
                  href={`/product/${featured.id}`}
                  className="mt-1 line-clamp-2 text-sm font-bold leading-5 text-slate-900 hover:text-blue-700"
                >
                  {featured.name}
                </Link>

                <div className="mt-2">
                  <RatingStars
                    rating={featured.ratingAverage}
                    count={featured.reviewCount}
                    size={12}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <PriceBlock
                    price={featured.sellingPrice}
                    mrp={featured.mrp}
                    discountPercent={featured.discountPercent}
                    size="sm"
                  />
                  <Link
                    href={`/product/${featured.id}`}
                    className="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-white transition hover:bg-blue-700"
                  >
                    View
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <TrustStrip />

      {/* CATEGORIES */}
      {topCategories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Browse the catalogue"
            title="Shop by category"
            description="Pick the department and we will show you everything we stock for the job."
            href="/shop/all"
            linkLabel="All products"
          />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {topCategories.map((category) => (
              <Link
                key={category.id}
                href={`/shop/all?category=${encodeURIComponent(category.slug)}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
              >
                <div className="relative aspect-[4/3] bg-slate-50">
                  {category.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={category.image}
                      alt={category.name}
                      className="h-full w-full object-contain p-5 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <Wrench className="h-9 w-9" />
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 px-4 py-3">
                  <h3 className="line-clamp-1 text-sm font-bold text-slate-900 transition group-hover:text-blue-700">
                    {category.name}
                  </h3>
                  <p className="mt-1 text-[11px] font-semibold text-slate-500">
                    {category.min_price
                      ? `From ₹${Math.round(category.min_price).toLocaleString("en-IN")}`
                      : `${category.product_count} products`}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* BESTSELLERS */}
      {bestsellers.results.length > 0 && (
        <section className="bg-slate-50 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              eyebrow="Flying off the shelves"
              title="Bestsellers right now"
              description="The products our customers buy again and again."
              href="/shop/all?sort=bestsellers"
              linkLabel="View bestsellers"
            />
            <ProductRail products={bestsellers.results} />
          </div>
        </section>
      )}

      {/* DEALS */}
      {deals.results.length > 0 && (
        <section className="bg-gradient-to-b from-amber-50 to-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              eyebrow="Limited-time pricing"
              title="Deals of the week"
              description="Genuine products at reduced prices while stock lasts."
              href="/shop/all?deals=true"
              linkLabel="All deals"
            />
            <ProductRail products={deals.results} />
          </div>
        </section>
      )}

      {/* NEW ARRIVALS */}
      {newArrivals.results.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Fresh stock"
            title="New arrivals"
            description="The latest machines, kits and accessories added to the catalogue."
            href="/shop/all?sort=newest"
            linkLabel="See what's new"
          />
          <ProductRail products={newArrivals.results} />
        </section>
      )}

      {/* BRANDS */}
      {brands.length > 0 && (
        <div className="border-y border-slate-100 bg-white">
          <BrandSection brands={brands} />
        </div>
      )}

      {/* BENEFITS */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Buying from Yessare"
            title="Why professionals shop with us"
            description="A local store with the range of a marketplace and the support of a service centre."
          />

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: <ShieldCheck className="h-6 w-6" />,
                title: "Genuine stock",
                text: "Products sourced through authorised brand channels.",
              },
              {
                icon: <Headphones className="h-6 w-6" />,
                title: "Expert advice",
                text: "Tell us the job and we will shortlist the right machine.",
              },
              {
                icon: <Truck className="h-6 w-6" />,
                title: "COD & delivery",
                text: "Local delivery in Kollam and courier across India.",
              },
              {
                icon: <Wrench className="h-6 w-6" />,
                title: "After-sales support",
                text: "Genuine spares and help with warranty claims.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  {item.icon}
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-500">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-700 py-16 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-yellow-300">
              Ready to compare?
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              Browse every tool in one catalogue.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
              Filter by category, brand, price and availability. Or call us and
              we will find the right model for your work.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Link
              href="/shop/all"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-white px-6 text-sm font-bold text-blue-700 transition hover:bg-yellow-400 hover:text-slate-950"
            >
              Open full catalogue
            </Link>
            <a
              href={whatsappLink("Hello Yessare, I need help choosing a tool.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-white/40 px-6 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Ask on WhatsApp
            </a>
          </div>
        </div>

        <p className="mx-auto mt-6 max-w-7xl px-4 text-xs text-blue-200 sm:px-6 lg:px-8">
          Store helpline: {STORE.phone} · {STORE.hours}
        </p>
      </section>

      <Footer />
    </div>
  );
}
