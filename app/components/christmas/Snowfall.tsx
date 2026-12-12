/**
 * Decorative snow for the hero. Deterministic so server and client render
 * the same markup — no random values during render.
 */
const FLAKES = Array.from({ length: 34 }, (_, i) => {
  const left = (i * 37 + 11) % 100;
  const size = 3 + ((i * 7) % 4) * 2;
  const duration = 9 + (i % 8) * 1.6;
  const delay = -((i * 1.7) % 16);
  const drift = i % 2 === 0 ? 24 : -24;
  const opacity = 0.2 + (i % 4) * 0.16;
  return { left, size, duration, delay, drift, opacity };
});

export default function Snowfall() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
    >
      {FLAKES.map((flake, index) => (
        <span
          key={index}
          className="xmas-snow absolute top-0 rounded-full bg-white"
          style={{
            left: `${flake.left}%`,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
            ["--xmas-drift" as string]: `${flake.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
