import Link from "next/link";
import { BadgeCheck, FileText, ShieldCheck, Truck } from "lucide-react";
import RatingStars from "../ui/RatingStars";
import PriceBlock from "../ui/PriceBlock";

type Brand = {
  id?: number;
  name?: string;
  slug?: string;
};

type Props = {
  name: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number | null;
  description?: string;
  brand?: Brand | string | null;
  rating?: number | null;
  reviewCount?: number;
  stock?: number;
  inStock?: boolean;
  warranty?: string;
  sku?: string;
  modelNumber?: string;
  features?: { id: number; name: string }[];
  categories?: { id: number; name: string }[];
  priceIncludesTax?: boolean;
};

export default function ProductInfo({
  name,
  price,
  originalPrice,
  discountPercent,
  description,
  brand,
  rating,
  reviewCount = 0,
  stock = 0,
  inStock = true,
  warranty,
  sku,
  modelNumber,
  features = [],
  categories = [],
  priceIncludesTax = true,
}: Props) {
  const brandName = typeof brand === "string" ? brand : brand?.name;
  const brandId = typeof brand === "object" ? brand?.id : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {brandName &&
          (brandId ? (
            <Link
              href={`/brands/${brandId}/product`}
              className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700 hover:underline"
            >
              {brandName}
            </Link>
          ) : (
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
              {brandName}
            </span>
          ))}

        {categories[0] && (
          <>
            <span className="text-slate-300">•</span>
            <Link
              href={`/shop/all?category=${categories[0].id}`}
              className="text-xs font-semibold text-slate-500 hover:text-blue-700"
            >
              {categories[0].name}
            </Link>
          </>
        )}
      </div>

      <h1 className="text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">
        {name}
      </h1>

      <div className="flex flex-wrap items-center gap-4">
        <RatingStars rating={rating} count={reviewCount} size={16} />
        {reviewCount > 0 && (
          <a
            href="#reviews"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Read reviews
          </a>
        )}
        <span className="text-xs text-slate-400">
          SKU: {sku || modelNumber || "—"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            !inStock
              ? "bg-red-50 text-red-700"
              : stock > 0 && stock <= 5
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              !inStock
                ? "bg-red-500"
                : stock > 0 && stock <= 5
                  ? "bg-amber-500"
                  : "bg-emerald-500"
            }`}
          />
          {!inStock
            ? "Out of stock"
            : stock > 0 && stock <= 5
              ? `Only ${stock} left`
              : "In stock"}
        </span>

        {warranty && warranty !== "No Warranty" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            {warranty}
          </span>
        )}
      </div>

      <PriceBlock
        price={price}
        mrp={originalPrice}
        discountPercent={discountPercent}
        size="lg"
        showTaxNote={priceIncludesTax}
      />

      <p className="text-sm leading-6 text-slate-600">
        {description || "Contact us for full product details and availability."}
      </p>

      {features.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {features.slice(0, 4).map((feature) => (
            <li
              key={feature.id}
              className="flex items-start gap-2 text-xs font-medium text-slate-700"
            >
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              {feature.name}
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
        <Perk icon={<Truck className="h-4 w-4" />} text="COD & courier delivery" />
        <Perk
          icon={<FileText className="h-4 w-4" />}
          text="GST invoice included"
        />
        <Perk
          icon={<ShieldCheck className="h-4 w-4" />}
          text="Genuine product assurance"
        />
        <Perk
          icon={<BadgeCheck className="h-4 w-4" />}
          text="Expert after-sales support"
        />
      </div>
    </div>
  );
}

function Perk({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
      <span className="text-blue-700">{icon}</span>
      {text}
    </span>
  );
}
