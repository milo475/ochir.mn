import { STAT_PAGES, type StatKey, type StatPage, type StatRow, type StatService } from "@/lib/stats/stats";

/** `today`-аас хойш `n` хоног (YYYY-MM-DD), шинэ нь эхэндээ */
export function lastDays(today: string, n: number): string[] {
  const base = Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)));
  return Array.from({ length: n }, (_, i) => new Date(base - i * 86_400_000).toISOString().slice(0, 10));
}

export type FunnelRow = { day: string; opened: number; started: number; created: number; paid: number; done: number };

const counter = (rows: StatRow[], days: string[]) => {
  const inRange = new Set(days);
  const m = new Map<string, number>();
  for (const r of rows) if (inRange.has(r.day)) m.set(`${r.day}|${r.key}`, (m.get(`${r.day}|${r.key}`) ?? 0) + r.count);
  return (day: string, key: StatKey) => m.get(`${day}|${key}`) ?? 0;
};

/** Үйлчилгээний 5 алхам өдөр бүрээр («нээсэн» = үйлчилгээний маягттай хуудас) + нийт */
export function funnel(rows: StatRow[], days: string[], svc: StatService): { rows: FunnelRow[]; total: Omit<FunnelRow, "day"> } {
  const n = counter(rows, days);
  const out = days.map((day) => ({
    day,
    opened: n(day, svc === "bichuuleh" ? "view:/geree-bichuuleh" : `view:/${svc}`),
    started: n(day, `${svc}:start`),
    created: n(day, `${svc}:created`),
    paid: n(day, `${svc}:paid`),
    done: n(day, `${svc}:done`),
  }));
  const sum = (k: keyof Omit<FunnelRow, "day">) => out.reduce((a, r) => a + r[k], 0);
  return { rows: out, total: { opened: sum("opened"), started: sum("started"), created: sum("created"), paid: sum("paid"), done: sum("done") } };
}

/** Хуудас бүрийн нээсэн тоо — хугацааны нийт ба өнөөдөр (`days[0]`) */
export function pages(rows: StatRow[], days: string[]): { page: StatPage; total: number; today: number }[] {
  const n = counter(rows, days);
  return STAT_PAGES.map((page) => ({
    page,
    total: days.reduce((a, day) => a + n(day, `view:${page}`), 0),
    today: days.length ? n(days[0]!, `view:${page}`) : 0,
  }));
}
