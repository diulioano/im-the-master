/** Lê os campos de uma ficha em PDF, no navegador. A biblioteca só é baixada quando alguém escolhe um PDF. */
import type { SheetField } from "../../shared/import";

const PAGES = 12;
export type PdfSheet = { fields: SheetField[]; /** O que está escrito na página, para PDF sem campos. */ text: string };

type Note = { fieldName?: string; fieldType?: string; fieldValue?: unknown; exportValue?: string; checkBox?: boolean; rect: number[] };
/** A altura da linha engana: caixas lado a lado diferem em um ou dois pontos. */
const reading = (a: Note, b: Note): number => (Math.abs(a.rect[3]! - b.rect[3]!) > 4 ? b.rect[3]! - a.rect[3]! : a.rect[0]! - b.rect[0]!);

export async function readPdf(file: Blob): Promise<PdfSheet> {
  // Na demonstração tudo cabe num arquivo só; esta biblioteca dobraria o tamanho dele.
  if (import.meta.env.MODE === "demo") throw new Error("Na demonstração não dá para ler PDF. Cole o texto da ficha, ou use o site.");
  // A versão "legacy" abre em navegador mais antigo. Sem worker: uma ficha tem poucas páginas.
  const [{ getDocument }, worker] = await Promise.all([import("pdfjs-dist/legacy/build/pdf.mjs"), import("pdfjs-dist/legacy/build/pdf.worker.min.mjs")]);
  (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker;

  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), verbosity: 0 });
  try {
    const doc = await task.promise;
    const fields: SheetField[] = [];
    const lines: string[] = [];
    for (let n = 1; n <= Math.min(PAGES, doc.numPages); n++) {
      const page = await doc.getPage(n);
      const notes = ((await page.getAnnotations()) as Note[]).filter((a) => a.fieldName).sort(reading);
      for (const a of notes) {
        if (a.checkBox) fields.push({ name: a.fieldName!, value: a.fieldValue === a.exportValue && a.fieldValue !== "Off" });
        else if (a.fieldType !== "Btn") fields.push({ name: a.fieldName!, value: (Array.isArray(a.fieldValue) ? a.fieldValue : [a.fieldValue ?? ""]).join(" ") });
      }
      let line = "";
      for (const item of (await page.getTextContent()).items) {
        if (!("str" in item)) continue;
        line += item.str;
        if (item.hasEOL) lines.push(line), (line = "");
      }
      lines.push(line);
    }
    return { fields, text: lines.join("\n") };
  } catch (e) {
    if ((e as Error).name === "PasswordException") throw new Error("Este PDF tem senha. Tire a senha e tente de novo.");
    throw new Error("Não consegui abrir este PDF. Ele pode estar cortado: baixe de novo ou cole o texto da ficha.");
  } finally {
    void task.destroy();
  }
}
