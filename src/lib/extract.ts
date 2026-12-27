import type { PdfDocLike, TextItem } from "./types.ts";

/** Достаёт все текстовые элементы PDF с координатами и признаком жирного шрифта. */
export async function extractItems(doc: PdfDocLike): Promise<TextItem[]> {
  const pages: { page: number; raw: any[] }[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    pages.push({
      page: p,
      raw: tc.items.filter((i) => typeof i.str === "string" && i.str.trim() !== ""),
    });
  }
  // Жирный шрифт = шрифт ячеек с датами «01/01» в шапке сетки (идентификаторы шрифтов общие на документ).
  const header = pages[0]?.raw.find((i) => /^\d\d\/\d\d$/.test(i.str.trim()));
  const boldFont: string | undefined = header?.fontName;

  return pages.flatMap(({ page, raw }) =>
    raw.map((i) => ({
      str: String(i.str).trim(),
      x: i.transform[4],
      y: i.transform[5],
      w: i.width,
      bold: boldFont !== undefined && i.fontName === boldFont,
      page,
    })),
  );
}
