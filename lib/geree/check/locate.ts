import { containsAtWordBoundary, normalizeForMatch } from "@/lib/geree/verify";
import type { Segment } from "@/lib/geree/types";

/** Ишлэл гэрээнд яг байгаа эсэх, аль заалтад байгааг КОД тогтооно: AI-ийн хэлсэн дугаарт итгэхгүй */

const MIN_QUOTE = 12;
const MIN_WORDS = 3;
/** «4.2. Түрээслэгч», «4) …», цэггүй «4.2 Түрээслэгч» (том үсэг дагавал: «0.5 хувь» дугаар биш) */
const CLAUSE = /^\s*(?:(\d+(?:\.\d+)*)[.)]\s|(\d{1,2}(?:\.\d{1,2}){1,3})\s(?=[А-ЯЁӨҮ]))/;
/** Сегмент доторх олон түвшний заалтын дугаар («5.3.», «4.2)») — түвшин бүр 1–2 оронтой тул огноо, дүн биш */
const CLAUSE_INNER = /(?:^|\s)(\d{1,2}(?:\.\d{1,2}){1,3})(?:[.)]\s|\s(?=[А-ЯЁӨҮ]))/g;
const first = (s: string) => {
  const m = CLAUSE.exec(s);
  return m ? (m[1] ?? m[2]!) : "";
};

/** Ишлэлийн байрлал (үсгийн том, жижиг ялгахгүй; олдохгүй бол эхний 15 тэмдэгтээр) */
export function quoteAt(text: string, quote: string): number {
  const q = quote.trim().toLowerCase();
  const t = text.toLowerCase();
  const at = t.indexOf(q);
  return at >= 0 ? at : q.length > 15 ? t.indexOf(q.slice(0, 15)) : -1;
}

/**
 * Заалтын дугаар: ишлэлийн өмнөх хамгийн сүүлийн олон түвшний дугаар (сегмент хэд хэдэн заалт агуулж болно),
 * эс бөгөөс сегментийн эхний дугаар; байхгүй бол "". Ишлэл өөрөө дугаараар эхэлсэн байж болно («4.2. Түрээслэгч …»).
 */
export function clauseOf(text: string, quote?: string): string {
  const own = quote ? first(quote) : "";
  if (own) return own;
  const at = quote ? quoteAt(text, quote) : -1;
  if (at > 0) {
    let last = "";
    for (const m of text.slice(0, at).matchAll(CLAUSE_INNER)) last = m[1]!;
    if (last) return last;
  }
  return first(text);
}

/** Ишлэлийг заасан сегментэд, олдохгүй бол бусад сегментэд хайна */
export function locateQuote(segmentId: string, quote: string, segments: readonly Segment[]): Segment | null {
  const nq = normalizeForMatch(quote);
  if (nq.length < MIN_QUOTE || quote.trim().split(/\s+/).length < MIN_WORDS) return null;
  const cited = segments.find((s) => s.id === segmentId);
  if (cited && containsAtWordBoundary(normalizeForMatch(cited.text), nq)) return cited;
  return segments.find((s) => containsAtWordBoundary(normalizeForMatch(s.text), nq)) ?? null;
}

/** «Хоосон зураас» — гараар бөглөх зай: ______ эсвэл …… */
const BLANK = /_{3,}|…{2,}|\.{5,}/;
export const blankPages = (pages: readonly { page: number; text: string }[]): number[] => pages.filter((p) => BLANK.test(p.text)).map((p) => p.page);

/** Үгийн эхлэлээр («цуцла») аль хуудсанд байгааг */
export function pagesWith(words: readonly string[], pages: readonly { page: number; text: string }[]): number[] {
  const stems = words.map(normalizeForMatch).filter(Boolean);
  return pages.filter((p) => {
    const t = ` ${normalizeForMatch(p.text)}`;
    return stems.some((s) => (/^[\p{L}\p{N}]/u.test(s) ? new RegExp(`[^\\p{L}\\p{N}]${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(t) : t.includes(s)));
  }).map((p) => p.page);
}
