import type { Answers, DraftType } from "@/lib/bichuuleh/types";

/** Маягтын байдал — зөвхөн хөтөчид. `kept` нь төрлөө сольсон хүний өмнөх төрөлд бичсэн хариултууд */
export interface WizardState {
  type: DraftType | null;
  answers: Answers;
  /** «Өөр гэрээ, бичиг»-ийн нэр */
  name?: string;
  situation: string;
  kept?: Partial<Record<DraftType, { answers: Answers; name?: string; situation: string }>>;
}

const written = (s: Pick<WizardState, "answers" | "situation">) => Object.keys(s.answers).length > 0 || s.situation.trim() !== "";

/** Төрөл солих. Асуултууд нь өөр тул шинэ төрөл хоосноос эхэлнэ; буцаж солиход өмнөх хариулт нь хэвээр */
export function withDraftType(s: WizardState, type: DraftType): WizardState {
  if (s.type === type) return s;
  const kept = { ...s.kept, ...(s.type && written(s) ? { [s.type]: { answers: s.answers, ...(s.name ? { name: s.name } : {}), situation: s.situation } } : {}) };
  const back = kept[type];
  delete kept[type];
  return { type, answers: back?.answers ?? {}, ...(back?.name ? { name: back.name } : {}), situation: back?.situation ?? "", ...(Object.keys(kept).length ? { kept } : {}) };
}

/** Маягт нээгдэхэд хаанаас эхлэх: хөтөчид үлдсэн ноорог (`draft`), нүүрнээс сонгосон төрөл (`preset`). null — эхнээс нь */
export function startDraft(o: { draft: { step: number; state: WizardState } | null; preset: DraftType | null; base: WizardState; /** Бичгийн төрөл, нэр нь аль хэдийн мэдэгдэж байгаа */ paper?: { doc: string; name: string } | null }): { state: WizardState; step: number; restored: boolean } | null {
  const { preset, base } = o;
  const { draft, paper } = o;
  if (preset === "free" && paper) {
    const x = withDraftType(draft?.state ?? base, "free");
    // Төрөл нь тодорхой тул «ямар бичиг» гэж дахин асуухгүй, шууд ярих алхам
    return { state: { ...x, answers: { doc: paper.doc }, name: paper.name || undefined }, step: 2, restored: written({ answers: {}, situation: x.situation }) };
  }
  // «Өөр гэрээ, бичиг»: аль бичиг болохыг эхний алхмын жагсаалтаас сонгоно, эсвэл өөрөө нэрлэнэ
  const first = preset === "free" ? 0 : 1;
  if (!draft) return preset ? { state: withDraftType(base, preset), step: first, restored: false } : null;
  if (!preset || draft.state.type === preset) return { state: draft.state, step: preset ? Math.max(first, draft.step) : draft.step, restored: written(draft.state) };
  const state = withDraftType(draft.state, preset);
  return { state, step: written(state) ? 1 : first, restored: written(state) };
}
