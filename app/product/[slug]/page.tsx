import Link from "next/link";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import ProductGallery from "@/app/components/product/ProductGallery";
import ProductInfo from "@/app/components/product/ProductInfo";
import ProductActions from "@/app/components/product/ProductActions";
import ProductDetails from "@/app/components/product/ProductDetails";
import ProductFAQ from "@/app/components/product/ProductFAQ";
import ProductReviews from "@/app/components/product/ProductReviews";
import RelatedProducts from "@/app/components/product/RelatedProducts";
import StickyBuyBar from "@/app/components/product/StickyBuyBar";
import PincodeChecker from "@/app/components/shipping/PincodeChecker";
import { getProduct } from "@/lib/api";
import { getProductReviews } from "@/lib/reviews";
import { getRelatedProducts } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center px-4 text-center">
          <h1 className="text-2xl font-black text-slate-900">
            Product not found
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            The product may have been removed or the link is incorrect.
          </p>
          <Link
            href="/shop"
            className="mt-6 rounded-xl bg-slate-900 px-6 py-3 text-xs font-bold uppercase tracking-wide text-white hover:bg-blue-700"
          >
            Back to shop
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const [reviewSummary, related] = await Promise.all([
    getProductReviews(product.id).catch(() => null),
    getRelatedProducts(product.categories?.[0]?.id, product.id),
  ]);

  const price = Number(product.price?.selling_price ?? 0);
  const mrp = Number(product.price?.mrp ?? price);
  const discountPercent =
    mrp > price && price > 0
      ? Math.round(((mrp - price) / mrp) * 100)
      : null;
  const stock = Number(product.stock ?? 0);
  const inStock = product.is_in_stock ?? stock > 0;
  const description =
    product.description && product.description !== "None"
      ? product.description
      : "";
  const rating =
    reviewSummary?.average_rating ??
    (product.rating_average !== null && product.rating_average !== undefined
      ? Number(product.rating_average)
      : null);
  const reviewCount =
    reviewSummary?.review_count ?? Number(product.review_count ?? 0);
  const category = product.categories?.[0];

  return (
    <div className="min-h-screen bg-[#fafafa] antialiased">
      <Header />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12">
        <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
          <Link href="/" className="hover:text-blue-700">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-blue-700">
            Shop
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link
                href={`/shop/all?category=${category.id}`}
                className="hover:text-blue-700"
              >
                {category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="line-clamp-1 max-w-[220px] text-slate-900 sm:max-w-none">
            {product.name}
          </span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <ProductGallery product={product} />
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-40">
              <ProductInfo
                name={product.name}
                price={price}
                originalPrice={mrp}
                discountPercent={discountPercent}
                description={description}
                brand={product.brand}
                rating={rating}
                reviewCount={reviewCount}
                stock={stock}
                inStock={inStock}
                warranty={product.warranty}
                sku={product.sku}
                modelNumber={product.model_number}
                features={product.features ?? []}
                categories={product.categories ?? []}
                priceIncludesTax={product.price_includes_tax}
              />

              <ProductActions
                product={{
                  id: product.id,
                  name: product.name,
                  stock,
                  inStock,
                }}
              />

              <div className="mt-6 border-t border-slate-200 pt-5">
                <PincodeChecker subtotal={price} />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <ProductDetails
            description={description}
            specifications={product.specification ?? []}
            features={product.features ?? []}
            warranty={product.warranty}
          />
          <ProductFAQ
            warranty={product.warranty}
            inStock={inStock}
            priceIncludesTax={product.price_includes_tax}
          />
        </div>

        <div id="reviews">
          <ProductReviews productId={product.id} />
        </div>

        <RelatedProducts items={related} />
      </main>

      <StickyBuyBar
        product={{
          id: product.id,
          name: product.name,
          price,
          inStock,
        }}
      />

      <Footer />
    </div>
  );
}