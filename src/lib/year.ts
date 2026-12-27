import { airportOf, DEFAULT_TZ } from "./airports.ts";
import { fmtDuration } from "./time.ts";
import {
  carrierOf,
  fillLegTimes,
  findCrew,
  type DayCode,
  type Duty,
  type Leg,
  type Memo,
  type ParsedMonth,
} from "./parse.ts";

export interface YearModel {
  employee: ParsedMonth["employee"];
  year: number;
  months: string[]; // YYYY-MM, по порядку
  missingMonths: string[]; // пропуски между первым и последним месяцем
  legs: Leg[]; // все рейсы по времени вылета
  duties: (Duty & { monthKey: string })[];
  codes: DayCode[];
  memos: Memo[];
  legend: Record<string, string>;
  totalsByMonth: Record<string, ParsedMonth["totals"]>;
  daysByMonth: Record<string, string[]>;
  warnings: string[];
  /** Сверка налёта, посчитанного сайтом, с «Block Hours» из самих файлов. */
  checks: BlockCheck[];
}

export interface BlockCheck {
  month: string;
  calcMin: number;
  pdfMin: number;
  diffMin: number;
  ok: boolean;
}

/** Допуск: рейс на стыке месяцев оценивается по медиане маршрута. */
const BLOCK_TOLERANCE_MIN = 5;

function median(xs: number[]): number | undefined {
  if (!xs.length) return undefined;
  const s = xs.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/** Склеивает помесячные разборы в модель года. */
export function combineMonths(parsed: ParsedMonth[]): YearModel {
  if (!parsed.length) throw new Error("Нет данных");
  // один месяц — один файл (последний загруженный перекрывает)
  const byMonth = new Map<string, ParsedMonth>();
  for (const p of parsed) byMonth.set(p.month, p);
  const months = [...byMonth.keys()].sort();
  const list = months.map((m) => byMonth.get(m)!);

  const employee = list[0].employee;
  const warnings: string[] = [];
  for (const p of list) {
    if (p.employee.id !== employee.id) {
      warnings.push(`Файл ${p.fileName ?? p.month} относится к другому сотруднику (${p.employee.id}) — он пропущен.`);
    }
  }
  const mine = list.filter((p) => p.employee.id === employee.id);
  const baseTz = airportOf(employee.base)?.tz ?? DEFAULT_TZ;

  const legs: Leg[] = [];
  const duties: YearModel["duties"] = [];
  const codes: DayCode[] = [];
  const memos: Memo[] = [];
  const legend: Record<string, string> = {};
  const totalsByMonth: YearModel["totalsByMonth"] = {};
  const daysByMonth: YearModel["daysByMonth"] = {};

  // Все leg.id уникальны внутри месяца, сделаем глобальные dutyId
  let dutyOffset = 0;
  for (let i = 0; i < mine.length; i++) {
    const p = mine[i];
    for (const d of p.duties) duties.push({ ...d, id: d.id + dutyOffset, monthKey: p.month });
    for (const l of p.legs) legs.push({ ...l, dutyId: l.dutyId + dutyOffset });
    codes.push(...p.codes);
    memos.push(...p.memos);
    Object.assign(legend, p.legend);
    totalsByMonth[p.month] = p.totals;
    daysByMonth[p.month] = p.days;
    warnings.push(...p.warnings.map((w) => `${p.month}: ${w}`));

    // рейс, пересёкший границу месяцев
    if (p.trailing) {
      const next = mine[i + 1];
      const t = p.trailing;
      const lead = next && next.month === nextMonth(p.month) ? next.leading : undefined;
      const prevLegs = p.legs.filter((l) => l.dutyId === t.dutyId);
      const last = prevLegs[prevLegs.length - 1];
      const dest = lead?.dest ?? (last && last.dest === t.orig ? last.orig : employee.base);
      const leg: Leg = {
        id: `${p.month}-trail`,
        flight: t.flight,
        carrier: carrierOf(t.flight),
        positioning: false,
        orig: t.orig,
        dest,
        depDate: t.depDate,
        depTime: t.depTime,
        arrDate: lead?.arrDate,
        arrTime: lead?.arrTime,
        depUtc: 0,
        aircraft: lead?.aircraft ?? "F320",
        dutyId: t.dutyId + dutyOffset,
        crew: [],
      };
      fillLegTimes(leg, baseTz, new Set());
      if (leg.blockMin === undefined) {
        // продолжение не пришло — оцениваем по медиане такого же маршрута
        const same = legs.filter((l) => l.orig === leg.orig && l.dest === leg.dest && l.blockMin);
        const med = median(same.map((l) => l.blockMin!));
        if (med) {
          leg.blockMin = med;
          leg.arrUtc = leg.depUtc + med * 60000;
          leg.estimated = true;
        }
      }
      leg.crew = findCrew(leg, p.crewTable);
      legs.push(leg);
    }
    dutyOffset += p.duties.length;
  }
  legs.sort((a, b) => a.depUtc - b.depUtc);

  const checks: BlockCheck[] = [];
  for (const p of mine) {
    const pdfMin = p.totals.blockMin;
    if (pdfMin === undefined) continue;
    const calcMin = legs
      .filter((l) => !l.positioning && l.depDate.startsWith(p.month))
      .reduce((s, l) => s + (l.blockMin ?? 0), 0);
    let diffMin = calcMin - pdfMin;
    // Рейс на стыке месяцев: уточняем его длительность по итогу файла, если расхождение небольшое.
    const est = legs.find((l) => l.estimated && l.depDate.startsWith(p.month));
    if (est && est.blockMin !== undefined && diffMin !== 0 && Math.abs(diffMin) <= 20) {
      est.blockMin -= diffMin;
      est.arrUtc = est.depUtc + est.blockMin * 60000;
      diffMin = 0;
    }
    const ok = Math.abs(diffMin) <= BLOCK_TOLERANCE_MIN;
    checks.push({ month: p.month, calcMin: pdfMin + diffMin, pdfMin, diffMin, ok });
    if (!ok) {
      warnings.unshift(
        `Проверка налёта не сошлась за ${p.month}: в файле ${fmtDuration(pdfMin)}, по расчёту сайта ${fmtDuration(pdfMin + diffMin)}. Цифры за этот месяц могут быть неточными.`,
      );
    }
  }

  const allMonths = mine.map((p) => p.month);
  const missingMonths: string[] = [];
  for (let m = allMonths[0]; m < allMonths[allMonths.length - 1]; m = nextMonth(m)) {
    if (!allMonths.includes(m)) missingMonths.push(m);
  }

  return {
    employee,
    year: Number(allMonths[0].slice(0, 4)),
    months: allMonths,
    missingMonths,
    legs,
    duties,
    codes,
    memos,
    legend,
    totalsByMonth,
    daysByMonth,
    warnings,
    checks,
  };
}

export function nextMonth(m: string): string {
  const [y, mo] = m.split("-").map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
}
