"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/app/components/cart/CartProvider";
import { isCustomerLoggedIn } from "@/lib/customerAuth";

type Product = {
  id: string | number;
  name: string;
};

type Props = {
  product: Product;
};

export default function ProductActions({ product }: Props) {
  const router = useRouter();
  const { addItem } = useCart();
  const [busy, setBusy] = useState<"cart" | "buy" | null>(null);

  const run = async (mode: "cart" | "buy") => {
    if (busy) return;

    if (!isCustomerLoggedIn()) {
      await addItem(product.id);
      return;
    }

    setBusy(mode);
    try {
      await addItem(product.id);
      if (mode === "buy") {
        router.push("/checkout");
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not add to cart.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 mt-4">
      <button
        onClick={() => run("buy")}
        disabled={Boolean(busy)}
        className="bg-black text-white px-5 py-2.5 rounded-xl font-bold hover:bg-gray-900 disabled:opacity-50"
      >
        {busy === "buy" ? "Adding…" : "Buy now"}
      </button>

      <button
        onClick={() => run("cart")}
        disabled={Boolean(busy)}
        className="bg-gray-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-gray-800 disabled:opacity-50"
      >
        {busy === "cart" ? "Adding…" : "Add to cart"}
      </button>

      <button
        type="button"
        className="text-xl px-2"
        title="Wishlist is coming in Phase 4"
      >
        ♡
      </button>
    </div>
  );
}
