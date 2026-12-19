import type { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prismaStats } from "@/lib/stats/prisma";

/** DB-гүйгээр: bump нэг атомик SQL (INSERT … ON CONFLICT … DO UPDATE) явуулж байгааг шалгана */
function fakeDb() {
  const calls: { sql: string; values: unknown[] }[] = [];
  const db = {
    $executeRaw: async (strings: TemplateStringsArray, ...values: unknown[]) => {
      calls.push({ sql: strings.join("?").replace(/\s+/g, " ").trim(), values });
      return 1;
    },
    dailyStat: {
      upsert: async () => {
        throw new Error("upsert must not be used (race on first insert)");
      },
      findMany: async () => [{ day: "2026-12-20", key: "view:/gomdol", count: 3 }],
    },
  };
  return { calls, db: db as unknown as PrismaClient };
}

describe("prismaStats", () => {
  it("bump — өдрийн мөр анх үүсэхэд зэрэг ирсэн тоо алдагдахгүй: нэг атомик upsert", async () => {
    const f = fakeDb();
    await prismaStats(async () => f.db).bump("view:/gomdol", "2026-12-20");
    expect(f.calls).toHaveLength(1);
    expect(f.calls[0]!.sql).toBe(
      'INSERT INTO "DailyStat" ("day", "key", "count") VALUES (?, ?, 1) ON CONFLICT ("day", "key") DO UPDATE SET "count" = "DailyStat"."count" + 1',
    );
    expect(f.calls[0]!.values).toEqual(["2026-12-20", "view:/gomdol"]);
  });

  it("range — хугацааны мөрүүд", async () => {
    const f = fakeDb();
    expect(await prismaStats(async () => f.db).range("2026-12-07", "2026-12-20")).toEqual([{ day: "2026-12-20", key: "view:/gomdol", count: 3 }]);
  });
});
