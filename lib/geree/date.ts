/** Огноо «2026.12.14» — Улаанбаатарын цагаар; сервер, хөтөч хоёр ижил гаргана (hydration) */
export function dateMn(v: string | Date): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ulaanbaatar", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(v));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}.${get("month")}.${get("day")}`;
}
