import { normalizeForMatch, verifyLawRefs, withSubParagraphs } from "@/lib/geree/verify";
import type { LawArticleData } from "@/lib/geree/types";
import { LAW_TALK, clip, clipSentences, hasArticleNumber, lawNumbers, numbersIn, sentences } from "@/lib/gomdol/verify";
import { buildContract, contractNotes, contractText } from "@/lib/bichuuleh/build";
import { answerLines, type RawExtra, type Review } from "@/lib/bichuuleh/prompts";
import { contractDef } from "@/lib/bichuuleh/registry";
import { LINE } from "@/lib/bichuuleh/text";
import type { AiCaution, AiClause, DraftInput, DraftResult } from "@/lib/bichuuleh/types";

/**
 * AI-ийн нэмэлтийг шалгах давхарга (код). Гэрээнд орох заалт дээр тоог «[…]» болгож засахгүй — эргэлзээтэй бол бүхэлд нь
 * хасаж, хүний хүсэлт гэрээнд ороогүйг ил хэлнэ (unused).
 */

/** Үндсэн заалтаар шийдэгддэг эсвэл тусдаа гэрээ шаарддаг зүйл */
const CORE_ONLY = /(?<!\p{L})анз(?!аар[асвчл])|алданги|торгуул|барьца|дэнчин|батлан\s*даа|(?<!\p{L})хүү(?!х[эи]|хд)/iu;
const PLACEHOLDER = /\[|\]|_{2,}|…/u;
/** Гуравдагч хүний нэр, регистрийг гараар бөглөх зураас */
const NAME_LINE = new RegExp(`(?<!_)${LINE}(?!_)`, "gu");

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

/** Хуулийн текстэд тоо нөхцөлтэй ч байдаг: «сард хоёроос доошгүй удаа», «гурваас илүү» */
const CASE = "(?:[аэоө]{2}с|ын|ийн|ийг|ыг|д|т|той|тай|тэй|төй)";
const INFLECTED: [RegExp, number][] = (
  [["нэг", 1], ["хоёр", 2], ["гурв", 3], ["гурав", 3], ["дөрв", 4], ["дөрөв", 4], ["тав", 5], ["зургаа", 6], ["зургаан", 6], ["долоо", 7], ["долоон", 7], ["найм", 8], ["ес", 9], ["арв", 10], ["арав", 10], ["хори", 20], ["хорь", 20], ["хорин", 20], ["гуч", 30], ["гучин", 30], ["дөч", 40], ["тави", 50], ["тавин", 50], ["жар", 60], ["жаран", 60]] as const
).map(([w, n]) => [new RegExp(`(?<!\\p{L})${w}${CASE}(?!\\p{L})`, "iu"), n]);
export const inflectedIn = (text: string): string[] => INFLECTED.filter(([re]) => re.test(text)).map(([, n]) => String(n));

/** Бичвэр дэх бүх тоо: цифрээр, «5 сая», үсгээр («арван») */
export function amountsIn(raw: string): Set<string> {
  // Гэрээний дүнгүүд тасрахгүй зайтай («300 000») — ердийн зайтай ижил уншина
  const text = raw.replace(/[\u00a0\u202f]/g, " ").replace(SCALED, scaled);
  const out = new Set([...numbersIn(text)].map((n) => n.replace(/^0+(?=\d)/, "")));
  for (const [re, n] of WORDS) if (re.test(text)) out.add(String(n));
  return out;
}

const within = (text: string, allowed: Set<string>) => [...amountsIn(text)].every((n) => allowed.has(n));

/** Нэмэлт заалтад зөвшөөрөх тоо: зөвхөн хүний өөрийн үгээс — хариултын «3 сар» өөр заалтад орохгүй */
const ownNumbers = (input: DraftInput): Set<string> => amountsIn(input.situation);

/** Хариулт, өөрийн үг хоёрын бүх тоо */
export const saidNumbers = (input: DraftInput): Set<string> => {
  const said = `${answerLines(input)}\n${input.name ?? ""}\n${input.situation}`;
  // «2027-03-15» → 3, 15 (эхний тэггүй)
  return new Set([...amountsIn(said), ...numbersIn(said)].flatMap((n) => [n, n.replace(/^0+(?=\d)/, "")]));
};
const contractNumbers = (input: DraftInput): Set<string> => {
  const notes = contractNotes(input);
  return new Set([...saidNumbers(input), ...amountsIn([contractText(buildContract(input)), ...notes.explanation, ...notes.cautions.map((n) => n.text)].join("\n"))]);
};

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
/** Хүнд шууд хэлэх бичвэр: хоёр талыг андуурсан үгийг зассан */
const forReader = (input: DraftInput) => {
  const def = contractDef(input.type);
  const side = def.side(input.answers);
  return (s: string) => def.wording?.(clean(s), side) ?? clean(s);
};

