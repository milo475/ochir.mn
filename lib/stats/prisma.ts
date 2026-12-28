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
    // Эрэмбэлсэн дарааллаар: зэрэг ирсэн хоёр хүсэлт бие биенийхээ мөрийг хүлээж гацахгүй (deadlock)
    async bumpMany(keys, day) {
      const list = [...new Set(keys)].sort();
      if (!list.length) return;
      const db = await getPrisma();
      await db.$executeRaw`INSERT INTO "DailyStat" ("day", "key", "count") SELECT ${day}, k, 1 FROM unnest(${list}::text[]) AS k ORDER BY k ON CONFLICT ("day", "key") DO UPDATE SET "count" = "DailyStat"."count" + 1`;
    },
    async since() {
      const db = await getPrisma();
      const first = async (prefix: string) => (await db.dailyStat.aggregate({ _min: { day: true }, where: { key: { startsWith: prefix } } }))._min.day;
      const [view, entry] = await Promise.all([first("view:"), first("entry:")]);
      return { view, entry };
    },
    async pruneSearches(beforeDay) {
      const db = await getPrisma();
      await db.dailyStat.deleteMany({ where: { day: { lt: beforeDay }, OR: [{ key: { startsWith: "search:" } }, { key: { startsWith: "miss:" } }] } });
    },
    async range(fromDay, toDay) {
      const db = await getPrisma();
      const rows = await db.dailyStat.findMany({ where: { day: { gte: fromDay, lte: toDay } } });
      return rows.map((r) => ({ day: r.day, key: r.key as StatKey, count: r.count }));
    },
  };
}
