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

export default function BrandCard({ brand }: { brand: Brand }) {
  const logo = imageUrl(brand.image_original);

  return (
    <Link
      href={`/brands/${brand.id}/product`}
      className="group block cursor-pointer"
    >
      <div className="relative aspect-[3/2] overflow-hidden rounded-xl border border-gray-100 bg-white transition-all duration-300 group-hover:border-blue-200 group-hover:shadow-lg">
        <div className="flex h-full w-full items-center justify-center p-5">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo}
              alt={brand.name}
              className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-lg bg-gray-50 text-[10px] font-bold uppercase tracking-widest text-gray-300">
              {brand.name.substring(0, 2)}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 px-1 text-center">
        <h3 className="text-sm font-semibold text-gray-900 transition-colors group-hover:text-blue-700">
          {brand.name}
        </h3>
      </div>
    </Link>
  );
}
