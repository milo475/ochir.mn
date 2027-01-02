import { LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import { KIND_GROUPS } from "@/lib/bichuuleh/papers/kinds/kind";
import type { Answers, DraftQuestion } from "@/lib/bichuuleh/types";
import type { ComplaintType } from "@/lib/gomdol/types";
import { ELSE, kindIn, likely, problemOf, problemsIn } from "@/lib/gomdol/v3/problems";

/** Маягтын байдал, зөвхөн хөтөчид */
export interface FlowState {
  /** Маргааны төрөл; хараахан тодорхойгүй бол null */
  kind: string | null;
  /** Төрлийг нь дараагийн алхамд тодруулна: аль товчноос эхэлсэн, эсвэл өөрийн үгээр (OWN) */
  ask?: ComplaintType | typeof OWN;
  /** Жагсаалтаас сонгосон, эсвэл өөрөө бичсэн нэр */
  name?: string;
  answers: Answers;
  /** Сонгосон асуудлын нэрнээс нь тодорхой хариултууд: дахин асуухгүй, хураангуйгаас засаж болно */
  known?: string[];
  situation: string;
  /** Төрлөө сольсон хүний өмнөх төрөлд бичсэн хариултууд */
  kept?: Record<string, Answers>;
}
export const OWN = "own";
export const EMPTY_FLOW: FlowState = { kind: null, answers: {}, situation: "" };

/** Нүүр, чатын холбоосоор (?type=, ?name=), эсвэл эхний алхамд сонгосон зүйл */
export interface Pick {
  card?: ComplaintType;
  name?: string;
}

/** Одоогийн төрлийн хариултыг хойш тавина */
const parked = (s: FlowState): Record<string, Answers> => ({ ...s.kept, ...(s.kind && Object.keys(s.answers).length ? { [s.kind]: s.answers } : {}) });
const some = <T extends object>(kept: T): { kept?: T } => (Object.keys(kept).length ? { kept } : {});

/** Төрлөө тогтооно. Юу болсон тухай бичсэн нь хэвээр; нэрнээсээ тодорхой хариулт өмнөхийг дарна */
export function withKind(s: FlowState, kind: string, name: string | undefined, answers: Answers = {}): FlowState {
  const { [kind]: before, ...kept } = parked(s);
  return { kind, ...(s.ask ? { ask: s.ask } : {}), ...(name ? { name } : {}), answers: { ...before, ...answers }, ...(Object.keys(answers).length ? { known: Object.keys(answers) } : {}), situation: s.situation, ...some(kept) };
}
/** Төрлийг нь дараагийн алхамд асуухаар үлдээнэ */
const undecided = (s: FlowState, ask: NonNullable<FlowState["ask"]>, name?: string): FlowState => ({ kind: null, ask, ...(name ? { name } : {}), answers: {}, situation: s.situation, ...some(parked(s)) });

/** Эхний алхмын сонголт */
export function withPick(s: FlowState, p: Pick): FlowState {
  const direct = (kind: string, name?: string, answers?: Answers) => {
    const { ask, ...rest } = s;
    void ask;
    return withKind(rest, kind, name, answers);
  };
  if (p.name) {
    const listed = problemOf(p.name);
    return listed ? direct(listed.kind, listed.label, listed.answers) : undecided(s, OWN, p.name);
  }
  const only = p.card && kindIn(p.card);
  return only ? direct(only) : undecided(s, p.card ?? OWN);
}

const written = (s: FlowState) => Object.keys(s.answers).length > (s.known?.length ?? 0) || s.situation.trim() !== "";

/** Маягт нээгдэхэд хаанаас эхлэх: хөтөчид үлдсэн ноорог, холбоосоор ирсэн сонголт. null — эхнээс нь */
export function startFlow(o: { draft: { step: number; state: FlowState } | null; pick: Pick | null; base: FlowState }): { state: FlowState; step: number; restored: boolean } | null {
  const { draft, pick, base } = o;
  if (!pick) return draft && { ...draft, restored: written(draft.state) };
  const state = withPick(draft?.state ?? base, pick);
  // Ижил холбоосоор дахин орсон: зогссон газраас нь үргэлжилнэ
  if (draft?.state.kind && draft.state.ask === state.ask && (state.ask ? !state.name || draft.state.name === state.name : draft.state.kind === state.kind && draft.state.name === state.name))
    return { ...draft, step: Math.max(1, draft.step), restored: written(draft.state) };
  return { state, step: 1, restored: written(state) };
}

/** «Яг юу болсон бэ?»: төрлийг нь хүн өөрөө тодруулах алхам. Товчноос эхэлсэн бол тухайн сэдвийн асуудлууд, өөрийн үгээр бичсэн бол ойролцоо нь эхэнд */
export interface KindStep {
  question: DraftQuestion;
  value: string;
  kindOf(option: string): string;
  pick(option: string): FlowState;
}
const [NOT_LISTED, ANOTHER] = ["Аль нь ч биш", "Өөр зүйл болсон"];
const ask = (q: Partial<DraftQuestion> & { label: string }): DraftQuestion => ({ id: "kind", kind: "choice", short: "Төрөл", blankAllowed: false, ...q });

export function kindStep(s: FlowState): KindStep {
  if (s.ask && s.ask !== OWN) {
    const kindOf = (o: string) => problemOf(o)?.kind ?? ELSE;
    return {
      question: ask({ label: "Яг юу болсон бэ?", options: [...problemsIn(s.ask), ANOTHER] }),
      value: s.name ?? (s.kind === ELSE ? ANOTHER : ""),
      kindOf,
      pick: (o) => withKind(s, kindOf(o), problemOf(o)?.label, problemOf(o)?.answers),
    };
  }
  const near = likely(s.name ?? "").flatMap((key) => LETTER_KINDS.find((k) => k.key === key) ?? []);
  const rest = LETTER_KINDS.filter((k) => k.key !== ELSE && !near.includes(k));
  const groups = [
    { title: "Таны бичсэнд ойр", options: near.map((k) => k.option) },
    ...KIND_GROUPS.map((title) => ({ title, options: rest.filter((k) => k.group === title).map((k) => k.option) })),
    { title: "Тохирох нь алга", options: [NOT_LISTED] },
  ].filter((g) => g.options.length);
  const kindOf = (o: string) => LETTER_KINDS.find((k) => k.option === o)?.key ?? ELSE;
  return {
    question: ask({ label: "Аль нь тохирох вэ?", help: "Үүнээс хамаараад дараагийн асуултууд, бичигт орох хууль өөр болно.", options: groups.flatMap((g) => g.options), groups }),
    value: s.kind === ELSE ? NOT_LISTED : (LETTER_KINDS.find((k) => k.key === s.kind)?.option ?? ""),
    kindOf,
    pick: (o) => withKind(s, kindOf(o), s.name),
  };
}
