/** AI чатын эрх: нэг удаа төлнө, автоматаар сунгагдахгүй. Үнэ, тоо — эзний шийдвэр 2026-12-28. Хөтчид ч ачаалагдана */
export const PLAN_IDS = ["week", "month", "year"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface Plan {
  id: PlanId;
  label: string;
  priceMnt: number;
  days: number;
  /** Нэг үед хэдэн хуулийн асуулт */
  quota: number;
  /** Хэдэн үетэй: үе бүрийн эхэнд тоо шинэчлэгдэнэ */
  periods: number;
}

export const PLANS: Record<PlanId, Plan> = {
  week: { id: "week", label: "7 хоног", priceMnt: 49_000, days: 7, quota: 50, periods: 1 },
  month: { id: "month", label: "1 сар", priceMnt: 99_000, days: 30, quota: 100, periods: 1 },
  year: { id: "year", label: "1 жил", priceMnt: 300_000, days: 365, quota: 100, periods: 12 },
};
/** Жилийн эрхийн нэг үе */
export const PERIOD_DAYS = 30;
/** Огт ашиглаагүй бол төлснөөс хойш ийм хоногт бүтэн буцаана */
export const REFUND_DAYS = 7;
/** Сарын эрхийг 12 удаа авснаас хэдээр бага вэ. Хэзээ ч зарж байгаагүй «хуучин үнэ»-ээс хямдарсан гэж бичихгүй */
export const YEAR_SAVES = PLANS.month.priceMnt * 12 - PLANS.year.priceMnt;

export const isPlan = (v: unknown): v is PlanId => PLAN_IDS.some((p) => p === v);
/** «50 хуулийн асуулт», «30 хоног бүр 100 хуулийн асуулт» */
export const quotaText = (p: Plan): string => `${p.periods > 1 ? `${PERIOD_DAYS} хоног бүр ` : ""}${p.quota} хуулийн асуулт`;
