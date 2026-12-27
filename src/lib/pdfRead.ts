import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { extractItems } from "./extract.ts";
import { parseSchedule, type ParsedMonth } from "./parse.ts";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Читает PDF полностью в браузере — файл никуда не отправляется. */
export async function readSchedulePdf(file: File): Promise<ParsedMonth> {
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  try {
    const items = await extractItems(doc as never);
    return parseSchedule(items, file.name);
  } finally {
    void task.destroy();
  }
}
