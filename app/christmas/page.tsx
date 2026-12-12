import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import Snowfall from "@/app/components/christmas/Snowfall";
import Countdown from "@/app/components/christmas/Countdown";
import { CHRISTMAS_DEALS, formatRupees } from "@/lib/christmasSale";
import { STORE, whatsappLink } from "@/lib/storeConfig";

export const metadata = {
  title: "Christmas Workshop Sale — Yessare Tools",
  description:
    "Five hand-picked INGCO tools at Christmas prices. Genuine brands, cash on delivery and help choosing the right one, until 25 December.",
};

const VALUE_ITEMS = [
  {
    icon: ShieldCheck,
    title: "Genuine brands",
    copy: "Sourced through authorised channels, with warranty support.",
  },
  {
    icon: Truck,
    title: "Cash on delivery",
    copy: "Pay when the tool reaches you, across serviceable pincodes.",
  },
  {
    icon: Store,
    title: "Collect in Kollam",
    copy: "Pick it up at the store, or have it couriered anywhere in India.",
  },
];

const BUDGETS = [
  {
    range: "Under ₹2,000",
    detail: "The stackable toolbox and the compact drill — easy gifts for a first workshop.",
  },
  {
    range: "₹2,000 – ₹9,999",
    detail: "The brushless cordless drill and the rotary hammer, both with charger-ready packs.",
  },
  {
    range: "₹10,000 and above",
    detail: "The brushless angle grinder, for cutting and finishing without a cord.",
  },
];

