import { describe, expect, it } from "vitest";
import { bumpSafe, isClientKey, memoryStats, statDay, type StatsStore } from "@/lib/stats/stats";

describe("statDay — Улаанбаатарын өдөр", () => {
  it("UTC 15:59 нь тухайн өдөр, 16:30 нь дараагийн өдөр", () => {
    expect(statDay(new Date("2026-12-19T15:59:00Z"))).toBe("2026-12-19");
    expect(statDay(new Date("2026-12-19T16:30:00Z"))).toBe("2026-12-20");
  });
});

describe("isClientKey — хөтчөөс зөвхөн нээсэн, эхэлсэн", () => {
  it("зөвшөөрөгдсөн хуудас, эхлэх алхам", () => {
    for (const k of ["view:/gomdol", "view:/", "margaan:start"]) expect(isClientKey(k)).toBe(true);
  });
  it("серверийн алхам, бусад хуудас, хуурамч утга", () => {
    for (const k of ["gomdol:paid", "geree:created", "view:/admin", "view:/gomdol?x=1", 42, null]) expect(isClientKey(k)).toBe(false);
  });
  it("«Танд юу тохиолдов?» нүүр рүү шилжсэн (12/19) — хуучин замаар тоолохгүй", () => {
    expect(isClientKey("view:/services/huvi-hund")).toBe(false);
    expect(isClientKey("view:/")).toBe(true);
  });
});

describe("memoryStats", () => {
  it("өдөр, түлхүүрээр нэмж, хугацаагаар уншина", async () => {
    const s = memoryStats();
    for (let i = 0; i < 3; i++) await s.bump("view:/gomdol", "2026-12-19");
    await s.bump("view:/gomdol", "2026-12-20");
    expect(await s.range("2026-12-19", "2026-12-19")).toEqual([{ day: "2026-12-19", key: "view:/gomdol", count: 3 }]);
    expect(await s.range("2026-12-18", "2026-12-20")).toHaveLength(2);
  });
});

describe("bumpSafe — тоолуурын алдаа урсгалыг зогсоохгүй", () => {
  it("bump throw хийсэн ч, store байхгүй ч resolve болно", async () => {
    const broken: StatsStore = {
      bump: async () => {
        throw new Error("db down");
      },
      range: async () => [],
    };
    await expect(bumpSafe(broken, "gomdol:created", new Date())).resolves.toBeUndefined();
    await expect(bumpSafe(undefined, "gomdol:created", new Date())).resolves.toBeUndefined();
  });
  it("хэвийн store-д Улаанбаатарын өдөрт 1 нэмнэ", async () => {
    const s = memoryStats();
    await bumpSafe(s, "geree:paid", new Date("2026-12-19T17:00:00Z"));
    expect(await s.range("2026-12-20", "2026-12-20")).toEqual([{ day: "2026-12-20", key: "geree:paid", count: 1 }]);
  });
});
