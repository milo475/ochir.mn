import type { LawArticleData, LawParagraph } from "@/lib/geree/types";

/**
 * legalinfo.mn хүчингүй болсон хэсгийн текстийг устгадаггүй — доор нь тэмдэглэдэг:
 *   «/Энэ хэсгийг 2022 оны 11 дүгээр сарын 04-ний өдрийн хуулиар хүчингүй болсонд тооцсон./» (ИХ 283.3)
 *   «/19.1.1-19.1.3 дахь заалтыг … хүчингүй болсонд тооцсон/», «/19.1.7, 19.1.8 дахь заалтыг …/»
 *   «25.4./Энэ хэсгийг … хүчингүйд тооцсон/» (текст нь өөрөө тэмдэглэл)
 * Ирээдүйд мөрдөх нэмэлтийг ч мөн тэмдэглэдэг: «… 2027 оны 01 дүгээр сарын 01-ний өдрөөс эхлэн дагаж мөрдөнө./»
 * Ийм хэсгийг AI-д, тайланд хуулийн заалт гэж өгөхгүй. Хэсэг үлдээгүй зүйлийг жагсаалтаас хасна.
 */

const REPEALED = String.raw`хүчингүй(?:\s+болсон)?д\s+тооцсон`;
const OWN_RE = new RegExp(String.raw`^\/\s*Энэ\s+(?:хэсгийг|заалтыг)[^/]*${REPEALED}`, "i");
const WHOLE_RE = new RegExp(String.raw`^\/\s*Энэ\s+зүйлийг[^/]*${REPEALED}`, "i");
const LISTED_RE = new RegExp(String.raw`^\/\s*([\d.,\s–-]+?)\s+дахь\s+(?:хэсгийг|заалтыг)[^/]*${REPEALED}`, "i");
const TEXT_RE = new RegExp(String.raw`^\/[^/]*${REPEALED}[^/]*\/?\.?$`, "i");
const FUTURE_RE = /(\d{4})\s+оны\s+(\d{1,2})\s+(?:дугаар|дүгээр)\s+сарын\s+(\d{1,2})-[а-яёөү]+\s+өдрөөс\s+эхлэн\s+дагаж\s+мөрдөнө/i;
/** Монгол Улсын цаг UTC+8 — хууль тухайн өдрийн 00:00-өөс мөрдөгдөнө */
const MN_OFFSET_MS = 8 * 3_600_000;

function startsAfter(note: string, now: Date): boolean {
  const m = FUTURE_RE.exec(note);
  if (!m) return false;
  const start = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - MN_OFFSET_MS;
  return now.getTime() < start;
}

/** «19.1.1-19.1.3, 19.1.7» → хасах хэсгүүдийн индекс */
function listedIndexes(spec: string, paragraphs: LawParagraph[]): number[] {
  const at = (num: string) => paragraphs.findIndex((p) => p.num === num);
  const out: number[] = [];
  for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    const [from, to] = part.split(/\s*[–-]\s*/);
    const i = at(from!);
    const j = to ? at(to) : i;
    if (i >= 0 && j >= i) for (let k = i; k <= j; k++) out.push(k);
  }
  return out;
}

function articleText(paragraphs: LawParagraph[]): string {
  return paragraphs.map((p) => (p.num ? `${p.num}.${p.text}` : p.text)).join("\n");
}

export function inForce(articles: LawArticleData[], now: Date): LawArticleData[] {
  const out: LawArticleData[] = [];
  for (const a of articles) {
    const drop = new Set<number>();
    let whole = false;
    a.paragraphs.forEach((p, i) => {
      if (TEXT_RE.test(p.text)) drop.add(i);
      for (const n of p.notes) {
        if (WHOLE_RE.test(n)) whole = true;
        if (OWN_RE.test(n) || startsAfter(n, now)) drop.add(i);
        const listed = LISTED_RE.exec(n);
        if (listed) for (const k of listedIndexes(listed[1]!, a.paragraphs)) drop.add(k);
      }
    });
    if (whole) continue;
    if (!drop.size) {
      out.push(a);
      continue;
    }
    const paragraphs = a.paragraphs.filter((_, i) => !drop.has(i));
    if (!paragraphs.some((p) => p.text)) continue;
    out.push({ ...a, paragraphs, text: articleText(paragraphs) });
  }
  return out;
}