export default function ChristmasPage() {
  return (
    <div className="min-h-screen bg-[#F7F6F0] text-[#0B1220]">
      <Header />

      <main>
        {/* HERO — campaign banner */}
        <section className="relative overflow-hidden bg-[#062A20]">
          <a
            href="#deals"
            aria-label="See the five Christmas deals"
            className="relative block overflow-hidden"
          >
            <Snowfall />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/christmas/banners/desktop.webp"
              alt="Yessare Christmas Power Tools Sale — up to ₹6,000 off on INGCO power tools"
              width={2000}
              height={750}
              className="relative z-[1] hidden w-full lg:block"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/christmas/banners/mobile.webp"
              alt="Yessare Christmas Power Tools Sale — up to ₹6,000 off on INGCO power tools"
              width={1086}
              height={1448}
              className="relative z-[1] w-full lg:hidden"
            />
          </a>

          <div className="relative z-10 border-t border-white/10 bg-[#0A3D2E]">
            <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F3D28A]/80">
                  Sale ends in
                </p>
                <Countdown tone="dark" />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsappLink(
                    "Hello Yessare, I would like to know more about the Christmas sale."
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 px-4 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  <MessageCircle className="h-4 w-4" />
                  Ask on WhatsApp
                </a>
                <a
                  href="#deals"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E8B33C] px-4 text-xs font-bold text-[#062A20] transition hover:bg-[#F3C65B]"
                >
                  See the five deals
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* DEALS */}
        <section id="deals" className="relative bg-[#F7F6F0] py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3">
                  <span className="h-px w-10 bg-[#C21E38]" />
                  <span className="text-xs font-semibold tracking-wide text-[#C21E38]">
                    Five items, hand-picked
                  </span>
                </div>
                <h2 className="xmas-display mt-3 text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[0.95] tracking-[-0.01em] text-[#0B1220]">
                  Priced for the season.
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
                  All five are live in the catalogue. Add one to your cart, or
                  collect it from the store in Kollam.
                </p>
              </div>
              <a
                href={whatsappLink(
                  "Hello Yessare, please help me choose a tool from the Christmas sale."
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#0A3D2E]/20 bg-white px-5 text-sm font-semibold text-[#0A3D2E] transition hover:border-[#0A3D2E] hover:bg-[#0A3D2E] hover:text-white"
              >
                <MessageCircle className="h-4 w-4" />
                Not sure which one?
              </a>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {CHRISTMAS_DEALS.map((deal) => (
                <DealCard key={deal.id} deal={deal} />
              ))}
              <AskCard />
            </div>
          </div>
        </section>

        {/* VALUES */}
        <section className="bg-[#0A3D2E] py-12 text-white">
          <div className="mx-auto grid max-w-[1400px] gap-8 px-5 sm:grid-cols-3 sm:px-8 lg:px-12">
            {VALUE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8B33C]/30 bg-[#E8B33C]/10 text-[#E8B33C]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <p className="mt-1 text-sm leading-6 text-white/60">{item.copy}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* BUDGET GUIDE */}
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
            <h2 className="xmas-display text-[clamp(1.9rem,3.2vw,2.7rem)] font-bold leading-tight tracking-[-0.01em] text-[#0B1220]">
              Shop by what you want to spend.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
              Three price bands, one workshop. Every item comes with a GST
              invoice and our usual after-sales support.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {BUDGETS.map((budget, index) => (
                <Link
                  key={budget.range}
                  href="#deals"
                  className="group flex flex-col justify-between rounded-2xl border border-[#0A3D2E]/12 bg-[#F7F6F0] p-6 transition hover:-translate-y-1 hover:border-[#0A3D2E]/30 hover:bg-white hover:shadow-lg"
                >
                  <div>
                    <span
                      className={`xmas-display text-3xl font-bold ${
                        index === 0
                          ? "text-[#14532D]"
                          : index === 1
                            ? "text-[#B2122C]"
                            : "text-[#0A3D2E]"
                      }`}
                    >
                      {budget.range}
                    </span>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {budget.detail}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0A3D2E]">
                    See the deals
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* CLOSING */}
        <section className="relative overflow-hidden bg-[#062A20] py-16 text-white sm:py-20">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage: "radial-gradient(#8FC7A8 1px, transparent 1px)",
              backgroundSize: "26px 26px",
            }}
          />
          <div className="relative mx-auto grid max-w-[1400px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_auto] lg:px-12">
            <div className="max-w-2xl">
              <p className="xmas-display text-sm font-bold uppercase tracking-[0.2em] text-[#F3D28A]">
                Visit the workshop
              </p>
              <h2 className="xmas-display mt-2 text-[clamp(2rem,4vw,3.2rem)] font-bold leading-[0.95] tracking-[-0.01em]">
                Come and try it before you buy.
              </h2>
              <p className="mt-4 text-sm leading-7 text-white/65 sm:text-base">
                We are at Chakkuvally, Kollam. Walk in, pick the tool up, and ask
                us anything — the team works with these machines every day.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href={`tel:${STORE.phoneHref}`}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#E8B33C] px-6 text-sm font-bold text-[#062A20] transition hover:bg-[#F3C65B]"
                >
                  <Phone className="h-4 w-4" />
                  Call {STORE.phone}
                </a>
                <a
                  href={whatsappLink(
                    "Hello Yessare, I would like to visit the store for the Christmas sale."
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <MessageCircle className="h-4 w-4" />
                  Get directions
                </a>
              </div>
            </div>

            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.05] p-6">
              <p className="xmas-display text-lg font-bold text-white">
                Yessare Tools Supermarket
              </p>
              <ul className="mt-4 space-y-3 text-sm text-white/70">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B33C]" />
                  {STORE.address}
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B33C]" />
                  {STORE.hours}
                </li>
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B33C]" />
                  {STORE.phone}
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function DealCard({ deal }: { deal: (typeof CHRISTMAS_DEALS)[number] }) {
  const saving = deal.mrp > deal.price ? deal.mrp - deal.price : 0;
  const enquiry = whatsappLink(
    `Hello Yessare, I am interested in the Christmas deal: ${deal.name} at ${formatRupees(
      deal.price
    )}.`
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-[20px] border border-[#0A3D2E]/12 bg-white transition duration-300 hover:-translate-y-1 hover:border-[#0A3D2E]/25 hover:shadow-[0_24px_45px_-28px_rgba(10,61,46,0.55)]">
      <div className="relative">
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-4">
          <span className="rounded-md bg-[#0A3D2E] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#F3D28A]">
            {deal.tag}
          </span>
          {saving > 0 && (
            <span className="rounded-md bg-[#C21E38] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
              Save {formatRupees(saving)}
            </span>
          )}
        </div>

        <div className="relative flex aspect-[5/4] items-center justify-center bg-[radial-gradient(circle_at_50%_62%,#E4EFE6_0%,#F7F6F0_72%)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={deal.image}
            alt={deal.name}
            loading="lazy"
            className="h-[84%] w-[84%] object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em]">
          {deal.brand && (
            <>
              <span className="text-[#0A3D2E]/60">{deal.brand}</span>
              <span className="h-2.5 w-px bg-[#0A3D2E]/20" />
            </>
          )}
          <span className="font-semibold tracking-normal text-slate-400">
            {deal.category}
          </span>
        </p>
        <h3 className="mt-1.5 text-[15px] font-bold leading-snug text-[#0B1220]">
          {deal.name}
        </h3>
        <p className="mt-2 text-[13px] leading-6 text-slate-600">{deal.blurb}</p>

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-dashed border-[#0A3D2E]/15 pt-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Christmas price
            </p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="xmas-display text-3xl font-bold leading-none text-[#0A3D2E]">
                {formatRupees(deal.price)}
              </span>
              {deal.mrp > deal.price && (
                <span className="text-sm text-slate-400 line-through">
                  {formatRupees(deal.mrp)}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={enquiry}
              target="_blank"
              rel="noreferrer"
              aria-label={`Ask about ${deal.name} on WhatsApp`}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#0A3D2E]/20 text-[#0A3D2E] transition hover:border-[#0A3D2E] hover:bg-[#0A3D2E] hover:text-white"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
            <Link
              href={`/product/${deal.productId}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A3D2E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0F5138]"
            >
              View &amp; buy
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function AskCard() {
  return (
    <article className="relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-[#0A3D2E] bg-[#0A3D2E] p-6 text-white">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage: "radial-gradient(#8FC7A8 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />
      <div className="relative">
        <span className="inline-flex rounded-md bg-[#C21E38] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
          Need a hand?
        </span>
        <h3 className="xmas-display mt-4 text-2xl font-bold leading-tight">
          Tell us the job.
          <br />
          We will pick the tool.
        </h3>
        <p className="mt-3 text-sm leading-6 text-white/65">
          Send a photo or describe what you are fixing, cutting or drilling. We
          will reply with the right machine and the accessories that go with it.
        </p>
      </div>

      <div className="relative mt-6">
        <a
          href={whatsappLink(
            "Hello Yessare, I need help choosing a tool from the Christmas sale."
          )}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E8B33C] text-sm font-bold text-[#062A20] transition hover:bg-[#F3C65B]"
        >
          <MessageCircle className="h-4 w-4" />
          Ask on WhatsApp
        </a>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/snowflake.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 right-2 w-24 opacity-15"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/ornament.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2 right-0 w-14 opacity-90"
        />
      </div>
    </article>
  );
}
