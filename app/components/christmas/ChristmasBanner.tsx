import Link from "next/link";
import { whatsappLink } from "@/lib/storeConfig";

/**
 * Homepage strip that points at the Christmas sale page.
 * Sits between the hero and the trust strip so the theme is visible site-wide.
 */
export default function ChristmasBanner() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#062A20] text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                "radial-gradient(#8FC7A8 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E8B33C] to-transparent" />

          <div className="relative grid items-center gap-6 px-6 py-7 sm:px-10 md:grid-cols-[1fr_auto] md:py-8">
            <div>
              <p className="xmas-display text-[13px] font-bold uppercase tracking-[0.22em] text-[#F3D28A]">
                Christmas workshop sale
              </p>
              <h2 className="xmas-display mt-1.5 text-3xl font-bold leading-none tracking-tight sm:text-4xl">
                Five tools, priced for the season.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/70">
                Hand-picked from the floor and on the bench until 25 December.
                Genuine brands, cash on delivery, and help choosing the right one.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row md:flex-col lg:flex-row">
              <Link
                href="/christmas"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E8B33C] px-5 text-sm font-bold text-[#062A20] transition hover:bg-[#F3C65B]"
              >
                See the five deals
                <span aria-hidden="true">→</span>
              </Link>
              <a
                href={whatsappLink(
                  "Hello Yessare, I would like to know about the Christmas sale."
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/25 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Ask on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
