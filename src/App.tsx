import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Results } from "./components/Results.tsx";
import { Upload, type FileEntry } from "./components/Upload.tsx";
import { readSchedulePdf } from "./lib/pdfRead.ts";
import { computeStats } from "./lib/stats.ts";
import { combineMonths } from "./lib/year.ts";

let counter = 0;

export default function App() {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [showResults, setShowResults] = useState(false);
  const queue = useRef(Promise.resolve());
  // true — пользователь только что загрузил файлы и ждёт автоматического перехода к итогам
  const [autoOpen, setAutoOpen] = useState(false);

  const addFiles = useCallback((files: File[]) => {
    setAutoOpen(true);
    const fresh: FileEntry[] = files.map((f) => ({ id: `f${++counter}`, name: f.name, status: "parsing" }));
    setEntries((prev) => [...prev, ...fresh]);
    files.forEach((file, i) => {
      const id = fresh[i].id;
      // читаем по одному, чтобы не перегружать память
      queue.current = queue.current.then(async () => {
        try {
          const parsed = await readSchedulePdf(file);
          setEntries((prev) => {
            // один месяц — один файл: более старый файл за тот же месяц заменяется
            const next = prev.filter((e) => !(e.id !== id && e.parsed?.month === parsed.month));
            return next.map((e) => (e.id === id ? { ...e, status: "ok", parsed } : e));
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Не удалось прочитать файл";
          setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, status: "error", error: msg } : e)));
        }
      });
    });
  }, []);

  const parsing = entries.some((e) => e.status === "parsing");

  const parsedList = useMemo(() => entries.flatMap((e) => (e.status === "ok" && e.parsed ? [e.parsed] : [])), [entries]);

  const analysis = useMemo(() => {
    if (!parsedList.length) return null;
    try {
      const model = combineMonths(parsedList);
      return { model, stats: computeStats(model) };
    } catch (e) {
      console.error(e);
      return null;
    }
  }, [parsedList]);

  // как только все файлы прочитаны — сразу открываем итоги
  useEffect(() => {
    if (autoOpen && !parsing && analysis) {
      setShowResults(true);
      setAutoOpen(false);
    } else if (autoOpen && !parsing && entries.length > 0 && !analysis) {
      setAutoOpen(false); // все файлы с ошибками — остаёмся на экране загрузки
    }
  }, [autoOpen, parsing, analysis, entries.length]);

  if (showResults && analysis) {
    return (
      <Results
        stats={analysis.stats}
        warnings={analysis.model.warnings}
        checks={analysis.model.checks}
        parsing={parsing}
        problems={entries.filter((e) => e.status === "error")}
        onAddFiles={addFiles}
        onBack={() => setShowResults(false)}
      />
    );
  }

  return (
    <Upload
      entries={entries}
      onFiles={addFiles}
      onRemove={(id) => setEntries((prev) => prev.filter((e) => e.id !== id))}
      onBuild={() => setShowResults(true)}
      checks={analysis?.model.checks ?? []}
    />
  );
}
