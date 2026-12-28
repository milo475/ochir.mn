import { FORM_STEPS, PICKS } from "@/lib/stats/form-steps";
import { funnel, lastDays } from "@/lib/stats/report";
import { DEPTH_PAGES, DEPTHS, STAT_PAGES, STAT_SERVICES, type StatPage, type StatRow, type StatService, type StatsSince } from "@/lib/stats/stats";
import { CONTACT_KINDS, STAT_DEVICES, STAT_SOURCES, type ContactKind, type StatDevice, type StatSource } from "@/lib/stats/visitor";

/** Админ → Тоо: өдрийн нийлбэрүүдээс самбарын бүх тоо. DB, цаг, HTML-гүй — tests/stats/dashboard.test.ts */
export const STAT_RANGES = { "7": "7 хоног", "30": "30 хоног", "12w": "12 долоо хоног" } as const;
export type StatRange = keyof typeof STAT_RANGES;
export const isStatRange = (v: unknown): v is StatRange => typeof v === "string" && Object.hasOwn(STAT_RANGES, v);
const DAYS: Record<StatRange, number> = { "7": 7, "30": 30, "12w": 84 };

/** Энэ ба үүнтэй тэнцүү урт өмнөх хугацаа, шинэ өдөр нь эхэндээ */
export function periods(range: StatRange, today: string): { now: string[]; before: string[] } {
  const all = lastDays(today, DAYS[range] * 2);
  return { now: all.slice(0, DAYS[range]), before: all.slice(DAYS[range]) };
}

export interface Metric {
  /** null — энэ хугацаанд огт хэмжээгүй */
  now: number | null;
  /** null — өмнөх хугацааг бүтэн хэмжээгүй тул харьцуулахгүй */
  before: number | null;
}
export interface TrendPoint {
  key: string;
  label: string;
  title: string;
  visits: number | null;
  started: number | null;
  paid: number | null;
}
export interface ExitRow {
  page: StatPage;
  /** Хуудас руу орсон тоо */
  seen: number;
  /** Үүнээс цааш сайтад юу ч нээгээгүй */
  left: number;
}
export interface StepRow {
  id: string;
  label: string;
  reached: number;
  left: number;
  blocked: number;
}
export interface Named {
  label: string;
  count: number;
}
export interface Dashboard {
  days: string[];
  since: StatsSince;
  /** Шинэ хэмжилт энэ хугацааг эхнээс нь хамарсан эсэх */
  full: boolean;
  visits: Metric;
  started: Metric;
  created: Metric;
  paid: Metric;
  contacts: Metric;
  trend: TrendPoint[];
  exits: ExitRow[];
  steps: Record<StatService, StepRow[]>;
  depth: { page: StatPage; seen: number; reached: number[] }[];
  picks: (Named & { svc: StatService })[];
  searches: Named[];
  misses: Named[];
  questions: Named[];
  sources: { source: StatSource; visits: number; started: number }[];
  devices: { device: StatDevice; visits: number }[];
  contactKinds: { kind: ContactKind; count: number }[];
  contactPages: { page: StatPage; count: number }[];
  /** [гараг 0=Даваа][2 цагийн үе 0–11] */
  hours: number[][];
  /** Хязгаарт тулсан хаяг × өдөр — тоо дутуу байж болзошгүй */
  dropped: number;
}

const short = (day: string) => `${day.slice(5, 7)}/${day.slice(8, 10)}`;
const weekday = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
const byCount = <T extends { count: number }>(list: T[]): T[] => list.filter((x) => x.count > 0).sort((a, b) => b.count - a.count);

function totals(rows: StatRow[], days: string[]): Map<string, number> {
  const inRange = new Set(days);
  const m = new Map<string, number>();
  for (const r of rows) if (inRange.has(r.day)) m.set(r.key, (m.get(r.key) ?? 0) + r.count);
  return m;
}
const sum = (m: Map<string, number>, keys: readonly string[]) => keys.reduce((a, k) => a + (m.get(k) ?? 0), 0);
/** `prefix`-ээр эхэлсэн түлхүүрүүд, үлдсэн хэсгээр нь */
const under = (m: Map<string, number>, prefix: string): Named[] => byCount([...m].filter(([k]) => k.startsWith(prefix)).map(([k, count]) => ({ label: k.slice(prefix.length), count })));

const VISITS = STAT_PAGES.map((p) => `entry:${p}`);
const STARTED = STAT_SERVICES.map((s) => `${s}:start`);
const CREATED = STAT_SERVICES.map((s) => `${s}:created`);
const PAID = STAT_SERVICES.map((s) => `${s}:paid`);
const CONTACTS = CONTACT_KINDS.map((c) => `contact:${c}`);

/**
 * Хаанаас гарсан: хуудас руу орсон тоо − тэндээс цааш явсан тоо. Нийлбэр нь зочлолтын тоотой тэнцэнэ. «Гарах»
 * үйл явдалд тулгуурлахгүй — утасны хөтөч түүнийг ихэвчлэн илгээдэггүй.
 */
export function exitPages(m: Map<string, number>): ExitRow[] {
  const seen = new Map<string, number>();
  const gone = new Map<string, number>();
  const add = (t: Map<string, number>, k: string, n: number) => t.set(k, (t.get(k) ?? 0) + n);
  for (const [k, n] of m) {
    if (k.startsWith("entry:")) add(seen, k.slice(6), n);
    const go = /^go:(.+)>(.+)$/.exec(k);
    if (!go || go[1] === go[2]) continue;
    add(gone, go[1]!, n);
    add(seen, go[2]!, n);
  }
  return STAT_PAGES.map((page) => ({ page, seen: seen.get(page) ?? 0, left: Math.max(0, (seen.get(page) ?? 0) - (gone.get(page) ?? 0)) }))
    .filter((r) => r.seen > 0)
    .sort((a, b) => b.left - a.left);
}

