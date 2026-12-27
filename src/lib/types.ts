export interface TextItem {
  str: string;
  x: number;
  y: number;
  w: number;
  bold: boolean;
  page: number;
}

/** Минимальный интерфейс pdf.js-документа (работает и в браузере, и в node). */
export interface PdfDocLike {
  numPages: number;
  getPage(n: number): Promise<{
    getTextContent(): Promise<{ items: any[] }>;
  }>;
}
