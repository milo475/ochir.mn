import { containsAtWordBoundary, normalizeForMatch, verifyLawRefs } from "@/lib/geree/verify";
import type { ReviewDecision } from "@/lib/geree/ai";
import type { LawArticleData, Segment, VerifiedFinding } from "@/lib/geree/types";
import { LAW_TALK, clip, hasArticleNumber, lawNumbers, numbersIn, sanitizeNumbers, sentences, withSubParagraphs } from "@/lib/gomdol/verify";
import type { RawContract } from "@/lib/gomdol/v2/prompts";
import type { ContractConflict, ContractSection, ContractTerm } from "@/lib/gomdol/v2/types";

/**
 * «Гэрээ хийсэн» хаалга — гэрээний ишлэлийн ҮНЭН ЗӨВ БАЙДЛЫН ДАВХАРГА (код, AI биш):
 *  - ишлэл гэрээний уншилтын сегментэд үгчлэн байх (гэрээ шалгагчтай ижил тулгалт); өөр сегментэд байвал тэр сегмент;
 *  - заалтын дугаар, хуудсыг КОД тогтооно (сегментийн эхлэлээс);
 *  - «хуульд нийцэхгүй байж болох» заалт бүр сангийн хуулийн тексттэй тулгагдсан ишлэлтэй, дараа нь нягтлалт (review);
 *  - тайлбарт тоо зөвхөн тухайн сегмент, хариултаас; тодорхой хуулийн нэр, дугаар бичихгүй.
 */

const MIN_QUOTE = 12;
const MIN_WORDS = 3;
const MAX = { terms: 6, conflicts: 4 } as const;
const CLAUSE = /^\s*(\d+(?:\.\d+)*)[.)]\s/;
/** Сегмент доторх олон түвшний заалтын дугаар («5.3.», «4.2)») — түвшин бүр 1–2 оронтой тул огноо, дүн биш */
const CLAUSE_INNER = /(?:^|\s)(\d{1,2}(?:\.\d{1,2}){1,3})[.)]\s/g;
/** Тодорхой хууль, тогтоол нэрлэсэн өгүүлбэр (хуулийг зөвхөн тулгасан lawRef-ээр) */
const LAW_NAME = /тухай\s+хуул|иргэний\s+хуул|хөдөлмөрийн\s+(?:тухай\s+)?хуул|үндсэн\s+хуул|тогтоол/iu;

/** Ишлэлийн байрлал (үсгийн том, жижиг ялгахгүй; олдохгүй бол эхний 15 тэмдэгтээр) */
function quoteAt(text: string, quote: string): number {
  const q = quote.trim().toLowerCase();
  const t = text.toLowerCase();
  const at = t.indexOf(q);
  return at >= 0 ? at : q.length > 15 ? t.indexOf(q.slice(0, 15)) : -1;
}

/**
 * Заалтын дугаар: ишлэлийн өмнөх хамгийн сүүлийн олон түвшний дугаар (сегмент хэд хэдэн заалт агуулж болно),
 * эс бөгөөс сегментийн эхний дугаар; байхгүй бол "".
 */
export function clauseOf(text: string, quote?: string): string {
  const at = quote ? quoteAt(text, quote) : -1;
  if (at > 0) {
    let last = "";
    for (const m of text.slice(0, at).matchAll(CLAUSE_INNER)) last = m[1]!;
    if (last) return last;
  }
  return CLAUSE.exec(text)?.[1] ?? "";
}

function withVariants(nums: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const n of nums) {
    out.add(n);
    if (/^0\d+$/.test(n)) out.add(n.replace(/^0+/, ""));
  }
  return out;
}

/** Ишлэлийг заасан сегментэд, олдохгүй бол бусад сегментэд хайна */
export function locateQuote(segmentId: string, quote: string, segments: Segment[]): Segment | null {
  const nq = normalizeForMatch(quote);
  if (nq.length < MIN_QUOTE || quote.trim().split(/\s+/).length < MIN_WORDS) return null;
  const cited = segments.find((s) => s.id === segmentId);
  if (cited && containsAtWordBoundary(normalizeForMatch(cited.text), nq)) return cited;
  return segments.find((s) => containsAtWordBoundary(normalizeForMatch(s.text), nq)) ?? null;
}

function cleanText(text: string, allowed: Set<string>, bad: (s: string) => boolean, max: number): string {
  const kept = sentences(text.trim()).filter((s) => !bad(s));
  return clip(sanitizeNumbers(kept.join(" ").trim(), allowed).text, max);
}

