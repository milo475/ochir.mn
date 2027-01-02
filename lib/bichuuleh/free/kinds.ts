import type { FreeForm } from "@/lib/bichuuleh/types";

/** Хуучин «Өөр гэрээ, бичиг» үйлчилгээний төрлүүд: 2026 онд AI-аар бичүүлсэн бичгүүдийг нээхэд л хэрэглэнэ */
export interface FreeKind {
  label: string;
  /** `contract` — талууд хамт гарын үсэг зурна; `letter` — хаягласан бичиг; `deed` — нэг хүний баримт (итгэмжлэл) */
  form: FreeForm;
  title: string;
}

export const FREE_KINDS: readonly FreeKind[] = [
  { label: "Гэрээ", form: "contract", title: "ГЭРЭЭ" },
  { label: "Шүүхэд өгөх нэхэмжлэл", form: "letter", title: "НЭХЭМЖЛЭЛ" },
  { label: "Гомдол", form: "letter", title: "ГОМДОЛ" },
  { label: "Өргөдөл, хүсэлт", form: "letter", title: "ӨРГӨДӨЛ" },
  { label: "Шаардах бичиг", form: "letter", title: "ШААРДЛАГА" },
  { label: "Хариу тайлбар", form: "letter", title: "ХАРИУ ТАЙЛБАР" },
  { label: "Шүүхийн шийдвэрт гаргах гомдол", form: "letter", title: "ДАВЖ ЗААЛДАХ ГОМДОЛ" },
  { label: "Итгэмжлэл", form: "deed", title: "ИТГЭМЖЛЭЛ" },
  { label: "Гэрээслэл", form: "deed", title: "ГЭРЭЭСЛЭЛ" },
  { label: "Бусад бичиг", form: "letter", title: "БИЧИГ" },
];

export const freeKind = (label: string | undefined): FreeKind => FREE_KINDS.find((k) => k.label === label) ?? FREE_KINDS[FREE_KINDS.length - 1]!;
