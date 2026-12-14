/**
 * Гэрээ шалгагчийн үнэ хуудасны тоогоор (хэрэглэгчийн шийдвэр, 2026-12-14):
 * 1–10 хуудас — үндсэн үнэ, 11–20 хуудас — том гэрээний үнэ. PDF, зургийг адил тооцно
 * (AI-ийн зардал хуудас бүрээр өсдөг). Сервер, хөтөч хоёулаа энэ функцээр тооцно.
 */

export interface Pricing {
  baseMnt: number;
  largeMnt: number;
  /** Энэ тооноос эхлэн том гэрээний үнэ */
  largeFromPages: number;
}

export const DEFAULT_PRICING: Pricing = { baseMnt: 15000, largeMnt: 20000, largeFromPages: 11 };

export function priceForPages(pages: number, p: Pricing): number {
  return pages >= p.largeFromPages ? p.largeMnt : p.baseMnt;
}

/** Нэг гэрээний дээд хуудас (lib/geree/upload.ts-ийн MAX_IMAGES, MAX_PDF_PAGES-тэй ижил) */
const MAX_PAGES = 20;

/** «1–10 хуудас», «11–20 хуудас» — сайт, нөхцөл, админы текстэд */
export function tierLabels(p: Pricing): { base: string; large: string } {
  return { base: `1–${p.largeFromPages - 1} хуудас`, large: `${p.largeFromPages}–${MAX_PAGES} хуудас` };
}
