import { lawTitle } from "@/lib/geree/laws/sources";
import { ordinalSuffix } from "@/lib/geree/mn";
import { normalizeForMatch, verifyLawRefs } from "@/lib/geree/verify";
import type { LawArticleData, Segment, VerifiedLawRef } from "@/lib/geree/types";
import type { EscalationPoint, LegalPoint } from "@/lib/gomdol/types";
import {
  LAW_TALK,
  NUMBERS_HINT,
  clip,
  hasArticleNumber,
  lawNumbers,
  mentionsRecipient,
  sanitizeNumbers,
  sentences,
  startsWordAt,
  withSubParagraphs,
} from "@/lib/gomdol/verify";
import { verifyContract } from "@/lib/gomdol/v2/contract";
import { courtsFor } from "@/lib/gomdol/v2/courts";
import { courtFeeMnt } from "@/lib/gomdol/v2/fee";
import { MONEY_DEMANDS, allowedNumbers, claimValueMnt, type ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import type { RawDraftV2 } from "@/lib/gomdol/v2/prompts";
import { evidenceFor } from "@/lib/gomdol/v2/questions";
import type { ComplaintResultV2, ProcedureKey, ProcedurePoint } from "@/lib/gomdol/v2/types";

/**
 * ҮНЭН ЗӨВ БАЙДЛЫН ДАВХАРГА v2 (код, AI биш). v1-ийн дүрэм (lib/gomdol/verify.ts) + :
 *  - тоо зөвхөн хүний хариулт, дүнгээс (огноо задлагдсан, эхний тэггүй хувилбартай);
 *  - он цагийн огноо нь хариултын огноотой яг тэнцүү байх — эс бөгөөс огноогүй;
 *  - нотлох баримтын «have» зөвхөн хүний сонгосон баримт;
 *  - нэхэмжлэлийн үнэ, хураамж, шүүх, процессын заалт, хавсралтыг КОД тогтооно;
 *  - нэмэлт асуулт ≤5, хувийн мэдээлэл асуухгүй.
 */

const MAX = { facts: 8, legal: 5, demands: 8, escalation: 3, missing: 6, followUps: 5, keyPoints: 3, timeline: 12, have: 12, missingEv: 4 } as const;
const PERSONAL_ASK = /регистр|\bрд\b|таны\s+(?:нэр|овог|хаяг|утас)|оршин\s+суугаа\s+хаяг/iu;

/** «2026-11-03» → «2026 оны 11 дүгээр сарын 3» (бичвэрт ISO огноо үлдээхгүй) */
export function isoToMn(text: string): string {
  return text.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (_, y: string, m: string, d: string) => {
    const month = String(Number(m));
    return `${y} оны ${month} ${ordinalSuffix(month)} сарын ${Number(d)}`;
  });
}

const capFirst = (s: string) => (/^[а-яёөү]/u.test(s) ? s[0]!.toUpperCase() + s.slice(1) : s);

function lawRef(a: LawArticleData, nums: string[]): VerifiedLawRef | null {
  const paragraphs = a.paragraphs.filter((p) => nums.includes(p.num));
  if (!paragraphs.length) return null;
  return { articleId: a.id, lawTitle: lawTitle(a.lawCode), articleNumber: a.number, articleTitle: a.title, paragraphs, sourceUrl: a.sourceUrl };
}

/** «62.1», «62.1.1» … — зүйлийн дугаараас эхэлсэн хэсгүүд (¹ ч бай) */
const under = (a: LawArticleData, suffixes: string[], withKids = false) =>
  a.paragraphs
    .map((p) => p.num)
    .filter((num) => suffixes.some((s) => num === `${a.number}.${s}` || (withKids && num.startsWith(`${a.number}.${s}.`))));

