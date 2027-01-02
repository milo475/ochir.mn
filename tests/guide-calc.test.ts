import { describe, expect, it } from "vitest";
import { CALC_LAWS, CALCS, deadlineCalc, feeCalc, overtimeCalc, penaltyCalc, severanceCalc, wagePenaltyCalc } from "@/lib/guide/calc";
import { GUIDE_LAWS } from "@/lib/guide/steps";

describe("тооцоолуур: тогтсон томьёо", () => {
  it("шүүхийн хураамж: хуулийн хүснэгтээр", () => {
    expect(feeCalc(130_000)?.feeMnt).toBe(4_550);
    expect(feeCalc(650_000)?.feeMnt).toBe(4_550 + 15_600);
    expect(feeCalc(5_000_000)?.feeMnt).toBe(35_750 + 59_200);
    expect(feeCalc(20_000_000)?.feeMnt).toBe(222_950 + 35_000);
    expect(feeCalc(0)).toBeNull();
    expect(feeCalc(1.5)).toBeNull();
  });

  it("бага дүнтэй журам: доод хөлсний хоёр утгаар", () => {
    expect(feeCalc(15_840_000)?.size).toBe("small");
    expect(feeCalc(15_840_001)?.size).toBe("unsure");
    expect(feeCalc(20_000_000)?.size).toBe("unsure");
    expect(feeCalc(20_000_001)?.size).toBe("big");
    expect(feeCalc(1_000_000)?.limits).toEqual([15_840_000, 20_000_000]);
  });

  it("гэрээний алданги: өдрийн 0,5 хувь, нийт 50 хувиас хэтрэхгүй", () => {
    expect(penaltyCalc(1_000_000, 0.3, 10)).toEqual({ penaltyMnt: 30_000, usedRate: 0.3, rateCut: false, capped: false, capMnt: 500_000 });
    // Гэрээнд 1 хувь гэсэн ч 0,5-аар
    expect(penaltyCalc(1_000_000, 1, 10)).toMatchObject({ penaltyMnt: 50_000, usedRate: 0.5, rateCut: true, capped: false });
    // 0,5 × 100 хоног = 50 хувь: яг хязгаар дээр
    expect(penaltyCalc(1_000_000, 0.5, 100)).toMatchObject({ penaltyMnt: 500_000, capped: false });
    expect(penaltyCalc(1_000_000, 0.5, 101)).toMatchObject({ penaltyMnt: 500_000, capped: true });
    expect(penaltyCalc(1_000_001, 0.5, 400)?.penaltyMnt).toBe(500_000);
    expect(penaltyCalc(1_000_000, 0, 10)).toBeNull();
    expect(penaltyCalc(1_000_000, 0.3, 0)).toBeNull();
    expect(penaltyCalc(1_000_000, 0.3, 1.5)).toBeNull();
  });

  it("цалингийн алданги: хоногт 0,3 хувь, цалингийн талаас хэтрэхгүй", () => {
    expect(wagePenaltyCalc(2_000_000, 10)).toEqual({ penaltyMnt: 60_000, capped: false, capMnt: 1_000_000 });
    expect(wagePenaltyCalc(2_000_000, 167)).toMatchObject({ penaltyMnt: 1_000_000, capped: true });
    expect(wagePenaltyCalc(2_000_000, 166)).toMatchObject({ penaltyMnt: 996_000, capped: false });
    expect(wagePenaltyCalc(-1, 10)).toBeNull();
  });

  it("тэтгэмж: ажилласан хугацаагаар 1–4 сарын үндсэн цалин", () => {
    expect(severanceCalc(1_500_000, "under")).toEqual({ months: 0, minMnt: 0 });
    expect(severanceCalc(1_500_000, "half")?.minMnt).toBe(1_500_000);
    expect(severanceCalc(1_500_000, "two")?.minMnt).toBe(3_000_000);
    expect(severanceCalc(1_500_000, "five")?.minMnt).toBe(4_500_000);
    expect(severanceCalc(1_500_000, "ten")?.minMnt).toBe(6_000_000);
  });

  it("илүү цаг: 1,5, шөнө 1,2, баярын өдөр 2 дахин", () => {
    expect(overtimeCalc(10_000, 8, "over")).toEqual({ times: 1.5, minMnt: 120_000 });
    expect(overtimeCalc(10_000, 8, "rest")?.minMnt).toBe(120_000);
    expect(overtimeCalc(10_000, 8, "night")?.minMnt).toBe(96_000);
    expect(overtimeCalc(10_000, 8, "holiday")?.minMnt).toBe(160_000);
    expect(overtimeCalc(10_000, 0, "over")).toBeNull();
  });

  it("хугацаа: дараагийн өдрөөс тоолж, амралтын өдөр таарвал өмнөх ажлын өдрийг зөвлөнө", () => {
    // 2027-01-04 (даваа) + 14 = 2027-01-18 (даваа)
    expect(deadlineCalc("appeal", "2027-01-04", "2027-01-04")).toEqual({ days: 14, last: "2027-01-18", safe: "2027-01-18", weekend: false, left: 14 });
    // 2027-01-02 (бямба) + 14 = 2027-01-16 (бямба) → баасан 01-15
    expect(deadlineCalc("appeal", "2027-01-02", "2027-01-10")).toMatchObject({ last: "2027-01-16", safe: "2027-01-15", weekend: true, left: 6 });
    // 2027-01-03 (ням) + 14 = ням → баасан
    expect(deadlineCalc("appeal", "2027-01-03", "2027-01-03")).toMatchObject({ last: "2027-01-17", safe: "2027-01-15", weekend: true });
    expect(deadlineCalc("fired", "2027-01-04", "2027-03-01")).toMatchObject({ days: 30, last: "2027-02-03", left: -26 });
    expect(deadlineCalc("labour", "2026-12-01", "2027-01-02")).toMatchObject({ days: 90, last: "2027-03-01" });
    // Ирээдүйн өдөр, буруу огноо
    expect(deadlineCalc("appeal", "2027-02-01", "2027-01-02")).toBeNull();
    expect(deadlineCalc("appeal", "2027-13-40", "2027-12-31")).toBeNull();
    expect(deadlineCalc("appeal", "өчигдөр", "2027-01-02")).toBeNull();
  });

  it("тооцоолуур бүрийн эшлэл хуулийн бүртгэлд орсон", () => {
    for (const c of CALCS) {
      expect(CALC_LAWS[c].length).toBeGreaterThan(0);
      for (const r of CALC_LAWS[c]) expect(GUIDE_LAWS.calc).toContain(r);
    }
  });
});
