import ProductCard from "../ProductCard";
import SectionHeader from "../ui/SectionHeader";
import type { StoreProduct } from "@/lib/storefront";

export default function RelatedProducts({ items }: { items: StoreProduct[] }) {
  if (!items.length) return null;

  return (
    <section className="mt-12 border-t border-slate-100 pt-10">
      <SectionHeader
        eyebrow="Complete the kit"
        title="You may also like"
        description="Hand-picked recommendations, with automatic matches when none are set."
        href="/shop/all"
        linkLabel="Browse all"
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
