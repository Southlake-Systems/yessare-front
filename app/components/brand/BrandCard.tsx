import Link from "next/link";
import { BASE_URL } from "@/lib/api";

type Brand = {
  id: number;
  name: string;
  image_original: string | null;
  description: string | null;
  favourite: boolean;
  show_on_shop?: boolean;
};

function imageUrl(path?: string | null) {
  if (!path) return null;
  return path.startsWith("http") ? path : `${BASE_URL}${path}`;
}

function initials(name: string) {
  const words = name.trim().split(/[\s+&/.-]+/).filter(Boolean);
  if (words.length > 1) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function BrandCard({ brand }: { brand: Brand }) {
  const logo = imageUrl(brand.image_original);

  return (
    <Link
      href={`/brands/${brand.id}/product`}
      title={brand.name}
      className="group/card flex h-36 w-36 shrink-0 flex-col items-center justify-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-3 py-5 transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-[0_18px_32px_-22px_rgba(15,23,42,0.5)] sm:w-40"
    >
      <div className="flex w-full flex-1 items-center justify-center overflow-hidden">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt={brand.name}
            loading="lazy"
            className="max-h-14 max-w-full object-contain opacity-80 grayscale transition duration-300 group-hover/card:scale-105 group-hover/card:opacity-100 group-hover/card:grayscale-0"
          />
        ) : (
          <span
            aria-hidden
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 text-[13px] font-black tracking-wide text-slate-600 ring-1 ring-inset ring-slate-200/80 transition duration-300 group-hover/card:from-blue-50 group-hover/card:to-blue-100/70 group-hover/card:text-blue-700 group-hover/card:ring-blue-200"
          >
            {initials(brand.name)}
          </span>
        )}
      </div>

      <span className="w-full truncate text-center text-xs font-semibold text-slate-700 transition-colors duration-300 group-hover/card:text-blue-700">
        {brand.name}
      </span>
    </Link>
  );
}
