import Link from "next/link";
import Image from "next/image";
import {
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandWhatsapp,
  IconChevronRight,
  IconMail,
  IconMapPin,
  IconPhone,
} from "@tabler/icons-react";
import { STORE, SUPPORT_ACTIONS, whatsappLink } from "@/lib/storeConfig";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="relative mt-16 border-t border-white/10 bg-slate-950 text-slate-400"
    >
      <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-transparent via-yellow-500 to-transparent" />

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div className="space-y-5">
          <Link href="/" className="flex items-center gap-3">
            <span className="relative h-12 w-12 overflow-hidden rounded-lg bg-white p-1">
              <Image src="/logo.jpeg" alt="Yessare logo" fill className="object-contain" />
            </span>
            <span className="text-2xl font-black tracking-tight text-white">
              YESARE
            </span>
          </Link>
          <p className="max-w-xs text-sm leading-6">
            Kerala&apos;s tools supermarket since 2016. Genuine power tools, hand
            tools and industrial equipment with real after-sales support.
          </p>
          <div className="flex gap-2">
            <SocialIcon
              icon={<IconBrandFacebook size={18} />}
              href="https://www.facebook.com/YESSAREPOWERTOOLS61"
            />
            <SocialIcon
              icon={<IconBrandInstagram size={18} />}
              href="https://www.instagram.com/yessaretools"
            />
            <SocialIcon
              icon={<IconBrandWhatsapp size={18} />}
              href={whatsappLink("Hello Yessare, I need some help.")}
            />
          </div>
        </div>

        {/* Shop */}
        <div>
          <h3 className="mb-5 border-l-2 border-yellow-500 pl-3 text-xs font-bold uppercase tracking-[0.18em] text-white">
            Shop
          </h3>
          <ul className="space-y-3 text-sm">
            <FooterLink href="/shop/all">All tools</FooterLink>
            <FooterLink href="/shop/all?sort=bestsellers">Bestsellers</FooterLink>
            <FooterLink href="/shop/all?deals=true">Deals &amp; offers</FooterLink>
            <FooterLink href="/brands">Brands</FooterLink>
            <FooterLink href="/account">My account</FooterLink>
            <FooterLink href="/account/orders">My orders</FooterLink>
          </ul>
        </div>

        {/* Support */}
        <div>
          <h3 className="mb-5 border-l-2 border-yellow-500 pl-3 text-xs font-bold uppercase tracking-[0.18em] text-white">
            Product support
          </h3>
          <ul className="space-y-3 text-sm">
            {SUPPORT_ACTIONS.map((action) => (
              <li key={action.label}>
                <a
                  href={whatsappLink(action.message)}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-2 transition hover:text-yellow-400"
                >
                  <IconChevronRight
                    size={14}
                    className="-ml-4 text-yellow-500 opacity-0 transition-all group-hover:ml-0 group-hover:opacity-100"
                  />
                  {action.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href={`mailto:${STORE.email}`}
                className="group flex items-center gap-2 transition hover:text-yellow-400"
              >
                <IconMail size={14} className="text-yellow-500" />
                {STORE.email}
              </a>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h3 className="mb-5 border-l-2 border-yellow-500 pl-3 text-xs font-bold uppercase tracking-[0.18em] text-white">
            Visit the store
          </h3>

          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <IconMapPin className="mt-0.5 h-4 w-4 shrink-0 text-yellow-500" />
              <span>{STORE.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <IconPhone className="h-4 w-4 shrink-0 text-yellow-500" />
              <a href={`tel:${STORE.phoneHref}`} className="hover:text-yellow-400">
                {STORE.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <IconMail className="h-4 w-4 shrink-0 text-yellow-500" />
              <a href={`mailto:${STORE.email}`} className="hover:text-yellow-400">
                {STORE.email}
              </a>
            </li>
          </ul>

          <p className="mt-4 inline-flex rounded-lg bg-white/5 px-3 py-2 text-[11px] font-semibold text-slate-300">
            {STORE.hours}
          </p>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {["UPI", "Visa", "Mastercard", "RuPay", "COD"].map((method) => (
              <span
                key={method}
                className="rounded border border-white/10 bg-white/5 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-slate-300"
              >
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-[10px] font-bold uppercase tracking-[0.16em] md:flex-row">
          <p className="text-slate-500">
            © {currentYear} Yessare Tools. Precision engineered.
          </p>
          <div className="flex flex-wrap justify-center gap-5">
            <Link href="/privacy-policy" className="hover:text-yellow-400">
              Privacy policy
            </Link>
            <Link href="/terms" className="hover:text-yellow-400">
              Terms of service
            </Link>
            <Link href="/data-deletion" className="hover:text-yellow-400">
              Data deletion
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group flex items-center gap-2 transition hover:text-yellow-400"
      >
        <IconChevronRight
          size={14}
          className="-ml-4 text-yellow-500 opacity-0 transition-all group-hover:ml-0 group-hover:opacity-100"
        />
        {children}
      </Link>
    </li>
  );
}

function SocialIcon({
  icon,
  href,
}: {
  icon: React.ReactNode;
  href: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex h-9 w-9 items-center justify-center rounded-md bg-white/5 transition hover:-translate-y-0.5 hover:bg-yellow-500 hover:text-black"
    >
      {icon}
    </a>
  );
}
