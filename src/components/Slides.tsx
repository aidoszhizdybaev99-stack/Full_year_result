import type { ReactNode } from "react";
import { airportOf, cityName, COUNTRIES } from "../lib/airports.ts";
import { fmtDay, fmtDec, fmtHM, fmtInt, MONTHS_SHORT, monthName, plural } from "../lib/format.ts";
import type { YearStats } from "../lib/stats.ts";
import { prettyName } from "../lib/stats.ts";
import { DL_RU, newYearWish, persona } from "../lib/story.ts";
import { Constellation } from "./Constellation.tsx";
import { Garland, GoldRule, PlaneIcon, Snow, Star } from "./decor.tsx";

interface FrameProps {
  n: number;
  total: number;
  year: number;
  kicker: string;
  title: ReactNode;
  seed: number;
  children: ReactNode;
}

function Frame({ n, total, year, kicker, title, seed, children }: FrameProps) {
  return (
    <section className="slide">
      <div className="slide-bg" />
      <Snow seed={seed} count={55} />
      <header className="slide-head">
        <span className="brand">
          <Star size={22} /> CREW WRAPPED {year}
        </span>
        <span className="pager">
          {String(n).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
      </header>
      <div className="slide-body">
        <p className="kicker">{kicker}</p>
        <h2 className="h2">{title}</h2>
        <GoldRule />
        {children}
      </div>
      <footer className="slide-foot">Неофициальный проект · не связан с Air Astana</footer>
    </section>
  );
}

const hoursOf = (min: number) => Math.floor(min / 60);

/* ── 1. Обложка ───────────────────────────────────────────────────────── */
function Cover({ st, total }: { st: YearStats; total: number }) {
  const first = prettyName(st.employee.name);
  return (
    <section className="slide cover" data-slide="cover">
      <div className="slide-bg" />
      <Snow seed={5} count={90} />
      <Garland />
      <div className="cover-inner">
        <p className="kicker center">Crew Wrapped · итоги года</p>
        <div className="cover-year">{st.year}</div>
        <GoldRule />
        <h1 className="cover-name">{first}</h1>
        <p className="cover-sub">
          база {st.employee.base} · {st.employee.role}
        </p>
        <div className="cover-plane">
          <svg viewBox="0 0 900 260" width="900" height="260" aria-hidden>
            <path d="M20,230 C260,20 640,20 880,170" fill="none" stroke="#e8c877" strokeWidth="3" strokeDasharray="4 14" strokeLinecap="round" opacity=".8" />
          </svg>
          <PlaneIcon size={120} className="plane-ico" />
        </div>
        <p className="cover-meta">
          {st.months.length} {plural(st.months.length, ["месяц", "месяца", "месяцев"])} ·{" "}
          {fmtInt(st.flights)} {plural(st.flights, ["рейс", "рейса", "рейсов"])}
        </p>
      </div>
      <footer className="slide-foot">Неофициальный проект · не связан с Air Astana</footer>
      <span className="pager cover-pager">01 / {String(total).padStart(2, "0")}</span>
    </section>
  );
}

/* ── 2. Налёт ─────────────────────────────────────────────────────────── */
function Flight({ st, n, total }: { st: YearStats; n: number; total: number }) {
  const h = hoursOf(st.blockMin);
  const days = st.blockMin / 60 / 24;
  return (
    <Frame n={n} total={total} year={st.year} kicker="Налёт" title="Сколько вы провели в небе" seed={2}>
      <div className="hero-number">
        <span className="num">{fmtInt(h)}</span>
        <span className="unit">{plural(h, ["час", "часа", "часов"])}</span>
        <span className="sub">
          {fmtHM(st.blockMin)} блок-часов
          {st.nightMin !== undefined && <> · из них ночных {fmtHM(st.nightMin)}</>}
        </span>
      </div>
      <p className="lead">
        Это {fmtDec(days, 1)} {plural(Math.round(days), ["суток", "суток", "суток"])} без единой посадки на землю — если бы небо
        было домом.
      </p>
      <div className="tiles three">
        <div className="tile">
          <b>{fmtInt(st.flights)}</b>
          <span>{plural(st.flights, ["рейс", "рейса", "рейсов"])}</span>
        </div>
        <div className="tile">
          <b>{fmtInt(st.km)}</b>
          <span>километров</span>
        </div>
        <div className="tile">
          <b>{fmtInt(st.daysFlown)}</b>
          <span>{plural(st.daysFlown, ["лётный день", "лётных дня", "лётных дней"])}</span>
        </div>
      </div>
      <div className="earth">
        <div className="earth-ball" aria-hidden>
          <PlaneIcon size={54} className="earth-plane" />
        </div>
        <p>
          <b>{fmtDec(st.earthLaps, 1)}</b> {plural(Math.round(st.earthLaps), ["оборот", "оборота", "оборотов"])} вокруг Земли по экватору
        </p>
      </div>
    </Frame>
  );
}

/* ── 3. Направления ───────────────────────────────────────────────────── */
function Destinations({ st, n, total }: { st: YearStats; n: number; total: number }) {
  const dests = st.topDestinations.slice(0, 5);
  const max = Math.max(...dests.map((d) => d.landings), 1);
  return (
    <Frame n={n} total={total} year={st.year} kicker="Направления" title="Куда летали чаще всего" seed={3}>
      <ol className="bars">
        {dests.map((d, i) => (
          <li key={d.iata}>
            <span className="rank">{i + 1}</span>
            <div className="bar-main">
              <div className="bar-top">
                <span className="city">{d.city}</span>
                <span className="iata">{d.iata}</span>
                <span className="val">{d.landings}</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(d.landings / max) * 100}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="tiles three">
        <div className="tile">
          <b>{st.airports}</b>
          <span>{plural(st.airports, ["аэропорт", "аэропорта", "аэропортов"])}</span>
        </div>
        <div className="tile">
          <b>{st.countries.length}</b>
          <span>{plural(st.countries.length, ["страна", "страны", "стран"])}</span>
        </div>
        <div className="tile">
          <b>{st.airReturns}</b>
          <span>{plural(st.airReturns, ["возврат", "возврата", "возвратов"])} на вылет</span>
        </div>
      </div>
      {st.farthest && (
        <p className="note">
          Самая дальняя точка — <b>{st.farthest.city}</b> ({st.farthest.iata}), {fmtInt(st.farthest.km)} км от базы.
        </p>
      )}
      <p className="chips">
        {st.countries.map((c) => (
          <span key={c.code} className="chip">
            {COUNTRIES[c.code] ?? c.name} · {c.landings}
          </span>
        ))}
      </p>
    </Frame>
  );
}

/* ── 4. Карта ─────────────────────────────────────────────────────────── */
function MapSlide({ st, n, total }: { st: YearStats; n: number; total: number }) {
  return (
    <Frame n={n} total={total} year={st.year} kicker="Карта года" title="Созвездие ваших маршрутов" seed={4}>
      <div className="map-wrap">
        <Constellation st={st} />
      </div>
      <ul className="routes">
        {st.topRoutes.slice(0, 4).map((r) => (
          <li key={r.a + r.b}>
            <span className="r-name">
              {cityName(r.a)} <i>⇄</i> {cityName(r.b)}
            </span>
            <span className="r-code">
              {r.a}–{r.b}
            </span>
            <span className="r-val">{r.count}</span>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

/* ── 5. Кодировки ─────────────────────────────────────────────────────── */
const DAY_META: { key: keyof YearStats["dayTypes"]; label: string; color: string }[] = [
  { key: "flown", label: "Полёты", color: "#e8c877" },
  { key: "off", label: "Выходные", color: "#8fb8ff" },
  { key: "leave", label: "Отпуск", color: "#5b8def" },
  { key: "standby", label: "Резерв", color: "#b9a3ff" },
  { key: "training", label: "Обучение", color: "#6fd3c0" },
  { key: "office", label: "Офис", color: "#7fb0a0" },
  { key: "sick", label: "Больничный", color: "#ff9d9d" },
  { key: "empty", label: "Без записи", color: "#5c6f9b" },
];

function Codes({ st, n, total }: { st: YearStats; n: number; total: number }) {
  const parts = DAY_META.map((m) => ({ ...m, v: st.dayTypes[m.key] })).filter((p) => p.v > 0);
  const sum = parts.reduce((s, p) => s + p.v, 0) || 1;
  const R = 150;
  const C = 2 * Math.PI * R;
  let acc = 0;
  const top = st.codeCounts.slice(0, 5);
  const topCode = st.codeCounts[0];
  return (
    <Frame n={n} total={total} year={st.year} kicker="Кодировки" title="Из чего состоял ваш год" seed={5}>
      <div className="donut-row">
        <svg viewBox="0 0 400 400" width="340" height="340" aria-label="Распределение дней">
          <circle cx="200" cy="200" r={R} fill="none" stroke="#ffffff14" strokeWidth="56" />
          {parts.map((p) => {
            const len = (p.v / sum) * C;
            const el = (
              <circle
                key={p.key}
                cx="200"
                cy="200"
                r={R}
                fill="none"
                stroke={p.color}
                strokeWidth="56"
                strokeDasharray={`${Math.max(len - 3, 0)} ${C}`}
                strokeDashoffset={-acc}
                transform="rotate(-90 200 200)"
              />
            );
            acc += len;
            return el;
          })}
          <text x="200" y="205" textAnchor="middle" className="donut-num">
            {sum}
          </text>
          <text x="200" y="250" textAnchor="middle" className="donut-cap">
            {plural(sum, ["день", "дня", "дней"])}
          </text>
        </svg>
        <ul className="legend">
          {parts.map((p) => (
            <li key={p.key}>
              <i style={{ background: p.color }} />
              <span>{p.label}</span>
              <b>{p.v}</b>
            </li>
          ))}
        </ul>
      </div>
      <h3 className="h3">Топ кодировок графика</h3>
      <ul className="code-list">
        {top.map((c) => (
          <li key={c.code}>
            <span className="code">{c.code}</span>
            <span className="code-ru">{c.ru}</span>
            <span className="code-n">{c.count}</span>
          </li>
        ))}
      </ul>
      {topCode && (
        <p className="note">
          Чаще всего в графике встречалась кодировка <b>{topCode.code}</b> — {topCode.count} {plural(topCode.count, ["день", "дня", "дней"])}.
        </p>
      )}
    </Frame>
  );
}

/* ── 6. Рекорды ───────────────────────────────────────────────────────── */
function Records({ st, n, total }: { st: YearStats; n: number; total: number }) {
  const rec: { k: string; v: string; d: string }[] = [];
  if (st.longestLeg)
    rec.push({
      k: "Самый длинный рейс",
      v: fmtHM(st.longestLeg.min),
      d: `${cityName(st.longestLeg.leg.orig)} → ${cityName(st.longestLeg.leg.dest)}, ${fmtDay(st.longestLeg.leg.depDate)}`,
    });
  if (st.shortestLeg)
    rec.push({
      k: "Самый короткий рейс",
      v: fmtHM(st.shortestLeg.min),
      d: `${cityName(st.shortestLeg.leg.orig)} → ${cityName(st.shortestLeg.leg.dest)}, ${fmtDay(st.shortestLeg.leg.depDate)}`,
    });
  if (st.longestDuty)
    rec.push({
      k: "Самая длинная смена",
      v: fmtHM(st.longestDuty.min),
      d: `${fmtDay(st.longestDuty.date)}, сбор ${st.longestDuty.report}`,
    });
  if (st.busiestDay)
    rec.push({
      k: "Самый насыщенный день",
      v: `${st.busiestDay.legs} ${plural(st.busiestDay.legs, ["рейс", "рейса", "рейсов"])}`,
      d: fmtDay(st.busiestDay.date),
    });
  if (st.layovers > 0 && st.longestLayover)
    rec.push({
      k: "Самый долгий layover",
      v: fmtHM(st.longestLayover.min),
      d: `${st.longestLayover.city}, ${fmtDay(st.longestLayover.arrDate)}`,
    });
  else if (st.longestStop)
    rec.push({ k: "Самая долгая стоянка", v: fmtHM(st.longestStop.min), d: `${st.longestStop.city}, ${fmtDay(st.longestStop.arrDate)}` });
  if (st.earliestMorning)
    rec.push({ k: "Самый ранний сбор", v: st.earliestMorning.time, d: fmtDay(st.earliestMorning.date) });
  rec.push({
    k: "Лётная серия подряд",
    v: `${st.longestWorkStreak} ${plural(st.longestWorkStreak, ["день", "дня", "дней"])}`,
    d: "максимум рабочих дней без выходного",
  });
  rec.push({
    k: "Самый длинный отдых",
    v: `${st.longestRestStreak} ${plural(st.longestRestStreak, ["день", "дня", "дней"])}`,
    d: "подряд без полётов",
  });
  return (
    <Frame n={n} total={total} year={st.year} kicker="Рекорды" title="Личные рекорды года" seed={6}>
      <div className="records">
        {rec.slice(0, 8).map((r) => (
          <div key={r.k} className="rec">
            <span className="rec-k">{r.k}</span>
            <b className="rec-v">{r.v}</b>
            <span className="rec-d">{r.d}</span>
          </div>
        ))}
      </div>
      <p className="note">
        {st.nightDuties > 0 && (
          <>
            Ночных смен: <b>{st.nightDuties}</b>.{" "}
          </>
        )}
        {st.firstLeg && st.lastLeg && (
          <>
            Первый рейс года — {st.firstLeg.flight}, {cityName(st.firstLeg.orig)} → {cityName(st.firstLeg.dest)}.
          </>
        )}
      </p>
    </Frame>
  );
}

/* ── 7. По месяцам ────────────────────────────────────────────────────── */
function Months({ st, n, total }: { st: YearStats; n: number; total: number }) {
  const byKey = new Map(st.byMonth.map((m) => [m.month, m]));
  const slots = Array.from({ length: 12 }, (_, i) => {
    const key = `${st.year}-${String(i + 1).padStart(2, "0")}`;
    return { key, i, m: byKey.get(key) };
  });
  const max = Math.max(...st.byMonth.map((m) => m.blockMin), 1);
  const best = st.busiestMonth;
  return (
    <Frame n={n} total={total} year={st.year} kicker="Динамика" title="Месяц за месяцем" seed={7}>
      <div className="chart">
        {slots.map(({ key, i, m }) => {
          const h = m ? (m.blockMin / max) * 100 : 0;
          const isBest = best?.month === key;
          return (
            <div key={key} className={`col ${isBest ? "best" : ""} ${m ? "" : "none"}`}>
              <span className="col-val">{m && m.blockMin ? Math.round(m.blockMin / 60) : m ? "·" : ""}</span>
              <div className="col-bar">
                <div style={{ height: `${Math.max(h, m ? 1.5 : 0)}%` }} />
              </div>
              <span className="col-lab">{MONTHS_SHORT[i]}</span>
            </div>
          );
        })}
      </div>
      <p className="chart-cap">блок-часов по месяцам</p>
      {best && best.blockMin > 0 && (
        <div className="callout">
          <span>Самый загруженный месяц</span>
          <b>{monthName(best.month)}</b>
          <em>
            {fmtHM(best.blockMin)} ч · {best.flights} {plural(best.flights, ["рейс", "рейса", "рейсов"])} · {best.daysFlown}{" "}
            {plural(best.daysFlown, ["лётный день", "лётных дня", "лётных дней"])}
          </em>
        </div>
      )}
      {st.missingMonths.length > 0 && (
        <p className="note dim">Нет файлов за: {st.missingMonths.map((m) => monthName(m).toLowerCase()).join(", ")}.</p>
      )}
    </Frame>
  );
}

/* ── 8. Экипаж ────────────────────────────────────────────────────────── */
/** Расшифровываем только то, в чём уверены; остальные позиции показываем кодом (FY, FJ, PU, IS, LI, PS …). */
const ROLE_RU: Record<string, string> = {
  CP: "Капитан",
  FO: "Второй пилот",
};
const roleLabel = (code: string) => ROLE_RU[code] ?? `Кабинный экипаж · ${code}`;

function Crew({ st, n, total }: { st: YearStats; n: number; total: number }) {
  const c = st.crew;
  const top = c.top;
  return (
    <Frame n={n} total={total} year={st.year} kicker="Команда" title="С кем летали чаще всего" seed={8}>
      <ol className="people">
        {top.map((p, i) => (
          <li key={p.id}>
            <span className="rank">{i + 1}</span>
            <div className="p-main">
              <b>{p.name}</b>
              <span>{roleLabel(p.role)}</span>
            </div>
            <div className="p-val">
              <b>{p.days}</b>
              <span>{plural(p.days, ["день", "дня", "дней"])}</span>
            </div>
          </li>
        ))}
      </ol>
      <div className="duo">
        {c.captains[0] && (
          <div className="rec small">
            <span className="rec-k">Капитан года</span>
            <b className="rec-v sm">{c.captains[0].name}</b>
            <span className="rec-d">
              {c.captains[0].days} {plural(c.captains[0].days, ["день", "дня", "дней"])} · {c.captains[0].legs} рейсов
            </span>
          </div>
        )}
        {c.firstOfficers[0] && (
          <div className="rec small">
            <span className="rec-k">Второй пилот года</span>
            <b className="rec-v sm">{c.firstOfficers[0].name}</b>
            <span className="rec-d">
              {c.firstOfficers[0].days} {plural(c.firstOfficers[0].days, ["день", "дня", "дней"])} · {c.firstOfficers[0].legs} рейсов
            </span>
          </div>
        )}
      </div>
      <p className="note">
        За год в экипаже встретилось <b>{fmtInt(c.unique)}</b> {plural(c.unique, ["коллега", "коллеги", "коллег"])}.
      </p>
    </Frame>
  );
}

/* ── 9. Небо и погода ─────────────────────────────────────────────────── */
function Weather({ st, n, total }: { st: YearStats; n: number; total: number }) {
  const reasons = st.memoReasons.filter((r) => !["DL93", "DL96", "DL46"].includes(r.code)).slice(0, 5);
  const max = Math.max(...reasons.map((r) => r.count), 1);
  return (
    <Frame n={n} total={total} year={st.year} kicker="Небо и земля" title="Что мешало вылетать вовремя" seed={9}>
      <div className="tiles three">
        <div className="tile">
          <b>{st.deicing}</b>
          <span>противообледенений</span>
        </div>
        <div className="tile">
          <b>{st.delays.dutiesWithDelay}</b>
          <span>{plural(st.delays.dutiesWithDelay, ["смена", "смены", "смен"])} с задержкой</span>
        </div>
        <div className="tile">
          <b>{fmtHM(st.delays.totalMin)}</b>
          <span>суммарно ожидания</span>
        </div>
      </div>
      <h3 className="h3">Топ причин из заметок по рейсам</h3>
      <ol className="bars compact">
        {reasons.map((r) => (
          <li key={r.code}>
            <div className="bar-main">
              <div className="bar-top">
                <span className="city">{DL_RU[r.code] ?? r.label}</span>
                <span className="iata">{r.code}</span>
                <span className="val">{r.count}</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      {st.delays.worst && (
        <p className="note">
          Самая долгая задержка смены — <b>{fmtHM(st.delays.worst.min)}</b>, {fmtDay(st.delays.worst.date)}.
        </p>
      )}
    </Frame>
  );
}

/* ── 10. Финал ────────────────────────────────────────────────────────── */
function Finale({ st, n, total }: { st: YearStats; n: number; total: number }) {
  const p = persona(st);
  return (
    <section className="slide finale" data-slide="finale">
      <div className="slide-bg" />
      <Snow seed={77} count={110} />
      <Garland seed={9} />
      <header className="slide-head">
        <span className="brand">
          <Star size={22} /> CREW WRAPPED {st.year}
        </span>
        <span className="pager">
          {String(n).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
      </header>
      <div className="finale-inner">
        <p className="kicker center">Ваш характер года</p>
        <h2 className="persona">{p.title}</h2>
        <GoldRule />
        <p className="persona-blurb">{p.blurb}</p>
        <div className="wish">
          <Star size={44} />
          <p>{newYearWish(st.year)}</p>
        </div>
        <div className="fin-year">{st.year + 1}</div>
      </div>
      <footer className="slide-foot">Неофициальный проект · не связан с Air Astana</footer>
    </section>
  );
}

export function buildSlides(st: YearStats): ReactNode[] {
  const hasCrew = st.crew.top.length > 0;
  const hasWeather = st.memoReasons.length > 0 || st.delays.dutiesWithDelay > 0;
  const plan: ((n: number, total: number) => ReactNode)[] = [
    (_, t) => <Cover key="cover" st={st} total={t} />,
    (n, t) => <Flight key="flight" st={st} n={n} total={t} />,
    (n, t) => <Destinations key="dest" st={st} n={n} total={t} />,
    (n, t) => <MapSlide key="map" st={st} n={n} total={t} />,
    (n, t) => <Codes key="codes" st={st} n={n} total={t} />,
    (n, t) => <Records key="rec" st={st} n={n} total={t} />,
    (n, t) => <Months key="months" st={st} n={n} total={t} />,
  ];
  if (hasCrew) plan.push((n, t) => <Crew key="crew" st={st} n={n} total={t} />);
  if (hasWeather) plan.push((n, t) => <Weather key="weather" st={st} n={n} total={t} />);
  plan.push((n, t) => <Finale key="finale" st={st} n={n} total={t} />);
  return plan.map((f, i) => f(i + 1, plan.length));
}

export { airportOf };
