import { useMemo, useRef, useState } from "react";
import type { FileEntry } from "./Upload.tsx";
import { exportSlidesToPdf } from "../lib/exportPdf.ts";
import type { YearStats } from "../lib/stats.ts";
import { prettyName } from "../lib/stats.ts";
import type { BlockCheck } from "../lib/year.ts";
import { ScaledSlide } from "./ScaledSlide.tsx";
import { buildSlides } from "./Slides.tsx";

interface Props {
  stats: YearStats;
  warnings: string[];
  checks: BlockCheck[];
  parsing: boolean;
  problems: FileEntry[];
  onAddFiles: (files: File[]) => void;
  onBack: () => void;
}

export function Results({ stats, warnings, checks, parsing, problems, onAddFiles, onBack }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const verified = checks.filter((c) => c.ok).length;
  const slides = useMemo(() => buildSlides(stats), [stats]);
  const root = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    const nodes = [...(root.current?.querySelectorAll<HTMLElement>(".slide") ?? [])];
    if (!nodes.length) return;
    setError(null);
    setProgress({ done: 0, total: nodes.length });
    try {
      const safe = prettyName(stats.employee.name).replace(/\s+/g, "_");
      await exportSlidesToPdf(nodes, `Crew_Wrapped_${stats.year}_${safe}.pdf`, setProgress);
    } catch (e) {
      console.error(e);
      setError("Не удалось собрать PDF. Попробуйте ещё раз или другой браузер.");
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="results">
      <header className="bar">
        <button className="ghost" onClick={onBack}>
          ← К файлам
        </button>
        <div className="bar-title">
          Итоги {stats.year} · {prettyName(stats.employee.name)}
        </div>
        <input
          ref={picker}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            if (files.length) onAddFiles(files);
            e.target.value = "";
          }}
        />
        <button className="ghost" onClick={() => picker.current?.click()}>
          + Файлы
        </button>
        <button className="cta small" onClick={download} disabled={!!progress || parsing}>
          {progress ? `Собираю PDF… ${progress.done}/${progress.total}` : "Скачать PDF"}
        </button>
      </header>
      <div className="summary">
        <span>
          <b>{prettyName(stats.employee.name)}</b> · {stats.employee.id} · база {stats.employee.base}
        </span>
        <span>
          Загружено месяцев: <b>{stats.months.length}</b> · рейсов: <b>{stats.flights}</b>
        </span>
        {parsing && <span className="busy">Читаю новые файлы…</span>}
      </div>
      {problems.length > 0 && (
        <div className="warn">
          {problems.map((p) => (
            <p key={p.id}>
              Не удалось прочитать «{p.name}»: {p.error ?? "ошибка"}
            </p>
          ))}
        </div>
      )}
      {(warnings.length > 0 || error || stats.missingMonths.length > 0) && (
        <div className="warn">
          {error && <p>{error}</p>}
          {stats.missingMonths.length > 0 && <p>Не хватает месяцев: итоги посчитаны по загруженным файлам.</p>}
          {warnings.slice(0, 5).map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      )}
      {checks.length > 0 && checks.every((c) => c.ok) && (
        <p className="verified">
          ✓ Налёт сверен с итогами из файлов: сошлось {verified} из {checks.length}.
        </p>
      )}
      <div className="gallery" ref={root}>
        {slides.map((s, i) => (
          <ScaledSlide key={i}>{s}</ScaledSlide>
        ))}
      </div>
    </div>
  );
}
