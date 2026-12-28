import { describe, expect, it } from "vitest";
import { bumpSafe, isClientKey, memoryStats, pruneSearches, statDay, statHour, statPage, type StatsStore } from "@/lib/stats/stats";

describe("statDay — Улаанбаатарын өдөр", () => {
  it("UTC 15:59 нь тухайн өдөр, 16:30 нь дараагийн өдөр", () => {
    expect(statDay(new Date("2026-12-19T15:59:00Z"))).toBe("2026-12-19");
    expect(statDay(new Date("2026-12-19T16:30:00Z"))).toBe("2026-12-20");
  });
});

describe("statHour, statPage", () => {
  it("цаг Улаанбаатараар, шөнө дунд «00»", () => {
    expect(statHour(new Date("2026-12-19T16:30:00Z"))).toBe("00");
    expect(statHour(new Date("2026-12-19T15:59:00Z"))).toBe("23");
  });
  it("нууц линкийн token, дугаар хэзээ ч гарахгүй", () => {
    for (const p of ["/geree/AbC_123-secret", "/geree/AbC/print", "/geree/r/ck123", "/geree/"]) expect(statPage(p)).toBe(p === "/geree/" ? "/geree" : "/geree/*");
    expect(statPage("/geree-bichuuleh/tok")).toBe("/geree-bichuuleh/*");
  });
  it("админ, байхгүй хуудас тоологдохгүй", () => {
    for (const p of ["/admin", "/admin/stats", "/baihgui", "/geree-x", "/*", "//geree"]) expect(statPage(p)).toBeNull();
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

describe("pruneSearches", () => {
  it("90 хоногоос хуучин хайсан үгийг л устгана, бусад тоо үлдэнэ", async () => {
    const s = memoryStats();
    for (const day of ["2026-09-28", "2026-09-29", "2026-12-28"]) await s.bumpMany(["search:төлбөр", "miss:виз", "view:/faq"], day);
    await pruneSearches(s, new Date("2026-12-28T04:00:00Z"));
    const left = (await s.range("2000-01-01", "2100-01-01")).map((r) => `${r.day} ${r.key}`);
    expect(left).toContain("2026-09-28 view:/faq");
    expect(left.filter((x) => /search|miss/.test(x)).map((x) => x.slice(0, 10))).toEqual(["2026-09-29", "2026-09-29", "2026-12-28", "2026-12-28"]);
  });
});

describe("bumpSafe — тоолуурын алдаа урсгалыг зогсоохгүй", () => {
  it("bump throw хийсэн ч, store байхгүй ч resolve болно", async () => {
    const broken: StatsStore = {
      bump: async () => {
        throw new Error("db down");
      },
      range: async () => [],
      bumpMany: async () => undefined,
      since: async () => ({ view: null, entry: null }),
      pruneSearches: async () => undefined,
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
