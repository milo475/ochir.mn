import type { VerifiedLawRef } from "@/lib/geree/types";
import { normalizeForMatch } from "@/lib/geree/verify";

/**
 * AI-ийн бичсэн өгүүлбэрийг шалгах туслахууд («Гэрээ хийсэн» маргаан, гэрээ шалгалт, чат): хуулийн дугаар, хүний бичээгүй тоо
 * AI-ийн өөрийн үгээр гарахгүй. Дугаар, албан бичвэрийг код сангаас бичдэг.
 */

/** Хуулийн тухай ярьсан үг («зөрчсөн»-ийг зөвшөөрнө — «гэрээ зөрчсөн» бол баримт) */
export const LAW_TALK = /хууль|хуулий|хуулиа|хуульч|хүчин\s*төгөлдөр\s*бус/iu;
/** «254 дүгээр зүйл», «254.1-д», «82¹.1 дэх», «зүйлийн 3» */
const ARTICLE_NO = /\d+\s*[¹²³]?\s*(?:дүгээр|дугаар)\s+зүйл|\d+[¹²³]?(?:\.\d+)+\s*-?\s*(?:д|т|дэх|дахь)(?![\p{L}])|зүйлийн\s+\d/iu;

export const hasArticleNumber = (t: string): boolean => ARTICLE_NO.test(t);

/** Тоо: «450 000», «450,000», «1 200 000» (мянгатын бүлэг) эсвэл «12», «0.1» */
const NUM = /\d{1,3}(?:[  ,.]\d{3})+(?!\d)|\d+(?:[.,]\d+)?/g;

function normNum(tok: string): string {
  if (/^\d{1,3}(?:[  ,.]\d{3})+$/.test(tok)) return tok.replace(/[  ,.]/g, "");
  return tok.replace(",", ".");
}

export function numbersIn(text: string): Set<string> {
  return new Set((text.match(NUM) ?? []).map(normNum));
}

/** Зөвшөөрөгдөөгүй тоог «[…]» болгоно */
export function sanitizeNumbers(text: string, allowed: Set<string>): { text: string; count: number } {
  let count = 0;
  const out = text.replace(NUM, (tok) => {
    if (allowed.has(normNum(tok))) return tok;
    count += 1;
    return "[…]";
  });
  return { text: out, count };
}

const isWordChar = (ch: string | undefined) => !!ch && /[\p{L}\p{N}]/u.test(ch);

/** `needle` нь `haystack`-д үгийн эхнээс эхэлсэн эсэх (монгол нөхцөл залгагдаж болно: «шүүх» → «шүүхэд») */
export function startsWordAt(haystack: string, needle: string): boolean {
  if (!needle) return false;
  for (let i = haystack.indexOf(needle); i >= 0; i = haystack.indexOf(needle, i + 1)) {
    if (!isWordChar(haystack[i - 1])) return true;
  }
  return false;
}

export function mentionsRecipient(addressee: string, recipient: string): boolean {
  const a = normalizeForMatch(addressee);
  if (!a) return false;
  const tokens = normalizeForMatch(recipient)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= 3);
  if (!tokens.length) return true;
  return tokens.some((t) => a.includes(t.slice(0, Math.min(t.length, 5))));
}

export const sentences = (p: string) => p.split(/(?<=[.!?…])\s+/u).filter((s) => s.trim());
export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
/** Хүнд хэлэх тайлбар: өгүүлбэрийн дундуур тасдахгүй, багтсан сүүлийн бүтэн өгүүлбэрээр дуусгана */
export function clipSentences(s: string, n: number): string {
  if (s.length <= n) return s;
  let out = "";
  for (const x of sentences(s)) {
    if (out.length + x.length + 1 > n) break;
    out = out ? `${out} ${x}` : x;
  }
  return out || clip(s, n);
}

export const lawNumbers = (law: VerifiedLawRef) => numbersIn(law.paragraphs.map((p) => p.text).join(" "));

export const NUMBERS_HINT = "«[…]» гэсэн газарт тоо, дүн, огноогоо өөрөө шалгаж бичнэ үү";
