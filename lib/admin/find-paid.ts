import type { PaidRow } from "@/lib/geree/store";
import { orderNo } from "@/lib/order-no";
import type { PaidService } from "@/lib/stats/labels";

/** Дугаараа мэдэхгүй хүний захиалгыг төлсөн цаг, дүнгээр нь олно. Гэрээ, гомдлын агуулгагүй */
export interface PaidFind {
  from: Date;
  /** Энэ үеэс өмнө (null — одоог хүртэл) */
  to: Date | null;
  amount: number | null;
  orderNo: string | null;
}

type Paid = Pick<PaidRow, "id" | "paidAt" | "priceMnt" | "refundedAt" | "test"> & { svc: PaidService; status: string };
export type FoundOrder = Paid & { orderNo: string };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Өдөр заагаагүй бол ийм хугацааг эргэж харна */
export const FIND_DAYS = 90;

const ubDay = (d: Date): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(d);

/** Улаанбаатарын цаг → Date; буруу бол null. Монгол зуны цаггүй (2017 оноос) */
function ubTime(day: string, time = "00:00"): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const d = new Date(`${day}T${time}:00+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Юу ч бөглөөгүй бол null — хайхгүй */
export function parseFind(i: { no?: string; day?: string; time?: string; amount?: string }, now: Date): PaidFind | null {
  const no = (i.no ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  const amount = Number((i.amount ?? "").replace(/\D/g, "")) || null;
  const day = i.day ? ubTime(i.day) : null;
  // Өдөргүй цаг — өнөөдрийнх
  const at = i.time ? ubTime(day ? i.day! : ubDay(now), i.time) : null;
  if (!no && !amount && !day && !at) return null;
  const rest = { amount, orderNo: no ? `OS-${no.slice(-6)}` : null };
  // Төлбөр орсныг сайт хожуу мэдсэн байж болох тул дараах цагийг илүү авна
  if (at) return { from: new Date(at.getTime() - HOUR), to: new Date(at.getTime() + 2 * HOUR), ...rest };
  if (day) return { from: day, to: new Date(day.getTime() + DAY), ...rest };
  return { from: new Date(now.getTime() - FIND_DAYS * DAY), to: null, ...rest };
}

/** Шинээс нь эхэлж */
export function matchPaid(rows: Paid[], q: PaidFind): FoundOrder[] {
  return rows
    .filter((r) => r.paidAt >= q.from && (!q.to || r.paidAt < q.to) && (q.amount === null || r.priceMnt === q.amount))
    .map(({ id, paidAt, priceMnt, refundedAt, test, svc, status }) => ({ id, paidAt, priceMnt, refundedAt, test, svc, status, orderNo: orderNo(id) }))
    .filter((r) => q.orderNo === null || r.orderNo === q.orderNo)
    .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime());
}
