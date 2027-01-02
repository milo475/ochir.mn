import { ADMIN_APPEAL_COURT, AIMAGS, DISTRICTS, FAMILY_APPEAL_COURT, SOUM_COURTS, adminCourt, civilAppealCourt, civilCourt, familyCourt, simpleCourt } from "@/lib/courts";

/**
 * Шүүхээс ирсэн бичигт хариулах бичгүүдэд (хариу тайлбар, гомдол) нийтлэг: шүүхийн нэр, хуулийн хугацааны сүүлийн өдөр.
 *
 * Шүүхийг дүүрэг, аймгаар нь тааж болохгүй, бичиг дээрх нэрээр нь сонгуулна: 2026-11-01-ээс өмнө үүссэн гэр бүлийн хэрэг хуучин шүүхдээ үлдсэн
 * (L17438220176752-2), бага дүнтэй мөнгөн нэхэмжлэлийг нийслэлд тусдаа шүүх шийддэг (IHSH-13.6).
 */
export const SIMPLE_COURT = simpleCourt("Баянзүрх дүүрэг")!;
export const FAMILY_COURT = familyCourt("Баянзүрх дүүрэг");
/** Эдгээр шүүхэд бага дүнтэй нэхэмжлэл очдоггүй: SIMPLE_COURT шийднэ (IHSH-13.6) */
export const CITY_COURTS: readonly string[] = [civilCourt("Баянгол дүүрэг"), civilCourt("Баянзүрх дүүрэг")];
const outer = [...new Set(DISTRICTS.map((d) => civilCourt(`${d} дүүрэг`)))].filter((x) => !CITY_COURTS.includes(x));
const country = AIMAGS.flatMap((a) => [civilCourt(`${a} аймаг`), ...(SOUM_COURTS[a] ?? []).map((x) => x.name)]);
/** Энд ердийн, тусгайлсан журмын хэрэг хоёуланг нь нэг шүүх шийддэг тул аль журам болохыг асууна */
export const OTHER_COURTS: readonly string[] = [...outer, ...country];
export const CIVIL_COURTS: readonly string[] = [...CITY_COURTS, SIMPLE_COURT, FAMILY_COURT, ...OTHER_COURTS];
export const ADMIN_COURTS: readonly string[] = [adminCourt("Баянзүрх дүүрэг"), ...AIMAGS.map((a) => adminCourt(`${a} аймаг`))];

/** Анхан шатны шүүхийн шийдвэрийг давж заалдах шүүх */
export const appealCourtOf = (court: string): string => {
  if (court === FAMILY_COURT) return FAMILY_APPEAL_COURT;
  if (ADMIN_COURTS.includes(court)) return ADMIN_APPEAL_COURT;
  const aimag = AIMAGS.find((a) => court.startsWith(`${a} айм`));
  return civilAppealCourt(aimag ? `${aimag} аймаг` : "Баянзүрх дүүрэг");
};

/**
 * n хоногийн хугацааны сүүлийн өдөр: дараагийн өдрөөс нь тоолно (IH-72.1), бямба, нямд таарвал дараагийн ажлын өдөр (IH-72.2).
 * Нийтээр амрах баярын өдрийг кодоор тооцохгүй, тайлбарт үгээр хэлнэ.
 */
export function lastDayOf(from: string, days: number): string {
  const d = new Date(`${from}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  const week = d.getUTCDay();
  if (week === 0 || week === 6) d.setUTCDate(d.getUTCDate() + (week === 6 ? 2 : 1));
  return d.toISOString().slice(0, 10);
}
