import { ordinalSuffix } from "@/lib/geree/mn";

/** Гэрээний бичвэрийн хэлбэр: мөнгө, огноо, хувь, гараар бөглөх зураас. Цэвэр функцууд */

/** Мянгатын бүлгийн хооронд тасрахгүй зай */
export const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");

export const LINE = "____________________";
export const SHORT_LINE = "__________";
export const BLANK_DATE = "20___ оны ___ сарын ___-ны өдөр";

export const orLine = (s: string, line = LINE) => s.trim() || line;

const ONES = ["", "нэг", "хоёр", "гурван", "дөрвөн", "таван", "зургаан", "долоон", "найман", "есөн"];
const TENS = ["", "арван", "хорин", "гучин", "дөчин", "тавин", "жаран", "далан", "наян", "ерэн"];

/** 1–999, дараа нь нэр үг дагах хэлбэрээр («хорин нэгэн») */
function under1000(n: number): string {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  return [h ? `${ONES[h]} зуун` : "", TENS[t], o === 1 && (h || t) ? "нэгэн" : ONES[o]].filter(Boolean).join(" ");
}

/** 1 250 000 → «нэг сая хоёр зуун тавин мянган» (төгрөг) */
export function numberWords(n: number): string {
  if (!Number.isSafeInteger(n) || n <= 0 || n >= 1e12) return "";
  const parts: string[] = [];
  for (const [size, name] of [
    [1e9, "тэрбум"],
    [1e6, "сая"],
    [1e3, "мянган"],
  ] as const) {
    const k = Math.floor(n / size) % 1000;
    if (k) parts.push(`${under1000(k)} ${name}`);
  }
  if (n % 1000) parts.push(under1000(n % 1000));
  return parts.join(" ");
}

export const mnt = (n: number) => `${group(n)} төгрөг`;
/** «1 000 000 (нэг сая) төгрөг» — тоо, үсэг хоёулаа байвал засварлахад амаргүй */
export const mntWords = (n: number) => `${group(n)} (${numberWords(n)}) төгрөг`;

/** 1, 4, 9-өөр төгссөн өдөр «-ний», бусад нь «-ны» */
const daySuffix = (d: number) => ([1, 4, 9].includes(d % 10) ? "ний" : "ны");

/** «2027-03-15» → «2027 оны 3 дугаар сарын 15-ны өдөр»; хоосон бол гараар бөглөх зай */
export function dayMn(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return BLANK_DATE;
  const [month, day] = [Number(m[2]), Number(m[3])];
  return `${m[1]} оны ${month} ${ordinalSuffix(String(month))} сарын ${day}-${daySuffix(day)} өдөр`;
}
/** Сар бүр давтагдах өдөр: «15-ны өдөр» */
export const monthlyDayMn = (iso: string) => dayMn(iso).split(" сарын ").at(-1)!;
/** «… 15-ны өдрийн дотор» */
export const byDayMn = (iso: string) => dayMn(iso).replace(/өдөр$/, "өдрийн дотор");

/** «… 15-ны өдрөөс» */
export const fromDayMn = (iso: string) => dayMn(iso).replace(/өдөр$/, "өдрөөс");
/** «… 15-ны өдрийг дуустал» */
export const untilDayMn = (iso: string) => dayMn(iso).replace(/өдөр$/, "өдрийг дуустал");
/** Сарын өдөр: 5 → «5-ны өдөр» */
export const dayNo = (d: number) => `${d}-${daySuffix(d)} өдөр`;
/** Сарын өдөр: 5 → «5-ны өдрийн дотор» */
export const byDayNo = (d: number) => `${d}-${daySuffix(d)} өдрийн дотор`;

export const percent = (s: string) => s.replace(".", ",");

// ───────────────────────── Огноо, хүү ─────────────────────────

const toUtc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

/** n сарын дараах ижил өдөр; тийм өдөр байхгүй бол сарын сүүлийн өдөр */
export function addMonths(iso: string, n: number): string {
  const d = toUtc(iso);
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d.getUTCDate(), last));
  return toIso(first);
}

/** n хоногийн дараах өдөр */
export function addDays(iso: string, n: number): string {
  const d = toUtc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toIso(d);
}

/** Бүтэн сар + үлдсэн хоног */
export function monthsBetween(from: string, to: string): { months: number; days: number } {
  let months = 0;
  while (addMonths(from, months + 1) <= to) months += 1;
  return { months, days: Math.round((toUtc(to).getTime() - toUtc(addMonths(from, months)).getTime()) / 86_400_000) };
}

/**
 * Сарын хувиар хүү; бүтэн бус сарыг хоногоор (сарын хүү / 30). `freeMonths` — эхний хүүгүй сар: мөнгө өгсөн өдрөөс
 * тоолж хасна (31-нд өгсөн мөнгөний хүүгүй сар 28-нд дууссан ч дараагийн сарууд илүү хоног болохгүй).
 */
export function interestFor(balance: number, monthlyPercent: number, from: string, to: string, freeMonths = 0): number {
  const { months, days } = monthsBetween(from, to);
  return months < freeMonths ? 0 : Math.round((balance * monthlyPercent * (months - freeMonths + days / 30)) / 100);
}

/** Эхэлсэн өдрөөс n сар үргэлжлэх хугацааны сүүлийн өдөр */
export const lastDay = (iso: string, months: number): string => addDays(addMonths(iso, months), -1);

export const daysBetween = (from: string, to: string) => Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);

/** Одоо захиалж болохгүй төрлийн тэмдэглэл. `from` — үндэслэл болсон хууль нь мөрдөж эхлэх өдөр; null бол хуулийн өөрчлөлтийг шалгаж байгаа */
export const closedNote = (from: string | null): string => (from ? `Шинэ хуулиар ${fromDayMn(from)} нээгдэнэ` : "Хуульд өөрчлөлт орсон тул шалгаж байна");
