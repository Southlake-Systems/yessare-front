"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/app/components/cart/CartProvider";
import WishlistButton from "@/app/components/wishlist/WishlistButton";
import { isCustomerLoggedIn } from "@/lib/customerAuth";
import { STORE, whatsappLink } from "@/lib/storeConfig";

type Props = {
  product: {
    id: string | number;
    name: string;
    stock?: number;
    inStock?: boolean;
  };
};

export default function ProductActions({ product }: Props) {
  const router = useRouter();
  const { addItem } = useCart();
  const [busy, setBusy] = useState<"cart" | "buy" | null>(null);
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const stock = Number(product.stock ?? 0);
  const inStock = product.inStock ?? stock > 0;
  const max = Math.max(1, stock);

  const changeQuantity = (delta: number) => {
    setQuantity((current) => Math.min(max, Math.max(1, current + delta)));
  };

  const run = async (mode: "cart" | "buy") => {
    if (busy || !inStock) return;

    setBusy(mode);
    try {
      await addItem(product.id, quantity);
      if (!isCustomerLoggedIn()) return;

      if (mode === "buy") {
        router.push("/checkout");
        return;
      }

      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not add to cart.");
    } finally {
      setBusy(null);
    }
  };

  if (!inStock) {
    return (
      <div className="mt-6 space-y-3">
        <button
          type="button"
          disabled
          className="w-full cursor-not-allowed rounded-xl bg-slate-200 px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-slate-500"
        >
          Out of stock
        </button>
        <a
          href={whatsappLink(
            `Hello Yessare, please let me know when "${product.name}" is back in stock.`
          )}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center rounded-xl border border-slate-300 px-6 py-3 text-sm font-bold text-slate-800 transition hover:border-blue-600 hover:text-blue-700"
        >
          Ask about restock
        </a>
        <p className="text-center text-[11px] text-slate-500">
          Call {STORE.phone} for alternatives in stock.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center gap-4">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Quantity
        </span>
        <div className="flex h-11 items-center rounded-xl border border-slate-300">
          <button
            type="button"
            onClick={() => changeQuantity(-1)}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
            className="flex h-full w-11 items-center justify-center text-slate-600 transition hover:text-blue-700 disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-10 text-center text-sm font-bold text-slate-900">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => changeQuantity(1)}
            disabled={quantity >= max}
            aria-label="Increase quantity"
            className="flex h-full w-11 items-center justify-center text-slate-600 transition hover:text-blue-700 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <WishlistButton productId={product.id} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => run("cart")}
          disabled={Boolean(busy)}
          className={`flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-white transition disabled:opacity-60 ${
            added ? "bg-emerald-600" : "bg-slate-900 hover:bg-slate-800"
          }`}
        >
          <ShoppingCart className="h-4 w-4" />
          {added
            ? "Added to cart"
            : busy === "cart"
              ? "Adding…"
              : "Add to cart"}
        </button>

        <button
          type="button"
          onClick={() => run("buy")}
          disabled={Boolean(busy)}
          className="rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {busy === "buy" ? "Please wait…" : "Buy now"}
        </button>
      </div>

      <p className="text-[11px] leading-5 text-slate-500">
        Secure checkout · Cash on delivery available · GST invoice included.
      </p>
    </div>
  );
}
