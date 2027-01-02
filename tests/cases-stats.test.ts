import { describe, expect, it } from "vitest";
import { groupStat, MIN_SHOWN, percents } from "@/lib/cases/stats";
import type { CourtDecision, Outcome } from "@/lib/cases/types";

const d = (id: number, outcome: Outcome | null, date = "2026-03-01"): CourtDecision => ({ id, types: [4], court: "Шүүх", number: String(id), date, outcome, awardedMnt: null, rejectedMnt: null, laws: [], tags: [], appealed: false });

describe("шүүхийн шийдвэрийн тоо", () => {
  it("хувиудын нийлбэр яг 100", () => {
    expect(percents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(percents([2, 1])).toEqual([67, 33]);
    expect(percents([0, 0])).toEqual([0, 0]);
    expect(percents([5, 0, 0, 0, 0])).toEqual([100, 0, 0, 0, 0]);
    for (const c of [[7, 13, 29, 3, 1], [1, 2, 3, 4, 5], [33, 33, 34, 0, 1]]) expect(percents(c).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("цөөн шийдвэртэй бүлгийг харуулахгүй, тодорхойгүй үр дүнг тоолохгүй", () => {
    const few = Array.from({ length: MIN_SHOWN - 1 }, (_, i) => d(i, "granted"));
    expect(groupStat({ id: "loan", label: "Зээл" }, [...few, d(900, "other"), d(901, null)])).toBeNull();
    const pool = [...few, d(100, "dismissed", "2025-12-31"), d(101, "settled"), d(102, "admitted", "2027-01-02"), d(900, "other")];
    const s = groupStat({ id: "loan", label: "Зээл" }, pool)!;
    expect(s.total).toBe(MIN_SHOWN + 2);
    expect(s.granted + s.partial + s.dismissed + s.agreed + s.withdrawn).toBe(100);
    expect(s.agreed).toBeGreaterThan(s.dismissed);
    expect([s.from, s.to]).toEqual(["2025-12-31", "2027-01-02"]);
  });
});
