import type { PaidRow } from "@/lib/geree/store";
import { aiCost } from "@/lib/geree/usage";
import { lastDays } from "@/lib/stats/report";
import { STAT_SERVICES, statDay, type StatService } from "@/lib/stats/stats";

/**
 * Орлого, AI зардал, ашиг (админ, /admin/orlogo). Захиалгыг төлсөн өдрөөр нь (Улаанбаатарын цагаар) тооцно:
 *  - орлого = төлсөн дүн − «Буцаасан» гэж тэмдэглэсэн дүн;
 *  - AI зардал = захиалгад гарсан бүх дуудлага (буцаасан захиалгынх ч орно — мөнгө нь зарцуулагдсан);
 *  - ашиг = орлого − AI зардал. Wire/QPay-ийн шимтгэл, серверийн зардал энд ороогүй — хуудсан дээр нь хэлнэ.
 */
export interface MoneyOrder extends PaidRow {
  svc: StatService;
  /** Өртөг нь хадгалагдаагүй хуучин захиалгыг тооцоход */
  model: string;
}

export const RANGES = { "7": "7 хоног", "30": "30 хоног", "12m": "12 сар" } as const;
export type Range = keyof typeof RANGES;
export const isRange = (v: unknown): v is Range => typeof v === "string" && Object.hasOwn(RANGES, v);

export interface Money {
  orders: number;
  refunded: number;
  revenue: number;
  ai: number;
  profit: number;
  /** AI зардлын нэг хэсэг нь токеноос ойролцоогоор тооцсон */
  approx: boolean;
}
export interface MoneyRow extends Money {
  key: string;
  /** Тэнхлэгт */
  label: string;
  /** Хүснэгт, тайлбарт */
  title: string;
}
export interface MoneyReport {
  rows: MoneyRow[];
  total: Money;
  services: (Money & { svc: StatService })[];
  /** Админы туршилтын AI зардал — дээрх дүнд ороогүй */
  testAi: number;
  /** AI зардлыг нь тооцох боломжгүй захиалга (үнэ нь мэдэгдэхгүй загвар) */
  unknownCost: number;
}

const dayLabel = (day: string) => `${day.slice(5, 7)}/${day.slice(8, 10)}`;

/** Хуучнаас шинэ рүү */
export function buckets(range: Range, now: Date): { key: string; label: string; title: string }[] {
  const today = statDay(now);
  if (range !== "12m") {
    return lastDays(today, Number(range))
      .reverse()
      .map((key) => ({ key, label: dayLabel(key), title: `${key.slice(0, 4)}/${dayLabel(key)}` }));
  }
  const last = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  return Array.from({ length: 12 }, (_, i) => {
    const n = last - 11 + i;
    const [year, month] = [Math.floor(n / 12), (n % 12) + 1];
    return { key: `${year}-${String(month).padStart(2, "0")}`, label: `${month}-р сар`, title: `${year} оны ${month}-р сар` };
  });
}

/** Хугацааны эхлэл — Улаанбаатарын шөнө дунд (UTC+8, зуны цаг байхгүй) */
export function rangeStart(range: Range, now: Date): Date {
  const first = buckets(range, now)[0]!.key;
  return new Date(`${first.length === 7 ? `${first}-01` : first}T00:00:00+08:00`);
}

const zero = (): Money => ({ orders: 0, refunded: 0, revenue: 0, ai: 0, profit: 0, approx: false });

function add(m: Money, o: MoneyOrder, ai: number, approx: boolean) {
  m.orders += 1;
  if (o.refundedAt) m.refunded += 1;
  else m.revenue += o.priceMnt;
  m.ai += ai;
  m.approx ||= approx;
}

/** Бутархай төгрөгийг эцэст нь л бүхэлчилнэ — ашиг нь харагдаж буй хоёр тооны яг зөрүү байна */
function close<T extends Money>(m: T): T {
  m.ai = Math.round(m.ai);
  m.profit = m.revenue - m.ai;
  return m;
}

export function moneyReport(orders: MoneyOrder[], range: Range, now: Date, rate: number): MoneyReport {
  const rows = buckets(range, now).map((b) => ({ ...b, ...zero() }));
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const services = STAT_SERVICES.map((svc) => ({ svc, ...zero() }));
  const total = zero();
  let testAi = 0;
  let unknownCost = 0;
  for (const o of orders) {
    const row = byKey.get(statDay(o.paidAt).slice(0, range === "12m" ? 7 : 10));
    if (!row) continue;
    const cost = aiCost(o.usage, o.model);
    const ai = (cost?.usd ?? 0) * rate;
    if (o.test) {
      testAi += ai;
      continue;
    }
    if (!cost && o.usage && o.usage.inputTokens + o.usage.outputTokens > 0) unknownCost += 1;
    for (const m of [row, services.find((s) => s.svc === o.svc)!, total]) add(m, o, ai, cost?.exact === false);
  }
  return { rows: rows.map(close), total: close(total), services: services.map(close), testAi: Math.round(testAi), unknownCost };
}

/** Тэнхлэгийн хуваарь: 1, 2, 5-ын алхамтай, 0-г заавал багтаасан, хамгийн ихдээ 6 шугам */
export function niceTicks(lo: number, hi: number): number[] {
  const min = Math.min(0, lo);
  const max = Math.max(0, hi) || (min < 0 ? 0 : 10_000);
  for (let pow = 1; ; pow *= 10) {
    for (const m of [1, 2, 5]) {
      const step = m * pow;
      const from = Math.floor(min / step);
      const to = Math.ceil(max / step);
      if (to - from <= 4) return Array.from({ length: to - from + 1 }, (_, i) => (from + i) * step);
    }
  }
}
