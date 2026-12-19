import type { PrismaClient } from "@prisma/client";
import type { StatKey, StatsStore } from "@/lib/stats/stats";

/** DailyStat хүснэгт — нэг мөр = нэг өдөр, нэг түлхүүрийн нийлбэр */
export function prismaStats(getPrisma: () => Promise<PrismaClient>): StatsStore {
  return {
    // Нэг атомик SQL: өдрийн мөр анх үүсэх агшинд зэрэг ирсэн тоо алдагдахгүй (Prisma-гийн upsert-д unique алдаа гарч болдог)
    async bump(key, day) {
      const db = await getPrisma();
      await db.$executeRaw`INSERT INTO "DailyStat" ("day", "key", "count") VALUES (${day}, ${key}, 1) ON CONFLICT ("day", "key") DO UPDATE SET "count" = "DailyStat"."count" + 1`;
    },
    async range(fromDay, toDay) {
      const db = await getPrisma();
      const rows = await db.dailyStat.findMany({ where: { day: { gte: fromDay, lte: toDay } } });
      return rows.map((r) => ({ day: r.day, key: r.key as StatKey, count: r.count }));
    },
  };
}
