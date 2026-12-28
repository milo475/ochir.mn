import type { Answers, DraftType } from "@/lib/bichuuleh/types";

/** Маягтын байдал — зөвхөн хөтөчид. `kept` нь төрлөө сольсон хүний өмнөх төрөлд бичсэн хариултууд */
export interface WizardState {
  type: DraftType | null;
  answers: Answers;
  situation: string;
  kept?: Partial<Record<DraftType, { answers: Answers; situation: string }>>;
}

const written = (s: Pick<WizardState, "answers" | "situation">) => Object.keys(s.answers).length > 0 || s.situation.trim() !== "";

/** Төрөл солих. Асуултууд нь өөр тул шинэ төрөл хоосноос эхэлнэ; буцаж солиход өмнөх хариулт нь хэвээр */
export function withDraftType(s: WizardState, type: DraftType): WizardState {
  if (s.type === type) return s;
  const kept = { ...s.kept, ...(s.type && written(s) ? { [s.type]: { answers: s.answers, situation: s.situation } } : {}) };
  const back = kept[type];
  delete kept[type];
  return { type, answers: back?.answers ?? {}, situation: back?.situation ?? "", ...(Object.keys(kept).length ? { kept } : {}) };
}

/** Маягт нээгдэхэд хаанаас эхлэх: хөтөчид үлдсэн ноорог (`draft`), нүүрнээс сонгосон төрөл (`preset`). null — эхнээс нь */
export function startDraft(o: { draft: { step: number; state: WizardState } | null; preset: DraftType | null; base: WizardState }): { state: WizardState; step: number; restored: boolean } | null {
  const { preset, base } = o;
  const { draft } = o;
  if (!draft) return preset ? { state: withDraftType(base, preset), step: 1, restored: false } : null;
  if (!preset || draft.state.type === preset) return { state: draft.state, step: preset ? Math.max(1, draft.step) : draft.step, restored: written(draft.state) };
  const state = withDraftType(draft.state, preset);
  return { state, step: 1, restored: written(state) };
}
