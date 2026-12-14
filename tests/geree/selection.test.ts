import { describe, expect, it } from "vitest";
import { CHECKLISTS, RELEVANT_ARTICLES, requiredArticleIds } from "@/lib/geree/laws/selection";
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