function procedurePoints(input: ComplaintInputV2, labor: boolean, money: boolean, procedure: LawArticleData[], articles: Map<string, LawArticleData>): ProcedurePoint[] {
  const out: ProcedurePoint[] = [];
  const add = (key: ProcedureKey, a: LawArticleData | undefined, nums: (a: LawArticleData) => string[]) => {
    const law = a ? lawRef(a, nums(a)) : null;
    if (law) out.push({ key, law });
  };
  if (labor) {
    add("labor", articles.get("HT-154"), (a) => [...under(a, ["2"], true), ...under(a, ["3", "8"])]);
    return out;
  }
  const by = new Map(procedure.map((a) => [a.id, a]));
  add("where", by.get("IHSH-14"), (a) => under(a, [input.party.kind === "org" ? "2" : "1"]));
  add("contents", by.get("IHSH-62"), (a) => [...under(a, ["1"], true), ...under(a, ["2", "3"])]);
  add("refuse", by.get("IHSH-65"), (a) => under(a, ["1", "1.3", "1.9"]));
  if (money) add("simple", by.get("IHSH-75¹"), (a) => under(a, ["1"], true));
  return out;
}

/** Хаалга 2-ын хавсралтын эхний мөр — гэрээ өөрөө */
export const CONTRACT_COPY = "Гэрээний хуулбар";

