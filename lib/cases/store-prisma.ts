import type { PrismaClient } from "@prisma/client";
import { MAX_FAILURES, type CasesStore } from "@/lib/cases/store";
import type { Outcome } from "@/lib/cases/types";

const FIELDS = { id: true, types: true, court: true, number: true, date: true, outcome: true, awardedMnt: true, rejectedMnt: true, laws: true, tags: true, appealed: true } as const;
const num = (n: bigint | null) => (n === null ? null : Number(n));

export function prismaCasesStore(client: () => Promise<PrismaClient>): CasesStore {
  return {
    async addFound(rows, type) {
      if (!rows.length) return 0;
      const db = await client();
      const { count } = await db.courtDecision.createMany({ data: rows.map((r) => ({ ...r, types: [type] })), skipDuplicates: true });
      // Өөр төрлийн жагсаалтад аль хэдийн олдсон бол энэ төрлийг нэмнэ
      if (count < rows.length) await db.courtDecision.updateMany({ where: { id: { in: rows.map((r) => r.id) }, NOT: { types: { has: type } } }, data: { types: { push: type } } });
      return count;
    },
    async nextUnread() {
      const r = await (await client()).courtDecision.findFirst({
        where: { readAt: null, failures: { lt: MAX_FAILURES } },
        orderBy: [{ failures: "asc" }, { date: "desc" }, { id: "desc" }],
        select: { id: true },
      });
      return r?.id ?? null;
    },
    async saveDecision(id, d, now) {
      await (await client()).courtDecision.updateMany({
        where: { id },
        data: { ...d, awardedMnt: d.awardedMnt === null ? null : BigInt(d.awardedMnt), rejectedMnt: d.rejectedMnt === null ? null : BigInt(d.rejectedMnt), readAt: now },
      });
    },
    async markFailed(id) {
      await (await client()).courtDecision.updateMany({ where: { id }, data: { failures: { increment: 1 } } });
    },
    states: async () => (await client()).courtCrawl.findMany(),
    async saveState(s) {
      const { type, ...data } = s;
      await (await client()).courtCrawl.upsert({ where: { type }, create: s, update: data });
    },
    countByType: async (type) => (await client()).courtDecision.count({ where: { types: { has: type } } }),
    async counts() {
      const db = (await client()).courtDecision;
      const [found, read, failed, latest] = await Promise.all([
        db.count(),
        db.count({ where: { readAt: { not: null } } }),
        db.count({ where: { readAt: null, failures: { gte: MAX_FAILURES } } }),
        db.findFirst({ where: { readAt: { not: null } }, orderBy: { date: "desc" }, select: { date: true } }),
      ]);
      return { found, read, failed, latest: latest?.date ?? null };
    },
    async decisions(types, limit) {
      const rows = await (await client()).courtDecision.findMany({
        where: { readAt: { not: null }, ...(types.length ? { types: { hasSome: types } } : {}) },
        orderBy: [{ date: "desc" }, { id: "desc" }],
        take: limit,
        select: FIELDS,
      });
      return rows.map((r) => ({ ...r, outcome: r.outcome as Outcome | null, awardedMnt: num(r.awardedMnt), rejectedMnt: num(r.rejectedMnt) }));
    },
  };
}
