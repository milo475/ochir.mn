import type { LawArticleData } from "@/lib/geree/types";
import { citedArticles } from "@/lib/laws/cited";
import { laterDay } from "@/lib/laws/rules";
import { charsOf, titleOf, type LawRow, type LawsStore } from "@/lib/laws/store";

/** Локал туршилт (GEREE_DEV_SEED_LAWS=1): нүүрэнд тоо нь гарахуйц зохиомол хуулиуд, дээр нь бэлэн заалтын эшилсэн жинхэнэ зүйлс (cited.json) */
export function devLaws(): { rows: LawRow[]; articles: LawArticleData[] } {
  const at = new Date();
  const ids = Array.from({ length: 310 }, (_, i) => String(900_001 + i));
  const cited = citedArticles().filter((a) => a.lawCode.startsWith("L"));
  const row = (id: string, title: string): LawRow => ({ id, title, enactedAt: "2020-01-01", effectiveAt: "2020-02-01", startsElsewhere: false, listed: true, seenAt: at, syncedAt: at, articleCount: 40, chars: 60, error: null, errorAt: null });
  return {
    rows: [...new Map(cited.map((a) => [a.lawCode, row(a.lawCode.slice(1), (a.lawTitle ?? "").toUpperCase())])).values(), ...ids.map((id, i) => row(id, `ТУРШИЛТЫН ${i + 1} ДУГААР ХУУЛЬ`))],
    articles: [...cited, ...ids.map((id): LawArticleData => ({ id: `L${id}-1`, lawCode: `L${Number(id)}`, number: "1", title: "Туршилтын зүйл", paragraphs: [{ num: "1.1", text: "Энэ бол туршилтын текст, жинхэнэ хууль биш.", notes: [] }], text: "1.1.Энэ бол туршилтын текст, жинхэнэ хууль биш.", sourceUrl: "https://legalinfo.mn" }))],
  };
}

export function memoryLawsStore(seed: { rows: LawRow[]; articles: LawArticleData[] } = { rows: [], articles: [] }): LawsStore {
  const rows = new Map(seed.rows.map((r) => [r.id, { ...r }]));
  const articles = new Map(seed.articles.map((a) => [a.id, a]));
  return {
    all: async () => [...rows.values()].map((r) => ({ ...r })),
    async saveList(laws, now) {
      const fresh = laws.filter((l) => !rows.has(l.id));
      const ids = new Set(laws.map((l) => l.id));
      for (const r of rows.values()) if (!ids.has(r.id)) r.listed = false;
      for (const l of laws) {
        const prev = rows.get(l.id);
        rows.set(l.id, {
          syncedAt: null,
          articleCount: 0,
          chars: 0,
          error: null,
          errorAt: null,
          ...prev,
          id: l.id,
          title: l.title,
          enactedAt: l.enactedAt,
          effectiveAt: laterDay(l.effectiveAt, prev?.effectiveAt),
          startsElsewhere: l.startsElsewhere,
          listed: true,
          seenAt: now,
        });
      }
      return fresh;
    },
    async saveLaw(id, list, effectiveAt, now) {
      const r = rows.get(id);
      if (!r) return;
      for (const [k, a] of articles) if (a.lawCode === `L${id}`) articles.delete(k);
      for (const a of list) articles.set(a.id, structuredClone(a));
      Object.assign(r, { effectiveAt, syncedAt: now, articleCount: list.length, chars: charsOf(list), error: null, errorAt: null });
    },
    async saveError(id, error, now) {
      const r = rows.get(id);
      if (r) Object.assign(r, { error, errorAt: now });
    },
    searchesCore: false,
    search: async (words, limit) => (words.length ? [...articles.values()].filter((a) => words.every((w) => `${a.title}\n${a.text}`.toLowerCase().includes(w))).slice(0, limit).map((a) => structuredClone(a)) : []),
    titles: async (codes) => [...articles.values()].filter((a) => codes.includes(a.lawCode)).map((a) => ({ id: a.id, lawCode: a.lawCode, title: titleOf(a) })),
    articles: async (ids) => ids.flatMap((id) => (articles.has(id) ? [structuredClone(articles.get(id)!)] : [])),
  };
}
