type Props = {
  price: number;
  mrp?: number;
  discountPercent?: number | null;
  size?: "sm" | "md" | "lg";
  showTaxNote?: boolean;
  className?: string;
};

const sizes = {
  sm: { price: "text-lg", mrp: "text-xs", badge: "text-[10px] px-1.5 py-0.5" },
  md: { price: "text-xl", mrp: "text-sm", badge: "text-[11px] px-2 py-0.5" },
  lg: { price: "text-3xl", mrp: "text-base", badge: "text-xs px-2 py-1" },
};

export default function PriceBlock({
  price,
  mrp = 0,
  discountPercent,
  size = "md",
  showTaxNote = false,
  className = "",
}: Props) {
  const s = sizes[size];
  const hasDiscount = mrp > price && price > 0;
  const percent = discountPercent ?? (hasDiscount ? Math.round(((mrp - price) / mrp) * 100) : null);

  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={`${s.price} font-black tracking-tight text-slate-900`}>
          ₹{price.toLocaleString("en-IN")}
        </span>

        {hasDiscount && (
          <span className={`${s.mrp} font-medium text-slate-400 line-through`}>
            ₹{mrp.toLocaleString("en-IN")}
          </span>
        )}

        {percent !== null && percent > 0 && (
          <span
            className={`${s.badge} rounded-full bg-emerald-50 font-bold text-emerald-700`}
          >
            {percent}% off
          </span>
        )}
      </div>

      {showTaxNote && (
        <p className="mt-1 text-[11px] font-medium text-slate-500">
          MRP inclusive of all taxes
        </p>
      )}
    </div>
  );
}
