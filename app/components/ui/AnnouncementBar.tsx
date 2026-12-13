"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Phone } from "lucide-react";
import { ANNOUNCEMENTS, STORE } from "@/lib/storeConfig";

export default function AnnouncementBar() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (ANNOUNCEMENTS.length < 2) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-slate-950 text-white">
      <div className="mx-auto flex min-h-9 max-w-[1600px] items-center justify-between gap-4 px-4 py-1.5 sm:h-9 sm:py-0 sm:px-6 lg:px-10">
        <p className="hidden items-center gap-2 text-[11px] font-semibold tracking-wide text-slate-300 sm:flex">
          <BadgeCheck className="h-3.5 w-3.5 text-yellow-400" />
          {STORE.name} Tools Supermarket
        </p>

        <p
          key={index}
          className="flex-1 text-center text-[11px] font-semibold leading-4 tracking-wide text-white sm:truncate sm:text-xs"
        >
          {ANNOUNCEMENTS[index]}
        </p>

        <a
          href={`tel:${STORE.phoneHref}`}
          className="hidden items-center gap-1.5 text-[11px] font-semibold text-slate-300 transition hover:text-yellow-400 sm:flex"
        >
          <Phone className="h-3.5 w-3.5" />
          {STORE.phone}
        </a>
      </div>
    </div>
  );
}
