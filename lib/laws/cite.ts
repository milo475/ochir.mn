import type { AnyLawCode, LawArticleData, LawParagraph } from "@/lib/geree/types";

/**
 * Хуулийн эшлэлийн богино бичлэг (гэрээний заалт, анхааруулга, гомдлын үндэслэл, заавар — бүгд энэ хэлбэрээр):
 *  - «232.4» — Иргэний хуулийн 232 дугаар зүйлийн 232.4; «232» — зүйл бүхэлдээ
 *  - «HT-49.1», «L310-34.1» — код нь lib/geree/types.ts-ийн LAW_CODES, эсвэл L + legalinfo.mn-ийн дугаар
 *  - «L12695-10.4#1.1» — зүйл нь өөрөө цэгтэй дугаартай хуульд (Зөрчлийн, Эрүүгийн) хэсгийг # тусгаарлана
 */
export interface Cite {
  code: AnyLawCode;
  /** «IH-232» */
  articleId: string;
  /** «232.4»; зүйл бүхэлдээ бол "" */
  paragraph: string;
}

const CODE = /^(IH|HT|HEHT|ZG406|DT|HHT|IHSH|L\d+)-/;

export function parseCite(ref: string): Cite {
  const m = CODE.exec(ref);
  const code = (m?.[1] ?? "IH") as AnyLawCode;
  const rest = m ? ref.slice(m[0].length) : ref;
  const hash = rest.indexOf("#");
  const article = hash >= 0 ? rest.slice(0, hash) : rest.split(".")[0]!;
  return { code, articleId: `${code}-${article}`, paragraph: hash >= 0 ? rest.slice(hash + 1) : rest.includes(".") ? rest : "" };
}

/** «24.1.4»-ийг эшлэхэд «24.1. Дараах тохиолдолд …:» нь түүний толгой өгүүлбэр */
export const isLead = (num: string, paragraph: string): boolean => !!num && paragraph.startsWith(`${num}.`);

/**
 * Эшилсэн хэсэг, дэд заалтуудтайгаа; зүйл бүхэлдээ бол бүх хэсэг. Олдохгүй бол [].
 * Дэд заалтын өмнө толгой өгүүлбэр нь орно: түүнгүйгээр утга нь ойлгогдохгүй, тэр нь өөрчлөгдвөл заалтын утга ч өөрчлөгдөнө.
 */
export function citedParagraphs(ref: string, article: LawArticleData | undefined): LawParagraph[] {
  if (!article) return [];
  const { paragraph } = parseCite(ref);
  if (!paragraph) return article.paragraphs;
  const own = article.paragraphs.find((p) => p.num === paragraph);
  return own ? [...article.paragraphs.filter((p) => isLead(p.num, paragraph) && /:\s*$/u.test(p.text)), own, ...article.paragraphs.filter((p) => p.num.startsWith(`${paragraph}.`))] : [];
}

/** Утга хэвээр байхад цэг таслал, зай, том жижиг үсгийн засвар өөрчлөлт гэж тооцогдохгүй */
const bare = (s: string) => s.normalize("NFC").toLocaleLowerCase("mn").replace(/[^\p{L}\p{N}]+/gu, "");

/** Хоёр найруулга үг, тоогоороо ижил эсэх. Мөр бүр [дугаар, бичвэр] */
export const sameWords = (a: readonly (readonly [string, string])[], b: readonly (readonly [string, string])[]): boolean =>
  a.length === b.length && a.every(([num, text], i) => num === b[i]![0] && bare(text) === bare(b[i]![1]));
