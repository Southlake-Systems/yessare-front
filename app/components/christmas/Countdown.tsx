"use client";

import { useEffect, useState } from "react";

type Remaining = {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
};

const ZERO: Remaining = { days: "00", hours: "00", minutes: "00", seconds: "00" };

function pad(value: number) {
  return String(Math.max(0, value)).padStart(2, "0");
}

/** End of Christmas Day in India. Rolls over to next year once it has passed. */
function christmasEnd() {
  const now = new Date();
  const year =
    now.getMonth() === 11 && now.getDate() > 25
      ? now.getFullYear() + 1
      : now.getFullYear();
  return new Date(`${year}-12-25T23:59:59+05:30`).getTime();
}

function measure(): Remaining {
  const diff = christmasEnd() - Date.now();
  if (diff <= 0) return ZERO;
  const total = Math.floor(diff / 1000);
  return {
    days: pad(Math.floor(total / 86400)),
    hours: pad(Math.floor((total % 86400) / 3600)),
    minutes: pad(Math.floor((total % 3600) / 60)),
    seconds: pad(total % 60),
  };
}

export default function Countdown({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    const tick = () => setRemaining(measure());
    const start = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(timer);
    };
  }, []);

  const value = remaining ?? ZERO;
  const units = [
    { label: "Days", value: value.days },
    { label: "Hours", value: value.hours },
    { label: "Minutes", value: value.minutes },
    { label: "Seconds", value: value.seconds },
  ];

  const tile =
    tone === "dark"
      ? "border-white/15 bg-white/5 text-white"
      : "border-[#0A3D2E]/15 bg-white text-[#0A3D2E]";
  const label =
    tone === "dark" ? "text-white/55" : "text-[#0A3D2E]/55";

  return (
    <div className="flex gap-2 sm:gap-3" aria-label="Time left in the Christmas sale" role="timer">
      {units.map((unit) => (
        <div
          key={unit.label}
          className={`flex min-w-[62px] flex-col items-center rounded-xl border px-2 py-2.5 sm:min-w-[72px] ${tile}`}
        >
          <span className="xmas-display text-2xl font-bold leading-none tabular-nums sm:text-3xl">
            {unit.value}
          </span>
          <span className={`mt-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] ${label}`}>
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
