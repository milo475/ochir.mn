import { CHECK_EDGE, isUnclear, measureQuality } from "./quality";

/**
 * Зургийг хөтөч дээр жижигрүүлж JPEG болгоно. Claude Opus 5.5 «өндөр нягтралын»
 * зураг (урт тал 2576px хүртэл) уншдаг тул жижиг үсгийг алдахгүйн тулд 2576px.
 * Сервер нэг зургийг 3 МБ хүртэл хүлээж авна — том бол чанарыг алхам алхмаар бууруулна.
 */
export const MAX_EDGE = 2576;
const MAX_BYTES = 2.9 * 1024 * 1024;
const QUALITIES = [0.85, 0.75, 0.65, 0.55];

export class ImageDecodeError extends Error {}

export interface PreparedPage {
  blob: Blob;
  /** Уншигдахгүй байж магадгүй — зөвхөн сануулга */
  unclear: boolean;
}

/** Илт бүдэг, харанхуй эсэх. Тооцоо бүтэхгүй бол сануулахгүй — зураг оруулахад хэзээ ч саад болохгүй */
function looksUnclear(page: HTMLCanvasElement): boolean {
  try {
    const scale = Math.min(1, CHECK_EDGE / Math.max(page.width, page.height));
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(page.width * scale));
    small.height = Math.max(1, Math.round(page.height * scale));
    const ctx = small.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(page, 0, 0, small.width, small.height);
    return isUnclear(measureQuality(ctx.getImageData(0, 0, small.width, small.height).data, small.width, small.height));
  } catch {
    return false;
  }
}

export async function resizeToJpeg(file: Blob): Promise<PreparedPage> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageDecodeError("decode");
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageDecodeError("canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  for (const q of QUALITIES) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (!blob) throw new ImageDecodeError("encode");
    if (blob.size <= MAX_BYTES || q === QUALITIES[QUALITIES.length - 1]) return { blob, unclear: looksUnclear(canvas) };
  }
  throw new ImageDecodeError("encode");
}
