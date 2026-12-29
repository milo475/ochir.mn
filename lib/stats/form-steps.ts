import { ALL_TYPES } from "@/lib/bichuuleh/registry";
import { DRAFT_TYPES } from "@/lib/bichuuleh/types";
import { CONTRACT_TYPE_LABEL, CONTRACT_TYPES } from "@/lib/geree/types";
import { COMPLAINT_TYPE_LABEL, DOOR_TYPES, type Door } from "@/lib/gomdol/types";
import { allQuestions } from "@/lib/gomdol/v2/questions";
import type { StatService } from "@/lib/stats/stats";

/** Маягтуудын алхам, төрлийн нэр — хөтчөөс ирснийг шалгах, самбарт харуулахад (сервер талд) */
export interface FormStep {
  id: string;
  label: string;
}

/** Нэг id-тай асуулт хэд хэдэн төрөлд байвал эхнийхээр нь нэрлэнэ */
const unique = (steps: FormStep[]): FormStep[] => [...new Map([...steps].reverse().map((s) => [s.id, s])).values()].reverse();
const questions = (list: { id: string; label: string }[]): FormStep[] => unique(list.map((q) => ({ id: `q.${q.id}`, label: q.label })));

const complaint = (door: Door): FormStep[] => [
  { id: "type", label: "Ямар асуудал гарсан бэ?" },
  ...(door === "signed" ? [{ id: "contract", label: "Гэрээгээ оруулах" }] : []),
  { id: "party", label: "Хэнтэй маргаантай байна вэ?" },
  ...questions(DOOR_TYPES[door].flatMap((t) => allQuestions(t, door))),
  { id: "evidence", label: "Ямар нотлох баримт байна вэ?" },
  { id: "demands", label: "Юу хүсч байна вэ?" },
  { id: "extra", label: "Нэмж хэлэх зүйл" },
  { id: "me", label: "Таны мэдээлэл" },
  { id: "review", label: "Шалгаад илгээх" },
];

/** Маягт дээрх дарааллаар */
export const FORM_STEPS: Record<StatService, FormStep[]> = {
  geree: [
    { id: "type", label: "Ямар гэрээ вэ?" },
    { id: "pages", label: "Гэрээний хуудсаа оруулах" },
    { id: "consent", label: "Зөвшөөрөл өгөх" },
    { id: "pay", label: "«Төлөх» товч дарах" },
  ],
  margaan: complaint("signed"),
  gomdol: complaint("none"),
  bichuuleh: [
    { id: "type", label: "Ямар гэрээ, бичиг хэрэгтэй вэ?" },
    ...questions(ALL_TYPES.flatMap((c) => c.questions)),
    { id: "situation", label: "Өөр юу тохирсон бэ? / Юу болсон, юу хэрэгтэй" },
    { id: "review", label: "Шалгаад илгээх" },
  ],
};

const DRAFT_LABEL = Object.fromEntries(ALL_TYPES.map((c) => [c.type, c.label]));
const pick = <T extends string>(types: readonly T[], label: Record<string, string>) => new Map<string, string>(types.map((t) => [t, label[t] ?? t]));

/** Үйлчилгээ бүрийн сонгож болох төрөл → нэр */
export const PICKS: Record<StatService, ReadonlyMap<string, string>> = {
  geree: pick(CONTRACT_TYPES, CONTRACT_TYPE_LABEL),
  margaan: pick(DOOR_TYPES.signed, COMPLAINT_TYPE_LABEL),
  gomdol: pick(DOOR_TYPES.none, COMPLAINT_TYPE_LABEL),
  bichuuleh: pick(DRAFT_TYPES, DRAFT_LABEL),
};
