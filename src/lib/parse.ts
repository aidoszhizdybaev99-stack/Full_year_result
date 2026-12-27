import { airportOf, DEFAULT_TZ } from "./airports.ts";
import { IGNORED_TOKENS } from "./codes.ts";
import { addDays, hhmmToMin, localToUtc, utcDateOf } from "./time.ts";
import type { TextItem } from "./types.ts";

export interface CrewMember {
  role: string; // CP, FO, IS, LI, FY ...
  id: string;
  name: string;
  deadhead: boolean;
}

export interface Leg {
  id: string;
  flight: string;
  carrier: string;
  /** true — пассажирский перелёт (positioning / deadhead), не рабочий рейс */
  positioning: boolean;
  orig: string;
  dest: string;
  depDate: string;
  depTime: string;
  arrDate?: string;
  arrTime?: string;
  depUtc: number;
  arrUtc?: number;
  blockMin?: number;
  aircraft?: string;
  dutyId: number;
  crew: CrewMember[];
  /** длительность рейса оценена, а не прочитана из файла */
  estimated?: boolean;
}

export interface Duty {
  id: number;
  startDate: string;
  report?: string;
  release?: string;
  releaseDate?: string;
  delayMin?: number;
  legIds: string[];
}

export interface DayCode {
  code: string;
  date: string;
  from?: string;
  to?: string;
}

export interface Memo {
  date: string; // ISO (UTC-дата)
  flight: string;
  text: string;
}

/** Рейс, начавшийся в конце месяца: окончание — в начале следующего файла. */
export interface TrailingLeg {
  flight: string;
  orig: string;
  depDate: string;
  depTime: string;
  dutyId: number;
}

/** Продолжение рейса из прошлого месяца («↓ ALA A00:43») в начале файла. */
export interface LeadingLeg {
  dest: string;
  arrDate?: string;
  arrTime?: string;
  aircraft?: string;
}

export interface ParsedMonth {
  fileName?: string;
  period: { from: string; to: string };
  month: string; // YYYY-MM
  employee: { id: string; name: string; base: string; role: string; fleet: string };
  days: string[];
  codes: DayCode[];
  legs: Leg[];
  duties: Duty[];
  memos: Memo[];
  legend: Record<string, string>;
  totals: { blockMin?: number; nightMin?: number };
  crewTable: Record<string, CrewMember[]>;
  trailing?: TrailingLeg;
  leading?: LeadingLeg;
  warnings: string[];
}

const TIME = /^A?(\d\d):(\d\d)$/;
const FLIGHT = /^(?:[A-Z]{2}\d{2,4}|\d{2,4})[A-Z]?$/;
const STATION = /^[A-Z]{3}$/;
const CODE = /^[A-Z][A-Z0-9_]{1,5}$/;
const INDICATOR = /^[MRSvl(),*\s]{1,6}$/;
const DATE_FULL = /^(\d\d)\/(\d\d)\/(\d{4})$/;

const isoFromDMY = (d: string, m: string, y: string) => `${y}-${m}-${d}`;

export class ParseError extends Error {}

/** Заполняет UTC-время и длительность рейса; возвращает неизвестные станции. */
export function fillLegTimes(l: Leg, baseTz: string, unknown: Set<string>): void {
  const tzOf = (iata: string) => {
    const a = airportOf(iata);
    if (!a) unknown.add(iata);
    return a?.tz ?? baseTz;
  };
  l.depUtc = localToUtc(l.depDate, l.depTime, tzOf(l.orig));
  if (l.arrTime && l.arrDate) {
    let arr = localToUtc(l.arrDate, l.arrTime, tzOf(l.dest));
    // дата прилёта могла быть показана в колонке вылета — поправим
    for (let k = 0; k < 2 && arr <= l.depUtc; k++) {
      l.arrDate = addDays(l.arrDate, 1);
      arr = localToUtc(l.arrDate, l.arrTime, tzOf(l.dest));
    }
    l.arrUtc = arr;
    l.blockMin = Math.round((arr - l.depUtc) / 60000);
  }
}

/** Подбирает экипаж: ключ — UTC-дата вылета + номер рейса (±1 день на всякий случай). */
export function findCrew(l: Leg, table: Record<string, CrewMember[]>): CrewMember[] {
  const d0 = utcDateOf(l.depUtc);
  for (const d of [d0, addDays(d0, -1), addDays(d0, 1), l.depDate]) {
    const c = table[`${d}|${l.flight}`];
    if (c) return c;
  }
  return [];
}

