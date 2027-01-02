import { CONTRACT_GROUPS, PAPER_GROUPS } from "@/lib/bichuuleh/catalog";
import type { DraftType } from "@/lib/bichuuleh/types";
import { CONTRACT_TYPES, CONTRACT_TYPE_LABEL, type ContractType } from "@/lib/geree/types";
import { COMPLAINT_TYPES, COMPLAINT_TYPE_LABEL, type ComplaintType } from "@/lib/gomdol/types";

/**
 * Нүүрний дүрстэй товчнууд (2026-12-24): хаалга бүрт хамгийн түгээмэл нь (зургаа хүртэл). Дарахад маягт тухайн төрлөөр
 * нээгдэнэ (`?type=`). Товчгүй үлдсэнийг `restOf` нэрлэнэ (бичүүлэх 80 орчим төрлийг сэдвээр нь) — жагсаалтаас өөрөө гардаг.
 */
export type ChoiceDoor = "/geree" | "/geree-bichuuleh" | "/margaan" | "/gomdol";
export type ChoiceType = ContractType | ComplaintType | DraftType;
export interface Choice {
  type: ChoiceType;
  label: string;
}

export const DOOR_CHOICES: Record<ChoiceDoor, readonly Choice[]> = {
  "/geree": [
    { type: "rental", label: "Байр түрээс" },
    { type: "loan", label: "Зээл" },
    { type: "apartment", label: "Захиалгат байр" },
    { type: "employment", label: "Ажлын гэрээ" },
    { type: "vehicle", label: "Машин" },
    { type: "work", label: "Засвар" },
  ],
  "/geree-bichuuleh": [
    { type: "loan", label: "Мөнгөний зээл" },
    { type: "rental", label: "Байр түрээс" },
    { type: "vehicle", label: "Машин зарах, авах" },
    { type: "work", label: "Ажил, засвар" },
    { type: "employment", label: "Ажилд авах" },
    { type: "claim", label: "Нэхэмжлэл" },
  ],
  "/margaan": [
    { type: "purchase", label: "Байр, машин авсан" },
    { type: "rental", label: "Түрээс, барьцаа" },
    { type: "employment", label: "Цалин, ажил" },
    { type: "work", label: "Дутуу засвар" },
    { type: "loan", label: "Зээл" },
    { type: "insurance", label: "Даатгал" },
  ],
  "/gomdol": [
    { type: "shop", label: "Гэмтэлтэй бараа" },
    { type: "service", label: "Муу үйлчилгээ" },
    { type: "employment", label: "Ажлын хөлс" },
    { type: "work", label: "Дутуу засвар" },
    { type: "rental", label: "Түрээс, барьцаа" },
    { type: "telecom", label: "Утас, интернэт" },
  ],
};

const ALL: Record<Exclude<ChoiceDoor, "/geree-bichuuleh">, readonly ChoiceType[]> = { "/geree": CONTRACT_TYPES, "/margaan": COMPLAINT_TYPES, "/gomdol": COMPLAINT_TYPES };
const lower = (s: string) => s.charAt(0).toLocaleLowerCase("mn") + s.slice(1);

/** Товчгүй үлдсэн төрлүүдийн нэр («Бусад»-аас бусад); гэрээ бичүүлэхэд сэдвүүд нь */
export function restOf(door: ChoiceDoor): string[] {
  if (door === "/geree-bichuuleh") return [...CONTRACT_GROUPS, ...PAPER_GROUPS].map((g) => lower(g.title));
  const shown = new Set(DOOR_CHOICES[door].map((c) => c.type));
  const label = (t: ChoiceType) => (door === "/geree" ? CONTRACT_TYPE_LABEL[t as ContractType] : COMPLAINT_TYPE_LABEL[t as ComplaintType]);
  return ALL[door].filter((t) => t !== "other" && !shown.has(t)).map((t) => lower(label(t)));
}
