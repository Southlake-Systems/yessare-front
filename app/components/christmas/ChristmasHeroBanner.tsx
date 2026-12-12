import Link from "next/link";
import Snowfall from "./Snowfall";

/**
 * Full-width Christmas campaign banner for desktop. Replaces the normal
 * homepage hero from the `lg` breakpoint up; below that the mobile popup
 * handles the campaign.
 */
export default function ChristmasHeroBanner() {
  return (
    <section className="hidden bg-[#062A20] lg:block">
      <Link
        href="/christmas"
        aria-label="Shop the Yessare Christmas Power Tools Sale"
        className="group relative block overflow-hidden"
      >
        <Snowfall />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/christmas/banners/desktop.webp"
          alt="Yessare Christmas Power Tools Sale — up to ₹6,000 off on INGCO power tools"
          width={2000}
          height={750}
          className="relative z-[1] w-full transition-transform duration-500 group-hover:scale-[1.005]"
        />
      </Link>
    </section>
  );
}
