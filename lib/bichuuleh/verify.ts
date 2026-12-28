import { normalizeForMatch, verifyLawRefs, withSubParagraphs } from "@/lib/geree/verify";
import type { LawArticleData } from "@/lib/geree/types";
import { LAW_TALK, clip, hasArticleNumber, lawNumbers, numbersIn } from "@/lib/gomdol/verify";
import { buildContract, contractText } from "@/lib/bichuuleh/build";
import { answerLines, type Decisions, type RawExtra } from "@/lib/bichuuleh/prompts";
import type { AiCaution, AiClause, DraftInput, DraftResult } from "@/lib/bichuuleh/types";

/**
 * AI-ийн нэмэлтийг шалгах давхарга (код). Гэрээнд орох заалт дээр тоог «[…]» болгож засахгүй — эргэлзээтэй бол бүхэлд нь
 * хасаж, хүний хүсэлт гэрээнд ороогүйг ил хэлнэ (unused).
 */

/** Үндсэн заалтаар шийдэгддэг эсвэл тусдаа гэрээ шаарддаг зүйл */
const CORE_ONLY = /анз|алданги|торгуул|барьца|батлан\s*даа|(?<!\p{L})хүү(?!х[эи])/iu;
const PLACEHOLDER = /\[|\]|_{2,}|…/u;

const WORDS: [RegExp, number][] = (
  [
    ["гурав|гурван", 3],
    ["дөрөв|дөрвөн", 4],
    ["тав|таван", 5],
    ["зургаа|зургаан", 6],
    ["долоо|долоон", 7],
    ["найм|найман", 8],
    ["ес|есөн", 9],
    ["арав|арван", 10],
    ["хорь|хорин", 20],
    ["гуч|гучин", 30],
    ["дөч|дөчин", 40],
    ["тавь|тавин", 50],
    ["жар|жаран", 60],
    ["дал|далан", 70],
    ["ная|наян", 80],
    ["ер|ерэн", 90],
    ["зуу|зуун", 100],
    ["мянга|мянган", 1000],
  ] as const
).map(([w, n]) => [new RegExp(`(?<!\\p{L})(?:${w})(?!\\p{L})`, "iu"), n]);
/** «нэг тал», «хоёр тал» гэх мэт ердийн хэрэглээг тоо гэж үзэхгүй */
const UNIT = "(?:сар|хоног|жил|өдөр|цаг|удаа|хувь|сая|мянга|долоо)";
WORDS.push([new RegExp(`(?<!\\p{L})нэг\\s+${UNIT}`, "iu"), 1], [new RegExp(`(?<!\\p{L})хоёр\\s+${UNIT}`, "iu"), 2]);

const SCALE: Record<string, number> = { мянга: 1e3, мянган: 1e3, сая: 1e6, тэрбум: 1e9 };
const SCALED = /(\d+(?:[.,]\d+)?)\s*(мянган|мянга|сая|тэрбум)(?!\p{L})/giu;
const scaled = (m: string, n: string, unit: string) => String(Math.round(Number(n.replace(",", ".")) * SCALE[unit.toLowerCase()]!));

/** Бичвэр дэх бүх тоо: цифрээр, «5 сая», үсгээр («арван») */
export function amountsIn(text: string): Set<string> {
  const out = new Set([...numbersIn(text.replace(SCALED, scaled))].map((n) => n.replace(/^0+(?=\d)/, "")));
  for (const [re, n] of WORDS) if (re.test(text.replace(SCALED, scaled))) out.add(String(n));
  return out;
}

const within = (text: string, allowed: Set<string>) => [...amountsIn(text)].every((n) => allowed.has(n));

/** Нэмэлт заалтад зөвшөөрөх тоо: зөвхөн хүний өөрийн үгээс — хариултын «3 сар» өөр заалтад орохгүй */
const ownNumbers = (input: DraftInput): Set<string> => amountsIn(input.situation);

/** Хариулт, өөрийн үг хоёрын бүх тоо */
const saidNumbers = (input: DraftInput): Set<string> => {
  const said = `${answerLines(input)}\n${input.situation}`;
  // «2027-03-15» → 3, 15 (эхний тэггүй)
  return new Set([...amountsIn(said), ...numbersIn(said)].flatMap((n) => [n, n.replace(/^0+(?=\d)/, "")]));
};
const contractNumbers = (input: DraftInput): Set<string> => new Set([...saidNumbers(input), ...amountsIn(contractText(buildContract(input)))]);

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

function clauseOk(text: string, basis: string, input: DraftInput, allowed: Set<string>): boolean {
  if (text.length < 15 || text.length > 700 || clean(basis).length < 5) return false;
  if (!normalizeForMatch(input.situation).includes(normalizeForMatch(basis))) return false;
  return !CORE_ONLY.test(text) && !PLACEHOLDER.test(text) && !LAW_TALK.test(text) && !hasArticleNumber(text) && within(text, allowed);
}

const NOT_ADDED = "Үүнийг гэрээнд хангалттай тодорхой найруулж чадсангүй, тиймээс оруулаагүй. Хэн, юуг, хэзээ хийхийг тодруулж бичээд дахин найруулуулаарай.";
const MAX = { clauses: 8, unused: 10, questions: 5, cautions: 5, explanation: 8 } as const;

