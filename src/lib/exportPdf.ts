import { jsPDF } from "jspdf";
import { getFontEmbedCSS, toJpeg } from "html-to-image";

const W = 1080;
const H = 1920;

export interface ExportProgress {
  done: number;
  total: number;
}

/** Рендерит каждый слайд в картинку и собирает PDF (по странице 9:16 на слайд). */
export async function exportSlidesToPdf(
  nodes: HTMLElement[],
  fileName: string,
  onProgress?: (p: ExportProgress) => void,
): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready;
  const fontEmbedCSS = await getFontEmbedCSS(nodes[0]);
  const pdf = new jsPDF({ unit: "px", format: [W, H], orientation: "portrait", hotfixes: ["px_scaling"], compress: true });
  pdf.setProperties({ title: fileName.replace(/\.pdf$/i, ""), creator: "Crew Wrapped" });

  for (let i = 0; i < nodes.length; i++) {
    const dataUrl = await toJpeg(nodes[i], {
      width: W,
      height: H,
      pixelRatio: 1.5,
      quality: 0.92,
      cacheBust: false,
      fontEmbedCSS,
      style: { transform: "none", margin: "0" },
    });
    if (i > 0) pdf.addPage([W, H], "portrait");
    pdf.addImage(dataUrl, "JPEG", 0, 0, W, H, undefined, "FAST");
    onProgress?.({ done: i + 1, total: nodes.length });
    // даём браузеру передохнуть, чтобы интерфейс не замирал
    await new Promise((r) => setTimeout(r, 0));
  }
  pdf.save(fileName);
}
