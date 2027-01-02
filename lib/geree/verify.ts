import { titleOfLaw } from "@/lib/geree/laws/sources";
import type { LawArticleData, LawRef, Segment, TranscriptPage, VerifiedLawRef } from "@/lib/geree/types";

/**
 * ҮНЭН ЗӨВ БАЙДЛЫН ДАВХАРГА (код, AI биш). AI-ийн заасан ишлэл бүр эх бичвэртээ яг байх ёстой (нормчилсны дараа, үгийн хилээр):
 * гэрээний заалт нь уншсан гэрээнд (lib/geree/check), хуулийн лавлагаа нь мөрдөгдөж байгаа хуулийн санд. Олдохгүй бол хасагдана,
 * хүнд үргэлж эх бичвэрийг нь харуулна.
 */

const MIN_LAW_QUOTE = 8;

/** Хуулийн үндэслэлгүй үед тайлбарт байх ёсгүй үгс («хуулж» — хуулах, хуулбар орохгүй) */
export const LAW_WORDS = /хууль|хуулий|хуулиа|хуульч|зөрч|хүчин\s*төгөлдөр\s*бус/i;

const LATIN_TO_CYRILLIC: Record<string, string> = {
  a: "а",
  b: "в",
  c: "с",
  e: "е",
  h: "н",
  k: "к",
  m: "м",
  o: "о",
  p: "р",
  t: "т",
  x: "х",
  y: "у",
};

/**
 * Тулгах зориулалттай нормчлол: NFC, жижиг үсэг, латин ижил төстэй үсгийг
 * кирилл болгох (хоёр талд ижил хэрэглэнэ), хашилт/зураас нэгтгэх, зөөлөн
 * зураас, тэг өргөнтэй тэмдэгт арилгах, зайг нэг болгох.
 */