export function verifyExtra(raw: RawExtra, input: DraftInput, articleList: LawArticleData[]): DraftResult {
  const articles = new Map(articleList.map((a) => [a.id, a]));
  const dropped = { clauses: 0, cautions: 0, explanation: 0, reviewed: 0, lawRefs: 0 };
  const said = ownNumbers(input);
  const known = contractNumbers(input);
  const situation = normalizeForMatch(input.situation);
  const unused: DraftResult["unused"] = [];
  const addUnused = (quote: string, reason: string) => {
    const q = clean(quote);
    if (q.length < 3 || !situation.includes(normalizeForMatch(q)) || unused.some((u) => normalizeForMatch(u.quote) === normalizeForMatch(q))) return;
    unused.push({ quote: clip(q, 400), reason });
  };

  const clauses: AiClause[] = [];
  for (const c of raw.clauses) {
    const text = clean(c.text).replace(/^\d+(?:\.\d+)*[.)]\s*/, "");
    if (clauses.length < MAX.clauses && clauseOk(text, c.basis, input, said)) clauses.push({ id: `C${clauses.length + 1}`, text, basis: clean(c.basis) });
    else {
      dropped.clauses += 1;
      addUnused(c.basis, NOT_ADDED);
    }
  }
  for (const u of raw.unused) {
    const reason = clean(u.reason);
    addUnused(u.quote, reason && !hasArticleNumber(reason) ? clip(reason, 500) : NOT_ADDED);
  }

  const cautions: AiCaution[] = [];
  for (const c of raw.cautions) {
    const text = clean(c.text);
    const [ref] = verifyLawRefs(c.lawRefs.slice(0, 1), articles, dropped);
    const law = ref ? withSubParagraphs(ref, articles) : null;
    // Хуулийн тухай хэлсэн ч эх нь батлагдаагүй бол хасна
    if (!text || hasArticleNumber(text) || (LAW_TALK.test(text) && !law) || !within(text, new Set([...known, ...(law ? lawNumbers(law) : [])]))) {
      dropped.cautions += 1;
      continue;
    }
    if (cautions.length < MAX.cautions) cautions.push({ text: clip(text, 500), law });
  }

  const explanation: string[] = [];
  for (const e of raw.explanation.map(clean).filter(Boolean)) {
    if (hasArticleNumber(e) || !within(e, known)) dropped.explanation += 1;
    else if (explanation.length < MAX.explanation) explanation.push(clip(e, 400));
  }

  return {
    version: 1,
    clauses,
    unused: unused.slice(0, MAX.unused),
    questions: raw.questions.map(clean).filter((q) => q && !hasArticleNumber(q) && within(q, known)).slice(0, MAX.questions).map((q) => clip(q, 300)),
    cautions,
    explanation,
    dropped: { clauses: dropped.clauses, cautions: dropped.cautions, explanation: dropped.explanation, reviewed: 0 },
    stale: false,
  };
}

/** Хоёр дахь AI-ийн шийдвэр: шууд «үлдээ» гэснээс бусдыг хасна */
export function applyReview(r: DraftResult, decisions: Decisions): DraftResult {
  const kept = new Set(decisions.filter((d) => d.keep).map((d) => d.id));
  for (const d of decisions) if (!d.keep) kept.delete(d.id);
  const clauses = r.clauses.filter((c) => kept.has(c.id));
  const cautions = r.cautions.filter((_, i) => kept.has(`W${i + 1}`));
  const explanation = r.explanation.filter((_, i) => kept.has(`E${i + 1}`));
  const lost = r.clauses.filter((c) => !kept.has(c.id));
  const reviewed = lost.length + (r.cautions.length - cautions.length) + (r.explanation.length - explanation.length);
  return {
    ...r,
    clauses,
    cautions,
    explanation,
    unused: [...r.unused, ...lost.filter((c) => !r.unused.some((u) => u.quote === c.basis)).map((c) => ({ quote: clip(c.basis, 400), reason: NOT_ADDED }))].slice(0, MAX.unused),
    dropped: { ...r.dropped, reviewed },
  };
}

/**
 * Хүн AI-гүйгээр дүн, хугацаагаа зассан: хуучин тоотой заалт, тайлбарыг хасаж, үлдсэнийг хуучирсан гэж тэмдэглэнэ.
 */
export function refit(r: DraftResult, input: DraftInput): DraftResult {
  const said = ownNumbers(input);
  const known = contractNumbers(input);
  const clauses = r.clauses.filter((c) => clauseOk(c.text, c.basis, input, said));
  const gone = r.clauses.filter((c) => !clauses.includes(c));
  return {
    ...r,
    clauses,
    unused: [...r.unused, ...gone.map((c) => ({ quote: clip(c.basis, 400), reason: NOT_ADDED }))].slice(0, MAX.unused),
    questions: r.questions.filter((q) => within(q, known)),
    cautions: r.cautions.filter((c) => within(c.text, new Set([...known, ...(c.law ? lawNumbers(c.law) : [])]))),
    // Тайлбар бүхэлдээ хуучин нөхцөлийнх — буруу ойлгуулахгүй
    explanation: [],
    stale: true,
  };
}
