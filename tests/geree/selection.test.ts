import { describe, expect, it } from "vitest";
import { articlesForBasis, CHECKLISTS, RELEVANT_ARTICLES, requiredArticleIds } from "@/lib/geree/laws/selection";
import type { LawArticleData } from "@/lib/geree/types";

// Орон сууц захиалгын гэрээ Иргэний хуульд нэрлэгдээгүй: сууц баригдаж байгаа бол шүүх ажил гүйцэтгэх
// гэрээ (ИХ 343), гэрээ байгуулахад сууц бий болсон байсан бол худалдах-худалдан авах гэрээ (ИХ 243) гэж
// үздэг — нэг тайланд хоёр бүлгийг холихгүй
describe("articlesForBasis — орон сууц захиалгад нэг л бүлэг", () => {
  const art = (id: string): LawArticleData => ({ id, lawCode: id.startsWith("ZG") ? "ZG406" : "IH", number: id.split("-")[1]!, title: "", paragraphs: [], text: "", sourceUrl: "u" });
  const list = ["IH-232", "IH-243", "IH-251", "IH-261", "IH-343", "IH-350", "IH-353", "ZG406-1"].map(art);
  const ids = (a: LawArticleData[]) => a.map((x) => x.id);

  it("work (баригдаж байгаа / тодорхойгүй) — худалдах гэрээний 243–262-ыг хасна", () => {
    expect(ids(articlesForBasis("apartment", "work", list))).toEqual(["IH-232", "IH-343", "IH-350", "IH-353", "ZG406-1"]);
    expect(ids(articlesForBasis("apartment", undefined, list))).toEqual(["IH-232", "IH-343", "IH-350", "IH-353", "ZG406-1"]);
  });

  it("sale (сууц аль хэдийн бий) — ажил гүйцэтгэх гэрээний 343–359-ийг хасна", () => {
    expect(ids(articlesForBasis("apartment", "sale", list))).toEqual(["IH-232", "IH-243", "IH-251", "IH-261", "ZG406-1"]);
  });

  it("бусад төрөлд өөрчлөхгүй", () => {
    expect(ids(articlesForBasis("vehicle", "work", list))).toEqual(ids(list));
  });
});
import { LAW_SOURCES, lawTitle } from "@/lib/geree/laws/sources";
import { CONTRACT_TYPE_LABEL, CONTRACT_TYPES, type ContractType } from "@/lib/geree/types";

describe("хуулийн эх сурвалж", () => {
  it("legalinfo.mn-ийн хаяг, код давхцахгүй", () => {
    const codes = LAW_SOURCES.map((s) => s.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const s of LAW_SOURCES) {
      expect(s.url).toBe(`https://legalinfo.mn/mn/detail?lawId=${s.lawId}`);
      expect(s.minArticles).toBeGreaterThan(0);
      expect(lawTitle(s.code)).toBe(s.title);
    }
  });
});

describe("төрөл бүрийн заалт, шалгах жагсаалт", () => {
  const known = new Set(LAW_SOURCES.map((s) => s.code));

  it("id бүр зөв хэлбэртэй, мэдэгдэх хуульд хамаарна", () => {
    for (const t of CONTRACT_TYPES) {
      for (const id of RELEVANT_ARTICLES[t]) {
        expect(id).toMatch(/^(IH|HT|HEHT|ZG406|DT|HHT)-\d+(\/\d+)?$/);
        expect(known.has(id.split("-")[0] as never)).toBe(true);
      }
    }
  });

  it("төрөл бүрт дор хаяж 1 заалт, 5 шалгах зүйл", () => {
    for (const t of CONTRACT_TYPES) {
      expect(RELEVANT_ARTICLES[t].length).toBeGreaterThanOrEqual(1);
      expect(CHECKLISTS[t].length).toBeGreaterThanOrEqual(5);
      expect(new Set(RELEVANT_ARTICLES[t]).size).toBe(RELEVANT_ARTICLES[t].length);
    }
  });

  it("«Бусад» нь гэрээний ерөнхий заалтуудыг агуулна", () => {
    for (const id of ["IH-189", "IH-200", "IH-202", "IH-232"]) expect(RELEVANT_ARTICLES.other).toContain(id);
  });

  it("шалгах жагсаалт хуулийн мэдэгдэл биш", () => {
    for (const t of CONTRACT_TYPES) for (const item of CHECKLISTS[t]) expect(item).not.toMatch(/хуульд заасан/i);
  });

  it("requiredArticleIds давхардалгүй, бүх төрлийг хамарна", () => {
    const req = requiredArticleIds();
    expect(new Set(req).size).toBe(req.length);
    for (const t of CONTRACT_TYPES) for (const id of RELEVANT_ARTICLES[t]) expect(req).toContain(id);
  });
});

