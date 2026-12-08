"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown } from "lucide-react";

export default function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("sort", event.target.value);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
      <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
      <span className="hidden sm:inline">Sort</span>
      <select
        value={value}
        onChange={onChange}
        className="bg-transparent text-xs font-semibold text-slate-800 outline-none"
      >
        <option value="newest">Newest</option>
        <option value="bestsellers">Bestselling</option>
        <option value="rating">Top rated</option>
        <option value="price_asc">Price: low to high</option>
        <option value="price_desc">Price: high to low</option>
        <option value="name">Name A–Z</option>
      </select>
    </label>
  );
}
