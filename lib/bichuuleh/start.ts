import { fromFree } from "@/lib/bichuuleh/legacy";
import type { Answers, DraftType } from "@/lib/bichuuleh/types";

/** Маягтын байдал — зөвхөн хөтөчид. `kept` нь төрлөө сольсон хүний өмнөх төрөлд бичсэн хариултууд */
export interface WizardState {
  type: DraftType | null;
  answers: Answers;
  /** Хүний өөрөө бичсэн, эсвэл жагсаалтаас сонгосон нэр */
  name?: string;
  situation: string;
  kept?: Partial<Record<DraftType, { answers: Answers; name?: string; situation: string }>>;
}
/** Жагсаалт, холбоосоос сонгосон бичиг: төрөл, нэр, урьдчилан бөглөгдөх хариулт */
export interface Preset {
  type: DraftType;
  name?: string;
  answers?: Answers;
}

const written = (s: Pick<WizardState, "answers" | "situation">) => Object.keys(s.answers).length > 0 || s.situation.trim() !== "";

/** Төрөл солих. Асуултууд нь өөр тул шинэ төрөл хоосноос эхэлнэ; буцаж солиход өмнөх хариулт нь хэвээр */
export function withDraftType(s: WizardState, to: Preset): WizardState {
  const named = (x: { name?: string }) => (to.name ?? x.name ? { name: to.name ?? x.name } : {});
  // Ижил төрлийн өөр нэр («Мал худалдах гэрээ») сонгоход бичсэн хариулт нь үлдэж, зөвхөн тэр нэрэнд нь заасан хариулт солигдоно
  if (s.type === to.type) return { ...s, answers: { ...s.answers, ...to.answers }, ...named(s) };
  const kept = { ...s.kept, ...(s.type && written(s) ? { [s.type]: { answers: s.answers, ...(s.name ? { name: s.name } : {}), situation: s.situation } } : {}) };
  const back = kept[to.type];
  delete kept[to.type];
  return { type: to.type, answers: { ...back?.answers, ...to.answers }, ...named(back ?? {}), situation: back?.situation ?? "", ...(Object.keys(kept).length ? { kept } : {}) };
}

/** Хөтөчид үлдсэн хуучин «Өөр гэрээ, бичиг» ноорог → бэлэн загвартай төрөл, бичсэн үг нь хэвээр */
function modern(s: WizardState): WizardState {
  const { free, ...kept } = s.kept ?? {};
  void free;
  const rest = { ...s, ...(Object.keys(kept).length ? { kept } : {}) };
  if (!Object.keys(kept).length) delete rest.kept;
  if (s.type !== "free") return rest;
  const x = fromFree({ v: 1, type: "free", answers: s.answers, ...(s.name ? { name: s.name } : {}), situation: s.situation });
  return { ...rest, type: x.type, answers: {}, situation: x.situation };
}

/** Маягт нээгдэхэд хаанаас эхлэх: хөтөчид үлдсэн ноорог (`draft`), нүүр, холбоосоос ирсэн бичиг (`preset`). null — эхнээс нь */
export function startDraft(o: { draft: { step: number; state: WizardState } | null; preset: Preset | null; base: WizardState }): { state: WizardState; step: number; restored: boolean } | null {
  const { preset, base } = o;
  const draft = o.draft && { step: o.draft.state.type === "free" ? 1 : o.draft.step, state: modern(o.draft.state) };
  if (!draft) return preset ? { state: withDraftType(base, preset), step: 1, restored: false } : null;
  if (!preset || draft.state.type === preset.type) return { state: preset ? withDraftType(draft.state, preset) : draft.state, step: preset ? Math.max(1, draft.step) : draft.step, restored: written(draft.state) };
  const back = !!draft.state.kept?.[preset.type];
  return { state: withDraftType(draft.state, preset), step: 1, restored: back };
}