function clauseOk(text: string, basis: string, input: DraftInput, allowed: Set<string>): boolean {
  if (text.length < 15 || text.length > 700 || clean(basis).length < 5) return false;
  if (!normalizeForMatch(input.situation).includes(normalizeForMatch(basis))) return false;
  return !CORE_ONLY.test(text) && (text.match(NAME_LINE)?.length ?? 0) <= 2 && !PLACEHOLDER.test(text.replace(NAME_LINE, "")) && !LAW_TALK.test(text) && !hasArticleNumber(text) && within(text, allowed);
}

/** Жинхэнэ шалтгаан нь батлагдаагүй үед л */
const NOT_ADDED = "Бид үүнийг гэрээнд найдвартай найруулж чадаагүй тул оруулаагүй. Гарын үсэг зурахаасаа өмнө хоёулаа дахин ярилцаарай. Эргэлзвэл хуульчаас асуугаарай.";
const SWAPPED = "Та аль тал болохоо өөрчилсөн тул энэ нөхцөл хэнд хамаарах нь өөрчлөгдсөн байж магадгүй. Тиймээс гэрээнээс хассан. Хоёулаа ярилцаад тусад нь бичиж, гарын үсэг зураарай.";
const MAX = { clauses: 8, unused: 60, questions: 3, cautions: 3, explanation: 4 } as const;

/**
 * Яагаад ороогүйг хүнд хэлэх үг. Дугаартай, батлагдаагүй тоотой өгүүлбэрийг нь л хасна: ганц тооноос болж бүх тайлбарыг
 * хаявал хүн шалтгааныг нь мэдэхгүй үлдэнэ. Хэлэх зүйл үлдээгүй бол null.
 */
export function reasonOf(raw: string, allowed: Set<string> | null): string | null {
  const t = sentences(clean(raw)).filter((s) => !hasArticleNumber(s) && !PLACEHOLDER.test(s) && (!allowed || within(s, allowed))).join(" ");
  return t.length >= 15 && /[а-яөү]/iu.test(t) ? clipSentences(t, 900) : null;
}

/** Кодын анхааруулгын эшлэлийг хуулийн сангаас бүтнээр нь авна; санд байхгүй, хүчингүй болсон бол орхино */
export function noteLaws(input: DraftInput, articleList: LawArticleData[]): NonNullable<DraftResult["laws"]> {
  const articles = new Map(articleList.map((a) => [a.id, a]));
  const out: NonNullable<DraftResult["laws"]> = {};
  for (const num of contractDef(input.type).noteLaws) {
    const [ref] = verifyLawRefs([{ articleId: `IH-${num.split(".")[0]}`, paragraph: num, quote: "" }], articles, { lawRefs: 0 });
    if (ref) out[num] = withSubParagraphs(ref, articles);
  }
  return out;
}

export function verifyExtra(raw: RawExtra, input: DraftInput, articleList: LawArticleData[]): DraftResult {
  const articles = new Map(articleList.map((a) => [a.id, a]));
  const dropped = { clauses: 0, cautions: 0, explanation: 0, reviewed: 0, lawRefs: 0 };
  const said = ownNumbers(input);
  const known = contractNumbers(input);
  const tell = forReader(input);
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
    addUnused(u.quote, reasonOf(tell(u.reason), null) ?? NOT_ADDED);
  }

  const cautions: AiCaution[] = [];
  for (const c of raw.cautions) {
    const text = tell(c.text);
    const [ref] = verifyLawRefs(c.lawRefs.slice(0, 1), articles, dropped);
    const law = ref ? withSubParagraphs(ref, articles) : null;
    // Хуулийн тухай хэлсэн ч эх нь батлагдаагүй бол хасна
    if (!text || hasArticleNumber(text) || (LAW_TALK.test(text) && !law) || !within(text, new Set([...known, ...(law ? lawNumbers(law) : [])]))) {
      dropped.cautions += 1;
      continue;
    }
    if (cautions.length < MAX.cautions) cautions.push({ text: clipSentences(text, 700), law });
  }

  const explanation: string[] = [];
  for (const e of raw.explanation.map(tell).filter(Boolean)) {
    if (hasArticleNumber(e) || !within(e, known)) dropped.explanation += 1;
    else if (explanation.length < MAX.explanation) explanation.push(clipSentences(e, 600));
  }

  return {
    version: 1,
    clauses,
    unused: unused.slice(0, MAX.unused),
    questions: raw.questions.map(tell).filter((q) => q && !hasArticleNumber(q) && within(q, known)).slice(0, MAX.questions).map((q) => clip(q, 300)),
    cautions,
    explanation,
    dropped: { clauses: dropped.clauses, cautions: dropped.cautions, explanation: dropped.explanation, reviewed: 0 },
    laws: noteLaws(input, articleList),
    stale: false,
  };
}

