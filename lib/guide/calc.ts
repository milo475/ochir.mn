import { courtFeeMnt } from "@/lib/gomdol/v2/fee";
import { claimSize, WAGES, type ClaimSize } from "@/lib/wage";

/**
 * Нээлттэй тооцоолуурууд (/zaavar). Бүгд хуулийн тогтсон томьёо: AI оролцохгүй, хүний нөхцөлийг дүгнэхгүй, бичсэн тоог л тооцно.
 * Томьёо бүрийн тулгуурласан заалт `CALC_LAWS`-д; эх бичвэр нь өөрчлөгдвөл тэр тооцоолуур хуудаснаас өөрөө далдарна
 * (lib/laws/cited.json → `guide:calc`). Татвар, нийгмийн даатгалын шимтгэл тооцохгүй: хувь хэмжээ нь 2027-01-01-ээс өөрчлөгдсөн.
 */
export const CALCS = ["fee", "penalty", "wage", "severance", "overtime", "deadline"] as const;
export type Calc = (typeof CALCS)[number];

export const CALC_LAWS: Record<Calc, readonly string[]> = {
  fee: ["L515-7.1.1", "L515-7.1.2", "IHSH-75¹.1"],
  penalty: ["IH-232.3", "IH-232.4", "IH-232.6", "IH-232.7", "IH-232.8"],
  wage: ["HT-124.1", "IH-232.4"],
  severance: ["HT-82.1", "HT-82.1.1", "HT-82.1.2", "HT-82.1.3", "HT-82.1.4", "HT-82.5"],
  overtime: ["HT-109.1", "HT-109.2", "HT-109.3", "HT-109.4"],
  deadline: ["IHSH-120.2", "HT-154.2.1", "HT-154.2.2", "IH-72.1", "IH-72.2"],
};
export const CALC_NAMES: Record<Calc, string> = {
  fee: "Шүүхийн хураамж",
  penalty: "Гэрээний алданги",
  wage: "Цалингийн алданги",
  severance: "Ажлаас гарсны тэтгэмж",
  overtime: "Илүү цагийн хөлс",
  deadline: "Гомдол гаргах хугацаа",
};

const money = (n: number): boolean => Number.isSafeInteger(n) && n > 0 && n <= 1_000_000_000_000;
const count = (n: number, max: number): boolean => Number.isInteger(n) && n > 0 && n <= max;

/** Нэхэмжлэлийн үнийн дүнгээс улсын тэмдэгтийн хураамж, бага дүнтэй (тусгайлсан) журамд орох эсэх */
export function feeCalc(valueMnt: number): { feeMnt: number; size: ClaimSize; limits: number[] } | null {
  if (!money(valueMnt)) return null;
  return { feeMnt: courtFeeMnt(valueMnt), size: claimSize(valueMnt), limits: WAGES.map((w) => w * 20) };
}

/** Алдангийн хоногийн дээд хувь (IH-232.6), нийт анзын дээд хэмжээ (IH-232.4) */
export const PENALTY_DAY_MAX = 0.5;
const HALF = 0.5;

/**
 * Гэрээнд бичгээр тохирсон алданги: өдрийн хувь 0,5-аас хэтэрсэн бол 0,5-аар, нийт дүн үүргийн дүнгийн 50 хувиас хэтэрсэн бол 50 хувиар.
 * `ratePercent` — гэрээнд бичсэн хоногийн хувь (жишээ нь 0.3)
 */
export function penaltyCalc(owedMnt: number, ratePercent: number, days: number): { penaltyMnt: number; usedRate: number; rateCut: boolean; capped: boolean; capMnt: number } | null {
  if (!money(owedMnt) || !(ratePercent > 0 && ratePercent <= 100) || !count(days, 36_500)) return null;
  const usedRate = Math.min(ratePercent, PENALTY_DAY_MAX);
  const raw = Math.round((owedMnt * usedRate * days) / 100);
  const capMnt = Math.floor(owedMnt * HALF);
  return { penaltyMnt: Math.min(raw, capMnt), usedRate, rateCut: ratePercent > PENALTY_DAY_MAX, capped: raw > capMnt, capMnt };
}

/** Цалин хоцорсон хоног тутамд олгох ёстой цалингийн 0,3 хувь (HT-124.1). Анзын нийт дүнгийн ерөнхий хязгаараар (IH-232.4) цалингийн талаас хэтрүүлэхгүй */
export const WAGE_DAY_RATE = 0.3;
export function wagePenaltyCalc(wageMnt: number, days: number): { penaltyMnt: number; capped: boolean; capMnt: number } | null {
  if (!money(wageMnt) || !count(days, 36_500)) return null;
  const raw = Math.round((wageMnt * WAGE_DAY_RATE * days) / 100);
  const capMnt = Math.floor(wageMnt * HALF);
  return { penaltyMnt: Math.min(raw, capMnt), capped: raw > capMnt, capMnt };
}

