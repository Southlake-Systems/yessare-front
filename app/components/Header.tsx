"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Menu,
  Phone,
  Search,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import { useCart } from "@/app/components/cart/CartProvider";
import { getCategories, type StoreCategory } from "@/lib/storefront";
import { STORE } from "@/lib/storeConfig";
import AnnouncementBar from "./ui/AnnouncementBar";

type NavLink = { href: string; label: string; highlight?: boolean };

const NAV_LINKS: NavLink[] = [
  { href: "/christmas", label: "Christmas Sale", highlight: true },
  { href: "/shop", label: "Shop" },
  { href: "/shop/all?sort=bestsellers", label: "Bestsellers" },
  { href: "/shop/all?deals=true", label: "Deals" },
  { href: "/brands", label: "Brands" },
  { href: "/#about", label: "About" },
  { href: "/#contact", label: "Contact" },
];

export default function Header() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { itemCount } = useCart();

  useEffect(() => {
    let active = true;
    getCategories().then((items) => {
      if (active) setCategories(items);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    router.push(value ? `/search?q=${encodeURIComponent(value)}` : "/shop/all");
    setMobileOpen(false);
  };

  return (
    <>
      <AnnouncementBar />

      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
        <div className="mx-auto flex h-[72px] max-w-[1600px] items-center gap-4 px-4 sm:px-6 lg:px-10">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="relative h-11 w-11 overflow-hidden rounded-full border border-slate-100">
              <Image src="/logo.jpeg" alt="Yessare" fill className="object-cover" />
            </span>
            <span className="leading-none">
              <span className="block text-base font-black tracking-tight text-slate-900 sm:text-lg">
                Yessare
              </span>
              <span className="mt-1 hidden text-[8px] font-bold uppercase tracking-[0.2em] text-slate-500 sm:block">
                Tools Supermarket
              </span>
            </span>
          </Link>

          {/* Categories dropdown */}
          <div className="relative hidden lg:block" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setCategoriesOpen((open) => !open)}
              className="flex h-10 items-center gap-3 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-700"
              aria-expanded={categoriesOpen}
            >
              All Categories
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  categoriesOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {categoriesOpen && (
              <div className="absolute left-0 top-12 z-50 w-[560px] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
                <div className="grid max-h-[420px] grid-cols-2 gap-1 overflow-y-auto">
                  {categories.length === 0 ? (
                    <p className="col-span-2 px-3 py-4 text-sm text-slate-500">
                      Categories are loading…
                    </p>
                  ) : (
                    categories.map((category) => (
                      <Link
                        key={category.id}
                        href={`/shop/all?category=${encodeURIComponent(category.slug)}`}
                        onClick={() => setCategoriesOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <span className="truncate">{category.name}</span>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                          {category.product_count}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
                <Link
                  href="/shop/all"
                  onClick={() => setCategoriesOpen(false)}
                  className="mt-2 flex items-center justify-center rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-blue-700"
                >
                  Browse full catalogue
                </Link>
              </div>
            )}
          </div>

          {/* Search */}
          <form
            onSubmit={submitSearch}
            className="relative hidden h-10 min-w-0 flex-1 sm:flex"
          >
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tools, brands and more…"
              className="h-full w-full rounded-l-lg border border-slate-200 bg-slate-50 px-4 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-0 top-0 flex h-10 w-11 items-center justify-center rounded-r-lg bg-blue-600 text-white transition hover:bg-blue-700"
            >
              <Search className="h-4.5 w-4.5" />
            </button>
          </form>

          {/* Phone */}
          <div className="hidden shrink-0 items-center gap-2.5 xl:flex">
            <Phone className="h-5 w-5 text-slate-700" />
            <div className="leading-tight">
              <a
                href={`tel:${STORE.phoneHref}`}
                className="text-sm font-bold text-slate-900 hover:text-blue-700"
              >
                {STORE.phone}
              </a>
              <p className="mt-0.5 text-[10px] text-slate-500">{STORE.hours}</p>
            </div>
          </div>

          <div className="hidden h-8 w-px bg-slate-200 xl:block" />

          {/* Account */}
          <Link
            href="/account"
            className="hidden shrink-0 items-center gap-2 text-slate-700 transition hover:text-blue-700 sm:flex"
            aria-label="Account"
          >
            <UserRound className="h-5 w-5" />
            <span className="hidden text-sm font-semibold lg:block">Account</span>
          </Link>

          {/* Cart */}
          <Link
            href="/cart"
            className="relative ml-auto flex shrink-0 items-center gap-2 text-slate-700 transition hover:text-blue-700 sm:ml-0"
            aria-label="Cart"
          >
            <span className="relative">
              <ShoppingCart className="h-5 w-5" />
              <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-yellow-400 px-1 text-[9px] font-black text-slate-950">
                {itemCount}
              </span>
            </span>
            <span className="hidden text-sm font-semibold lg:block">My Cart</span>
          </Link>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Desktop nav */}
        <nav className="hidden border-t border-slate-100 lg:block">
          <div className="mx-auto flex h-11 max-w-[1600px] items-center gap-7 px-4 sm:px-6 lg:px-10">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={
                  link.highlight
                    ? "inline-flex items-center rounded-full bg-[#C21E38] px-3 py-1 text-[12px] font-bold text-white transition hover:bg-[#A9172F]"
                    : "text-[13px] font-semibold text-slate-600 transition hover:text-blue-700"
                }
              >
                {link.label}
              </Link>
            ))}
            <span className="ml-auto text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              COD available • Genuine products
            </span>
          </div>
        </nav>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="max-h-[calc(100dvh-8rem)] overflow-y-auto border-t border-slate-100 bg-white lg:hidden">
            <div className="space-y-4 px-4 py-4">
              <form onSubmit={submitSearch} className="relative flex h-11">
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search products…"
                  className="h-full w-full rounded-l-lg border border-slate-200 bg-slate-50 px-4 pr-12 text-sm outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="absolute right-0 top-0 flex h-11 w-12 items-center justify-center rounded-r-lg bg-blue-600 text-white"
                >
                  <Search className="h-5 w-5" />
                </button>
              </form>

              <nav className="grid grid-cols-2 gap-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={
                      link.highlight
                        ? "rounded-xl bg-[#C21E38] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#A9172F]"
                        : "rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                    }
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                >
                  Account
                </Link>
              </nav>

              {categories.length > 0 && (
                <div>
                  <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    Categories
                  </p>
                  <div className="grid max-h-56 grid-cols-2 gap-1 overflow-y-auto">
                    {categories.map((category) => (
                      <Link
                        key={category.id}
                        href={`/shop/all?category=${encodeURIComponent(category.slug)}`}
                        onClick={() => setMobileOpen(false)}
                        className="truncate rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                      >
                        {category.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
