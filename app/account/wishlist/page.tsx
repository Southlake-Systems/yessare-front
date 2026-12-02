"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProductCard from "@/app/components/ProductCard";
import {
  getWishlist,
  removeWishlistItem,
  type WishlistItem,
} from "@/lib/wishlist";

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getWishlist()
      .then(setItems)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load wishlist.")
      )
      .finally(() => setLoading(false));
  }, []);

  const remove = async (id: number) => {
    try {
      await removeWishlistItem(id);
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove item.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Wishlist
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Saved tools for your next project.
          </p>
        </div>
        <Link
          href="/shop"
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
        >
          Continue shopping
        </Link>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm text-slate-500">
          Loading wishlist…
        </p>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-bold text-slate-800">Your wishlist is empty.</p>
          <p className="mt-2 text-sm text-slate-500">
            Tap the heart on a product to save it here.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div key={item.id} className="space-y-2">
              <ProductCard product={item.product} />
              <button
                onClick={() => remove(item.id)}
                className="w-full rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-500 hover:border-red-200 hover:text-red-600"
              >
                Remove from wishlist
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
