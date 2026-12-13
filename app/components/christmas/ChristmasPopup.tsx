"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import Snowfall from "./Snowfall";

const STORAGE_KEY = "yessare-xmas-popup";

/**
 * Mobile-only Christmas banner popup. Shows once per browser session on the
 * normal storefront and links through to the Christmas sale page.
 */
export default function ChristmasPopup() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const dismiss = useCallback(() => {
    setOpen(false);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* storage can be unavailable in private modes */
    }
  }, []);

  useEffect(() => {
    if (window.innerWidth >= 1024) return;
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY)) return;
    } catch {
      /* show it if storage is unavailable */
    }

    const timer = window.setTimeout(() => setOpen(true), 800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, dismiss]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      onClick={dismiss}
      className="xmas-fade fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center lg:hidden"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Yessare Christmas Power Tools Sale"
        onClick={(event) => event.stopPropagation()}
        className="xmas-pop relative max-h-[calc(100dvh-2rem)] w-full max-w-[420px] overflow-y-auto rounded-3xl bg-[#062A20] shadow-[0_30px_80px_rgba(0,0,0,0.55)]"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={dismiss}
          aria-label="Close Christmas sale banner"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-black/75"
        >
          <X className="h-4 w-4" />
        </button>

        <Link
          href="/christmas"
          onClick={dismiss}
          aria-label="Shop the Christmas sale"
          className="relative block overflow-hidden"
        >
          <Snowfall />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/christmas/banners/mobile.webp"
            alt="Yessare Christmas Power Tools Sale — up to ₹6,000 off on INGCO power tools"
            width={1086}
            height={1448}
            className="relative z-[1] w-full"
          />
        </Link>

        <div className="relative z-10 p-3">
          <Link
            href="/christmas"
            onClick={dismiss}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E8B33C] text-sm font-bold text-[#062A20] transition hover:bg-[#F3C65B]"
          >
            Shop the Christmas sale
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
