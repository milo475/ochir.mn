import { contextOf, notesOf, refsIn } from "@/lib/bichuuleh/compose";
import { YES } from "@/lib/bichuuleh/contracts/common";
import { when } from "@/lib/bichuuleh/kit/assemble";
import { claim, claimFacts, type ClaimFacts } from "@/lib/bichuuleh/papers/claim";
import { bodyPart, commission } from "@/lib/bichuuleh/papers/commission";
import { demand, termEnds } from "@/lib/bichuuleh/papers/demand";
import { office } from "@/lib/bichuuleh/papers/office";
import { LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import { LETTER_GIVEN, docsId } from "@/lib/bichuuleh/papers/kinds/form";
import type { Kind, Stage } from "@/lib/bichuuleh/papers/kinds/kind";
import { LABOUR, NOT_GONE } from "@/lib/bichuuleh/papers/kinds/labour";
import { BLANK, cleanAnswers, visibleIn, withoutBlank } from "@/lib/bichuuleh/questions";
import type { Answers, ContractDef, ContractTerm, DraftInput, DraftQuestion, Note, OwnStep } from "@/lib/bichuuleh/types";

/**
 * «Гомдол бичих» багц. Нэг удаа хариулахад нөгөө талдаа өгөх шаардах бичиг, маргааныг шийддэг төрийн байгууллагад (ажлын маргаанд комисс,
 * гурван талт хороонд) өгөх гомдол, шүүхийн нэхэмжлэл бүгд гарна. Бичвэр энд байхгүй: бичиг бүрийг lib/bichuuleh/papers угсарна. Энд зөвхөн асуултуудыг нь нэгтгэж,
 * аль бичиг хэзээ хэрэгтэйг шийднэ. Цэвэр функцууд: маягт, сервер, үр дүнгийн хуудас ижил.
 */
export interface Flow {
  kind: Kind;
  /** Шаардах бичиг, гомдол, нэхэмжлэл гурвуулангийнх нь асуулт, нэг нэг удаа */
  questions: DraftQuestion[];
  own: OwnStep;
  /** Хариултууд хоорондоо зөрсөн бол */
  check(a: Answers): { id: string; message: string } | null;
}

/** Өөр төрөлтэй хамаатай асуултыг орхиж, үлдсэнээс нь «энэ төрлийг сонгосон» нөхцөлийг хасна: энд төрөл нь тодорхой */
function questionsIn(def: ContractDef, k: Kind): DraftQuestion[] {
  return def.questions
    .filter((q) => q.id !== "about" && (q.showIf ?? []).every((s) => s.id !== "about" || s.is.includes(k.option)))
    .map(({ showIf, ask, skip, ...q }) => {
      const rest = showIf?.filter((s) => s.id !== "about") ?? [];
      const known = (get: (id: string) => string) => (id: string) => (id === "about" ? k.option : get(id));
      return { ...q, ...(rest.length ? { showIf: rest } : {}), ...(ask ? { ask: (get) => ask(known(get)) } : {}), ...(skip ? { skip: (get) => skip(known(get)) } : {}) };
    });
}

const without = (a: Answers, ids: readonly string[]): Answers => Object.fromEntries(Object.entries(a).filter(([id]) => !ids.includes(id)));
/** Эрх бүхий байгууллагад хараахан хандаагүй эсэх; асуулт нь гараагүй бол (энэ хариултад хамаагүй) false */
const notGone = (s: Stage | undefined, a: Answers): boolean => !!s && a[s.id] === s.none;

function build(k: Kind): Flow {
  const [letter, court] = [questionsIn(demand, k), questionsIn(claim, k)];
  // Шүүхэд эрт хариулт (early) энд зогсоохгүй: шаардах бичиг нь яг тэр үед хэрэгтэй
  const inLetter = new Map(letter.map((q) => [q.id, q]));
  const own = new Set(k.questions.map((q) => q.id));
  const docs = docsId(k);
  const common = (q: DraftQuestion) => !own.has(q.id) && q.id !== docs;
  const questions = [
    ...court.filter((q) => own.has(q.id)).map((q) => inLetter.get(q.id) ?? q),
    ...(k === LABOUR ? bodyPart.questions!.map((q) => ({ ...q, showIf: [when("jobStage", NOT_GONE), ...(q.showIf ?? [])] })) : []),
    ...letter.filter(common),
    ...court.filter(common),
    ...court.filter((q) => q.id === docs),
  ];
  return {
    kind: k,
    questions,
    own: claim.own!,
    check: (a) => {
      const full = { ...a, about: k.option };
      // Комисс, хороонд хандаагүй нь энд алдаа биш: гомдол нь эхэлж гарна
      return demand.check(without(full, k.claimOnly ?? [])) ?? claim.check(notGone(k.stage, a) ? without(full, [k.stage!.id]) : full);
    },
  };
}

const FLOWS = new Map<string, Flow>();
/** Маргааны төрлийн түлхүүрээр (Kind.key); ийм төрөл байхгүй бол null */
export function flowOf(key: string): Flow | null {
  const k = LETTER_KINDS.find((x) => x.key === key);
  if (!k) return null;
  if (!FLOWS.has(key)) FLOWS.set(key, build(k));
  return FLOWS.get(key)!;
}
export const FLOW_KEYS: readonly string[] = LETTER_KINDS.map((k) => k.key);

// ───────────────────────── Бичгүүд ─────────────────────────

export type PaperKey = "letter" | "office" | "claim";
export interface FlowPaper {
  key: PaperKey;
  def: ContractDef;
  input: DraftInput;
}
/** Бичгийн агуулгад хамаарах хариулт */
export interface FlowInput {
  kind: string;
  answers: Answers;
  situation: string;
  /** Гэрээтэй маргаанд: гэрээнээсээ иш татахаар сонгосон заалтууд */
  terms?: ContractTerm[];
}
/** Шаардах бичгээ өгснөөс хойшхи явц: үр дүнгийн хуудсан дээр хүн өөрөө сонгоно, зөвхөн төхөөрөмжид нь хадгална */
export interface Progress {
  /** Шаардах бичгээ өгсөн ч биелүүлээгүй эсэх; null — хараахан хэлээгүй */
  given: boolean | null;
  /** Өгсөн өдөр (ISO), мэдэхгүй бол "" */
  givenOn: string;
  /** Эрх бүхий байгууллагаар орсны дараах байдал (`stagesOf`), сонгоогүй бол "" */
  stage: string;
}
export const NO_PROGRESS: Progress = { given: null, givenOn: "", stage: "" };

const kindOf = (x: FlowInput): Kind => {
  const f = flowOf(x.kind);
  if (!f) throw new Error(`Маргааны төрөл алга: ${x.kind}`);
  return f.kind;
};
/** Багцын хариултаас нэг бичгийн хариултыг гаргана; тэр бичигт болохгүй хариулт байвал шалтгааныг нь */
function inputFor(def: ContractDef, x: FlowInput, answers: Answers, given: boolean): DraftInput | string {
  const clean = cleanAnswers(def.questions, { ...answers, about: kindOf(x).option });
  if ("message" in clean) return clean.message;
  const bad = def.check(withoutBlank(clean.answers));
  if (bad) return bad.message;
  return { v: 1, type: def.type, answers: given ? { ...clean.answers, [LETTER_GIVEN]: YES } : clean.answers, situation: x.situation, ...(x.terms?.length ? { terms: x.terms } : {}) };
}
/** Шаардах бичгээ өгсний дараа «шаардаагүй» гэсэн хариулт «шаардсан» болно */
function afterLetter(k: Kind, a: Answers, on: string): Answers {
  const out = { ...a };
  for (const [id, x] of Object.entries(k.later ?? {}))
    if (a[id] === x.from) {
      out[id] = x.to;
      if (x.date) out[x.date] = on || BLANK;
    }
  return out;
}

export function letterOf(x: FlowInput): FlowPaper {
  const input = inputFor(demand, x, x.answers, false);
  // Маягтын шалгалт давсан хариултад энэ бичиг үргэлж гарна (tests/gomdol/v3)
  if (typeof input === "string") throw new Error(input);
  return { key: "letter", def: demand, input };
}
/**
 * Шүүхээс гадуур маргааныг шийддэг, хянадаг байгууллагад өгөх гомдол: ажлын маргаанд комисс, гурван талт хороо, бусдад нь төрлийн `office`.
 * Ийм байгууллагагүй, эсвэл тэндээс нь шийдвэр гарчихсан бол null
 */
export function officeOf(x: FlowInput, p: Progress = NO_PROGRESS): FlowPaper | null {
  const k = kindOf(x);
  if (k.stage && x.answers[k.stage.id] !== undefined && !notGone(k.stage, x.answers)) return null;
  const def = k === LABOUR ? commission : k.office ? office : null;
  if (!def) return null;
  const given = p.given === true;
  const input = inputFor(def, x, given ? afterLetter(k, x.answers, p.givenOn) : x.answers, given);
  if (typeof input === "string") throw new Error(input);
  // Хаяглах байгууллага нь хариултаас хамаарна
  return def.head!(contextOf(def, input)).to ? { key: "office", def, input } : null;
}

/** Байгууллагаар орсноос хойшхи байдлаа сонгох нь: зөвхөн тэнд хараахан хандаагүй гэж хариулсан бол */
export function stagesOf(x: FlowInput): { value: string; label: string }[] {
  const s = kindOf(x).stage;
  if (!s || !notGone(s, x.answers)) return [];
  return [...(s.must((id) => x.answers[id] ?? "") || !s.straight ? [] : [{ value: s.none, label: s.straight }]), ...s.then];
}

/** Нэхэмжлэл, эсвэл одоо яагаад гаргаж болохгүйг */
export function claimOf(x: FlowInput, p: Progress = NO_PROGRESS): FlowPaper | { why: string } {
  const k = kindOf(x);
  const given = p.given === true;
  let answers = given ? afterLetter(k, x.answers, p.givenOn) : x.answers;
  if (k.stage && stagesOf(x).some((s) => s.value === p.stage)) answers = { ...answers, [k.stage.id]: p.stage };
  const first = notGone(k.stage, answers) ? k.stage!.must((id) => answers[id] ?? "") : null;
  if (first) return { why: first };
  const input = inputFor(claim, x, answers, given);
  return typeof input === "string" ? { why: input } : { key: "claim", def: claim, input };
}
/** Шүүхэд хүрвэл юу шаардаж, аль шүүхэд, хэдэн төгрөгийн хураамжтай болох: төлөхөөс өмнөх хураангуй, тайланд */
export function outlook(x: FlowInput): ClaimFacts | null {
  const k = kindOf(x);
  const answers = afterLetter(k, x.answers, "");
  const input = inputFor(claim, x, notGone(k.stage, answers) ? { ...answers, [k.stage!.id]: k.stage!.then[0]!.value } : answers, true);
  return typeof input === "string" ? null : claimFacts(contextOf(claim, input));
}
/** Шаардах бичигт өгсөн хугацааны сүүлийн өдөр: түүнээс өмнө нэхэмжлэл гаргахад эрт */
export const waitUntil = (x: FlowInput, givenOn: string): string => termEnds(x.answers.within ?? "", givenOn);

/** Хүний явцаар гарч болох бүх бичиг */
export function allPapers(x: FlowInput): FlowPaper[] {
  const stages = ["", ...stagesOf(x).map((s) => s.value)];
  return [letterOf(x), ...[false, true].flatMap((given) => [officeOf(x, { ...NO_PROGRESS, given }), ...stages.map((stage) => claimOf(x, { given, givenOn: "", stage }))])].filter((p): p is FlowPaper => !!p && "input" in p);
}
/** Багцын бүх бичгийн эшлэл. Гомдол нь тусдаа төрөл биш тул тайлбар нь тулгуурласан хэсгүүдийг ч энд нэмнэ */
export const flowRefs = (x: FlowInput): string[] => [...new Set(allPapers(x).flatMap((p) => [...refsIn(p.def, p.input), ...(p.key === "office" ? (p.def.relies ?? []) : [])]))];

export const paperNotes = (p: FlowPaper): { explanation: string[]; cautions: Note[] } => notesOf(p.def, p.input);
/** Хариултын товч жагсаалт: шалгах алхам, тайланд */
export const flowSummary = (x: FlowInput): { id: string; label: string; value: string }[] => visibleIn(flowOf(x.kind)?.questions ?? [], x.answers).map((q) => ({ id: q.id, label: q.short, value: x.answers[q.id] ?? "" }));
