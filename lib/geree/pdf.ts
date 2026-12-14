import { PDFDocument } from "pdf-lib";

/** PDF-ийн хуудасны тоо. Нууц үгтэй/эвдэрсэн PDF бол алдаа шиднэ. */
export async function pdfPageCount(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  return doc.getPageCount();
}

/** PDF-ийг `maxPages` хуудастай хэсгүүдэд хуваана (дарааллаа хадгална) */
export async function splitPdf(bytes: Uint8Array, maxPages: number): Promise<Uint8Array[]> {
  if (!Number.isInteger(maxPages) || maxPages < 1) throw new Error("maxPages must be a positive integer");
  const src = await PDFDocument.load(bytes, { updateMetadata: false });
  const total = src.getPageCount();
  if (total <= maxPages) return [bytes];
  const parts: Uint8Array[] = [];
  for (let start = 0; start < total; start += maxPages) {
    const part = await PDFDocument.create({ updateMetadata: false });
    const idx = Array.from({ length: Math.min(maxPages, total - start) }, (_, i) => start + i);
    for (const p of await part.copyPages(src, idx)) part.addPage(p);
    parts.push(await part.save());
  }
  return parts;
}
