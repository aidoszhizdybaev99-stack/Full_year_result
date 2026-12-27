import { useMemo } from "react";

/** Детерминированный генератор, чтобы снежинки не «прыгали» между рендерами. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function Snow({ seed = 1, count = 70, w = 1080, h = 1920 }: { seed?: number; count?: number; w?: number; h?: number }) {
  const flakes = useMemo(() => {
    const r = rng(seed * 7919);
    return Array.from({ length: count }, () => ({
      x: r() * w,
      y: r() * h,
      r: 1.5 + r() * r() * 7,
      o: 0.18 + r() * 0.6,
    }));
  }, [seed, count, w, h]);
  return (
    <svg className="snow" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden>
      {flakes.map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#fff" opacity={f.o} />
      ))}
    </svg>
  );
}

/** Новогодняя гирлянда по верхнему краю. */
export function Garland({ seed = 3 }: { seed?: number }) {
  const bulbs = useMemo(() => {
    const r = rng(seed);
    const colors = ["#f5e2a6", "#8fb8ff", "#ffffff", "#e8c877", "#b9d3ff"];
    const out: { x: number; y: number; c: string; r: number }[] = [];
    const n = 15;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = t * 1080;
      const y = 40 + Math.sin(t * Math.PI * 4) * 22 + 20;
      out.push({ x, y: y + 16, c: colors[Math.floor(r() * colors.length)], r: 9 + r() * 4 });
    }
    return out;
  }, [seed]);
  const d = bulbs.map((b, i) => `${i ? "L" : "M"}${b.x},${b.y - 16}`).join(" ");
  return (
    <svg className="garland" viewBox="0 0 1080 130" width={1080} height={130} aria-hidden>
      <path d={d} stroke="#5d7fc7" strokeWidth="3" fill="none" opacity=".7" />
      {bulbs.map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={b.y} r={b.r * 2.6} fill={b.c} opacity=".12" />
          <circle cx={b.x} cy={b.y} r={b.r} fill={b.c} />
          <circle cx={b.x - b.r * 0.3} cy={b.y - b.r * 0.3} r={b.r * 0.3} fill="#fff" opacity=".85" />
        </g>
      ))}
    </svg>
  );
}

export function PlaneIcon({ size = 64, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path
        fill="currentColor"
        d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"
      />
    </svg>
  );
}

export function Star({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path fill="currentColor" d="M12 1l2.2 7.8L22 11l-7.8 2.2L12 21l-2.2-7.8L2 11l7.8-2.2z" />
    </svg>
  );
}

export function GoldRule() {
  return (
    <div className="gold-rule" aria-hidden>
      <span />
      <Star size={26} />
      <span />
    </div>
  );
}
