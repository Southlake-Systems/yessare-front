import { searchProducts } from "@/lib/api";
import ProductCard from "@/app/components/ProductCard";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = (rawQuery || "").trim();

  const data = query ? await searchProducts(query) : { results: [] };
  const products = data.results || [];

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-12">
        <h1 className="text-2xl font-bold mb-8">
          {query ? `Search Results for "${query}"` : "Search products"}
        </h1>

        {products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((product: any) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">
              {query
                ? "No products found matching your search."
                : "Type a product name in the search bar to get started."}
            </p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
