import { titleOfLaw } from "@/lib/geree/laws/sources";
import type {
  LawArticleData,
  LawRef,
  RawReport,
  Segment,
  Severity,
  TranscriptPage,
  VerifiedFinding,
  VerifiedLawRef,
  VerifiedMissing,
  VerifiedReport,
} from "@/lib/geree/types";

/**
 * ҮНЭН ЗӨВ БАЙДЛЫН ДАВХАРГА (код, AI биш). AI-ийн түүхий шинжилгээнээс
 * зөвхөн шалгагдсан зүйлийг үлдээнэ:
 *  - гэрээний ишлэл бүр гэрээний текстэд яг байх ёстой (нормчилсны дараа,
 *    үгийн хилээр, ≥ 12 тэмдэгт) — олдохгүй ишлэлийг хаяна, ишлэлгүй эрсдэлийг хаяна;
 *  - хуулийн лавлагаа нь шинжилгээнд өгсөн зүйл, байгаа хэсэг, (ишлэлтэй бол)
 *    тэр хэсгийн текстэд яг байх ёстой — эс бөгөөс лавлагааг хаяж «Зөвлөмж» болгоно;
 *  - хуулийн үндэслэлгүй атлаа хууль дурдсан тайлбарыг needsReview болгоно;
 *  - «дутуу» зүйлийн хайсан үг гэрээнд байвал тэр зүйлийг хаяна.
 * Тайланд харуулах хуулийн текст нь САНГААС (AI-ийн үг биш).
 */

const MIN_QUOTE = 12;
const MIN_LAW_QUOTE = 8;
const MIN_TERM = 4;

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

const SEVERITY_RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** Хуулийн лавлагааг сангийн тексттэй тулгана (гомдол бичих ч хэрэглэнэ) */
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

/** Хуулийн ишлэл баталгаажаагүй бол хууль дурдсан өгүүлбэрийг хасна (бүтэн тайланд 2 дахь AI хийдэг ажил) */
export const withoutLawTalk = (s: string) =>
  s
    .split(/(?<=[.!?])\s+/)
    .filter((x) => !LAW_WORDS.test(x))
    .join(" ")
    .trim();

/** Тайланд харуулах лавлагаа: «:»-ээр төгссөн хэсгийг дэд заалттай нь, тэнд аль хэдийн орсон дэд заалтыг давтахгүй */
function shownLawRefs(refs: LawRef[], articles: Map<string, LawArticleData>, dropped: { lawRefs: number }): VerifiedLawRef[] {
  const laws = verifyLawRefs(refs, articles, dropped).map((l) => withSubParagraphs(l, articles));
  const covered = new Set(laws.flatMap((l) => (l.paragraphs.length > 1 ? l.paragraphs.slice(1).map((p) => `${l.articleId}|${p.num}`) : [])));
  return laws.filter((l) => l.paragraphs.length !== 1 || !covered.has(`${l.articleId}|${l.paragraphs[0]!.num}`));
}

function clip(list: string[], max: number, maxLen = 400): string[] {
  return list
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max)
    .map((s) => s.slice(0, maxLen));
}

export function verifyReport(raw: RawReport, segments: Segment[], articleList: LawArticleData[]): VerifiedReport {
  const dropped = { findings: 0, quotes: 0, lawRefs: 0, missing: 0 };
  const articles = new Map(articleList.map((a) => [a.id, a]));
  const normSegs = segments.map((s) => ({ seg: s, norm: normalizeForMatch(s.text) }));
  const bySegId = new Map(normSegs.map((x) => [x.seg.id, x]));
  const fullText = normSegs.map((x) => x.norm).join(" ");

  const findings: VerifiedFinding[] = [];
  for (const f of raw.findings) {
    const quotes: VerifiedFinding["quotes"] = [];
    const seenQuotes = new Set<string>();
    for (const q of f.quotes) {
      const nq = normalizeForMatch(q.text);
      if (nq.length < MIN_QUOTE) {
        dropped.quotes += 1;
        continue;
      }
      const cited = bySegId.get(q.segmentId);
      const hit = cited && containsAtWordBoundary(cited.norm, nq) ? cited : normSegs.find((x) => containsAtWordBoundary(x.norm, nq));
      if (!hit) {
        dropped.quotes += 1;
        continue;
      }
      if (seenQuotes.has(nq)) continue;
      seenQuotes.add(nq);
      quotes.push({ segmentId: hit.seg.id, text: q.text.trim(), page: hit.seg.page });
    }
    if (!quotes.length) {
      dropped.findings += 1;
      continue;
    }
    const law = shownLawRefs(f.lawRefs, articles, dropped);
    const basis = law.length ? "law" : "advice";
    const finding: VerifiedFinding = {
      id: f.id,
      title: f.title.trim(),
      severity: f.severity,
      quotes,
      explanation: f.explanation.trim(),
      basis,
      law,
      recommendation: f.recommendation.trim(),
      ...(f.suggestedText?.trim() ? { suggestedText: f.suggestedText.trim() } : {}),
    };
    if (basis === "advice" && (LAW_WORDS.test(finding.explanation) || LAW_WORDS.test(finding.recommendation))) {
      finding.needsReview = true;
    }
    findings.push(finding);
  }
  findings.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

  const missing: VerifiedMissing[] = [];
  for (const m of raw.missing) {
    const terms = m.searchTerms.map(normalizeForMatch).filter((t) => t.length >= MIN_TERM);
    if (!terms.length || terms.some((t) => containsAtWordBoundary(fullText, t))) {
      dropped.missing += 1;
      continue;
    }
    const law = shownLawRefs(m.lawRefs, articles, dropped);
    const basis = law.length ? "law" : "advice";
    const item: VerifiedMissing = {
      id: m.id,
      title: m.title.trim(),
      why: m.why.trim(),
      basis,
      law,
      ...(m.suggestedText?.trim() ? { suggestedText: m.suggestedText.trim() } : {}),
    };
    if (basis === "advice" && LAW_WORDS.test(item.why)) item.needsReview = true;
    missing.push(item);
  }

  const riskLevel: Severity = findings[0]?.severity ?? "low";
  return {
    version: 1,
    riskLevel,
    top: findings.slice(0, 3).map((f) => f.title),
    findings,
    missing,
    questions: clip(raw.questions, 10),
    notChecked: clip(raw.notChecked, 8),
    dropped,
  };
}
