import { describe, expect, it } from "vitest";
import { gomdolConfig } from "@/lib/gomdol/config";
import { GOMDOL_ARTICLES, gomdolRequiredIds } from "@/lib/gomdol/selection";
import { COMPLAINT_TYPES, DEMANDS_FOR, complaintInputZ, inputError } from "@/lib/gomdol/types";

describe("GOMDOL_ARTICLES — төрөл бүрийн хуулийн зүйлс", () => {
  it("бүх төрөлд жагсаалттай, id хэлбэр зөв, давхардалгүй", () => {
    for (const t of COMPLAINT_TYPES) {
      const ids = GOMDOL_ARTICLES[t];
      expect(ids.length, t).toBeGreaterThan(5);
      for (const id of ids) expect(id).toMatch(/^(IH|HT|HEHT|DT|HHT)-\d+[¹²³]?$/);
      expect(new Set(ids).size, t).toBe(ids.length);
    }
  });

  it("ажил олгогч — Хөдөлмөрийн хууль (цалин, цуцлах, маргаан), хэрэглэгчийн эрх биш", () => {
    const ids = GOMDOL_ARTICLES.employment;
    for (const id of ["HT-104", "HT-80", "HT-82", "HT-154", "HT-156", "HT-158", "HT-162"]) expect(ids).toContain(id);
    expect(ids.some((x) => x.startsWith("HEHT-") || x.startsWith("IH-"))).toBe(false);
  });

  it("дэлгүүр — худалдах гэрээ, хэрэглэгчийн эрх (шүүх 8, байгууллага 16)", () => {
    const ids = GOMDOL_ARTICLES.shop;
    for (const id of ["IH-254", "IH-256", "HEHT-6", "HEHT-8", "HEHT-15", "HEHT-16"]) expect(ids).toContain(id);
  });

  it("даатгал — Даатгалын хууль, зохицуулах хороо, арбитр (82¹); утас — ХХТ 9, 26, 31", () => {
    for (const id of ["DT-8", "DT-13", "DT-82", "DT-82¹", "IH-431"]) expect(GOMDOL_ARTICLES.insurance).toContain(id);
    for (const id of ["HHT-9", "HHT-26", "HHT-31"]) expect(GOMDOL_ARTICLES.telecom).toContain(id);
  });

  it("gomdolRequiredIds — бүх төрлийн нэгдэл", () => {
    const all = gomdolRequiredIds();
    expect(new Set(all).size).toBe(all.length);
    expect(all).toEqual(expect.arrayContaining(["HT-154", "HEHT-16", "DT-82¹", "IH-343"]));
  });
});

describe("complaintInputZ — маягтын шалгалт", () => {
  const ok = {
    type: "shop",
    recipient: "  Утасны дэлгүүр  ",
    facts: "2026 оны 12 сарын 1-нд 450 000 төгрөгөөр утас худалдаж авсан. Гурав хоногийн дараа дэлгэц нь асахаа больсон.",
    demands: ["replace", "replace"],
    demandOther: "",
    evidence: "Төлбөрийн баримт",
  };

  it("зөв мэдээллийг цэвэрлэж хүлээж авна", () => {
    const r = complaintInputZ.safeParse(ok);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.recipient).toBe("Утасны дэлгүүр");
      expect(r.data.demands).toEqual(["replace"]);
    }
  });

  it("богино тайлбар, шаардлагагүй, «бусад»-ыг бичээгүйг татгалзана — монгол алдаатай", () => {
    const short = complaintInputZ.safeParse({ ...ok, facts: "Утас эвдэрсэн" });
    expect(short.success).toBe(false);
    if (!short.success) expect(inputError(short.error)).toMatch(/болсон явдлаа/i);
    const none = complaintInputZ.safeParse({ ...ok, demands: [] });
    expect(none.success).toBe(false);
    if (!none.success) expect(inputError(none.error)).toMatch(/юу хүсч/i);
    const other = complaintInputZ.safeParse({ ...ok, demands: ["other"], demandOther: " " });
    expect(other.success).toBe(false);
    if (!other.success) expect(inputError(other.error)).toMatch(/бусад/i);
  });

  it("тухайн төрөлд байхгүй шаардлагыг татгалзана", () => {
    expect(DEMANDS_FOR.employment).not.toContain("replace");
    expect(complaintInputZ.safeParse({ ...ok, type: "employment", demands: ["replace"] }).success).toBe(false);
  });
});

describe("gomdolConfig", () => {
  it("анхдагч: 15 000₮ (12/16), v2 нээлттэй, хаалттай; env-ээр өөрчилнө; GOMDOL_V2=0 бол v1", () => {
    expect(gomdolConfig({})).toMatchObject({ priceMnt: 15000, enabled: false, v2: true });
    expect(gomdolConfig({ GOMDOL_V2: "0" }).v2).toBe(false);
    expect(gomdolConfig({ GOMDOL_PRICE_MNT: "12000", GOMDOL_ENABLED: "1" })).toMatchObject({ priceMnt: 12000, enabled: true });
    expect(gomdolConfig({ GOMDOL_PRICE_MNT: "abc" }).priceMnt).toBe(15000);
    expect(gomdolConfig({ GOMDOL_MODEL: "m1", GEREE_MODEL: "m2" }).model).toBe("m1");
    expect(gomdolConfig({ GEREE_MODEL: "m2" }).model).toBe("m2");
  });
});

describe("v2: хуулийн сангийн нэмэлт (2026-12-16)", () => {
  it("ИХШХШТХ (lawId 302) эх сурвалжид байна", async () => {
    const { LAW_SOURCES } = await import("@/lib/geree/laws/sources");
    const s = LAW_SOURCES.find((x) => x.code === "IHSH");
    expect(s?.lawId).toBe("302");
    expect(s?.minArticles).toBe(150);
    expect(s?.url).toBe("https://legalinfo.mn/mn/detail?lawId=302");
  });

  it("хөөн хэлэлцэх хугацаа (ИХ 75, 76) — ажил олгогчоос бусад төрөлд; түрээсэд 298", () => {
    expect(gomdolRequiredIds()).toContain("IH-75");
    for (const t of COMPLAINT_TYPES.filter((x) => x !== "employment")) {
      expect(GOMDOL_ARTICLES[t], t).toContain("IH-75");
      expect(GOMDOL_ARTICLES[t], t).toContain("IH-76");
    }
    expect(GOMDOL_ARTICLES.employment).not.toContain("IH-75");
    expect(GOMDOL_ARTICLES.rental).toContain("IH-298");
  });

  it("процессын зүйлс заавал биш — нээлттэй эсэхэд нөлөөлөхгүй", async () => {
    const { PROCEDURE_ARTICLES } = await import("@/lib/gomdol/selection");
    expect(PROCEDURE_ARTICLES).toEqual(["IHSH-14", "IHSH-62", "IHSH-65", "IHSH-75¹"]);
    expect(gomdolRequiredIds().some((id) => id.startsWith("IHSH-"))).toBe(false);
  });
});
