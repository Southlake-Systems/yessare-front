"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/app/components/cart/CartProvider";
import { isCustomerLoggedIn } from "@/lib/customerAuth";

type Props = {
  product: {
    id: number | string;
    name: string;
    price: number;
    inStock: boolean;
  };
};

export default function StickyBuyBar({ product }: Props) {
  const router = useRouter();
  const { addItem } = useCart();
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (busy || !product.inStock) return;
    setBusy(true);
    try {
      await addItem(product.id, 1);
      if (isCustomerLoggedIn()) router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not add to cart.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] backdrop-blur lg:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-500">
            {product.name}
          </p>
          <p className="text-lg font-black text-slate-900">
            ₹{product.price.toLocaleString("en-IN")}
          </p>
        </div>

        <button
          type="button"
          onClick={add}
          disabled={busy || !product.inStock}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white disabled:bg-slate-300"
        >
          <ShoppingCart className="h-4 w-4" />
          {!product.inStock ? "Sold out" : busy ? "Adding…" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}