/**
 * Хоёр дахь AI-ийн шийдвэр: шууд «үлдээ» гэснээс бусдыг хасна. Гэрээнд ороогүй хүсэлтийг хэзээ ч нуухгүй —
 * тайлбар нь буруу бол зөвхөн тайлбарыг нь солино.
 */
export function applyReview(r: DraftResult, { decisions, missing }: Review, input: DraftInput): DraftResult {
  const known = contractNumbers(input);
  const tell = forReader(input);
  const said = (raw = ""): string => reasonOf(tell(raw), known) ?? NOT_ADDED;
  const why = (id: string) => said(decisions.find((d) => d.id === id && !d.keep)?.note);
  const kept = new Set(decisions.filter((d) => d.keep).map((d) => d.id));
  for (const d of decisions) if (!d.keep) kept.delete(d.id);
  const clauses = r.clauses.filter((c) => kept.has(c.id));
  const cautions = r.cautions.filter((_, i) => kept.has(`W${i + 1}`));
  const explanation = r.explanation.filter((_, i) => kept.has(`E${i + 1}`));
  const lost = r.clauses.filter((c) => !kept.has(c.id));
  const questions = r.questions.filter((_, i) => kept.has(`Q${i + 1}`));
  const unused = r.unused.map((u, i) => (kept.has(`U${i + 1}`) ? u : { ...u, reason: why(`U${i + 1}`) }));
  // Хоёр AI-ийн аль нь ч чимээгүй орхисон хүсэлтийг хүнд хэлнэ
  const situation = normalizeForMatch(input.situation);
  const plain = (s: string) => normalizeForMatch(s).replace(/[.!?,;\s]+$/u, "");
  const listed = [...unused.map((u) => u.quote), ...lost.map((c) => c.basis)].map(plain);
  // Нэг өгүүлбэрт хоёр хүсэлт байж болно: үлдсэн заалттай яг ижил иш л давхардал
  const seen = new Set(clauses.map((c) => plain(c.basis)));
  const silent = missing
    .map((m) => ({ quote: clean(m.quote), reason: said(m.note) }))
    .filter(({ quote }) => {
      const q = plain(quote);
      if (q.length < 5 || !situation.includes(q) || seen.has(q) || listed.some((t) => t.includes(q))) return false;
      seen.add(q);
      return true;
    })
    .map((m) => ({ ...m, quote: clip(m.quote, 400) }));
  const reviewed = lost.length + (r.cautions.length - cautions.length) + (r.explanation.length - explanation.length) + (r.questions.length - questions.length);
  return {
    ...r,
    clauses,
    cautions,
    explanation,
    questions,
    unused: [...unused, ...lost.filter((c) => !unused.some((u) => u.quote === c.basis)).map((c) => ({ quote: clip(c.basis, 400), reason: why(c.id) })), ...silent].slice(0, MAX.unused),
    dropped: { ...r.dropped, reviewed },
  };
}

/**
 * Хүн AI-гүйгээр дүн, хугацаагаа зассан: хуучин тоотой заалт, тайлбарыг хасаж, үлдсэнийг хуучирсан гэж тэмдэглэнэ.
 */
export function refit(r: DraftResult, input: DraftInput, before: DraftInput | null): DraftResult {
  // Тал солигдвол «би», «миний» өөр хүнийг заана: эрх, үүрэг буруу талд очихоос сэргийлж AI-ийн заалтыг бүгдийг хасна
  const { side } = contractDef(input.type);
  const swapped = !!before && side(before.answers) !== side(input.answers);
  const said = ownNumbers(input);
  const known = contractNumbers(input);
  const clauses = swapped ? [] : r.clauses.filter((c) => clauseOk(c.text, c.basis, input, said));
  const gone = r.clauses.filter((c) => !clauses.includes(c));
  return {
    ...r,
    clauses,
    unused: [...r.unused, ...gone.map((c) => ({ quote: clip(c.basis, 400), reason: swapped ? SWAPPED : NOT_ADDED }))].slice(0, MAX.unused),
    questions: swapped ? [] : r.questions.filter((q) => within(q, known)),
    // AI-ийн анхааруулга, тайлбар хуучин нөхцөлийнх — гол зүйлсийг код шинэ нөхцөлөөр хэлнэ
    cautions: [],
    explanation: [],
    stale: true,
  };
}
