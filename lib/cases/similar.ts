import { citedLaws } from "@/lib/cases/parse";
import type { CasesStore } from "@/lib/cases/store";
import { tagLabel, tagsOf } from "@/lib/cases/tags";
import { caseUrl, type CourtDecision, type Outcome } from "@/lib/cases/types";
import type { ComplaintType } from "@/lib/gomdol/types";

/**
 * Төстэй шийдвэр олох — AI биш: ижил төрлийн маргаанаас давхацсан хуулийн зүйл, сэдвээр. Ховор давхцал илүү жинтэй
 * (зээлийн бүх хэрэгт байдаг 281-р зүйл бараг юу ч хэлэхгүй).
 */

/** Манай гомдлын төрөл → shuukh.mn-ийн маргааны төрлүүд. Байхгүй бол тоо, жишээ гаргахгүй */
export const CASE_TYPES: Partial<Record<ComplaintType, number[]>> = {
  shop: [1],
  purchase: [1],
  service: [11, 12, 14, 15],
  work: [11, 12],
  employment: [53, 54, 13, 57],
  rental: [7, 5],
  loan: [4],
  insurance: [19],
};

const POOL = 4000;
/** Үүнээс цөөн шийдвэр дээр хувь хэлэхгүй */
export const MIN_FOR_SHARE = 30;
export const SHOWN = 3;

export interface CaseQuery {
  types: number[];
  /** «IH-302.1» эсвэл «IH-302» */
  laws: string[];
  tags: string[];
}

/** Гомдлын текст, иш татсан хуулиас хайлтын түлхүүр */
export function caseQuery(type: ComplaintType, text: string, laws: string[]): CaseQuery | null {
  const types = CASE_TYPES[type];
  return types ? { types, laws: [...new Set([...laws, ...citedLaws(text)])], tags: tagsOf(text) } : null;
}

const article = (law: string) => law.split(".")[0]!;
const articlesOf = (laws: string[]) => new Set(laws.map(article));

export interface SimilarCase {
  id: number;
  court: string;
  number: string;
  date: string;
  outcome: Exclude<Outcome, "other">;
  awardedMnt: number | null;
  rejectedMnt: number | null;
  laws: string[];
  /** Хүний хэрэгтэй давхацсан сэдэв */
  same: string[];
  appealed: boolean;
  url: string;
}
export interface SimilarCases {
  cases: SimilarCase[];
  /** Харьцуулсан бүлгийн шийдвэрүүдийн үр дүн; цөөн бол null */
  share: { total: number; granted: number; partial: number; dismissed: number; agreed: number; withdrawn: number; from: string; to: string } | null;
}

type Known = CourtDecision & { outcome: Exclude<Outcome, "other"> };
const known = (d: CourtDecision): d is Known => d.outcome !== null && d.outcome !== "other";

/** Ховор байх тусам өндөр: бүх хэрэгт байдаг бол 0 */
function weights(pool: Known[], keys: (d: Known) => Iterable<string>): Map<string, number> {
  const df = new Map<string, number>();
  for (const d of pool) for (const k of keys(d)) df.set(k, (df.get(k) ?? 0) + 1);
  return new Map([...df].map(([k, n]) => [k, Math.log((pool.length + 1) / n)]));
}

