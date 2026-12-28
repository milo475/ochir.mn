import { MAX_FAILURES, type CasesStore, type CrawlState } from "@/lib/cases/store";
import type { CourtDecision } from "@/lib/cases/types";

export function memoryCasesStore(seed: CourtDecision[] = []): CasesStore {
  const rows = new Map<number, CourtDecision & { read: boolean; failures: number }>(seed.map((d) => [d.id, { ...d, read: true, failures: 0 }]));
  const states = new Map<number, CrawlState>();
  const newest = (a: { date: string; id: number }, b: { date: string; id: number }) => b.date.localeCompare(a.date) || b.id - a.id;
  return {
    async addFound(found, type) {
      let added = 0;
      for (const r of found) {
        const old = rows.get(r.id);
        if (old) {
          if (!old.types.includes(type)) old.types.push(type);
          continue;
        }
        added += 1;
        rows.set(r.id, { ...r, types: [type], outcome: null, awardedMnt: null, rejectedMnt: null, laws: [], tags: [], appealed: false, read: false, failures: 0 });
      }
      return added;
    },
    async nextUnread() {
      return [...rows.values()].filter((r) => !r.read && r.failures < MAX_FAILURES).sort((a, b) => a.failures - b.failures || newest(a, b))[0]?.id ?? null;
    },
    async saveDecision(id, d) {
      const r = rows.get(id);
      if (r) rows.set(id, { ...r, ...d, read: true });
    },
    async markFailed(id) {
      const r = rows.get(id);
      if (r) r.failures += 1;
    },
    states: async () => [...states.values()].map((s) => ({ ...s })),
    saveState: async (s) => void states.set(s.type, { ...s }),
    countByType: async (type) => [...rows.values()].filter((r) => r.types.includes(type)).length,
    async counts() {
      const all = [...rows.values()];
      const read = all.filter((r) => r.read);
      return { found: all.length, read: read.length, failed: all.filter((r) => !r.read && r.failures >= MAX_FAILURES).length, latest: read.sort(newest)[0]?.date ?? null };
    },
    async decisions(types, limit) {
      return [...rows.values()]
        .filter((r) => r.read && (!types.length || r.types.some((t) => types.includes(t))))
        .sort(newest)
        .slice(0, limit)
        .map(({ id, types: t, court, number, date, outcome, awardedMnt, rejectedMnt, laws, tags, appealed }) => ({ id, types: t, court, number, date, outcome, awardedMnt, rejectedMnt, laws, tags, appealed }));
    },
  };
}