export function normalizeForMatch(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[­​-‍⁠﻿]/g, "")
    .toLowerCase()
    .replace(/[abcehkmoptxy]/g, (ch) => LATIN_TO_CYRILLIC[ch] ?? ch)
    .replace(/[«»„“”‟"″'‘’‚`´]/g, "")
    .replace(/[‐‑‒–—―−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

const isWordChar = (ch: string | undefined) => !!ch && /[\p{L}\p{N}]/u.test(ch);

/** `needle` нь `haystack`-д үгийн хилээр (эхлэл, төгсгөл) байгаа эсэх — хоёулаа нормчлогдсон */
export function containsAtWordBoundary(haystack: string, needle: string): boolean {
  if (!needle) return false;
  let from = 0;
  for (;;) {
    const i = haystack.indexOf(needle, from);
    if (i < 0) return false;
    const before = haystack[i - 1];
    const after = haystack[i + needle.length];
    const startOk = !isWordChar(needle[0]) || !isWordChar(before);
    const endOk = !isWordChar(needle[needle.length - 1]) || !isWordChar(after);
    if (startOk && endOk) return true;
    from = i + 1;
  }
}

const NUMBERED_START = /^\s*\d+(?:\.\d+)*[.)]\s/;
const MIN_SEGMENT = 40;

/**
 * Уншсан текстийг дугаарласан хэсэгт хуваана: хоосон мөр эсвэл «1.», «2.3.»,
 * «4)» гэх мэт заалтын эхлэлд шинэ хэсэг. 40 тэмдэгтээс богино хэсгийг
 * (гарчиг, гарын үсэг) дараагийнхтай нь (хуудасны сүүлд бол өмнөхтэй) нийлүүлнэ.
 */
export function segmentTranscript(pages: TranscriptPage[]): Segment[] {
  const out: Segment[] = [];
  for (const page of pages) {
    const blocks: string[] = [];
    let cur: string[] = [];
    const flush = () => {
      const t = cur.join(" ").replace(/\s+/g, " ").trim();
      if (t) blocks.push(t);
      cur = [];
    };
    for (const line of page.text.split(/\r?\n/)) {
      if (!line.trim()) {
        flush();
        continue;
      }
      if (NUMBERED_START.test(line) && cur.length) flush();
      cur.push(line.trim());
    }
    flush();
    // Богино хэсгийг нийлүүлэх
    const merged: string[] = [];
    let carry = "";
    for (const b of blocks) {
      const t = carry ? `${carry} ${b}` : b;
      if (t.length < MIN_SEGMENT) {
        carry = t;
        continue;
      }
      merged.push(t);
      carry = "";
    }
    if (carry) {
      if (merged.length) merged[merged.length - 1] = `${merged[merged.length - 1]} ${carry}`;
      else merged.push(carry);
    }
    for (const text of merged) out.push({ id: `S${out.length + 1}`, page: page.page, text });
  }
  return out;
}

/** Хуулийн лавлагааг сангийн тексттэй тулгана */
export function verifyLawRefs(refs: LawRef[], articles: Map<string, LawArticleData>, dropped: { lawRefs: number }): VerifiedLawRef[] {
  const out: VerifiedLawRef[] = [];
  const seen = new Set<string>();
  for (const ref of refs) {
    const a = articles.get(ref.articleId);
    // Зүйлийн «Тайлбар:» дугааргүй атлаа нэр томьёо, хэмжээ, чөлөөлөх нөхцөлийг тогтоодог (Эрүүгийн, Зөрчлийн хууль)
    const comment = !!ref.paragraph && !!ref.quote && /^тайлбар/i.test(ref.paragraph);
    const para = ref.paragraph
      ? a?.paragraphs.find((p) => (comment ? !p.num && /^тайлбар/i.test(p.text) && containsAtWordBoundary(normalizeForMatch(p.text), normalizeForMatch(ref.quote!)) : p.num === ref.paragraph))
      : undefined;
    let ok = !!a && (!ref.paragraph || !!para);
    if (ok && ref.quote) {
      const target = normalizeForMatch(para ? para.text : a!.paragraphs.map((p) => p.text).join(" "));
      const q = normalizeForMatch(ref.quote);
      ok = q.length >= MIN_LAW_QUOTE && containsAtWordBoundary(target, q);
    }
    if (!ok || !a) {
      dropped.lawRefs += 1;
      continue;
    }
    const key = `${a.id}|${comment ? "Тайлбар" : (para?.num ?? "")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      articleId: a.id,
      lawTitle: titleOfLaw(a),
      articleNumber: a.number,
      articleTitle: a.title,
      paragraphs: para ? [para] : a.paragraphs,
      sourceUrl: a.sourceUrl,
    });
  }
  return out;
}

/**
 * «…дараах хугацаанд … хандах эрхтэй:» мэт «:»-ээр төгссөн хэсэг дэд заалтгүйгээр бүрэн биш (хугацаа, нөхцөл нь
 * 154.2.1, 154.2.2-т байдаг) — дэд заалтыг хамт харуулж, тэндх тоог AI-ийн тайлбарт зөвшөөрнө.
 */
export function withSubParagraphs(law: VerifiedLawRef, articles: Map<string, LawArticleData>): VerifiedLawRef {
  const p = law.paragraphs.length === 1 ? law.paragraphs[0]! : undefined;
  if (!p?.num || !/:\s*$/.test(p.text)) return law;
  const kids = articles.get(law.articleId)?.paragraphs.filter((k) => k.num.startsWith(`${p.num}.`)) ?? [];
  return kids.length ? { ...law, paragraphs: [p, ...kids] } : law;
}

/** Хуулийн ишлэл баталгаажаагүй бол хууль дурдсан өгүүлбэрийг хасна */
export const withoutLawTalk = (s: string) =>
  s
    .split(/(?<=[.!?])\s+/)
    .filter((x) => !LAW_WORDS.test(x))
    .join(" ")
    .trim();
