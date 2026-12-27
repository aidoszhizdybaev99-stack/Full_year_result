import { useRef, useState, type DragEvent } from "react";
import { fmtHM, MONTHS_SHORT, plural } from "../lib/format.ts";
import type { ParsedMonth } from "../lib/parse.ts";
import { prettyName } from "../lib/stats.ts";
import type { BlockCheck } from "../lib/year.ts";
import { Garland, PlaneIcon, Snow, Star } from "./decor.tsx";

export interface FileEntry {
  id: string;
  name: string;
  status: "parsing" | "ok" | "error";
  error?: string;
  parsed?: ParsedMonth;
}

interface Props {
  entries: FileEntry[];
  onFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
  onBuild: () => void;
  checks?: BlockCheck[];
}

export function Upload({ entries, onFiles, onRemove, onBuild, checks = [] }: Props) {
  const checkOf = new Map(checks.map((c) => [c.month, c]));
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const ok = entries.filter((e) => e.status === "ok" && e.parsed);
  const byMonth = new Map(ok.map((e) => [e.parsed!.month, e]));
  const year = ok.length ? Number(ok[0].parsed!.month.slice(0, 4)) : new Date().getFullYear();
  const who = ok[0]?.parsed?.employee;
  const busy = entries.some((e) => e.status === "parsing");

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const files = [...e.dataTransfer.files].filter((f) => /\.pdf$/i.test(f.name));
    if (files.length) onFiles(files);
  };

  return (
    <main className="landing">
      <div className="landing-bg" />
      <Snow seed={21} count={60} w={1440} h={1000} />
      <div className="garland-wrap">
        <Garland seed={4} />
      </div>

      <section className="hero">
        <p className="eyebrow">
          <Star size={18} /> Crew Wrapped
        </p>
        <h1>
          Итоги вашего <em>года</em> в небе
        </h1>
        <p className="hero-sub">
          Загрузите ежемесячные отчёты <b>Personal Crew Schedule Report</b> — сайт сам определит месяц, имя и рейсы, посчитает
          налёт, направления, кодировки графика, рекорды и с кем летали чаще всего, и сразу покажет итоги.
        </p>
        <ul className="hero-points">
          <li>
            <span>1 файл</span> = 1 месяц, можно до 12
          </li>
          <li>
            <span>Приватно</span> — PDF читается в браузере и никуда не отправляется
          </li>
        </ul>
      </section>

      <section className="panel">
        <div
          className={`drop ${drag ? "over" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          onClick={() => input.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        >
          <PlaneIcon size={56} className="drop-ico" />
          <p className="drop-t">Перетащите PDF-файлы сюда</p>
          <p className="drop-s">или нажмите, чтобы выбрать — можно сразу все 12</p>
          <input
            ref={input}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            hidden
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              if (files.length) onFiles(files);
              e.target.value = "";
            }}
          />
        </div>

        <div className="months">
          {MONTHS_SHORT.map((label, i) => {
            const key = `${year}-${String(i + 1).padStart(2, "0")}`;
            const e = byMonth.get(key);
            const p = e?.parsed;
            const own = p?.legs.filter((l) => !l.positioning) ?? [];
            const chk = checkOf.get(key);
            return (
              <div key={key} className={`mchip ${p ? "has" : ""} ${chk && !chk.ok ? "bad" : ""}`} title={chk && !chk.ok ? "Налёт не сошёлся с итогом в файле" : undefined}>
                <span className="m-name">{label}</span>
                {p ? (
                  <>
                    <b>{own.length}</b>
                    {chk && <i className={`mark ${chk.ok ? "ok" : "bad"}`}>{chk.ok ? "✓" : "⚠"}</i>}
                    <small>{own.length ? `${fmtHM(p.totals.blockMin ?? own.reduce((s, l) => s + (l.blockMin ?? 0), 0))} ч` : "без рейсов"}</small>
                  </>
                ) : (
                  <small>нет файла</small>
                )}
              </div>
            );
          })}
        </div>

        {entries.length > 0 && (
          <ul className="files">
            {entries.map((e) => (
              <li key={e.id} className={e.status}>
                <span className="f-name" title={e.name}>
                  {e.name}
                </span>
                <span className="f-state">
                  {e.status === "parsing" && "читаю…"}
                  {e.status === "ok" && e.parsed && `${prettyMonth(e.parsed.month)} ✓`}
                  {e.status === "error" && (e.error ?? "ошибка")}
                </span>
                <button className="f-x" onClick={() => onRemove(e.id)} aria-label={`Убрать ${e.name}`}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {who && (
          <p className="who">
            Сотрудник: <b>{prettyName(who.name)}</b> · {who.id} · {who.base}
          </p>
        )}

        <button className="cta" disabled={!ok.length || busy} onClick={onBuild}>
          {busy ? "Читаю файлы…" : ok.length ? `Собрать итоги (${ok.length} ${plural(ok.length, ["месяц", "месяца", "месяцев"])})` : "Сначала загрузите файлы"}
        </button>
      </section>

      <footer className="landing-foot">Неофициальный проект · не связан с Air Astana и FlyArystan</footer>
    </main>
  );
}

function prettyMonth(m: string): string {
  const names = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
  return `${names[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
}
