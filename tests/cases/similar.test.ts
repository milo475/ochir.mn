import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { lawsText, SimilarCasesView } from "@/components/gomdol/v2/SimilarCases";
import { caseQuery, rank } from "@/lib/cases/similar";
import type { CourtDecision } from "@/lib/cases/types";

const dec = (id: number, over: Partial<CourtDecision> = {}): CourtDecision => ({ id, types: [7], court: "Ш шүүх", number: `1/ШШ2026/${id}`, date: "2026-01-01", outcome: "granted", awardedMnt: null, rejectedMnt: null, laws: ["IH-318.1"], tags: ["rent"], appealed: false, ...over });
const crowd = Array.from({ length: 40 }, (_, i) => dec(i + 1, { outcome: i % 2 ? "granted" : "partial" }));
const q = caseQuery("rental", "Түрээслүүлэгч барьцаа мөнгө буцааж өгөхгүй байна", ["IH-302.1"])!;

describe("төстэй шийдвэр", () => {
  it("ховор давхцал (барьцаа, 302.1) нийтлэгээс (318.1, түрээс) илүү", () => {
    const r = rank([...crowd, dec(100, { laws: ["IH-302.1"], tags: ["deposit", "refund"], awardedMnt: 800000 })], q);
    expect(r.cases[0]).toMatchObject({ id: 100, same: ["барьцаа мөнгө", "мөнгөө буцааж авах"], url: "https://shuukh.mn/single_case/100?id=1&court_cat=1&bb=1" });
  });
  it("зөвхөн ялсан хэргийг үзүүлэхгүй: ялагдсан нь байвал хамт", () => {
    const near = { laws: ["IH-302.1"], tags: ["deposit"] };
    const r = rank([...crowd, ...[1, 2, 3, 4].map((i) => dec(100 + i, near)), dec(200, { laws: ["IH-302.1"], outcome: "dismissed" })], q);
    expect(r.cases.map((c) => c.outcome)).toContain("dismissed");
    expect(r.cases).toHaveLength(3);
  });
  it("ялгаж чадаагүй, хамааралгүй шийдвэр гарахгүй; цөөн бол хувь хэлэхгүй", () => {
    const r = rank([dec(1, { outcome: "other", tags: ["deposit"] }), dec(2, { outcome: null, tags: ["deposit"] }), dec(3, { laws: [], tags: ["car"] })], q);
    expect(r).toEqual({ cases: [], share: null });
    expect(rank([], q)).toEqual({ cases: [], share: null });
  });
  it("хувийн нийлбэр бүх хэргийг хамарна", () => {
    const s = rank([...crowd, dec(90, { outcome: "settled" }), dec(91, { outcome: "admitted" }), dec(92, { outcome: "withdrawn" }), dec(93, { outcome: "dismissed" })], q).share!;
    expect(s.total).toBe(44);
    expect(s.granted + s.partial + s.dismissed + s.agreed + s.withdrawn).toBe(s.total);
  });
  it("shuukh.mn-д тохирох төрөлгүй бол хайхгүй", () => {
    expect(caseQuery("telecom", "x", [])).toBeNull();
    expect(caseQuery("other", "x", [])).toBeNull();
  });
  it("дэлгэц: анхааруулга, линк; хоосон бол юу ч биш", () => {
    const html = renderToStaticMarkup(createElement(SimilarCasesView, { data: rank([...crowd, dec(100, { laws: ["IH-302.1", "IH-232.6"], tags: ["deposit"], awardedMnt: 800000, appealed: true })], q) }));
    expect(html).toContain("яг ингэж шийдэгдэнэ гэсэн үг биш");
    expect(html).toContain("Иргэний хууль 302.1, 232.6");
    expect(html).toContain("Эцсийн шийдвэр нь өөр байж магадгүй");
    expect(html).toContain("no-print");
    expect(renderToStaticMarkup(createElement(SimilarCasesView, { data: { cases: [], share: null } }))).toBe("");
    expect(lawsText(["IH-1.1", "HT-2", "XX-3"])).toBe("Иргэний хууль 1.1; Хөдөлмөрийн тухай хууль 2");
  });
});
