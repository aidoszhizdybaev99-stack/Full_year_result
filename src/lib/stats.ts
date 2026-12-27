import { airportOf, AIRPORTS, COUNTRIES, DEFAULT_TZ, distanceKm } from "./airports.ts";
import { codeInfo, GROUP_RU, type CodeGroup } from "./codes.ts";
import type { Leg } from "./parse.ts";
import { addDays, hhmmToMin, localToUtc } from "./time.ts";
import type { YearModel } from "./year.ts";

export interface Person {
  id: string;
  name: string;
  role: string;
  legs: number;
  days: number;
}

export interface MonthStat {
  month: string;
  flights: number;
  blockMin: number;
  daysFlown: number;
}

export interface YearStats {
  employee: YearModel["employee"];
  year: number;
  months: string[];
  missingMonths: string[];

  flights: number;
  positioningLegs: number;
  blockMin: number;
  nightMin?: number;
  km: number;
  earthLaps: number;
  daysFlown: number;

  airports: number;
  cities: number;
  countries: { code: string; name: string; landings: number }[];

  topDestinations: { iata: string; city: string; country: string; landings: number }[];
  topRoutes: { a: string; b: string; count: number }[];
  allRoutes: { a: string; b: string; count: number }[];
  visited: { iata: string; count: number }[];
  farthest?: { iata: string; city: string; km: number };
  longestLeg?: { leg: Leg; min: number };
  shortestLeg?: { leg: Leg; min: number };
  firstLeg?: Leg;
  lastLeg?: Leg;
  busiestDay?: { date: string; legs: number; dests: string[] };

  longestDuty?: { min: number; date: string; legs: number; report: string; release: string };
  earliestReport?: { time: string; date: string };
  latestRelease?: { time: string; date: string };

  byMonth: MonthStat[];
  busiestMonth?: MonthStat;

  longestLayover?: { station: string; city: string; min: number; arrUtc: number; depUtc: number; arrDate: string };
  longestStop?: { station: string; city: string; min: number; arrDate: string };
  layovers: number;
  airReturns: number;
  nightDuties: number;
  earliestMorning?: { time: string; date: string };
  topLayoverCities: { iata: string; city: string; count: number }[];

  dayTypes: { flown: number; off: number; standby: number; leave: number; sick: number; training: number; office: number; other: number; empty: number };
  codeCounts: { code: string; ru: string; group: CodeGroup; groupRu: string; count: number }[];
  longestWorkStreak: number;
  longestRestStreak: number;

  crew: {
    unique: number;
    top: Person[];
    captains: Person[];
    firstOfficers: Person[];
    cabin: Person[];
  };

  delays: { totalMin: number; worst?: { min: number; date: string }; dutiesWithDelay: number };
  memoReasons: { code: string; label: string; count: number }[];
  deicing: number;
  aircraft: { type: string; count: number }[];
  topFlights: { flight: string; count: number }[];
  weekdays: number[]; // пн..вс — рейсов
}

/** Роли лётного экипажа; всё остальное в составе — кабинный экипаж (IS, PU, FJ, FY …). */
const PILOT_ROLES = new Set(["CP", "FO", "SO", "RP", "FE", "CA", "PI"]);

const nameCase = (s: string) =>
  s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

/** «KAZEMISHIRAZI NIMA» → «Nima Kazemishirazi» */
export function prettyName(raw: string): string {
  const parts = raw.trim().split(/\s+/);
  if (parts.length < 2) return nameCase(raw);
  const [last, ...first] = parts;
  return nameCase([...first, last].join(" "));
}

const topN = <T>(m: Map<string, T>, n: number, key: (v: T) => number) =>
  [...m.entries()].sort((a, b) => key(b[1]) - key(a[1])).slice(0, n);

