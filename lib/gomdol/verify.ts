import { normalizeForMatch, verifyLawRefs } from "@/lib/geree/verify";
import type { LawArticleData, VerifiedLawRef } from "@/lib/geree/types";
import type { ComplaintInput, ComplaintResult, EscalationPoint, LegalPoint, RawDraft } from "@/lib/gomdol/types";

/**
 * ҮНЭН ЗӨВ БАЙДЛЫН ДАВХАРГА (код, AI биш). AI-ийн ноорогоос зөвхөн шалгагдсан зүйлийг үлдээнэ:
 *  - хуулийн үндэслэл: ишлэл нь өгсөн зүйлийн тухайн хэсэгт яг байх (verifyLawRefs), өгүүлбэрт нь зүйл/хэсгийн
 *    дугаар байхгүй (дугаарыг код бичнэ) — эс бөгөөс хасна;
 *  - «Хариу ирэхгүй бол»: байгууллагын нэр тухайн хэсгийн текстэд нэрлэгдсэн байх;
 *  - баримт, шаардлага: «хууль» гэж ярьсан эсвэл зүйлийн дугаартай өгүүлбэрийг хасна, хэрэглэгчийн бичээгүй
 *    тоог «[…]» болгоно;
 *  - хавсралтыг хэрэглэгчийн «баримт» талбараас код хуваана.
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

export const lawNumbers = (law: VerifiedLawRef) => numbersIn(law.paragraphs.map((p) => p.text).join(" "));

export const NUMBERS_HINT = "«[…]» гэсэн газарт тоо, дүн, огноогоо өөрөө шалгаж бичнэ үү";
const MAX = { facts: 8, legal: 4, demands: 8, escalation: 3, missing: 6, attachments: 10 } as const;

export function verifyDraft(draft: RawDraft, input: ComplaintInput, articleList: LawArticleData[]): ComplaintResult {
  const dropped = { lawRefs: 0, legal: 0, escalation: 0, numbers: 0, sentences: 0 };
  const articles = new Map(articleList.map((a) => [a.id, a]));
  const allowed = numbersIn([input.recipient, input.facts, input.demandOther, input.evidence].join("\n"));

  /** Баримт, шаардлагын догол мөр: хуулийн тухай / дугаартай өгүүлбэрийг хасаад тоог шалгана */
  const clean = (p: string, max: number): string => {
    const kept = sentences(p.trim()).filter((s) => {
      const bad = LAW_TALK.test(s) || hasArticleNumber(s);
      if (bad) dropped.sentences += 1;
      return !bad;
    });
    const r = sanitizeNumbers(kept.join(" ").trim(), allowed);
    dropped.numbers += r.count;
    return clip(r.text, max);
  };
  const withNumbers = (s: string, extra: Set<string>): string => {
    const r = sanitizeNumbers(s.trim(), new Set([...allowed, ...extra]));
    dropped.numbers += r.count;
    return r.text;
  };

  const facts = draft.facts.map((p) => clean(p, 1500)).filter(Boolean).slice(0, MAX.facts);
  const demands = draft.demands.map((p) => clean(p, 500)).filter(Boolean).slice(0, MAX.demands);

  const legal: LegalPoint[] = [];
  const seenLegal = new Set<string>();
  for (const l of draft.legal) {
    const quote = l.lawRef.quote?.trim();
    if (!quote || !l.claim.trim() || hasArticleNumber(l.claim)) {
      dropped.legal += 1;
      continue;
    }
    const [law] = verifyLawRefs([l.lawRef], articles, dropped);
    if (!law) {
      dropped.legal += 1;
      continue;
    }
    const paragraph = l.lawRef.paragraph && law.paragraphs.length === 1 ? law.paragraphs[0]!.num : "";
    const key = `${law.articleId}|${paragraph}`;
    if (seenLegal.has(key) || legal.length >= MAX.legal) continue;
    seenLegal.add(key);
    const shown = withSubParagraphs(law, articles);
    const claim = withNumbers(l.claim, lawNumbers(shown));
    legal.push({ claim: clip(claim, 800), quote: clip(quote, 400), paragraph, law: shown });
  }

  const escalation: EscalationPoint[] = [];
  const seenBody = new Set<string>();
  for (const e of draft.escalation) {
    const body = e.body.trim().replace(/[.,;:]+$/, "");
    const [law] = body.length >= 3 ? verifyLawRefs([e.lawRef], articles, dropped) : [];
    const paraText = law ? normalizeForMatch(law.paragraphs.map((p) => p.text).join(" ")) : "";
    const norm = normalizeForMatch(body);
    if (!law || !startsWordAt(paraText, norm)) {
      dropped.escalation += 1;
      continue;
    }
    if (seenBody.has(norm) || escalation.length >= MAX.escalation) continue;
    seenBody.add(norm);
    const paragraph = e.lawRef.paragraph && law.paragraphs.length === 1 ? law.paragraphs[0]!.num : "";
    const shown = withSubParagraphs(law, articles);
    // Тайлбар нь заавал биш: хуульд байхгүй тоо (хугацаа) байвал «[…]» харуулахын оронд тайлбарыг бүхэлд нь хасна —
    // хүн хуулийн хугацааг өөрөө нөхөж чадахгүй, албан ёсны текст доор нь харагдана
    const n = sanitizeNumbers(e.note.trim(), new Set([...allowed, ...lawNumbers(shown)]));
    const note = hasArticleNumber(e.note) || n.count > 0 ? "" : n.text;
    escalation.push({ body: clip(body, 150), note: clip(note, 400), paragraph, law: shown });
  }

  const subjectBad = LAW_TALK.test(draft.subject) || hasArticleNumber(draft.subject);
  const subject = subjectBad ? "" : clip(withNumbers(draft.subject, new Set()), 200);
  const addressee =
    !LAW_TALK.test(draft.addressee) && mentionsRecipient(draft.addressee, input.recipient)
      ? clip(withNumbers(draft.addressee, new Set()), 300)
      : `Хэнд: ${input.recipient}`;

  const missingInfo = draft.missingInfo
    .map((s) => s.trim())
    .filter((s) => s && !hasArticleNumber(s))
    .slice(0, MAX.missing)
    .map((s) => clip(s, 200));
  if (dropped.numbers > 0 && !missingInfo.includes(NUMBERS_HINT)) missingInfo.push(NUMBERS_HINT);

  const attachments = input.evidence
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX.attachments)
    .map((s) => clip(/^[а-яёөү]/u.test(s) ? s[0]!.toUpperCase() + s.slice(1) : s, 150));

  const days = Number.isInteger(draft.deadlineDays) && draft.deadlineDays > 0 ? draft.deadlineDays : 10;

  return {
    version: 1,
    docTitle: draft.docTitle,
    addressee,
    subject,
    facts,
    legal,
    demands,
    deadlineDays: Math.min(30, Math.max(3, days)),
    escalation,
    attachments,
    missingInfo,
    dropped,
  };
}
