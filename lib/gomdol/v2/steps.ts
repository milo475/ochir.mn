import { DOOR_TYPES, type ComplaintType, type Door } from "@/lib/gomdol/types";
import { allQuestions, visibleQuestions, type Question } from "@/lib/gomdol/v2/questions";

/** Гомдол v2 — маягтын алхмууд ба явцын тоо (components/gomdol/v2/Wizard.tsx) */
export type Step =
  | { key: "type" }
  | { key: "contract" }
  | { key: "party" }
  | { key: "q"; q: Question }
  | { key: "evidence" }
  | { key: "demands" }
  | { key: "extra" }
  | { key: "me" }
  | { key: "review" };

export interface StepsInput {
  type: ComplaintType | null;
  answers: Record<string, string>;
  door: Door;
  mode: "create" | "revise";
}

export const needsContract = (o: Pick<StepsInput, "door" | "mode">) => o.door === "signed" && o.mode === "create";

function build(o: StepsInput, questions: Question[]): Step[] {
  return [
    ...(o.mode === "revise" ? [] : [{ key: "type" } as const]),
    // Нүүрний «Гэрээгээ оруулаад эхлэх» — төрлөө сонгоод шууд гэрээгээ оруулна
    ...(needsContract(o) ? [{ key: "contract" } as const] : []),
    { key: "party" },
    ...questions.map((q) => ({ key: "q" as const, q })),
    { key: "evidence" },
    { key: "demands" },
    { key: "extra" },
    { key: "me" },
    { key: "review" },
  ];
}

export function wizardSteps(o: StepsInput): Step[] {
  return o.type ? build(o, visibleQuestions(o.type, o.answers, o.door)) : [{ key: "type" }];
}

/**
 * «N / нийт»: нийт нь нөхцөлт асуултуудыг оруулсан тогтмол тоо — хариулах явцад өсөхгүй. Хамаагүй асуулт
 * алгасагдахад N урагш үсэрнэ, хэзээ ч ухрахгүй.
 */
export function wizardProgress(step: Step, o: StepsInput): { at: number; total: number } {
  if (!o.type) return { at: 1, total: 1 };
  const full = build(o, allQuestions(o.type, o.door));
  const n = full.findIndex((x) => (x.key === "q" && step.key === "q" ? x.q.id === step.q.id : x.key === step.key));
  return { at: n + 1, total: full.length };
}

/** Асуудлын төрлийн жагсаалт: «Орон сууц, машин, газар» (гэрээтэй хаалганд хамгийн түгээмэл) эхэнд, «Бусад» сүүлд */
export function typeChoices(door: Door): ComplaintType[] {
  const rank = (t: ComplaintType) => (t === "purchase" ? 0 : t === "other" ? 2 : 1);
  return [...DOOR_TYPES[door]].sort((a, b) => rank(a) - rank(b));
}
