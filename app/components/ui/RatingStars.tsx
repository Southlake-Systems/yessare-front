import { Star } from "lucide-react";

type Props = {
  rating: number | null | undefined;
  count?: number;
  size?: number;
  showCount?: boolean;
  className?: string;
};

export default function RatingStars({
  rating,
  count = 0,
  size = 14,
  showCount = true,
  className = "",
}: Props) {
  const value = Math.max(0, Math.min(5, Number(rating ?? 0)));
  const percent = (value / 5) * 100;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span
        className="relative inline-flex shrink-0"
        aria-label={value ? `${value} out of 5 stars` : "No reviews yet"}
      >
        <span className="flex gap-0.5 text-slate-200">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} size={size} fill="currentColor" strokeWidth={0} />
          ))}
        </span>
        <span
          className="absolute inset-0 flex gap-0.5 overflow-hidden text-amber-400"
          style={{ width: `${percent}%` }}
          aria-hidden="true"
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} size={size} fill="currentColor" strokeWidth={0} />
          ))}
        </span>
      </span>

      {showCount && (
        <span className="text-xs font-medium text-slate-500">
          {value ? value.toFixed(1) : "New"}
          {count > 0 && ` (${count})`}
        </span>
      )}
    </div>
  );
}
