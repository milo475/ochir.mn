import type { PrismaClient } from "@prisma/client";
import type { StatKey, StatsStore } from "@/lib/stats/stats";

/** DailyStat хүснэгт — нэг мөр = нэг өдөр, нэг түлхүүрийн нийлбэр */
export function prismaStats(getPrisma: () => Promise<PrismaClient>): StatsStore {
  return {
    async bump(key, day) {
      const db = await getPrisma();
      await db.dailyStat.upsert({
        where: { day_key: { day, key } },
        create: { day, key, count: 1 },
        update: { count: { increment: 1 } },
      });
    },
    async range(fromDay, toDay) {
      const db = await getPrisma();
      const rows = await db.dailyStat.findMany({ where: { day: { gte: fromDay, lte: toDay } } });
      return rows.map((r) => ({ day: r.day, key: r.key as StatKey, count: r.count }));
    },
  };
}