export function rank(pool: CourtDecision[], q: CaseQuery): SimilarCases {
  const all = pool.filter(known);
  if (!all.length) return { cases: [], share: null };
  const arts = articlesOf(q.laws);
  const paragraphs = new Set(q.laws.filter((l) => l.includes(".")));
  const tags = new Set(q.tags);
  const wa = weights(all, (d) => articlesOf(d.laws));
  const wt = weights(all, (d) => d.tags);
  const scored = all.map((d) => {
    let score = 0;
    let hits = 0;
    for (const a of articlesOf(d.laws)) {
      if (!arts.has(a)) continue;
      score += 2 * wa.get(a)! + 0.2;
      hits += 1;
    }
    for (const l of d.laws) if (paragraphs.has(l)) score += 0.3;
    for (const t of d.tags) {
      if (!tags.has(t)) continue;
      score += wt.get(t)! + 0.05;
      hits += 1;
    }
    // Урт шийдвэрт бүх сэдэв дурдагддаг — илүүдэл сэдэв бүрт бага хасна
    score -= 0.12 * d.tags.filter((t) => !tags.has(t)).length;
    return { d, score, hits };
  });
  const near = scored.filter((s) => s.hits > 0).sort((a, b) => b.score - a.score || b.d.date.localeCompare(a.d.date) || b.d.id - a.d.id);
  /** Шүүх өөрөө дүгнэсэн нь (хангасан, хэрэгсэхгүй) эвлэрсэн, татгалзсанаас илүү хэлнэ; давж заалдаагүй нь эхэнд */
  const decided = (x: (typeof near)[number]) => (x.d.outcome === "granted" || x.d.outcome === "partial" || x.d.outcome === "dismissed" ? 0 : 2) + (x.d.appealed ? 1 : 0);
  const best = near.slice(0, 40).sort((a, b) => decided(a) - decided(b) || b.score - a.score);
  // Нэг ижил үр дүнгээр дүүргэхгүй: хангасан, хэрэгсэхгүй болгосон хоёулаа байвал хоёуланг нь үзүүлнэ
  const picked = best.slice(0, SHOWN);
  const lost = (x: (typeof near)[number]) => x.d.outcome === "dismissed";
  if (picked.length === SHOWN && (picked.every(lost) || !picked.some(lost))) {
    const other = best.slice(SHOWN).find((x) => decided(x) < 2 && lost(x) !== lost(picked[0]!));
    if (other) picked[SHOWN - 1] = other;
  }
  const count = (...o: Outcome[]) => group.filter((x) => o.includes(x.outcome)).length;
  /** Хувийг ойролцоо хэргүүдээс; тэр нь цөөн бол төрлийн бүх хэргээс */
  const close = near.slice(0, 300).map((x) => x.d);
  const group = close.length >= MIN_FOR_SHARE ? close : all;
  const dates = group.map((x) => x.date).sort();
  return {
    cases: picked.map(({ d }) => ({
      id: d.id,
      court: d.court,
      number: d.number,
      date: d.date,
      outcome: d.outcome,
      awardedMnt: d.awardedMnt,
      rejectedMnt: d.rejectedMnt,
      laws: d.laws.slice(0, 6),
      same: d.tags.filter((t) => tags.has(t)).map(tagLabel).slice(0, 4),
      appealed: d.appealed,
      url: caseUrl(d.id),
    })),
    share:
      group.length >= MIN_FOR_SHARE
        ? {
            total: group.length,
            granted: count("granted"),
            partial: count("partial"),
            dismissed: count("dismissed"),
            agreed: count("settled", "admitted"),
            withdrawn: count("withdrawn"),
            from: dates[0]!,
            to: dates[dates.length - 1]!,
          }
        : null,
  };
}

/** Төрлийн сан минут тутам л шинэчлэгдэнэ — хуудас нээх бүрт 4000 мөр уншихгүй */
const POOL_MS = 10 * 60_000;
const pools = new WeakMap<CasesStore, Map<string, { at: number; rows: Promise<CourtDecision[]> }>>();

export async function similarCases(store: CasesStore, q: CaseQuery, now = Date.now()): Promise<SimilarCases> {
  const cache = pools.get(store) ?? new Map<string, { at: number; rows: Promise<CourtDecision[]> }>();
  pools.set(store, cache);
  const key = q.types.join(",");
  let hit = cache.get(key);
  if (!hit || now - hit.at > POOL_MS) {
    hit = { at: now, rows: store.decisions(q.types, POOL) };
    cache.set(key, hit);
    hit.rows.catch(() => cache.delete(key));
  }
  return rank(await hit.rows, q);
}