// Хэрэглэгчийн хүсэлт (2026-12-14): байр, газар худалдах; засвар, ажил гүйцэтгэх; сургалт, агентлаг; даатгал;
// утас, интернэт — бүлэг бүрийг legalinfo.mn-ийн текстийг уншиж сонгосон
describe("шинэ гэрээний төрлүүд", () => {
  const ih = (...n: number[]) => n.map((x) => `IH-${x}`);
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const expectAll = (t: ContractType, ids: string[]) => {
    for (const id of ids) expect(RELEVANT_ARTICLES[t], `${t} ${id}`).toContain(id);
  };

  it("нэрс", () => {
    expect(CONTRACT_TYPE_LABEL).toMatchObject({
      property: "Байр, газар худалдах",
      work: "Засвар, ажил гүйцэтгэх",
      service: "Сургалт, агентлаг",
      insurance: "Даатгал",
      telecom: "Утас, интернэт",
    });
    expect(CONTRACT_TYPES.at(-1)).toBe("other");
  });

  it("байр, газар: хэлбэр, дундын/гэр бүлийн өмч, эрх шилжүүлэх, бүртгэл, худалдах ба зээлээр худалдах", () => {
    expectAll("property", ih(42, 108, 109, 128, 183, 185, 243, 245, 250, 251, 252, 254, 255, 257, 261, 262, 263, 264));
    expect(RELEVANT_ARTICLES.property).not.toContain("IH-343");
  });

  it("засвар, ажил гүйцэтгэх: ИХ 343–357", () => {
    expectAll("work", ih(...range(343, 357)));
  });

  it("сургалт, агентлаг: хөлсөөр ажиллах, аялал жуулчлал, даалгавар, зуучлал", () => {
    expectAll("service", ih(359, 360, 364, 365, 367, ...range(370, 379), 399, 400, 401, 405, 410, 411));
  });

  it("даатгал: ИХ 431–444 (нийгмийн даатгал 442-оос бусад), Даатгалын тухай 3, 8, 9, 10, 52", () => {
    expectAll("insurance", [...ih(...range(431, 441), 443, 444), "DT-3", "DT-8", "DT-9", "DT-10", "DT-52"]);
    expect(RELEVANT_ARTICLES.insurance).not.toContain("IH-442");
  });

  it("утас, интернэт: Харилцаа холбооны тухай 24, 25, 26, 31; стандарт нөхцөл", () => {
    expectAll("telecom", ["HHT-24", "HHT-25", "HHT-26", "HHT-31", "IH-200", "IH-201", "IH-202"]);
  });

  it("Хэрэглэгчийн эрхийг хамгаалах тухай хууль — байгууллагаас бараа, ажил, үйлчилгээ авдаг төрлүүдэд л", () => {
    const has = (t: ContractType) => RELEVANT_ARTICLES[t].some((id) => id.startsWith("HEHT-"));
    expect(CONTRACT_TYPES.filter(has)).toEqual(["apartment", "property", "vehicle", "work", "service", "telecom", "other"]);
    for (const id of ["HEHT-3", "HEHT-6", "HEHT-11", "HEHT-15"]) expect(RELEVANT_ARTICLES.work).toContain(id);
  });
});
