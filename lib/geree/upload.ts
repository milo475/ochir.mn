import { pdfPageCount } from "@/lib/geree/pdf";
import type { StoredFile, StoredMime } from "@/lib/geree/store";

/**
 * Оруулсан файлуудыг шалгана: төрлийг БАЙТААР нь тогтооно (хөтчийн mime-д итгэхгүй),
 * хязгаар: 1–20 зураг (JPEG/PNG, тус бүр ≤ 3 МБ, тал бүр ≤ 8000px) эсвэл нэг PDF (≤ 20 хуудас, ≤ 15 МБ).
 */

export const MAX_IMAGES = 20;
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_PDF_BYTES = 15 * 1024 * 1024;
export const MAX_PDF_PAGES = 20;
/** Claude-ийн зургийн дээд хэмжээ */
const MAX_DIM = 8000;

export const UPLOAD_ERRORS = {
  none: "Гэрээний хуудсаа оруулна уу",
  type: "Зөвхөн JPEG, PNG зураг эсвэл PDF оруулна уу",
  mixed: "Нэг PDF, эсвэл зөвхөн зургууд оруулаарай. Хоёуланг нь хамт оруулах боломжгүй",
  tooMany: `${MAX_IMAGES} хүртэл хуудас оруулах боломжтой`,
  imageBig: "Зураг хэт том байна (3 МБ хүртэл)",
  imageDims: "Уучлаарай, зургийг уншиж чадсангүй эсвэл хэмжээ нь хэт том байна — дахин авна уу",
  pdfBig: "PDF хэт том байна (15 МБ хүртэл)",
  pdfPages: `PDF ${MAX_PDF_PAGES} хүртэл хуудастай байвал болно`,
  pdfBroken: "Уучлаарай, PDF-ийг нээж чадсангүй. Нууц үггүй, бүтэн файл оруулаарай",
} as const;

export type UploadResult = { ok: true; files: StoredFile[]; pageCount: number } | { ok: false; status: number; error: string };

function sniff(b: Uint8Array): StoredMime | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return "application/pdf";
  return null;
}

/** JPEG (SOF) эсвэл PNG (IHDR) толгойгоос өргөн, өндөр */
export function imageSize(b: Uint8Array, mime: StoredMime): { width: number; height: number } | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (mime === "image/png") {
    if (b.length < 24 || String.fromCharCode(b[12]!, b[13]!, b[14]!, b[15]!) !== "IHDR") return null;
    return { width: dv.getUint32(16), height: dv.getUint32(20) };
  }
  if (mime !== "image/jpeg") return null;
  let i = 2;
  while (i + 3 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1]!;
    if (marker === 0xff) {
      i += 1; // дүүргэгч байт
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      i += 2;
      continue;
    }
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      if (i + 8 >= b.length) return null;
      return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
    }
    i += 2 + dv.getUint16(i + 2);
  }
  return null;
}

const fail = (status: number, error: string): UploadResult => ({ ok: false, status, error });

export async function parseUpload(form: FormData): Promise<UploadResult> {
  const entries = form.getAll("files").filter((v): v is File => typeof v === "object" && v !== null && "arrayBuffer" in v);
  if (!entries.length) return fail(400, UPLOAD_ERRORS.none);
  if (entries.length > MAX_IMAGES) return fail(400, UPLOAD_ERRORS.tooMany);

  const files: StoredFile[] = [];
  for (const [index, f] of entries.entries()) {
    if (f.size > MAX_PDF_BYTES) {
      // Бүтэн файлыг уншихгүй — эхний байтаар төрлийг нь тогтоож тохирох алдаа өгнө
      const head = sniff(new Uint8Array(await f.slice(0, 8).arrayBuffer()));
      if (!head) return fail(415, UPLOAD_ERRORS.type);
      return fail(413, head === "application/pdf" ? UPLOAD_ERRORS.pdfBig : UPLOAD_ERRORS.imageBig);
    }
    const bytes = new Uint8Array(await f.arrayBuffer());
    const mime = sniff(bytes);
    if (!mime) return fail(415, UPLOAD_ERRORS.type);
    files.push({ index, mime, bytes });
  }

  const pdfs = files.filter((f) => f.mime === "application/pdf");
  if (pdfs.length && files.length > 1) return fail(400, UPLOAD_ERRORS.mixed);

  if (pdfs.length) {
    const pdf = pdfs[0]!;
    if (pdf.bytes.byteLength > MAX_PDF_BYTES) return fail(413, UPLOAD_ERRORS.pdfBig);
    let pages: number;
    try {
      pages = await pdfPageCount(pdf.bytes);
    } catch {
      return fail(400, UPLOAD_ERRORS.pdfBroken);
    }
    if (pages < 1) return fail(400, UPLOAD_ERRORS.pdfBroken);
    if (pages > MAX_PDF_PAGES) return fail(400, UPLOAD_ERRORS.pdfPages);
    return { ok: true, files, pageCount: pages };
  }

  for (const f of files) {
    if (f.bytes.byteLength > MAX_IMAGE_BYTES) return fail(413, UPLOAD_ERRORS.imageBig);
    const size = imageSize(f.bytes, f.mime);
    if (!size || size.width < 1 || size.height < 1 || size.width > MAX_DIM || size.height > MAX_DIM) return fail(400, UPLOAD_ERRORS.imageDims);
  }
  return { ok: true, files, pageCount: files.length };
}
