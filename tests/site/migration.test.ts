import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SQL = new URL("../../prisma/migrations/20261219200000_test_orders_delete/migration.sql", import.meta.url);

describe("12/04-ний туршилтын захиалгыг устгах migration", () => {
  it("зөвхөн 2026-12-05-аас өмнөх мөрийг устгана — deploy хүртэл орсон шинэ захиалга хөндөгдөхгүй", () => {
    const statements = readFileSync(SQL, "utf8")
      .split("\n")
      .filter((l) => l.trim() && !l.trim().startsWith("--"))
      .join("\n")
      .trim();
    expect(statements).toBe(`DELETE FROM "Order" WHERE "createdAt" < '2026-12-05T00:00:00Z';`);
  });
});
