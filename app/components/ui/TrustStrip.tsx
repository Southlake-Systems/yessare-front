import {
  BadgeCheck,
  Headphones,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { TRUST_BADGES } from "@/lib/storeConfig";

const icons = [BadgeCheck, Truck, ShieldCheck, Headphones];

export default function TrustStrip() {
  return (
    <section className="border-y border-slate-100 bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-slate-100 sm:grid-cols-4">
        {TRUST_BADGES.map((badge, index) => {
          const Icon = icons[index % icons.length];
          return (
            <div
              key={badge.title}
              className="flex items-start gap-3 bg-white px-4 py-5 sm:px-6"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">{badge.title}</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  {badge.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
