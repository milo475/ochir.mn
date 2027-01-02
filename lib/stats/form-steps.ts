import { LABELS } from "@/lib/bichuuleh/catalog";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { DRAFT_TYPES } from "@/lib/bichuuleh/types";
import { CONTRACT_TYPE_LABEL, CONTRACT_TYPES } from "@/lib/geree/types";
import { COMPLAINT_TYPES, COMPLAINT_TYPE_LABEL } from "@/lib/gomdol/types";
import { FLOW_KEYS, flowOf } from "@/lib/gomdol/v3/flow";
import type { StatService } from "@/lib/stats/stats";

/** Маягтуудын алхам, төрлийн нэр — хөтчөөс ирснийг шалгах, самбарт харуулахад (сервер талд) */
export interface FormStep {
  id: string;
  label: string;
}

/** Нэг id-тай асуулт хэд хэдэн төрөлд байвал эхнийхээр нь нэрлэнэ */
const unique = (steps: FormStep[]): FormStep[] => [...new Map([...steps].reverse().map((s) => [s.id, s])).values()].reverse();
const questions = (list: { id: string; label: string }[]): FormStep[] => unique(list.map((q) => ({ id: `q.${q.id}`, label: q.label })));

const REVIEW_STEP: FormStep = { id: "review", label: "Шалгаад илгээх" };
/** Гэрээтэй, гэрээгүй маргаан хоёр нэг маягттай; гэрээтэйд нь төгсгөлд гэрээгээ оруулна */
const DISPUTE: FormStep[] = [
  { id: "type", label: "Ямар асуудал гарсан бэ?" },
  { id: "kind", label: "Яг юу болсон бэ?" },
  ...questions(FLOW_KEYS.flatMap((k) => flowOf(k)!.questions)),
  { id: "situation", label: "Юу болсныг өөрийн үгээр бичих" },
];

/** Маягт дээрх дарааллаар */
export const FORM_STEPS: Record<StatService, FormStep[]> = {
  geree: [
    { id: "type", label: "Ямар гэрээ вэ?" },
    { id: "pages", label: "Гэрээний хуудсаа оруулах" },
    { id: "consent", label: "Зөвшөөрөл өгөх" },
    { id: "pay", label: "«Төлөх» товч дарах" },
  ],
  margaan: [...DISPUTE, { id: "contract", label: "Гэрээгээ оруулах" }, REVIEW_STEP],
  gomdol: [...DISPUTE, REVIEW_STEP],
  bichuuleh: [
    { id: "type", label: "Ямар гэрээ, бичиг хэрэгтэй вэ?" },
    { id: "name", label: "Бичгээ нэрлэх" },
    ...questions(CONTRACTS.flatMap((c) => c.questions)),
    { id: "situation", label: "Өөр юу тохирсон бэ? / Юу болсон, юу хэрэгтэй" },
    { id: "review", label: "Шалгаад илгээх" },
  ],
};

const DRAFT_LABEL = Object.fromEntries(DRAFT_TYPES.map((t) => [t, LABELS[t].label]));
const pick = <T extends string>(types: readonly T[], label: Record<string, string>) => new Map<string, string>(types.map((t) => [t, label[t] ?? t]));

/** Үйлчилгээ бүрийн сонгож болох төрөл → нэр */
export const PICKS: Record<StatService, ReadonlyMap<string, string>> = {
  geree: pick(CONTRACT_TYPES, CONTRACT_TYPE_LABEL),
  margaan: pick(COMPLAINT_TYPES, COMPLAINT_TYPE_LABEL),
  gomdol: pick(COMPLAINT_TYPES, COMPLAINT_TYPE_LABEL),
  bichuuleh: pick(DRAFT_TYPES, DRAFT_LABEL),
};