/** Ажилласан хугацаа → тэтгэмжийн доод хэмжээ, сарын үндсэн цалингаар (HT-82.1.1–82.1.4) */
export const TENURES = [
  { id: "under", label: "6 сар хүрээгүй", months: 0 },
  { id: "half", label: "6 сараас 2 жил хүртэл", months: 1 },
  { id: "two", label: "2 жилээс 5 жил хүртэл", months: 2 },
  { id: "five", label: "5 жилээс 10 жил хүртэл", months: 3 },
  { id: "ten", label: "10 жил, түүнээс дээш", months: 4 },
] as const;
export type Tenure = (typeof TENURES)[number]["id"];
export function severanceCalc(basicWageMnt: number, tenure: Tenure): { months: number; minMnt: number } | null {
  const t = TENURES.find((x) => x.id === tenure);
  if (!money(basicWageMnt) || !t) return null;
  return { months: t.months, minMnt: basicWageMnt * t.months };
}

/** Нөхөн амруулаагүй үед дундаж цалин хөлсийг нэмэгдүүлэх доод хэмжээ (HT-109.1–109.4) */
export const EXTRA_WORK = [
  { id: "over", label: "Илүү цагаар", times: 1.5 },
  { id: "rest", label: "Долоо хоногийн амралтын өдөр", times: 1.5 },
  { id: "night", label: "Шөнийн цагаар", times: 1.2 },
  { id: "holiday", label: "Нийтээр амрах баярын өдөр", times: 2 },
] as const;
export type ExtraWork = (typeof EXTRA_WORK)[number]["id"];
export function overtimeCalc(hourlyMnt: number, hours: number, kind: ExtraWork): { times: number; minMnt: number } | null {
  const k = EXTRA_WORK.find((x) => x.id === kind);
  if (!money(hourlyMnt) || !(hours > 0 && hours <= 10_000) || !k) return null;
  return { times: k.times, minMnt: Math.round(hourlyMnt * hours * k.times) };
}

/** Гомдол, нэхэмжлэл гаргах хуулийн хугацаанууд */
export const DEADLINES = [
  { id: "appeal", label: "Шүүхийн шийдвэрт давж заалдах", days: 14, from: "Шийдвэрийг гардаж авсан өдөр", law: "IHSH-120.2" },
  { id: "fired", label: "Ажлаас халсан, өөр ажилд шилжүүлсэн шийдвэрт гомдол гаргах", days: 30, from: "Шийдвэрийг хүлээн авсан өдөр", law: "HT-154.2.1" },
  { id: "labour", label: "Хөдөлмөрийн бусад маргаан (цалин, амралт гэх мэт)", days: 90, from: "Эрхээ зөрчигдсөнийг мэдсэн өдөр", law: "HT-154.2.2" },
] as const;
export type Deadline = (typeof DEADLINES)[number]["id"];

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const shift = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const weekDay = (iso: string): number => new Date(`${iso}T00:00:00Z`).getUTCDay();

/**
 * Хугацааны сүүлийн өдөр: дараагийн өдрөөс нь тоолно (IH-72.1). Сүүлийн өдөр амралтын өдөр таарвал хуулиар дараагийн ажлын өдөр
 * дуусдаг (IH-72.2) ч энд болгоомжтой талыг нь барьж өмнөх ажлын өдрийг `safe` гэж зөвлөнө: баярын өдрийг код мэдэхгүй.
 * `left` — өнөөдрөөс `last` хүртэл үлдсэн хоног (сөрөг бол өнгөрсөн).
 */
export function deadlineCalc(kind: Deadline, from: string, today: string): { days: number; last: string; safe: string; weekend: boolean; left: number } | null {
  const k = DEADLINES.find((x) => x.id === kind);
  if (!k || !ISO.test(from) || !ISO.test(today) || Number.isNaN(Date.parse(from)) || from > today) return null;
  const last = shift(from, k.days);
  const w = weekDay(last);
  const safe = w === 6 ? shift(last, -1) : w === 0 ? shift(last, -2) : last;
  const left = Math.round((Date.parse(last) - Date.parse(today)) / 86_400_000);
  return { days: k.days, last, safe, weekend: safe !== last, left };
}
