import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import BrandCard from "@/app/components/brand/BrandCard";
import { getBrands } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function BrandsPage() {
  const brands = await getBrands({ shopOnly: true });

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">
          Shop by brand
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Genuine tools from the brands professionals trust. Select a brand to
          see everything we stock.
        </p>

        {brands.length === 0 ? (
          <p className="mt-10 text-sm text-slate-500">
            Brand catalogue is loading. Please check back shortly.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {brands.map((brand: any) => (
              <BrandCard key={brand.id} brand={brand} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}