export function computeStats(model: YearModel): YearStats {
  const base = model.employee.base;
  const baseTz = airportOf(base)?.tz ?? DEFAULT_TZ;
  const own = model.legs.filter((l) => !l.positioning);
  const pos = model.legs.filter((l) => l.positioning);

  // ── налёт ────────────────────────────────────────────────────────────────
  const blockMin = own.reduce((s, l) => s + (l.blockMin ?? 0), 0);
  const nights = model.months.map((m) => model.totalsByMonth[m]?.nightMin);
  const nightMin = nights.every((n) => n !== undefined) ? (nights as number[]).reduce((a, b) => a + b, 0) : undefined;
  const km = Math.round(own.reduce((s, l) => s + distanceKm(l.orig, l.dest), 0));

  // ── направления ──────────────────────────────────────────────────────────
  const landings = new Map<string, number>();
  const stationsVisited = new Set<string>();
  const routes = new Map<string, number>();
  for (const l of own) {
    stationsVisited.add(l.orig);
    stationsVisited.add(l.dest);
    landings.set(l.dest, (landings.get(l.dest) ?? 0) + 1);
    const key = [l.orig, l.dest].sort().join("-");
    routes.set(key, (routes.get(key) ?? 0) + 1);
  }
  const outStations = [...stationsVisited].filter((s) => s !== base);
  const cityOf = (i: string) => airportOf(i)?.city ?? i;
  const countryOf = (i: string) => airportOf(i)?.country ?? "??";

  const topDestinations = topN(landings, 8, (v) => v)
    .filter(([i]) => i !== base)
    .slice(0, 6)
    .map(([iata, n]) => ({ iata, city: cityOf(iata), country: countryOf(iata), landings: n }));

  const topRoutes = topN(routes, 5, (v) => v).map(([k, count]) => {
    const [a, b] = k.split("-");
    return { a: a === base ? a : b === base ? b : a, b: a === base ? b : b === base ? a : b, count };
  });

  const allRoutes = [...routes.entries()].map(([k, count]) => {
    const [a, b] = k.split("-");
    return a === base || b !== base ? { a, b, count } : { a: b, b: a, count };
  });
  const visited = [...landings.entries()].map(([iata, count]) => ({ iata, count }));

  const countryLandings = new Map<string, number>();
  for (const [iata, n] of landings) {
    const c = countryOf(iata);
    countryLandings.set(c, (countryLandings.get(c) ?? 0) + n);
  }
  const countries = [...countryLandings.entries()]
    .filter(([c]) => c !== "??")
    .map(([code, n]) => ({ code, name: COUNTRIES[code] ?? code, landings: n }))
    .sort((a, b) => b.landings - a.landings);

  let farthest: YearStats["farthest"];
  for (const iata of outStations) {
    const d = distanceKm(base, iata);
    if (d > (farthest?.km ?? 0)) farthest = { iata, city: cityOf(iata), km: Math.round(d) };
  }

  const withBlock = own.filter((l) => l.blockMin && l.orig !== l.dest);
  const airReturns = own.filter((l) => l.orig === l.dest).length;
  const longestLeg = withBlock.length
    ? withBlock.reduce((a, b) => (b.blockMin! > a.blockMin! ? b : a))
    : undefined;
  const shortestLeg = withBlock.length
    ? withBlock.reduce((a, b) => (b.blockMin! < a.blockMin! ? b : a))
    : undefined;

  // ── дни ─────────────────────────────────────────────────────────────────
  const legsPerDay = new Map<string, Leg[]>();
  for (const l of own) {
    const arr = legsPerDay.get(l.depDate) ?? [];
    arr.push(l);
    legsPerDay.set(l.depDate, arr);
  }
  const busiest = [...legsPerDay.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  const busiestDay = busiest
    ? { date: busiest[0], legs: busiest[1].length, dests: [...new Set(busiest[1].map((l) => l.dest))] }
    : undefined;

  // даты, в которые был полёт (вылет или прилёт)
  const flownDates = new Set<string>();
  for (const l of own) {
    flownDates.add(l.depDate);
    if (l.arrDate) flownDates.add(l.arrDate);
  }
  const codesByDate = new Map<string, Set<string>>();
  for (const c of model.codes) {
    const s = codesByDate.get(c.date) ?? new Set();
    s.add(c.code);
    codesByDate.set(c.date, s);
  }
  const allDays = model.months.flatMap((m) => model.daysByMonth[m] ?? []);
  const dayTypes = { flown: 0, off: 0, standby: 0, leave: 0, sick: 0, training: 0, office: 0, other: 0, empty: 0 };
  const dayKind = new Map<string, "flown" | "rest" | "other">();
  for (const d of allDays) {
    if (flownDates.has(d)) {
      dayTypes.flown++;
      dayKind.set(d, "flown");
      continue;
    }
    const cs = [...(codesByDate.get(d) ?? [])];
    if (!cs.length) {
      dayTypes.empty++;
      dayKind.set(d, "rest");
      continue;
    }
    const groups = cs.map((c) => codeInfo(c, model.legend).group);
    const g = groups.find((x) => x !== "standby") ?? groups[0];
    dayTypes[g]++;
    dayKind.set(d, g === "off" || g === "leave" || g === "sick" ? "rest" : "other");
  }

  const codeMap = new Map<string, number>();
  const seenCodeDay = new Set<string>();
  for (const c of model.codes) {
    const k = `${c.code}|${c.date}`;
    if (seenCodeDay.has(k)) continue;
    seenCodeDay.add(k);
    codeMap.set(c.code, (codeMap.get(c.code) ?? 0) + 1);
  }
  const codeCounts = [...codeMap.entries()]
    .map(([code, count]) => {
      const info = codeInfo(code, model.legend);
      return { code, ru: info.ru, group: info.group, groupRu: GROUP_RU[info.group], count };
    })
    .sort((a, b) => b.count - a.count);

  let longestWorkStreak = 0;
  let longestRestStreak = 0;
  let w = 0;
  let r = 0;
  for (const d of allDays) {
    const k = dayKind.get(d);
    w = k === "flown" ? w + 1 : 0;
    r = k === "rest" ? r + 1 : 0;
    longestWorkStreak = Math.max(longestWorkStreak, w);
    longestRestStreak = Math.max(longestRestStreak, r);
  }

  // ── по месяцам ───────────────────────────────────────────────────────────
  const byMonth: MonthStat[] = model.months.map((m) => {
    const ls = own.filter((l) => l.depDate.startsWith(m));
    const days = new Set(ls.map((l) => l.depDate));
    return { month: m, flights: ls.length, blockMin: ls.reduce((s, l) => s + (l.blockMin ?? 0), 0), daysFlown: days.size };
  });
  const busiestMonth = byMonth.length ? byMonth.reduce((a, b) => (b.blockMin > a.blockMin ? b : a)) : undefined;

  // ── смены ────────────────────────────────────────────────────────────────
  let longestDuty: YearStats["longestDuty"];
  let earliestReport: YearStats["earliestReport"];
  let latestRelease: YearStats["latestRelease"];
  let nightDuties = 0;
  let earliestMorning: YearStats["earliestMorning"];
  let delayTotal = 0;
  let delayWorst: { min: number; date: string } | undefined;
  let dutiesWithDelay = 0;
  for (const d of model.duties) {
    if (d.report && d.release && d.releaseDate) {
      const a = localToUtc(d.startDate, d.report, baseTz);
      let b = localToUtc(d.releaseDate, d.release, baseTz);
      if (b <= a) b += 86400000;
      const min = Math.round((b - a) / 60000);
      if (min < 20 * 60 && min > 0 && d.legIds.length > 0 && min > (longestDuty?.min ?? 0)) {
        longestDuty = { min, date: d.startDate, legs: d.legIds.length, report: d.report, release: d.release };
      }
    }
    if (d.report && d.legIds.length > 0) {
      const m = hhmmToMin(d.report);
      if (m >= 21 * 60 || m < 3 * 60) nightDuties++;
      else if (!earliestMorning || m < hhmmToMin(earliestMorning.time)) earliestMorning = { time: d.report, date: d.startDate };
      if (!earliestReport || m < hhmmToMin(earliestReport.time)) earliestReport = { time: d.report, date: d.startDate };
    }
    if (d.release && d.releaseDate && d.legIds.length > 0) {
      // «самый поздний» — ближе всего к полуночи, но до неё (после полуночи — уже новая ночь)
      const m = hhmmToMin(d.release);
      if (m >= 18 * 60 && (!latestRelease || m > hhmmToMin(latestRelease.time))) latestRelease = { time: d.release, date: d.releaseDate };
    }
    if (d.delayMin) {
      delayTotal += d.delayMin;
      dutiesWithDelay++;
      if (!delayWorst || d.delayMin > delayWorst.min) delayWorst = { min: d.delayMin, date: d.startDate };
    }
  }

  // ── layover ──────────────────────────────────────────────────────────────
  const trainingDates = new Set(
    model.codes.filter((c) => ["training", "office"].includes(codeInfo(c.code, model.legend).group)).map((c) => c.date),
  );
  let longestLayover: YearStats["longestLayover"];
  let layovers = 0;
  let longestStop: YearStats["longestStop"];
  const layoverCities = new Map<string, number>();
  const trip = model.legs.filter((l) => l.arrUtc !== undefined);
  for (let i = 0; i + 1 < trip.length; i++) {
    const a = trip[i];
    const b = trip[i + 1];
    if (a.dest !== b.orig || a.dest === base) continue;
    const gap = Math.round((b.depUtc - a.arrUtc!) / 60000);
    if (gap < 0 || gap > 72 * 60) continue;
    // обучение между рейсами — это не layover
    let training = false;
    for (let d = a.arrDate!; d <= b.depDate; d = addDays(d, 1)) if (trainingDates.has(d)) training = true;
    if (training) continue;
    if (!longestStop || gap > longestStop.min) longestStop = { station: a.dest, city: cityOf(a.dest), min: gap, arrDate: a.arrDate! };
    if (gap < 6 * 60) continue;
    layovers++;
    layoverCities.set(a.dest, (layoverCities.get(a.dest) ?? 0) + 1);
    if (!longestLayover || gap > longestLayover.min) {
      longestLayover = { station: a.dest, city: cityOf(a.dest), min: gap, arrUtc: a.arrUtc!, depUtc: b.depUtc, arrDate: a.arrDate! };
    }
  }
  const topLayoverCities = topN(layoverCities, 3, (v) => v).map(([iata, count]) => ({ iata, city: cityOf(iata), count }));

  // ── экипаж ───────────────────────────────────────────────────────────────
  const people = new Map<string, { name: string; roles: Map<string, number>; legs: number; days: Set<string> }>();
  for (const l of own) {
    for (const c of l.crew) {
      if (c.id === model.employee.id || c.deadhead) continue;
      const p = people.get(c.id) ?? { name: c.name, roles: new Map(), legs: 0, days: new Set<string>() };
      p.legs++;
      p.days.add(l.depDate);
      p.roles.set(c.role, (p.roles.get(c.role) ?? 0) + 1);
      people.set(c.id, p);
    }
  }
  const list: Person[] = [...people.entries()].map(([id, p]) => ({
    id,
    name: prettyName(p.name),
    role: [...p.roles.entries()].sort((a, b) => b[1] - a[1])[0][0],
    legs: p.legs,
    days: p.days.size,
  }));
  const byTogether = (a: Person, b: Person) => b.days - a.days || b.legs - a.legs;
  const top = (roles: string[] | null, n: number) =>
    list.filter((p) => (roles ? roles.includes(p.role) : true)).sort(byTogether).slice(0, n);

  // ── мемо ─────────────────────────────────────────────────────────────────
  const reasons = new Map<string, { label: string; count: number }>();
  let deicing = 0;
  for (const m of model.memos) {
    if (!model.months.includes(m.date.slice(0, 7))) continue;
    if (/de-?icing/i.test(m.text)) deicing++;
    for (const mm of m.text.matchAll(/DL(\d+):\s*(.*?)(?=\s+DL\d+:|$)/g)) {
      const code = `DL${mm[1]}`;
      const label = mm[2].replace(/\s*\(.*$/, "").replace(/[:.\s]+$/, "").trim();
      const cur = reasons.get(code) ?? { label, count: 0 };
      cur.count++;
      reasons.set(code, cur);
    }
  }
  const memoReasons = [...reasons.entries()]
    .map(([code, v]) => ({ code, label: v.label, count: v.count }))
    .sort((a, b) => b.count - a.count);

  const aircraft = new Map<string, number>();
  const flightsCount = new Map<string, number>();
  const weekdays = [0, 0, 0, 0, 0, 0, 0];
  for (const l of own) {
    if (l.aircraft) aircraft.set(l.aircraft, (aircraft.get(l.aircraft) ?? 0) + 1);
    flightsCount.set(l.flight, (flightsCount.get(l.flight) ?? 0) + 1);
    weekdays[(new Date(`${l.depDate}T12:00:00Z`).getUTCDay() + 6) % 7]++;
  }

  return {
    employee: model.employee,
    year: model.year,
    months: model.months,
    missingMonths: model.missingMonths,
    flights: own.length,
    positioningLegs: pos.length,
    blockMin,
    nightMin,
    km,
    earthLaps: km / 40075,
    daysFlown: dayTypes.flown,
    airports: stationsVisited.size,
    cities: new Set([...stationsVisited].map(cityOf)).size,
    countries,
    topDestinations,
    topRoutes,
    allRoutes,
    visited,
    farthest,
    longestLeg: longestLeg ? { leg: longestLeg, min: longestLeg.blockMin! } : undefined,
    shortestLeg: shortestLeg ? { leg: shortestLeg, min: shortestLeg.blockMin! } : undefined,
    firstLeg: own[0],
    lastLeg: own[own.length - 1],
    busiestDay,
    longestDuty,
    earliestReport,
    latestRelease,
    byMonth,
    busiestMonth,
    longestLayover,
    layovers,
    longestStop,
    airReturns,
    nightDuties,
    earliestMorning,
    topLayoverCities,
    dayTypes,
    codeCounts,
    longestWorkStreak,
    longestRestStreak,
    crew: {
      unique: list.length,
      top: top(null, 5),
      captains: top(["CP"], 3),
      firstOfficers: top(["FO"], 3),
      cabin: list
        .filter((p) => !PILOT_ROLES.has(p.role))
        .sort(byTogether)
        .slice(0, 5),
    },
    delays: { totalMin: delayTotal, worst: delayWorst, dutiesWithDelay },
    memoReasons,
    deicing,
    aircraft: [...aircraft.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
    topFlights: topN(flightsCount, 3, (v) => v).map(([flight, count]) => ({ flight, count })),
    weekdays,
  };
}

export { AIRPORTS };
