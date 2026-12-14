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
import { CONTRACT_TYPES } from "@/lib/geree/types";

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
        expect(id).toMatch(/^(IH|HT|HEHT|ZG406)-\d+(\/\d+)?$/);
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
