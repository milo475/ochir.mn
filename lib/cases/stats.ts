import type { CasesStore } from "@/lib/cases/store";
import type { CourtDecision } from "@/lib/cases/types";

/**
 * Шүүхийн шийдвэрийн нээлттэй тоо (/zaavar): shuukh.mn-ээс цуглуулсан анхан шатны шийдвэрүүд маргааны төрлөөр хэрхэн шийдэгдсэн.
 * AI биш: шийдвэр бүрийн үр дүнг программ уншсан (lib/cases/parse.ts), баттай ялгаж чадаагүйг тоонд оруулахгүй.
 * Хүний хэрэг хэрхэн шийдэгдэхийг энэ хэлэхгүй: өнгөрсөн шийдвэрүүдийн тоо л.
 */
export const STAT_GROUPS: { id: string; label: string; types: number[] }[] = [
  { id: "loan", label: "Зээл, өр төлбөр", types: [4] },
  { id: "buy", label: "Худалдах, худалдан авах", types: [1] },
  { id: "work", label: "Ажил, үйлчилгээ", types: [11, 12, 14, 15] },
  { id: "rent", label: "Түрээс, хөлслөх", types: [7, 5] },
  { id: "job", label: "Хөдөлмөрийн маргаан", types: [53, 54, 13, 57] },
  { id: "insure", label: "Даатгал", types: [19] },
];
const POOL = 3000;
/** Үүнээс цөөн шийдвэртэй бүлгийг харуулахгүй */
export const MIN_SHOWN = 30;

export interface GroupStat {
  id: string;
  label: string;
  total: number;
  /** Бүхэлд нь хангасан, хэсэгчлэн хангасан, хэрэгсэхгүй болгосон, эвлэрсэн буюу хүлээн зөвшөөрсөн, татгалзсан — хувиар, нийлбэр нь 100 */
  granted: number;
  partial: number;
  dismissed: number;
  agreed: number;
  withdrawn: number;
  from: string;
  to: string;
}

/** Бүхэл хувиуд, нийлбэр нь яг 100 байхаар (хамгийн их үлдэгдэлтэйд нь нэмнэ) */
export function percents(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (!total) return counts.map(() => 0);
  const exact = counts.map((c) => (c * 100) / total);
  const out = exact.map(Math.floor);
  const order = exact.map((e, i) => ({ i, rest: e - Math.floor(e) })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  const missing = 100 - out.reduce((a, b) => a + b, 0);
  for (let k = 0; k < missing; k++) out[order[k % order.length]!.i]! += 1;
  return out;
}

export function groupStat(g: { id: string; label: string }, pool: CourtDecision[]): GroupStat | null {
  const known = pool.filter((d) => d.outcome !== null && d.outcome !== "other");
  if (known.length < MIN_SHOWN) return null;
  const n = (...o: string[]) => known.filter((d) => o.includes(d.outcome!)).length;
  const [granted, partial, dismissed, agreed, withdrawn] = percents([n("granted"), n("partial"), n("dismissed"), n("settled", "admitted"), n("withdrawn")]);
  const days = known.map((d) => d.date).filter(Boolean).sort();
  return { ...g, total: known.length, granted: granted!, partial: partial!, dismissed: dismissed!, agreed: agreed!, withdrawn: withdrawn!, from: days[0] ?? "", to: days.at(-1) ?? "" };
}

let cached: { at: number; stats: GroupStat[] } | null = null;
const CACHE_MS = 6 * 60 * 60_000;

export async function courtStats(store: CasesStore, now: Date): Promise<GroupStat[]> {
  if (cached && now.getTime() - cached.at < CACHE_MS) return cached.stats;
  const stats: GroupStat[] = [];
  for (const g of STAT_GROUPS) {
    const s = groupStat(g, await store.decisions(g.types, POOL));
    if (s) stats.push(s);
  }
  cached = { at: now.getTime(), stats };
  return stats;
}
