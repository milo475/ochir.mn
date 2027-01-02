import { AFTER_COMMISSION, AFTER_OFFICE, afterDemand, courtSteps, lawsOfSteps, type GuideStep } from "@/lib/guide/steps";
import { LABOUR } from "@/lib/bichuuleh/papers/kinds/labour";
import { officeOf, outlook, type FlowInput, type PaperKey } from "@/lib/gomdol/v3/flow";

/** Бичиг бүрийг өгсний дараах алхмууд */
export function guideOf(x: FlowInput, key: PaperKey): GuideStep[] {
  if (key === "letter")
    return afterDemand(officeOf(x) ? "«Гомдол» хэсгийг нээгээрэй. Маргааныг шүүхээс гадуур шийддэг, хянадаг байгууллагад өгөх бичиг тань тэнд бэлэн байгаа." : "«Нэхэмжлэл» хэсгийг нээгээрэй. Шүүхэд өгөх бичиг тань тэнд бэлэн байгаа.");
  if (key === "office") return x.kind === LABOUR.key ? AFTER_COMMISSION : AFTER_OFFICE;
  return courtSteps({ quick: !!outlook(x)?.court?.quick });
}
export const guideRefs = (x: FlowInput): string[] => lawsOfSteps([...(officeOf(x) ? guideOf(x, "office") : []), ...guideOf(x, "claim")]);
