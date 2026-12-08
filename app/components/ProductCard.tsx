"use client";

import { useState } from "react";
import Link from "next/link";
import { IconShoppingCartPlus } from "@tabler/icons-react";
import { BASE_URL } from "@/lib/api";
import { useCart } from "@/app/components/cart/CartProvider";
import RatingStars from "./ui/RatingStars";
import PriceBlock from "./ui/PriceBlock";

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
  // Storefront fields
  sellingPrice?: number;
  mrp?: number;
  discountPercent?: number | null;
  brandName?: string;
  ratingAverage?: number | null;
  reviewCount?: number;
  inStock?: boolean;
  stock?: number;
  is_in_stock?: boolean;
  rating_average?: number | string | null;
  review_count?: number | string | null;
};

function resolveImage(product: ProductCardProduct): string | null {
  const candidate =
    product.thumbnail ??
    (Array.isArray(product.image)
      ? product.image[0]?.url ?? product.image[0]?.original ?? null
      : product.image);

  if (!candidate) return null;
  return candidate.startsWith("http") ? candidate : `${BASE_URL}${candidate}`;
}

function readPrice(product: ProductCardProduct) {
  let price = Number(product.sellingPrice ?? 0);
  let mrp = Number(product.mrp ?? 0);

  if (!price) {
    if (typeof product.price === "number" || typeof product.price === "string") {
      price = Number(product.price);
    } else if (product.price && typeof product.price === "object") {
      price = Number(product.price.selling_price ?? 0);
    }
  }

  if (!mrp) {
    if (product.originalPrice !== undefined && product.originalPrice !== null) {
      mrp = Number(product.originalPrice);
    } else if (product.price && typeof product.price === "object") {
      mrp = Number(product.price.mrp ?? 0);
    }
  }

  if (!mrp) mrp = price;
  return { price, mrp };
}

export default function ProductCard({
  product,
}: {
  product: ProductCardProduct;
}) {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (adding || !inStock) return;

    setAdding(true);
    try {
      await addItem(product.id);
      setAdded(true);
      setTimeout(() => setAdded(false), 1600);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not add to cart.");
    } finally {
      setAdding(false);
    }
  };

  const { price, mrp } = readPrice(product);
  const hasPrice = price > 0;
  const imageUrl = resolveImage(product);
  const inStock =
    product.inStock ??
    product.is_in_stock ??
    (product.stock === undefined ? true : product.stock > 0);
  const stock = Number(product.stock ?? 0);
  const rating = Number(
    product.ratingAverage ?? product.rating_average ?? 0
  );
  const reviewCount = Number(
    product.reviewCount ?? product.review_count ?? 0
  );
  const brand =
    product.brandName ??
    (typeof product.brand === "string" ? product.brand : product.brand?.name) ??
    "";
  const discount =
    product.discountPercent ??
    (mrp > price && price > 0
      ? Math.round(((mrp - price) / mrp) * 100)
      : null);

  return (
    <Link
      href={`/product/${product.id}`}
      className="group relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-3 transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_18px_45px_-20px_rgba(15,23,42,0.35)]"
    >
      {/* Badges */}
      <div className="absolute left-4 top-4 z-10 flex flex-col items-start gap-1.5">
        {discount !== null && discount > 0 && (
          <span className="rounded-md bg-red-600 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
            {discount}% off
          </span>
        )}
        {!inStock && (
          <span className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
            Sold out
          </span>
        )}
      </div>

      {/* Image */}
      <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-slate-50">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain p-4 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <span className="text-xs italic text-slate-400">No image</span>
        )}
      </div>

      {/* Info */}
      <div className="mt-3 flex flex-grow flex-col">
        {brand && (
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            {brand}
          </p>
        )}

        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-slate-800 transition-colors group-hover:text-blue-700">
          {product.name}
        </h3>

        <div className="mt-2">
          <RatingStars rating={rating} count={reviewCount} size={12} />
        </div>

        <div className="mt-2 flex-grow">
          {hasPrice ? (
            <PriceBlock
              price={price}
              mrp={mrp}
              discountPercent={discount}
              size="sm"
            />
          ) : (
            <span className="text-xs font-bold text-slate-500">
              Price on request
            </span>
          )}
        </div>

        {inStock && stock > 0 && stock <= 5 && (
          <p className="mt-1 text-[11px] font-semibold text-amber-600">
            Only {stock} left
          </p>
        )}
      </div>

      {/* Add to cart */}
      <button
        onClick={handleAddToCart}
        disabled={adding || !inStock || !hasPrice}
        className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold uppercase tracking-wide transition-all duration-300 ${
          !inStock || !hasPrice
            ? "cursor-not-allowed bg-slate-100 text-slate-400"
            : added
              ? "bg-emerald-600 text-white"
              : "bg-slate-900 text-white hover:bg-blue-700"
        }`}
        type="button"
      >
        <IconShoppingCartPlus size={15} />
        {!hasPrice
          ? "Price on request"
          : !inStock
            ? "Out of stock"
            : adding
              ? "Adding…"
              : added
                ? "Added"
                : "Add to cart"}
      </button>
    </Link>
  );
}
