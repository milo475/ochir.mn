import { lawSource } from "@/lib/geree/laws/sources";
import type { LawCode } from "@/lib/geree/types";

/**
 * Монгол дэс тооны нөхцөл: сүүлчийн үгийн эгшгээс хамаарна —
 * нэг, дөрөв, ес, дөч, ер → «дүгээр»; бусад → «дугаар» (legalinfo.mn-ийн бичиглэлтэй ижил).
 */
export function ordinalSuffix(num: string): "дүгээр" | "дугаар" {
  // «42¹» → нөхцөл нь дээд индексийн тооноос («дүгээр»)
  const plain = num.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => `/${[...s].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join("")}`);
  const digits = (plain.match(/\d+/g) ?? []).pop() ?? "";
  for (let i = digits.length - 1, place = 0; i >= 0; i--, place++) {
    const d = digits[i]!;
    if (d === "0") continue;
    if (place === 0) return d === "1" || d === "4" || d === "9" ? "дүгээр" : "дугаар";
    if (place === 1) return d === "4" || d === "9" ? "дүгээр" : "дугаар";
    return "дугаар"; // зуу, мянга
  }
  return "дугаар";
}

/** Заалтын дугаарт залгах «-д», «-т»: 2, 3, 4, 10-аар төгссөн бол «-т» (хоёрт, гуравт, дөрөвт, аравт) — legalinfo.mn-ийн бичиглэлтэй ижил */
export function atNumber(num: string): string {
  const last = (num.match(/\d+/g) ?? []).pop() ?? "";
  // «82¹» — уншихдаа «наян хоёр дэх нэг»
  return `${num}-${/\d$/.test(num) && (/[234]$/.test(last) || /10$/.test(last)) ? "т" : "д"}`;
}

export function articleLabel(num: string): string {
  return `${num} ${ordinalSuffix(num)} зүйл`;
}

/** Тайлан дахь хуулийн гарчиг: «Иргэний хууль, 232 дугаар зүйл. Анз»; зүйлгүй тогтоолд зөвхөн баримтын нэр */
export function lawHeading(law: { articleId: string; lawTitle: string; articleNumber: string; articleTitle: string }): string {
  const code = law.articleId.slice(0, law.articleId.indexOf("-")) as LawCode;
  if (lawSource(code)?.flat) return law.lawTitle;
  return `${law.lawTitle}, ${articleLabel(law.articleNumber)}. ${law.articleTitle}`;
}

const CHAPTERS = ["НЭГ", "ХОЁР", "ГУРАВ", "ДӨРӨВ", "ТАВ", "ЗУРГАА", "ДОЛОО", "НАЙМ", "ЕС", "АРАВ", "АРВАН НЭГ", "АРВАН ХОЁР", "АРВАН ГУРАВ", "АРВАН ДӨРӨВ", "АРВАН ТАВ"];

/** Баримт бичгийн бүлгийн дугаар — гэрээ, журамд «НЭГ. ЕРӨНХИЙ ЗҮЙЛ» гэж бичдэг шиг (1–15), бусад нь тоогоор */
export function chapterWord(n: number): string {
  return CHAPTERS[n - 1] ?? String(n);
}
