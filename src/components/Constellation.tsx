import { geoMercator, geoPath } from "d3-geo";
import { useMemo } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110 from "world-atlas/land-110m.json";
import { airportOf } from "../lib/airports.ts";
import type { YearStats } from "../lib/stats.ts";
import { rng } from "./decor.tsx";

const W = 920;
const H = 600;
const PADX = 36;
const PADY = 44;
const FONT = 22;

interface Node {
  iata: string;
  city: string;
  count: number;
  x: number;
  y: number;
  r: number;
  isBase: boolean;
  label?: { x: number; y: number; anchor: "start" | "end" | "middle"; leader?: { x: number; y: number } };
}

const landFeature = feature(land110 as unknown as Topology, (land110 as unknown as Topology).objects.land as GeometryCollection);

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const hit = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

function labelText(city: string): string {
  return city.length > 14 ? `${city.slice(0, 13)}.` : city;
}

/** Карта маршрутов года: материки, дуги от базы к городам, подписи без наложений. */
export function Constellation({ st }: { st: YearStats }) {
  const base = st.employee.base;

  const data = useMemo(() => {
    const baseAp = airportOf(base);
    const pts = st.visited.filter((v) => airportOf(v.iata));
    const coords: [number, number][] = pts.map((p) => [airportOf(p.iata)!.lon, airportOf(p.iata)!.lat]);
    if (baseAp) coords.push([baseAp.lon, baseAp.lat]);
    if (!coords.length) return null;

    const projection = geoMercator().fitExtent(
      [
        [PADX, PADY],
        [W - PADX, H - PADY],
      ],
      { type: "MultiPoint", coordinates: coords },
    );
    const landPath = geoPath(projection)(landFeature) ?? "";

    const maxCount = Math.max(...pts.map((p) => p.count), 1);
    const nodes: Node[] = pts
      .filter((p) => p.iata !== base)
      .map((p) => {
        const ap = airportOf(p.iata)!;
        const [x, y] = projection([ap.lon, ap.lat])!;
        return { iata: p.iata, city: ap.city, count: p.count, x, y, r: 4.5 + (p.count / maxCount) * 6, isBase: false };
      });
    if (baseAp) {
      const [x, y] = projection([baseAp.lon, baseAp.lat])!;
      nodes.push({ iata: base, city: baseAp.city, count: 0, x, y, r: 11, isBase: true });
    }

    // дуги от базы; изгибаем вверх (к северу), как на авиакартах
    const b = nodes.find((n) => n.isBase);
    const maxRoute = Math.max(...st.allRoutes.map((r) => r.count), 1);
    const arcs = b
      ? nodes
          .filter((n) => !n.isBase)
          .map((n) => {
            const dx = n.x - b.x;
            const dy = n.y - b.y;
            const len = Math.hypot(dx, dy) || 1;
            const bend = Math.min(len * 0.28, 120);
            // нормаль, направленная вверх
            let nx = -dy / len;
            let ny = dx / len;
            if (ny > 0) {
              nx = -nx;
              ny = -ny;
            }
            const cx = (b.x + n.x) / 2 + nx * bend;
            const cy = (b.y + n.y) / 2 + ny * bend;
            const route = st.allRoutes.find((r) => (r.a === base && r.b === n.iata) || (r.b === base && r.a === n.iata));
            const k = (route?.count ?? 1) / maxRoute;
            return { d: `M${b.x},${b.y} Q${cx},${cy} ${n.x},${n.y}`, w: 1.2 + k * 3.2, o: 0.45 + k * 0.5 };
          })
      : [];

    // подписи: перебираем позиции вокруг точки, берём первую без наложений
    const boxes: Box[] = nodes.map((n) => ({ x0: n.x - n.r - 2, y0: n.y - n.r - 2, x1: n.x + n.r + 2, y1: n.y + n.r + 2 }));
    const placed: Box[] = [];
    const order = [...nodes].sort((p, q) => Number(q.isBase) - Number(p.isBase) || q.count - p.count);
    for (const n of order) {
      const text = labelText(n.city);
      const w = text.length * (FONT * 0.58) + 6;
      const h = FONT + 2;
      const d = n.r + 8;
      const cands: { x: number; y: number; anchor: "start" | "end" | "middle"; far: number }[] = [];
      for (const k of [1, 1.7, 2.5, 3.4, 4.5]) {
        for (let deg = 0; deg < 360; deg += 22.5) {
          const rad = (deg * Math.PI) / 180;
          const ca = Math.cos(rad);
          const sa = Math.sin(rad);
          const e = d * k;
          const anchor = ca > 0.35 ? "start" : ca < -0.35 ? "end" : "middle";
          const ty = n.y + sa * e + (sa > 0.35 ? FONT * 0.8 : sa < -0.35 ? 0 : FONT * 0.35);
          cands.push({ x: n.x + ca * e, y: ty, anchor, far: k });
        }
      }
      let best: (typeof cands)[number] | null = null;
      let bestScore = Infinity;
      for (const c of cands) {
        const x0 = c.anchor === "start" ? c.x : c.anchor === "end" ? c.x - w : c.x - w / 2;
        const box: Box = { x0, y0: c.y - FONT * 0.85, x1: x0 + w, y1: c.y + FONT * 0.25 };
        let score = 0;
        if (box.x0 < 4 || box.x1 > W - 4 || box.y0 < 4 || box.y1 > H - 4) score += 1000;
        for (const p of placed) if (hit(box, p)) score += 100;
        boxes.forEach((o, i) => {
          if (nodes[i] !== n && hit(box, o)) score += 60;
        });
        score += Math.hypot(c.x - n.x, c.y - n.y) * 0.12 + c.far * 2;
        if (score < bestScore) {
          bestScore = score;
          best = c;
          if (score < 4 + c.far * 2) {
            // идеальный вариант
            placed.push(box);
            break;
          }
        }
      }
      if (best) {
        n.label = { x: best.x, y: best.y, anchor: best.anchor };
        if (best.far > 2) {
          const bx = best.anchor === "start" ? best.x - 4 : best.anchor === "end" ? best.x + 4 : best.x;
          n.label.leader = { x: bx, y: best.y - FONT * 0.35 };
        }
        if (bestScore >= 4 + best.far * 2) {
          const x0 = best.anchor === "start" ? best.x : best.anchor === "end" ? best.x - w : best.x - w / 2;
          placed.push({ x0, y0: best.y - FONT * 0.85, x1: x0 + w, y1: best.y + FONT * 0.25 });
        }
      }
      void h;
    }

    const g = rng(11);
    const stars = Array.from({ length: 36 }, () => ({ x: g() * W, y: g() * H, r: 0.7 + g() * 1.4, o: 0.1 + g() * 0.35 }));
    return { landPath, nodes, arcs, stars };
  }, [st, base]);

  if (!data) return null;
  const { landPath, nodes, arcs, stars } = data;
  const baseNode = nodes.find((n) => n.isBase);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="constellation" aria-label="Карта маршрутов">
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
      ))}
      <path d={landPath} className="land" />
      {arcs.map((a, i) => (
        <path key={i} d={a.d} fill="none" stroke="#e8c877" strokeWidth={a.w} strokeLinecap="round" opacity={a.o} />
      ))}
      {nodes.map(
        (n) =>
          n.label?.leader && (
            <line key={`ld-${n.iata}`} x1={n.x} y1={n.y} x2={n.label.leader.x} y2={n.label.leader.y} stroke="#dbe8ff" strokeOpacity=".5" strokeWidth="1.5" />
          ),
      )}
      {nodes
        .filter((n) => !n.isBase)
        .map((n) => (
          <g key={n.iata}>
            <circle cx={n.x} cy={n.y} r={n.r * 2.2} fill="#e8c877" opacity=".16" />
            <circle cx={n.x} cy={n.y} r={n.r} fill="#fff6d8" stroke="#e8c877" strokeWidth="2" />
          </g>
        ))}
      {baseNode && (
        <g>
          <circle cx={baseNode.x} cy={baseNode.y} r={baseNode.r * 2.8} fill="#f5e2a6" opacity=".2" />
          <circle cx={baseNode.x} cy={baseNode.y} r={baseNode.r} fill="#f5e2a6" stroke="#fff" strokeWidth="3" />
        </g>
      )}
      {nodes.map(
        (n) =>
          n.label && (
            <text key={`t-${n.iata}`} x={n.label.x} y={n.label.y} textAnchor={n.label.anchor} className={n.isBase ? "map-base" : "map-label"}>
              {labelText(n.city)}
            </text>
          ),
      )}
    </svg>
  );
}
