import { cityName } from "./airports.ts";
import { fmtHM, fmtInt, plural } from "./format.ts";
import type { YearStats } from "./stats.ts";

export interface Persona {
  title: string;
  blurb: string;
}

/** «Характер года» — правила на основе статистики (без нейросети). */
export function persona(st: YearStats): Persona {
  const base = st.employee.base;
  const top = st.topRoutes[0];
  const share = top && st.flights ? top.count / st.flights : 0;
  const foreign = st.countries.filter((c) => c.code !== "KZ").reduce((s, c) => s + c.landings, 0);

  if (top && share >= 0.2) {
    return {
      title: `Маятник ${cityName(top.a)} — ${cityName(top.b)}`,
      blurb: `Каждый пятый рейс — одна и та же трасса: ${top.count} раз туда-обратно. Дорогу можно найти с закрытыми глазами.`,
    };
  }
  if (foreign >= 10) {
    return {
      title: "Гражданин мира",
      blurb: `${foreign} посадок за границей — паспорт в этом году отработал на совесть.`,
    };
  }
  if (st.airports >= 15) {
    return {
      title: "Коллекционер аэропортов",
      blurb: `${st.airports} разных аэропортов за год. Карта в голове — лучше любого навигатора.`,
    };
  }
  if (st.nightDuties >= 5) {
    return {
      title: "Ночной экспресс",
      blurb: `${st.nightDuties} ночных смен: когда город спит, самолёт — работает.`,
    };
  }
  return {
    title: `Душа базы ${base}`,
    blurb: `${fmtInt(st.flights)} ${plural(st.flights, ["рейс", "рейса", "рейсов"])} и ${fmtHM(st.blockMin)} часов в небе — крепкий рабочий год.`,
  };
}

export function newYearWish(year: number): string {
  return `С Новым ${year + 1} годом! Пусть погода будет CAVOK, рейсы — по расписанию, а смены — с хорошим экипажем.`;
}

/** Русские названия кодов задержек (DLxx) из заметок по рейсам. */
export const DL_RU: Record<string, string> = {
  DL05: "Вызов полиции",
  DL16: "Пассажиры с ограниченной мобильностью",
  DL34: "Ожидание буксировщика",
  DL36: "Ожидание заправщика",
  DL39: "Поломка спецтехники",
  DL41: "Техническая причина",
  DL63: "Предполётные процедуры",
  DL72: "Погода на аэродроме",
  DL74: "Ограничения по погоде",
  DL75: "Противообледенение",
  DL87: "Загруженность перрона и посадка",
  DL88: "Закрытие полосы (NOTAM)",
  DL89: "Ограничения УВД",
};