export function formSteps(m: Map<string, number>, svc: StatService): StepRow[] {
  const n = (kind: string, id: string) => m.get(`${kind}:${svc}:${id}`) ?? 0;
  return FORM_STEPS[svc]
    .map(({ id, label }) => ({ id, label, reached: n("reach", id), left: Math.max(0, n("reach", id) - n("pass", id)), blocked: n("block", id) }))
    .filter((s) => s.reached > 0);
}

export function dashboard(i: { rows: StatRow[]; since: StatsSince; range: StatRange; today: string }): Dashboard {
  const { now, before } = periods(i.range, i.today);
  const first = now[now.length - 1]!;
  const m = totals(i.rows, now);
  const prev = totals(i.rows, before);
  // Анхны өдөр нь дутуу өдөр тул түүнээс хойш эхэлсэн хугацааг л «бүтэн» гэнэ
  const covers = (since: string | null, from: string) => since !== null && since < from;
  const metric = (keys: readonly string[], since: string | null): Metric => ({
    now: since === null ? null : sum(m, keys),
    before: covers(since, before[before.length - 1]!) ? sum(prev, keys) : null,
  });

  const old = [...now].reverse();
  const groups = i.range === "12w" ? Array.from({ length: 12 }, (_, w) => old.slice(w * 7, w * 7 + 7)) : old.map((d) => [d]);
  const trend = groups.map((g): TrendPoint => {
    const t = totals(i.rows, g);
    const end = g[g.length - 1]!;
    const value = (keys: readonly string[], since: string | null) => (since !== null && end >= since ? sum(t, keys) : null);
    return {
      key: g[0]!,
      label: short(g[0]!),
      title: g.length > 1 ? `${short(g[0]!)} – ${short(end)}` : `${g[0]!.slice(0, 4)}/${short(g[0]!)}`,
      visits: value(VISITS, i.since.entry),
      started: value(STARTED, i.since.view),
      paid: value(PAID, i.since.view),
    };
  });

  const exits = exitPages(m);
  const hours = Array.from({ length: 7 }, () => Array.from({ length: 12 }, () => 0));
  const inRange = new Set(now);
  for (const r of i.rows) if (r.key.startsWith("hour:") && inRange.has(r.day)) hours[weekday(r.day)]![Math.floor(Number(r.key.slice(5)) / 2)]! += r.count;

  return {
    days: now,
    since: i.since,
    full: covers(i.since.entry, first),
    visits: metric(VISITS, i.since.entry),
    started: metric(STARTED, i.since.view),
    created: metric(CREATED, i.since.view),
    paid: metric(PAID, i.since.view),
    contacts: metric(CONTACTS, i.since.entry),
    trend,
    exits,
    steps: Object.fromEntries(STAT_SERVICES.map((s) => [s, formSteps(m, s)])) as Record<StatService, StepRow[]>,
    depth: DEPTH_PAGES.map((page) => {
      // Хувийн хуваарь нь тухайн хуудсыг нээсэн тоо; 25% нь бараг бүх дэлгэцэнд шууд харагдана
      const seen = exits.find((e) => e.page === page)?.seen ?? 0;
      return { page, seen, reached: DEPTHS.map((d) => Math.min(seen, m.get(`depth:${page}:${d}`) ?? 0)) };
    }).filter((d) => d.seen > 0),
    picks: byCount(STAT_SERVICES.flatMap((svc) => [...PICKS[svc]].map(([t, label]) => ({ svc, label, count: m.get(`pick:${svc}:${t}`) ?? 0 })))),
    searches: under(m, "search:"),
    misses: under(m, "miss:"),
    questions: under(m, "faq:"),
    sources: STAT_SOURCES.map((source) => ({ source, visits: m.get(`src:${source}`) ?? 0, started: m.get(`srcstart:${source}`) ?? 0 }))
      .filter((s) => s.visits + s.started > 0)
      .sort((a, b) => b.visits - a.visits),
    devices: STAT_DEVICES.map((device) => ({ device, visits: m.get(`dev:${device}`) ?? 0 })).filter((d) => d.visits > 0),
    contactKinds: byCount(CONTACT_KINDS.map((kind) => ({ kind, count: m.get(`contact:${kind}`) ?? 0 }))),
    contactPages: byCount(STAT_PAGES.map((page) => ({ page, count: m.get(`contactat:${page}`) ?? 0 }))),
    hours,
    dropped: m.get("drop:limit") ?? 0,
  };
}

export interface FunnelStage {
  label: string;
  count: number;
}

/** Маягт нээснээс бичиг гарах хүртэл, хугацааны нийлбэрээр */
export function funnelStages(rows: StatRow[], days: string[], services: readonly StatService[]): FunnelStage[] {
  const t = services.map((s) => funnel(rows, days, s).total);
  const add = (k: keyof (typeof t)[number]) => t.reduce((a, x) => a + x[k], 0);
  return [
    { label: "Маягт нээсэн", count: add("opened") },
    { label: "Эхэлсэн", count: add("started") },
    { label: "Төлбөрийн алхам", count: add("created") },
    { label: "Төлсөн", count: add("paid") },
    { label: "Бичиг гарсан", count: add("done") },
  ];
}
