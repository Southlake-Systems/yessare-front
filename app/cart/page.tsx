"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import { useCart } from "@/app/components/cart/CartProvider";

function inr(value: string | number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function CartPage() {
  const { cart, loading, error, updateItem, removeItem } = useCart();
  const [busyId, setBusyId] = useState<number | null>(null);

  const change = async (itemId: number, quantity: number) => {
    if (quantity < 0) return;
    setBusyId(itemId);
    try {
      await updateItem(itemId, quantity);
    } catch {
      // The provider exposes the message below.
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (itemId: number) => {
    setBusyId(itemId);
    try {
      await removeItem(itemId);
    } catch {
      // The provider exposes the message below.
    } finally {
      setBusyId(null);
    }
  };

  const hasIssues = Boolean(cart?.issues?.length);

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">
          Your cart
        </h1>

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading && !cart ? (
          <p className="py-20 text-center text-sm text-slate-500">
            Loading cart…
          </p>
        ) : !cart || cart.items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-lg font-bold text-slate-800">
              Your cart is empty.
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Browse the catalog and add the tools you need.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="space-y-4">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <Link
                    href={`/product/${item.product.id}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-50"
                  >
                    {item.product.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.product.thumbnail}
                        alt={item.product.name}
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[10px] text-slate-400">
                        No image
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.product.id}`}
                      className="line-clamp-2 font-bold text-slate-900 hover:text-blue-600"
                    >
                      {item.product.name}
                    </Link>
                    {item.product.brand && (
                      <p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-400">
                        {item.product.brand.name}
                      </p>
                    )}
                    <p className="mt-2 text-sm font-bold text-slate-700">
                      {inr(item.unit_price)}
                    </p>
                    {item.issue && (
                      <p className="mt-1 text-xs font-semibold text-red-600">
                        {item.issue}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end justify-between">
                    <div className="flex items-center rounded-lg border border-slate-200">
                      <button
                        onClick={() => change(item.id, item.quantity - 1)}
                        disabled={busyId === item.id || item.quantity <= 1}
                        className="h-8 w-8 text-lg text-slate-600 disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-bold">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => change(item.id, item.quantity + 1)}
                        disabled={
                          busyId === item.id ||
                          item.quantity >= item.available_stock
                        }
                        className="h-8 w-8 text-lg text-slate-600 disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="font-black text-slate-900">
                        {inr(item.line_total)}
                      </p>
                      <button
                        onClick={() => remove(item.id)}
                        disabled={busyId === item.id}
                        className="mt-2 text-xs font-bold text-slate-400 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black text-slate-900">Summary</h2>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{inr(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>GST included</span>
                  <span>{inr(cart.tax_total)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-black text-slate-900">
                  <span>Total</span>
                  <span>{inr(cart.grand_total)}</span>
                </div>
              </div>

              {hasIssues && (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Resolve the stock issues above before checkout.
                </p>
              )}

              <Link
                href={hasIssues ? "#" : "/checkout"}
                aria-disabled={hasIssues}
                className={`mt-6 flex w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-bold text-white ${
                  hasIssues
                    ? "pointer-events-none bg-slate-300"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                Proceed to checkout
              </Link>

              <Link
                href="/shop"
                className="mt-3 block text-center text-sm font-bold text-slate-500 hover:text-blue-600"
              >
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
