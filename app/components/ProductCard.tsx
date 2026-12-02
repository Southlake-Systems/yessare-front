"use client";

import { useState } from "react";
import Link from "next/link";
import { IconShoppingCartPlus } from "@tabler/icons-react";
import { BASE_URL } from "@/lib/api";
import { useCart } from "@/app/components/cart/CartProvider";

type ProductImage = {
  id?: number;
  url?: string;
  original?: string;
};

type PriceObject = {
  mrp?: number | string | null;
  selling_price?: number | string | null;
};

export type ProductCardProduct = {
  id: string | number;
  name: string;
  price?: number | string | PriceObject | null;
  originalPrice?: number | string | null;
  image?: string | ProductImage[] | null;
  thumbnail?: string | null;
  brand?: string | { name?: string } | null;
};

function resolveImage(product: ProductCardProduct): string | null {
  if (product.thumbnail) {
    return product.thumbnail.startsWith("http")
      ? product.thumbnail
      : `${BASE_URL}${product.thumbnail}`;
  }

  const image = product.image;
  const candidate = Array.isArray(image)
    ? image[0]?.url ?? image[0]?.original ?? null
    : image;

  if (!candidate) return null;

  return candidate.startsWith("http") ? candidate : `${BASE_URL}${candidate}`;
}

export default function ProductCard({
  product,
}: {
  product: ProductCardProduct;
}) {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (adding) return;

    setAdding(true);
    try {
      await addItem(product.id);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not add to cart.");
    } finally {
      setAdding(false);
    }
  };

  const priceObject =
    typeof product.price === "object" && product.price !== null
      ? product.price
      : null;

  const price = Number(
    priceObject ? priceObject.selling_price ?? 0 : product.price ?? 0
  );
  const originalPrice = Number(
    product.originalPrice ??
      (priceObject ? priceObject.mrp ?? 0 : 0)
  );
  const imageUrl = resolveImage(product);

  const discount =
    originalPrice > 0 && price > 0 && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : null;

  return (
    <Link
      href={`/product/${product.id}`}
      className="group relative bg-white border border-gray-100 rounded-2xl p-4 transition-all duration-500 hover:shadow-[0_20px_50px_rgba(0,0,0,0.1)] hover:-translate-y-2 flex flex-col h-full"
    >
      {discount !== null && discount > 0 && (
        <div className="absolute top-3 left-3 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded">
          {discount}% OFF
        </div>
      )}

      {/* Image */}
      <div className="relative w-full aspect-square bg-[#f9fafb] rounded-xl flex items-center justify-center overflow-hidden">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-contain p-6 transition-transform duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="text-gray-300 italic text-sm">No Image</div>
        )}
      </div>

      {/* Info */}
      <div className="mt-4 space-y-1 flex-grow">
        <h3 className="text-sm font-bold text-gray-800 line-clamp-2 h-10 group-hover:text-yellow-600 transition-colors">
          {product.name}
        </h3>

        <div className="flex items-baseline gap-2 pt-1">
          {price > 0 ? (
            <span className="text-lg md:text-xl font-black text-gray-900">
              ₹{price.toLocaleString("en-IN")}
            </span>
          ) : (
            <span className="text-xs text-gray-400">Price on request</span>
          )}

          {originalPrice > price && (
            <span className="text-xs text-gray-400 line-through">
              ₹{originalPrice.toLocaleString("en-IN")}
            </span>
          )}
        </div>
      </div>

      {/* Button */}
      <button
        onClick={handleAddToCart}
        disabled={adding}
        className="mt-4 w-full flex items-center justify-center gap-2 bg-gray-900 text-white text-xs font-bold py-3 rounded-xl
                     md:opacity-0 md:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0
                     hover:bg-yellow-500 hover:text-black transition-all duration-300 shadow-md disabled:opacity-60"
      >
        <IconShoppingCartPlus size={16} />
        {adding ? "ADDING…" : "ADD TO CART"}
      </button>
    </Link>
  );
}
