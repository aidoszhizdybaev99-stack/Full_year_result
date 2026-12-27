import { useMemo } from "react";
import { airportOf } from "../lib/airports.ts";
import type { YearStats } from "../lib/stats.ts";
import { rng } from "./decor.tsx";

const W = 920;
const H = 700;

/** Маршруты года как созвездие: аэропорты — звёзды, рейсы — дуги от базы. */
export function Constellation({ st }: { st: YearStats }) {
  const base = st.employee.base;
  const { nodes, arcs, stars } = useMemo(() => {
    const pts = st.visited
      .map((v) => ({ ...v, ap: airportOf(v.iata) }))
      .filter((v) => v.ap) as { iata: string; count: number; ap: NonNullable<ReturnType<typeof airportOf>> }[];
    const baseAp = airportOf(base);
    if (baseAp && !pts.find((p) => p.iata === base)) pts.push({ iata: base, count: 0, ap: baseAp });
    if (!pts.length) return { nodes: [], arcs: [], stars: [] };

    const lons = pts.map((p) => p.ap.lon);
    const lats = pts.map((p) => p.ap.lat);
    const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
    const kx = Math.cos((midLat * Math.PI) / 180);
    const minX = Math.min(...lons) * kx;
    const maxX = Math.max(...lons) * kx;
    const minY = Math.min(...lats);
    const maxY = Math.max(...lats);
    const pad = 70;
    const sc = Math.min((W - pad * 2) / Math.max(maxX - minX, 1), (H - pad * 2) / Math.max(maxY - minY, 1));
    const ox = (W - (maxX - minX) * sc) / 2;
    const oy = (H - (maxY - minY) * sc) / 2;
    const pos = (iata: string) => {
      const a = airportOf(iata)!;
      return { x: ox + (a.lon * kx - minX) * sc, y: oy + (maxY - a.lat) * sc };
    };

    const nodes = pts.map((p) => ({ ...p, ...pos(p.iata) }));
    const maxCount = Math.max(...st.allRoutes.map((r) => r.count), 1);
    const arcs = st.allRoutes
      .filter((r) => airportOf(r.a) && airportOf(r.b))
      .map((r) => {
        const a = pos(r.a);
        const b = pos(r.b);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const bend = Math.min(len * 0.22, 90);
        const cx = mx - (dy / len) * bend;
        const cy = my + (dx / len) * bend - bend * 0.4;
        return { d: `M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`, w: 1.5 + (r.count / maxCount) * 5, o: 0.35 + (r.count / maxCount) * 0.55 };
      });
    const r = rng(11);
    const stars = Array.from({ length: 60 }, () => ({ x: r() * W, y: r() * H, r: 0.8 + r() * 1.8, o: 0.2 + r() * 0.5 }));
    return { nodes, arcs, stars };
  }, [st, base]);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="constellation" aria-label="Карта маршрутов">
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
      ))}
      {arcs.map((a, i) => (
        <path key={i} d={a.d} fill="none" stroke="#e8c877" strokeWidth={a.w} strokeLinecap="round" opacity={a.o} />
      ))}
      {nodes.map((n) => {
        const isBase = n.iata === base;
        const r = isBase ? 17 : 6 + Math.min(n.count, 40) * 0.22;
        return (
          <g key={n.iata}>
            <circle cx={n.x} cy={n.y} r={r * 2.8} fill={isBase ? "#f5e2a6" : "#8fb8ff"} opacity=".13" />
            <circle cx={n.x} cy={n.y} r={r} fill={isBase ? "#f5e2a6" : "#dbe8ff"} />
            <text x={n.x} y={n.y - r - 10} textAnchor="middle" className="map-label">
              {n.iata}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
