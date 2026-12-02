"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getCustomerMe,
  isCustomerLoggedIn,
  logoutCustomer,
  type Customer,
} from "@/lib/customerAuth";

export default function AccountPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isCustomerLoggedIn()) {
      router.replace("/account/login?next=/account");
      return;
    }

    getCustomerMe()
      .then((data) => {
        if (!data) {
          logoutCustomer();
          router.replace("/account/login?next=/account");
          return;
        }
        setCustomer(data);
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
        Loading your account…
      </div>
    );
  }

  if (!customer) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-center gap-5">
          {customer.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={customer.avatar_url}
              alt=""
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-yellow-400 text-xl font-black text-black">
              {(customer.full_name || customer.email || "Y")
                .charAt(0)
                .toUpperCase()}
            </div>
          )}

          <div className="min-w-0">
            <h1 className="truncate text-2xl font-black text-slate-900">
              {customer.full_name || "Yessare customer"}
            </h1>
            <p className="truncate text-sm text-slate-500">
              {customer.email}
            </p>
          </div>

          <button
            onClick={() => {
              logoutCustomer();
              router.replace("/");
              router.refresh();
            }}
            className="ml-auto rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:border-red-200 hover:text-red-600"
          >
            Sign out
          </button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <AccountCard
            title="Orders"
            description="Order history, tracking and invoices."
            href="/account/orders"
          />
          <AccountCard
            title="Addresses"
            description="Save delivery addresses for faster checkout."
            href="/account/addresses"
          />
          <AccountCard
            title="Wishlist"
            description="Tools you saved for later."
            href="/account/wishlist"
          />
          <AccountCard
            title="Support"
            description="Call +91 9633 968 574 for help with an existing purchase."
          />
        </div>

        <Link
          href="/shop"
          className="mt-8 inline-flex rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

function AccountCard({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-5">
      <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
      {href && (
        <Link
          href={href}
          className="mt-3 inline-block text-sm font-bold text-blue-600 hover:underline"
        >
          Manage →
        </Link>
      )}
    </div>
  );
}
