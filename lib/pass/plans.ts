/** Багц: AI чатын асуулт + бичиг. Нэг удаа төлнө, автоматаар сунгагдахгүй. Үнэ, тоо — эзний шийдвэр 2026-12-28. Хөтчид ч ачаалагдана */
export const PLAN_IDS = ["week", "month", "year"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface Plan {
  id: PlanId;
  label: string;
  priceMnt: number;
  days: number;
  /** Багцын бүх хугацаанд хэдэн хуулийн асуулт */
  quota: number;
  /** Хэдэн бичиг: гэрээ шалгуулах, гэрээ бичүүлэх, гомдол бичүүлэх — тус бүр нэг */
  docs: number;
}

/** Өөрчилбөл зөвхөн шинэ захиалгад: авсан хүнийх нөхцөл мөрөндөө хадгалагдсан */
export const PLANS: Record<PlanId, Plan> = {
  week: { id: "week", label: "7 хоног", priceMnt: 49_000, days: 7, quota: 50, docs: 3 },
  month: { id: "month", label: "1 сар", priceMnt: 99_000, days: 30, quota: 100, docs: 6 },
  year: { id: "year", label: "1 жил", priceMnt: 300_000, days: 365, quota: 300, docs: 20 },
};
/** Огт ашиглаагүй бол төлснөөс хойш ийм хоногт бүтэн буцаана */
export const REFUND_DAYS = 7;
/** Манай талаас бичиг гараагүй бол багцад буцааж нэмнэ. Багц нь дуусаж байвал дор хаяж ийм хоног ашиглах боломж үлдээнэ */
export const DOC_BACK_DAYS = 7;

export const isPlan = (v: unknown): v is PlanId => PLAN_IDS.some((p) => p === v);
/** «50 хуулийн асуулт, 3 бичиг» */
export const quotaText = (p: Pick<Plan, "quota" | "docs">): string => `${p.quota} хуулийн асуулт, ${p.docs} бичиг`;
/** «Нэг бичиг гэдэг нь …». `drafting` — «Гэрээ бичүүлэх» нээлттэй эсэх; хаалттай үед багцад амлахгүй */
export const docsAre = (drafting: boolean): string => `гэрээ шалгуулах${drafting ? ", гэрээ бичүүлэх" : ""} эсвэл гомдол бичүүлэх`;
