import { describe, expect, it } from "vitest";
import { UB_DISTRICTS, courtsFor } from "@/lib/gomdol/v2/courts";
import { FEE_SOURCE, NON_PROPERTY_FEE_MNT, courtFeeMnt } from "@/lib/gomdol/v2/fee";

describe("courtFeeMnt — Улсын тэмдэгтийн хураамжийн тухай хуулийн 7.1.1 (legalinfo.mn, 2026-12-16)", () => {
  it.each([
    [0, 4550],
    [130000, 4550],
    [130001, 4550],
    [450000, 14150],
    [650000, 20150],
    [650001, 20150],
    [1300000, 35750],
    [13000000, 222950],
    [20000000, 257950],
  ])("%i₮ → %i₮", (value, fee) => {
    expect(courtFeeMnt(value)).toBe(fee);
  });

  it("эд хөрөнгийн бус нэхэмжлэл 70 200₮ (7.1.2); эх сурвалж, огноотой", () => {
    expect(NON_PROPERTY_FEE_MNT).toBe(70200);
    expect(FEE_SOURCE).toMatchObject({ paragraph: "7.1.1", checked: "2026-12-16", url: "https://legalinfo.mn/mn/detail?lawId=515" });
  });

  it("сөрөг, бутархай утга зөвшөөрөхгүй", () => {
    expect(() => courtFeeMnt(-1)).toThrow();
    expect(() => courtFeeMnt(1.5)).toThrow();
  });
});

describe("courtsFor — Шүүх байгуулах тухай хууль (2024), legalinfo.mn 2026-12-16", () => {
  it("Улаанбаатарын 9 дүүрэг", () => {
    expect(UB_DISTRICTS).toEqual(["Баянгол", "Баянзүрх", "Багануур", "Багахангай", "Налайх", "Сонгинохайрхан", "Сүхбаатар", "Хан-Уул", "Чингэлтэй"]);
  });

  it("зүүн тойрог: Баянзүрх, Сүхбаатар, Чингэлтэй — хялбар ажиллагааны шүүхтэй", () => {
    for (const d of ["Баянзүрх", "Сүхбаатар", "Чингэлтэй"] as const) {
      expect(courtsFor(d)).toEqual({
        civil: "Баянзүрх, Сүхбаатар, Чингэлтэй дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх",
        simplified: "Дүүргийн Эрүү, Иргэний хэргийн хялбар ажиллагааны анхан шатны тойргийн шүүх",
      });
    }
  });

  it("баруун тойрог: Баянгол, Хан-Уул, Сонгинохайрхан", () => {
    expect(courtsFor("Хан-Уул")?.civil).toBe("Баянгол, Хан-Уул, Сонгинохайрхан дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх");
    expect(courtsFor("Сонгинохайрхан")?.simplified).toBe("Дүүргийн Эрүү, Иргэний хэргийн хялбар ажиллагааны анхан шатны тойргийн шүүх");
  });

  it("Налайх, Багахангай, Багануур — хялбар ажиллагааны шүүхгүй; бусад нутаг → null", () => {
    expect(courtsFor("Налайх")).toEqual({ civil: "Багахангай, Налайх дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх", simplified: null });
    expect(courtsFor("Багахангай")?.civil).toBe("Багахангай, Налайх дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх");
    expect(courtsFor("Багануур")).toEqual({ civil: "Багануур дүүргийн Иргэний хэргийн анхан шатны шүүх", simplified: null });
    expect(courtsFor("other")).toBeNull();
  });
});