const meaningBad = (s: string) => LAW_TALK.test(s) || hasArticleNumber(s);
const whyBad = (s: string) => LAW_NAME.test(s) || hasArticleNumber(s);

/**
 * AI-ийн гэрээний хэсгийг тулгана. `numbers` — тулгагдсан сегментүүдийн тоо (бусад бичвэрт зөвшөөрөх).
 * `allowed` — хүний хариултын тоо.
 */
export function verifyContract(
  raw: RawContract,
  segments: Segment[],
  articles: Map<string, LawArticleData>,
  allowed: Set<string>,
): { section: ContractSection; numbers: Set<string> } {
  const dropped = { terms: 0, conflicts: 0 };
  const numbers = new Set<string>();
  const segAllowed = (s: Segment) => {
    const own = withVariants(numbersIn(s.text));
    return new Set([...allowed, ...own]);
  };

  const terms: ContractTerm[] = [];
  const seen = new Set<string>();
  for (const t of raw.terms) {
    const seg = locateQuote(t.segmentId, t.quote, segments);
    const key = seg ? `${seg.id}|${normalizeForMatch(t.quote)}` : "";
    if (!seg || seen.has(key)) {
      if (!seg) dropped.terms += 1;
      continue;
    }
    if (terms.length >= MAX.terms) continue;
    seen.add(key);
    for (const n of withVariants(numbersIn(seg.text))) numbers.add(n);
    terms.push({ segmentId: seg.id, page: seg.page, clause: clauseOf(seg.text, t.quote), quote: clip(t.quote.trim(), 400), meaning: cleanText(t.meaning, segAllowed(seg), meaningBad, 400) });
  }

  const conflicts: ContractConflict[] = [];
  const seenSeg = new Set<string>();
  const lawDropped = { lawRefs: 0 };
  for (const c of raw.conflicts) {
    const seg = locateQuote(c.segmentId, c.quote, segments);
    const lawQuote = c.lawRef.quote?.trim() ?? "";
    const [law] = seg && lawQuote ? verifyLawRefs([c.lawRef], articles, lawDropped) : [];
    const why = seg && law ? cleanText(c.why, new Set([...segAllowed(seg), ...lawNumbers(law)]), whyBad, 600) : "";
    if (!seg || !law || !why) {
      dropped.conflicts += 1;
      continue;
    }
    if (seenSeg.has(seg.id) || conflicts.length >= MAX.conflicts) continue;
    seenSeg.add(seg.id);
    for (const n of withVariants(numbersIn(seg.text))) numbers.add(n);
    const paragraph = c.lawRef.paragraph && law.paragraphs.length === 1 ? law.paragraphs[0]!.num : "";
    conflicts.push({
      segmentId: seg.id,
      page: seg.page,
      clause: clauseOf(seg.text, c.quote),
      quote: clip(c.quote.trim(), 400),
      why,
      law: withSubParagraphs(law, articles),
      lawQuote: clip(lawQuote, 400),
      paragraph,
    });
  }
  return { section: { terms, conflicts, dropped }, numbers };
}

/** Нягтлалтын (geree review) оролт — зөрчил бүр «C1», «C2» … */
export function conflictsAsFindings(section: ContractSection): VerifiedFinding[] {
  return section.conflicts.map((c, i) => ({
    id: `C${i + 1}`,
    title: c.clause ? `Гэрээний ${c.clause} дахь заалт` : `Гэрээний ${c.page}-р хуудасны заалт`,
    severity: "medium" as const,
    quotes: [{ segmentId: c.segmentId, text: c.quote, page: c.page }],
    explanation: c.why,
    basis: "law" as const,
    law: [c.law],
    recommendation: "",
  }));
}

/** Нягтлалтын шийдвэр: drop — хасна; fix — тайлбарыг (цэвэрлээд) солино; шийдвэргүй бол хэвээр */
export function applyConflictReview(section: ContractSection, decisions: ReviewDecision[]): ContractSection {
  const byId = new Map(decisions.map((d) => [d.findingId, d]));
  const dropped = { ...section.dropped };
  const conflicts: ContractConflict[] = [];
  section.conflicts.forEach((c, i) => {
    const d = byId.get(`C${i + 1}`);
    if (d?.action === "drop") {
      dropped.conflicts += 1;
      return;
    }
    let why = c.why;
    if (d?.action === "fix" && d.explanation?.trim()) {
      const allowed = withVariants([...numbersIn(c.quote), ...lawNumbers(c.law)]);
      why = cleanText(d.explanation, allowed, whyBad, 600) || c.why;
    }
    conflicts.push({ ...c, why });
  });
  return { ...section, conflicts, dropped };
}