export function verifyDraftV2(draft: RawDraftV2, input: ComplaintInputV2, articleList: LawArticleData[], procedure: LawArticleData[], segments?: Segment[]): ComplaintResultV2 {
  const dropped = { lawRefs: 0, legal: 0, escalation: 0, numbers: 0, sentences: 0, followUps: 0, evidence: 0 };
  const articles = new Map(articleList.map((a) => [a.id, a]));
  const allowed = allowedNumbers(input);
  const labor = input.type === "employment";
  const signed = input.door === "signed";
  // Гэрээ: эхлээд тулгана — тулгагдсан заалтын тоо бусад бичвэрт зөвшөөрөгдөнө (дүрэм 19)
  const contract = signed && segments?.length ? verifyContract(draft.contract ?? { terms: [], conflicts: [] }, segments, articles, allowed) : null;
  for (const n of contract?.numbers ?? []) allowed.add(n);

  const clean = (p: string, max: number): string => {
    const kept = sentences(isoToMn(p.trim())).filter((s) => {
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
  const list = (xs: string[], max: number, len: number) => xs.map((x) => clean(x, len)).filter(Boolean).slice(0, max);

  // Хуулийн үндэслэл (v1-тэй ижил)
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
    legal.push({ claim: clip(withNumbers(l.claim, lawNumbers(shown)), 800), quote: clip(quote, 400), paragraph, law: shown });
  }

  // Хандах байгууллага — тухайн хэсэгт нэрлэгдсэн байх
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
    const n = sanitizeNumbers(e.note.trim(), new Set([...allowed, ...lawNumbers(shown)]));
    const note = hasArticleNumber(e.note) || n.count > 0 ? "" : n.text;
    escalation.push({ body: clip(body, 150), note: clip(note, 400), paragraph, law: shown });
  }

  // Он цаг: огноо нь хариултын огноотой яг тэнцүү
  const answerDates = new Set(Object.values(input.answers).filter((v) => /^\d{4}-\d{2}-\d{2}$/.test(v)));
  const timeline = draft.timeline
    .map((t) => ({ date: answerDates.has(t.date.trim()) ? t.date.trim() : "", text: clean(t.text, 300) }))
    .filter((t) => t.text)
    .slice(0, MAX.timeline);

  // Нотлох баримт — «have» зөвхөн хүний жагсаасан баримт
  const listed = [...input.evidence, ...splitList(input.evidenceOther)].map((s) => normalizeForMatch(s));
  // Жагсаалтын нэг мөрийг («Цалингийн хуудас, дансны хуулга») AI хувааж бичиж болно — хэсэг нь мөн хүлээгдэнэ
  const isListed = (item: string) => {
    const n = normalizeForMatch(item.trim());
    return n.length >= 4 && listed.some((l) => l === n || l.includes(n) || n.includes(l));
  };
  const have = draft.evidence.have
    .filter((h) => {
      const ok = isListed(h.item);
      if (!ok) dropped.evidence += 1;
      return ok;
    })
    .map((h) => ({ item: clip(h.item.trim(), 150), proves: clean(h.proves, 300) }))
    .slice(0, MAX.have);
  const missingEv = draft.evidence.missing
    .map((m) => ({ item: clean(m.item, 150), where: clean(m.where, 200) }))
    .filter((m) => m.item)
    .slice(0, MAX.missingEv);

  // Нэмэлт асуулт
  // Асуулт тул «[…]» болгохын оронд хариултад байхгүй тоотой асуултыг бүхэлд нь хасна
  const followUps = draft.followUps
    .map((s) => isoToMn(s.trim()))
    .filter((s) => {
      const bad = !s || PERSONAL_ASK.test(s) || hasArticleNumber(s) || LAW_TALK.test(s) || sanitizeNumbers(s, allowed).count > 0;
      if (bad && s) dropped.followUps += 1;
      return !bad;
    })
    .map((s) => clip(s, 200))
    .slice(0, MAX.followUps);

  const subjectOk = (s: string) => !LAW_TALK.test(s) && !hasArticleNumber(s);
  const letterSubject = subjectOk(draft.letter.subject) ? clip(withNumbers(draft.letter.subject, new Set()), 200) : "";
  const claimSubject = subjectOk(draft.claim.subject) ? clip(withNumbers(draft.claim.subject, new Set()), 200) : "";
  const addressee =
    !LAW_TALK.test(draft.letter.addressee) && mentionsRecipient(draft.letter.addressee, input.party.name)
      ? clip(withNumbers(draft.letter.addressee, new Set()), 300)
      : `Хэнд: ${input.party.name}`;
  const days = Number.isInteger(draft.letter.deadlineDays) && draft.letter.deadlineDays > 0 ? draft.letter.deadlineDays : 10;

  const missingInfo = draft.missingInfo
    .map((s) => s.trim())
    .filter((s) => s && !hasArticleNumber(s) && !PERSONAL_ASK.test(s))
    .slice(0, MAX.missing)
    .map((s) => clip(s, 200));
  // Код тоолсны дараа — дээрх бүх цэвэрлэгээ дууссаны дараа шалгана
  const facts = list(draft.facts, MAX.facts, 1500);
  const summary = clean(draft.summary, 900);
  const keyPoints = list(draft.keyPoints, MAX.keyPoints, 300);
  const letterDemands = list(draft.letter.demands, MAX.demands, 500);
  const claimDemands = list(draft.claim.demands, MAX.demands, 500);
  if (dropped.numbers > 0 && !missingInfo.includes(NUMBERS_HINT)) missingInfo.push(NUMBERS_HINT);

  // Код: нэхэмжлэлийн үнэ, хураамж, шүүх, процесс, хавсралт
  const valueMnt = claimValueMnt(input);
  const nonMoney = input.demands.some((d) => !MONEY_DEMANDS.includes(d.id));
  const feeMnt = labor || valueMnt === null ? null : courtFeeMnt(valueMnt);
  const attachments = [
    ...(signed ? [CONTRACT_COPY] : []),
    ...[...input.evidence.filter((e) => evidenceFor(input.type, input.door).includes(e)), ...splitList(input.evidenceOther).map(capFirst)].slice(0, 12).map((s) => clip(s, 150)),
  ];
  if (!labor) attachments.push("Шаардлага хүргүүлсэн бичгийн хуулбар", "Улсын тэмдэгтийн хураамж төлсөн баримт");

  return {
    version: 2,
    kind: labor ? "labor" : "court",
    summary,
    keyPoints,
    timeline,
    facts,
    legal,
    procedure: procedurePoints(input, labor, valueMnt !== null, procedure, articles),
    letter: { docTitle: draft.letter.docTitle, addressee, subject: letterSubject, demands: letterDemands, deadlineDays: Math.min(30, Math.max(3, days)) },
    claim: { subject: claimSubject, demands: claimDemands, valueMnt, feeMnt, nonMoney },
    district: input.party.district,
    courts: labor ? null : courtsFor(input.party.district),
    evidence: { have, missing: missingEv },
    attachments,
    escalation,
    followUps,
    missingInfo,
    ...(contract ? { contract: contract.section } : {}),
    dropped,
  };
}

export function splitList(s: string): string[] {
  return s
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}
