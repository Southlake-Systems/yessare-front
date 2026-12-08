import Link from "next/link";
import { Wrench } from "lucide-react";
import ProductCard from "@/app/components/ProductCard";
import ProductRail from "@/app/components/ui/ProductRail";
import SectionHeader from "@/app/components/ui/SectionHeader";
import type { HomeSectionData } from "@/lib/api";

export default function HomeSectionBlock({
  section,
}: {
  section: HomeSectionData;
}) {
  if (section.section_type === "categories") {
    if (!section.categories.length) return null;

    return (
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow={section.eyebrow}
          title={section.title}
          description={section.description}
          href={section.cta_url || undefined}
          linkLabel={section.cta_label || "View all"}
        />

        <div
          className={`grid gap-4 ${
            section.layout === "grid"
              ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
              : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
          }`}
        >
          {section.categories.map((category) => (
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
    );
  }

  if (section.section_type === "brands") {
    if (!section.brands.length) return null;

    return (
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow={section.eyebrow}
          title={section.title}
          description={section.description}
          href={section.cta_url || undefined}
          linkLabel={section.cta_label || "View all"}
        />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {section.brands.map((brand) => (
            <Link
              key={brand.id}
              href={`/brands/${brand.id}/product`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
            >
              <div className="flex aspect-[3/2] items-center justify-center">
                {brand.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={brand.image}
                    alt={brand.name}
                    className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-xl font-black uppercase tracking-widest text-slate-300">
                    {brand.name.slice(0, 2)}
                  </span>
                )}
              </div>
              <p className="mt-3 truncate text-center text-xs font-bold text-slate-700 group-hover:text-blue-700">
                {brand.name}
              </p>
            </Link>
          ))}
        </div>
      </section>
    );
  }

  if (!section.products.length) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionHeader
        eyebrow={section.eyebrow}
        title={section.title}
        description={section.description}
        href={section.cta_url || undefined}
        linkLabel={section.cta_label || "View all"}
      />

      {section.layout === "grid" ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {section.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <ProductRail products={section.products} />
      )}
    </section>
  );
}