export function carrierOf(flight: string): string {
  return flight.match(/^([A-Z]{2})/)?.[1] ?? "KC";
}

/** Разбор одного PDF «Personal Crew Schedule Report». */
export function parseSchedule(items: TextItem[], fileName?: string): ParsedMonth {
  const warnings: string[] = [];

  // ── шапка ────────────────────────────────────────────────────────────────
  const periodItem = items.find((i) => /^\d\d\/\d\d\/\d{4} - \d\d\/\d\d\/\d{4}/.test(i.str));
  if (!periodItem) throw new ParseError("Не найден период отчёта — похоже, это не Personal Crew Schedule Report.");
  const pm = periodItem.str.match(/^(\d\d)\/(\d\d)\/(\d{4}) - (\d\d)\/(\d\d)\/(\d{4})/)!;
  const period = {
    from: isoFromDMY(pm[1], pm[2], pm[3]),
    to: isoFromDMY(pm[4], pm[5], pm[6]),
  };

  // Строка «номер ИМЯ ФАМИЛИЯ БАЗА-ПОЗИЦИЯ-ФЛОТ». PDF может отдать её одним куском или несколькими —
  // поэтому склеиваем элементы первой страницы по строкам (одинаковая высота y).
  const WHO = /^(\d+)\s+(.+?)\s+([A-Z]{3})\s*[-–—]\s*([A-Z0-9]+)(?:\s*[-–—]\s*([A-Z0-9]+))?\s*$/;
  const lines = new Map<number, TextItem[]>();
  for (const it of items.filter((i) => i.page === 1)) {
    const key = [...lines.keys()].find((y) => Math.abs(y - it.y) <= 2) ?? it.y;
    lines.set(key, [...(lines.get(key) ?? []), it]);
  }
  let wm: RegExpMatchArray | null = null;
  for (const [, row] of [...lines.entries()].sort((a, b) => b[0] - a[0])) {
    const text = row
      .sort((a, b) => a.x - b.x)
      .map((i) => i.str)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    wm = text.match(WHO);
    if (wm) break;
  }
  if (!wm) throw new ParseError("Не найдена строка с сотрудником (номер, имя, база).");
  const employee = { id: wm[1], name: wm[2], base: wm[3], role: wm[4], fleet: wm[5] ?? "" };
  const baseTz = airportOf(employee.base)?.tz ?? DEFAULT_TZ;

  // ── сетка по дням ────────────────────────────────────────────────────────
  const p1 = items.filter((i) => i.page === 1);
  const heads = p1.filter((i) => /^\d\d\/\d\d$/.test(i.str));
  if (heads.length === 0) throw new ParseError("Не найдена сетка с днями месяца.");
  const headY = Math.max(...heads.map((h) => h.y));
  const cols = heads
    .filter((h) => Math.abs(h.y - headY) < 3)
    .sort((a, b) => a.x - b.x)
    .map((h) => {
      const [d, m] = h.str.split("/");
      return { date: `${pm[3]}-${m}-${d}`, cx: h.x + h.w / 2 };
    });
  const colWidth = cols.length > 1 ? (cols[cols.length - 1].cx - cols[0].cx) / (cols.length - 1) : 26;

  const totalsHead = p1.find((i) => i.str === "Total Hours and Statistics");
  const gridBottom = totalsHead ? totalsHead.y : -Infinity;
  const grid = p1.filter((i) => i.y < headY - 12 && i.y > gridBottom && !INDICATOR.test(i.str));

  const byDay = new Map<string, TextItem[]>(cols.map((c) => [c.date, []]));
  for (const it of grid) {
    const cx = it.x + it.w / 2;
    let best = cols[0];
    for (const c of cols) if (Math.abs(c.cx - cx) < Math.abs(best.cx - cx)) best = c;
    if (Math.abs(best.cx - cx) <= colWidth * 0.55) byDay.get(best.date)!.push(it);
  }

  // ── автомат разбора токенов ─────────────────────────────────────────────
  const monthKey = period.from.slice(0, 7);
  const legs: Leg[] = [];
  const duties: Duty[] = [];
  const codes: DayCode[] = [];
  let leading: LeadingLeg | undefined;
  let trailing: TrailingLeg | undefined;

  type OpenLeg = {
    flight: string;
    lead?: boolean;
    depDate?: string;
    depTime?: string;
    orig?: string;
    dest?: string;
    arrDate?: string;
    arrTime?: string;
    aircraft?: string;
  };
  let leg: OpenLeg | null = null;
  let duty: Duty | null = null;
  let curCode: DayCode | null = null;
  let expectDelay = false;

  const newDuty = (date: string): Duty => {
    const d: Duty = { id: duties.length, startDate: date, legIds: [] };
    duties.push(d);
    return d;
  };

  const closeLeg = (day: string, endOfMonth = false) => {
    if (!leg) return;
    const l = leg;
    leg = null;
    if (l.lead) {
      if (l.dest) leading = { dest: l.dest, arrDate: l.arrDate, arrTime: l.arrTime, aircraft: l.aircraft };
      return;
    }
    if (!(l.orig && l.dest && l.depTime && l.depDate)) {
      if (endOfMonth && l.orig && l.depTime && l.depDate) {
        if (!duty || duty.release) duty = newDuty(l.depDate);
        trailing = { flight: l.flight, orig: l.orig, depDate: l.depDate, depTime: l.depTime, dutyId: duty.id };
      } else {
        warnings.push(`Неполный рейс ${l.flight} (${day}) пропущен`);
      }
      return;
    }
    if (!duty || duty.release) duty = newDuty(l.depDate);
    const carrier = carrierOf(l.flight);
    const leg2: Leg = {
      id: `${monthKey}-${legs.length}`,
      flight: l.flight,
      carrier,
      // у рабочих рейсов в сетке указан тип ВС «[F320]», у пассажирских перелётов — нет
      positioning: !l.aircraft,
      orig: l.orig,
      dest: l.dest,
      depDate: l.depDate,
      depTime: l.depTime,
      arrDate: l.arrDate,
      arrTime: l.arrTime,
      depUtc: 0,
      aircraft: l.aircraft,
      dutyId: duty.id,
      crew: [],
    };
    legs.push(leg2);
    duty.legIds.push(leg2.id);
  };

  for (const col of cols) {
    const day = col.date;
    const toks = byDay.get(day)!.sort((a, b) => b.y - a.y);
    for (const tk of toks) {
      // «*NQZ» — станция со специальной активностью; звёздочка не нужна
      const s = tk.str.length > 1 && tk.str.startsWith("*") ? tk.str.slice(1) : tk.str;
      if (s === "→" || s === "↓") continue;

      if (s === "Delay") {
        closeLeg(day);
        expectDelay = true;
        curCode = null;
        continue;
      }
      const tm = s.match(TIME);
      if (tm) {
        const hhmm = `${tm[1]}:${tm[2]}`;
        if (expectDelay) {
          expectDelay = false;
          if (duty) duty.delayMin = hhmmToMin(hhmm);
          continue;
        }
        if (tk.bold) {
          closeLeg(day);
          curCode = null;
          if (duty && !duty.release && duty.legIds.length > 0) {
            duty.release = hhmm;
            duty.releaseDate = day;
          }
          else {
            duty = newDuty(day);
            duty.report = hhmm;
          }
          continue;
        }
        if (leg?.lead) {
          if (!leg.arrTime) {
            leg.arrTime = hhmm;
            leg.arrDate = day;
          }
        } else if (leg && leg.depTime === undefined) {
          leg.depTime = hhmm;
          leg.depDate = day;
        } else if (leg && leg.dest && leg.arrTime === undefined) {
          leg.arrTime = hhmm;
          leg.arrDate = day;
        } else if (curCode) {
          if (!curCode.from) curCode.from = hhmm;
          else if (!curCode.to) curCode.to = hhmm;
        }
        continue;
      }
      if (/^\[.*\]$/.test(s)) {
        if (leg) {
          leg.aircraft = s.slice(1, -1);
          closeLeg(day);
        }
        continue;
      }
      if (FLIGHT.test(s) && !(leg && leg.orig && !leg.dest)) {
        closeLeg(day);
        curCode = null;
        expectDelay = false;
        leg = { flight: s };
        continue;
      }
      if (STATION.test(s) && leg && !leg.lead && (!leg.orig || !leg.dest)) {
        if (!leg.orig) leg.orig = s;
        else leg.dest = s;
        continue;
      }
      // Хвост рейса, начатого в прошлом месяце: «↓ ALA A00:43 [F320]» в самом начале файла.
      if (!leg && legs.length === 0 && !leading && STATION.test(s) && airportOf(s)) {
        leg = { flight: "", lead: true, dest: s };
        continue;
      }
      if (CODE.test(s) && !IGNORED_TOKENS.has(s)) {
        closeLeg(day);
        curCode = { code: s, date: day };
        codes.push(curCode);
        continue;
      }
    }
  }
  closeLeg(period.to, true);

  // ── время в UTC ──────────────────────────────────────────────────────────
  const unknown = new Set<string>();
  for (const l of legs) fillLegTimes(l, baseTz, unknown);
  if (unknown.size) warnings.push(`Нет данных об аэропортах: ${[...unknown].join(", ")}`);

  // ── потоковые таблицы: экипаж, мемо, легенда ────────────────────────────
  const legend: Record<string, string> = {};
  const memos: Memo[] = [];
  const crewTable: Record<string, CrewMember[]> = {};

  const SKIP = [/^AIR ASTANA$/, /^Personal Crew Schedule Report$/, /^\d\d\/\d\d\/\d{4} - \d\d\/\d\d\/\d{4}/, /^Generated on/, /^Page \d+ of \d+$/, /^[A-Z][a-z]{2} \d+, \d{4}/];
  const STOP = new Set(["Memos", "Expiry Dates", "Other Crew", "Total Hours and Statistics", "Duty Codes", "Indicators"]);
  const HEADERS = new Set(["Date", "Duty", "Details", "Category", "Memo"]);
  let rowDate = "";
  let rowCells: string[] = [];
  let inLegend = false;

  // Строки таблиц определяем по содержимому, а не по заголовкам: на переносе страницы заголовка может не быть.
  const flushRow = () => {
    if (rowDate) {
      const text = rowCells.join(" ").replace(/\s+/g, " ").trim();
      const mm = text.match(/^Flight (\S+) - .*?memo\s*(.*)$/i);
      if (mm) {
        memos.push({ date: rowDate, flight: mm[1], text: mm[2] });
      } else {
        const cm = text.match(/^(\S+)\s+([A-Z]{2} - .*)$/);
        if (cm) crewTable[`${rowDate}|${cm[1]}`] = parseCrew(cm[2]);
      }
    }
    rowDate = "";
    rowCells = [];
  };

  for (const it of items) {
    const s = it.str;
    if (SKIP.some((r) => r.test(s))) continue;
    if (s === "Descriptions") {
      flushRow();
      inLegend = true;
      continue;
    }
    if (STOP.has(s)) {
      flushRow();
      continue;
    }
    if (inLegend) {
      if (it.x < 400) {
        const lm = s.match(/^([A-Z][A-Z0-9_]{1,5})\s+-\s+(.+)$/);
        if (lm) legend[lm[1]] = lm[2];
      }
      continue;
    }
    if (HEADERS.has(s) && it.bold) {
      flushRow();
      continue;
    }
    const dm = it.x < 60 ? s.match(DATE_FULL) : null;
    if (dm) {
      flushRow();
      rowDate = isoFromDMY(dm[1], dm[2], dm[3]);
      continue;
    }
    if (rowDate) rowCells.push(s);
  }
  flushRow();

  for (const l of legs) l.crew = findCrew(l, crewTable);

  // ── итоги в шапке (значения могут уехать на 2-ю страницу) ─────────────────
  const totals: ParsedMonth["totals"] = {};
  const iTot = items.findIndex((i) => i.str === "Total Hours and Statistics");
  if (iTot >= 0) {
    const labels = items.slice(iTot, iTot + 6).filter((i) => i.str === "Block Hours" || i.str === "Night Hours");
    const vals: TextItem[] = [];
    for (const it of items.slice(iTot + 1)) {
      if (it.str === "Other Crew" || it.str === "Memos") break;
      if (/^\d+:\d\d$/.test(it.str)) vals.push(it);
      if (vals.length >= 2) break;
    }
    for (const lab of labels) {
      const v = vals.slice().sort((a, b) => Math.abs(a.x - lab.x) - Math.abs(b.x - lab.x))[0];
      if (!v) continue;
      if (lab.str === "Block Hours") totals.blockMin = hhmmToMin(v.str);
      else totals.nightMin = hhmmToMin(v.str);
    }
  }

  return {
    period,
    month: monthKey,
    employee,
    days: cols.map((c) => c.date),
    codes,
    legs,
    duties,
    memos,
    legend,
    totals,
    crewTable,
    trailing,
    leading,
    warnings,
    fileName,
  };
}

export function parseCrew(text: string): CrewMember[] {
  const out: CrewMember[] = [];
  for (const part of text.split("|")) {
    const m = part.trim().match(/^([A-Z]{2})\s*-\s*(?:(DHC)\s*-\s*)?(\d+)\s*-\s*(.+)$/);
    if (m) out.push({ role: m[1], deadhead: m[2] === "DHC", id: m[3], name: m[4].trim() });
  }
  return out;
}
