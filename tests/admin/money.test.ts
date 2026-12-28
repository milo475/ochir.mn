import { describe, expect, it } from "vitest";
import { RANGES, buckets, moneyReport, niceTicks, type MoneyOrder } from "@/lib/admin/money";

const RATE = 3600;
const now = new Date("2026-12-23T04:00:00Z"); // УБ 12:00
const order = (o: Partial<MoneyOrder>): MoneyOrder => ({
  id: "x",
  svc: "geree",
  model: "claude-opus-5-5",
  paidAt: new Date("2026-12-23T02:00:00Z"),
  priceMnt: 15000,
  usage: { inputTokens: 1, outputTokens: 1, costUsd: 0.5 },
  refundedAt: null,
  test: false,
  ...o,
});

describe("орлого, AI зардал, ашиг", () => {
  it("орлогоос AI зардлыг хасаад ашиг гарна; өдрийг Улаанбаатарын цагаар", () => {
    const r = moneyReport(
      [
        order({}),
        order({ svc: "margaan", priceMnt: 25000, usage: { inputTokens: 1, outputTokens: 1, costUsd: 1 } }),
        // УБ-ын 12/22-ны 23:30 — UTC-ээр мөн 12/22
        order({ paidAt: new Date("2026-12-22T15:30:00Z") }),
        // УБ-ын 12/23-ны 00:30 — UTC-ээр 12/22
        order({ paidAt: new Date("2026-12-22T16:30:00Z") }),
      ],
      "7",
      now,
      RATE,
    );
    expect(r.rows).toHaveLength(7);
    expect(r.rows.at(-1)).toMatchObject({ key: "2026-12-23", orders: 3, revenue: 55000, ai: 7200, profit: 47800 });
    expect(r.rows.at(-2)).toMatchObject({ key: "2026-12-22", orders: 1, revenue: 15000, ai: 1800, profit: 13200 });
    expect(r.rows[0]).toMatchObject({ key: "2026-12-17", orders: 0, revenue: 0, ai: 0, profit: 0 });
    expect(r.total).toMatchObject({ orders: 4, revenue: 70000, ai: 9000, profit: 61000 });
    expect(r.services.map((s) => [s.svc, s.revenue])).toEqual([
      ["geree", 45000],
      ["margaan", 25000],
      ["gomdol", 0],
      ["bichuuleh", 0],
    ]);
  });

  it("буцаасан нь орлого биш, AI зардал нь үлдэнэ — ашиг хасах гарч болно", () => {
    const r = moneyReport([order({ refundedAt: now })], "7", now, RATE);
    expect(r.total).toMatchObject({ orders: 1, refunded: 1, revenue: 0, ai: 1800, profit: -1800 });
  });

  it("туршилт орлогод ороогүй, зардлыг нь тусад нь", () => {
    const r = moneyReport([order({ test: true, usage: { inputTokens: 1, outputTokens: 1, costUsd: 2 } })], "7", now, RATE);
    expect(r.total).toMatchObject({ orders: 0, revenue: 0, ai: 0, profit: 0 });
    expect(r.testAi).toBe(7200);
  });

  it("өдрүүдийн, үйлчилгээний нийлбэр нийт дүнтэй яг тэнцэнэ (тоймлолтоос 1₮ зөрөхгүй)", () => {
    const list = Array.from({ length: 40 }, (_, i) =>
      order({ svc: (["geree", "margaan", "gomdol"] as const)[i % 3]!, paidAt: new Date(now.getTime() - (i % 7) * 86_400_000), usage: { inputTokens: 1, outputTokens: 1, costUsd: 0.3333 + i / 7000 } }),
    );
    const r = moneyReport(list, "7", now, 3625.47);
    for (const part of [r.rows, r.services]) {
      expect(part.reduce((a, x) => a + x.ai, 0)).toBe(r.total.ai);
      expect(part.reduce((a, x) => a + x.profit, 0)).toBe(r.total.profit);
    }
  });

  it("өртөг нь тодорхойгүйг нуухгүй: ойролцоо, мэдэгдэхгүйн тоо", () => {
    const old = moneyReport([order({ usage: { inputTokens: 100_000, outputTokens: 10_000 } })], "7", now, RATE);
    expect(old.total).toMatchObject({ ai: 2160, approx: true });
    const unknown = moneyReport([order({ model: "unknown", usage: { inputTokens: 1, outputTokens: 1 } })], "7", now, RATE);
    expect(unknown.unknownCost).toBe(1);
  });

  it("хугацаанууд: 7, 30 хоног өдрөөр; 12 сар сараар", () => {
    expect(Object.keys(RANGES)).toEqual(["7", "30", "12m"]);
    expect(buckets("30", now)).toHaveLength(30);
    const m = buckets("12m", now);
    expect([m.length, m[0]!.key, m.at(-1)!.key]).toEqual([12, "2026-01", "2026-12"]);
    const r = moneyReport([order({}), order({ paidAt: new Date("2026-03-05T00:00:00Z") }), order({ paidAt: new Date("2025-12-05T00:00:00Z") })], "12m", now, RATE);
    expect(r.total.orders).toBe(2);
    expect(r.rows.find((x) => x.key === "2026-03")!.revenue).toBe(15000);
  });

  it("тэнхлэгийн хуваарь: 0-г багтаана, бүх утгыг багтаана, бүхэл тоо", () => {
    for (const [lo, hi] of [[0, 55000], [-1800, 0], [-3000, 47000], [0, 0], [0, 1], [0, 1_234_567]] as const) {
      const t = niceTicks(lo, hi);
      expect(t).toContain(0);
      expect(t[0]!).toBeLessThanOrEqual(lo);
      expect(t.at(-1)!).toBeGreaterThanOrEqual(hi);
      expect(t.length).toBeGreaterThanOrEqual(2);
      expect(t.length).toBeLessThanOrEqual(6);
      expect(t.every(Number.isInteger)).toBe(true);
    }
  });
});
