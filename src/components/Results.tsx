import { useMemo, useRef, useState } from "react";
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
  onBack: () => void;
}

export function Results({ stats, warnings, checks, onBack }: Props) {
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
        <button className="cta small" onClick={download} disabled={!!progress}>
          {progress ? `Собираю PDF… ${progress.done}/${progress.total}` : "Скачать PDF"}
        </button>
      </header>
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
