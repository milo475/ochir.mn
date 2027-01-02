import { describe, expect, it, vi } from "vitest";
import { compose } from "@/lib/bichuuleh/compose";
import { atNumber } from "@/lib/geree/mn";
import type { LawArticleData } from "@/lib/geree/types";
import { citedParagraphs, isLead, parseCite, sameWords } from "@/lib/laws/cite";
import { brokenCites, citeName, citedArticles, lawProblems, lawTexts, opensOn, usesOfLaw, watchCites } from "@/lib/laws/cited";
import snapshot from "@/lib/laws/cited.json";
import type { Library } from "@/lib/laws/library";
import { useName as nameOfUse } from "@/lib/laws/use-name";
import { changedLaw, citedLibrary } from "../bichuuleh/library";

/** Бичиг бүрийн тулгуурласан хууль өөрчлөгдвөл түүнийг л зогсоох хамгаалалт */
const NOW = new Date("2026-12-28T02:00:00Z");
const NEW_YEAR = new Date("2027-01-02T02:00:00Z");
const P = (num: string, text: string) => ({ num, text, notes: [] });
const article = (paragraphs: { num: string; text: string; notes: never[] | string[] }[]): LawArticleData => ({ id: "IH-24", lawCode: "IH", number: "24", title: "", paragraphs: paragraphs as LawArticleData["paragraphs"], text: "", sourceUrl: "" });

describe("эшлэлийн бичлэг", () => {
  it.each([
    ["232.4", "IH", "IH-232", "232.4"],
    ["232", "IH", "IH-232", ""],
    ["HT-49.1", "HT", "HT-49", "49.1"],
    ["IHSH-75¹.1.1", "IHSH", "IHSH-75¹", "75¹.1.1"],
    ["L310-34.1", "L310", "L310-34", "34.1"],
    ["L12695-10.4#1.1", "L12695", "L12695-10.4", "1.1"],
    ["L294-16#1", "L294", "L294-16", "1"],
  ])("%s", (ref, code, articleId, paragraph) => expect(parseCite(ref)).toEqual({ code, articleId, paragraph }));

  it("дэд заалтыг толгой өгүүлбэр, доторх заалтуудтай нь авна", () => {
    const a = article([P("24.1", "Дараах тохиолдолд олгоно:"), P("24.1.1", "нэг"), P("24.1.4", "дөрөв:"), P("24.1.4.а", "дотор нь"), P("24.10", "өөр")]);
    expect(isLead("24.1", "24.1.4")).toBe(true);
    expect(citedParagraphs("24.1.4", a).map((p) => p.num)).toEqual(["24.1", "24.1.4", "24.1.4.а"]);
    expect(citedParagraphs("24.1", a).map((p) => p.num)).toEqual(["24.1", "24.1.1", "24.1.4", "24.1.4.а"]);
    expect(citedParagraphs("24", a)).toHaveLength(5);
    expect(citedParagraphs("24.9", a)).toEqual([]);
    expect(citedParagraphs("24.1", undefined)).toEqual([]);
  });
  it("цэг таслал, зай, том үсгийн засвар өөрчлөлт биш; үг, тоо, дугаар бол өөрчлөлт", () => {
    expect(sameWords([["1.1", "Хүү 20 хувь, байна."]], [["1.1", "хүү  20 хувь байна"]])).toBe(true);
    expect(sameWords([["1.1", "Хүү 20 хувь"]], [["1.1", "Хүү 30 хувь"]])).toBe(false);
    expect(sameWords([["1.1", "Хүү"]], [["1.2", "Хүү"]])).toBe(false);
    expect(sameWords([["1.1", "Хүү"]], [["1.1", "Хүү"], ["1.1.1", "нэмсэн"]])).toBe(false);
  });
});

describe("хадгалсан эх бичвэр", () => {
  it("эшлэл бүрийн найруулга, хэрэглэгч бүрийн эшлэл бүтэн", () => {
    const { refs, by, laws, articles } = snapshot as unknown as { refs: Record<string, [string, string][][]>; by: Record<string, string[]>; laws: Record<string, string>; articles: Record<string, string> };
    for (const [use, list] of Object.entries(by)) for (const r of list) expect(refs, `${use}: ${r}`).toHaveProperty([r]);
    const used = new Set(Object.values(by).flat());
    for (const [r, editions] of Object.entries(refs)) {
      expect(used, r).toContain(r);
      expect(editions.length, r).toBeGreaterThan(0);
      for (const e of editions) expect(e.map(([, t]) => t).join(" ").trim().length, r).toBeGreaterThan(10);
      expect(laws[parseCite(r).code], r).toBeTruthy();
      expect(articles, r).toHaveProperty([parseCite(r).articleId]);
      expect(citeName(r)).not.toMatch(/^(?:IH|HT|L\d+)/);
    }
  });
  it("хэрэглэгч бүр хүнд ойлгомжтой нэртэй", () => {
    for (const use of usesOfLaw("")) expect(nameOfUse(use), use).not.toBe(use);
    expect(nameOfUse("draft:loan")).toBe("Мөнгө зээлэх гэрээ");
    expect(nameOfUse("kind:lent")).toContain("Зээлсэн мөнгөө буцааж өгөхгүй байна");
  });
});

describe("хууль өөрчлөгдөхөд", () => {
  it("үг нь өөрчлөгдвөл «changed», алга болбол «missing»; бусад нь хэвээр", async () => {
    expect((await brokenCites(citedLibrary(), NOW)).size).toBe(0);
    const changed = await brokenCites(citedLibrary(changedLaw("IH-282", "282.3")), NOW);
    expect([...changed]).toEqual([["282.3", "changed"]]);
    const gone = await brokenCites(citedLibrary((l) => l.filter((a) => a.id !== "IH-282")), NOW);
    expect(gone.get("282.3")).toBe("missing");
    for (const r of gone.keys()) expect(parseCite(r).articleId).toBe("IH-282");
  });
  it("толгой өгүүлбэр нь өөрчлөгдвөл дэд заалт нь ч хаагдана", async () => {
    const refs = (snapshot as unknown as { refs: Record<string, [string, string][][]> }).refs;
    const [ref, [[[lead]]]] = Object.entries(refs).find(([r, [e]]) => isLead(e![0]![0], parseCite(r).paragraph)) as unknown as [string, [[[string]]]];
    expect(lead).not.toBe(parseCite(ref).paragraph);
    expect((await brokenCites(citedLibrary(changedLaw(parseCite(ref).articleId, lead)), NOW)).get(ref)).toBe("changed");
  });
  it("бүртгэлгүй хэрэглэгч үргэлж хаалттай", async () => {
    expect(await lawProblems(citedLibrary(), "draft:байхгүй", NOW)).toEqual(["бүртгэлгүй"]);
    expect(await lawProblems(citedLibrary(), "draft:loan", NOW)).toEqual([]);
  });
  it("санг 10 минут тутам нэг л удаа уншина; fresh бол тэр дор нь", async () => {
    const lib: Library = citedLibrary();
    const read = vi.spyOn(lib, "articles");
    for (let i = 0; i < 5; i += 1) await lawProblems(lib, "draft:loan", new Date(NOW.getTime() + i * 60_000));
    expect(read).toHaveBeenCalledTimes(1);
    await lawProblems(lib, "draft:loan", NOW, true);
    expect(read).toHaveBeenCalledTimes(2);
    await lawProblems(lib, "draft:loan", new Date(NOW.getTime() + 11 * 60_000));
    expect(read).toHaveBeenCalledTimes(3);
  });
  it("мөрдөж эхлээгүй хуулиас болсон бол нээгдэх өдрийг нь хэлнэ", () => {
    // Хадгалсан бүртгэлд одоо ийм хууль байхгүй байж болох тул өдрийг нь эндээс өгнө
    const starts = { "282.1": "2027-01-01", "282.2": "2026-12-30" };
    expect(opensOn(["282.1", "282.2"], NOW, starts)).toBe("2027-01-01");
    expect(opensOn(["282.1", "282.3"], NOW, starts)).toBeNull();
    expect(opensOn(["282.1"], NEW_YEAR, starts)).toBeNull();
    expect(opensOn([], NOW, starts)).toBeNull();
    for (const day of Object.values((snapshot as { starts: Record<string, string> }).starts)) expect(day).toMatch(/^\d{4}-\d\d-\d\d$/);
  });
  it("эзэнд өөрчлөлт бүрийг нэг удаа, засагдсаныг ч хэлнэ", async () => {
    let now = citedLibrary(changedLaw("IH-282", "282.3"));
    const lib: Library = { laws: () => now.laws(), titles: (c) => now.titles(c), articles: (ids) => now.articles(ids) };
    const notify = vi.fn(async () => undefined);
    const at = (h: number) => new Date(NOW.getTime() + h * 3_600_000);
    expect(await watchCites(lib, at(0), nameOfUse, notify)).toEqual(["282.3"]);
    await watchCites(lib, at(1), nameOfUse, notify);
    expect(notify).toHaveBeenCalledTimes(1);
    const text = String((notify.mock.calls as unknown[][])[0]![0]);
    expect(text).toContain("Иргэний хууль 282.3");
    expect(text).toContain("Мөнгө зээлэх гэрээ");
    now = citedLibrary();
    expect(await watchCites(lib, at(2), nameOfUse, notify)).toEqual([]);
    await watchCites(lib, at(3), nameOfUse, notify);
    expect(notify).toHaveBeenCalledTimes(2);
    expect(String((notify.mock.calls as unknown[][])[1]![0])).toContain("✅");
  });
  it("мөрдөж эхлэх өдөр нь болоогүй хуулийг эзэнд хэлэхгүй", async () => {
    const notify = vi.fn(async () => undefined);
    const lib = citedLibrary((l) => l.filter((a) => a.id !== "IH-282"));
    const waiting = Object.keys((snapshot as { refs: Record<string, unknown> }).refs).filter((r) => parseCite(r).articleId === "IH-282");
    expect(waiting.length).toBeGreaterThan(2);
    const starts = Object.fromEntries(waiting.map((r) => [r, "2027-01-01"]));
    expect(await watchCites(lib, NOW, nameOfUse, notify, starts)).toEqual([]);
    expect(notify).not.toHaveBeenCalled();
    expect(await watchCites(lib, NEW_YEAR, nameOfUse, notify, starts)).toEqual([...waiting].sort());
    expect(notify).toHaveBeenCalledTimes(1);
  });
});

describe("хүнд харуулах бичвэр", () => {
  it("эшлэл бүрийг албан эх бичвэр, холбоостой нь", async () => {
    const t = await lawTexts(citedLibrary(), ["282.3", "HT-124.1", "999.9"]);
    expect(Object.keys(t)).toEqual(["282.3", "HT-124.1"]);
    expect(t["282.3"]).toMatchObject({ articleId: "IH-282", lawTitle: "Иргэний хууль", articleNumber: "282", sourceUrl: expect.stringContaining("legalinfo.mn") });
    expect(citedArticles().find((a) => a.id === "IH-282")!.paragraphs.some((p) => p.num === "282.3")).toBe(true);
  });
  it("нэхэмжлэлд ишилсэн дэд заалтын толгой өгүүлбэр нэг л удаа, дугаар нь зөв залгавартай", async () => {
    const { letterOf } = await import("@/lib/gomdol/v3/flow");
    const { flow } = await import("../gomdol/v3/sample");
    const x = flow("hurt");
    const p = letterOf(x);
    const refs = compose(p.def, p.input).sections.flatMap((s) => s.clauses.flatMap((c) => c.law));
    const laws = await lawTexts(citedLibrary(), refs);
    const m = compose(p.def, p.input, { version: 2, clauses: [], laws });
    for (const s of m.sections) for (const c of s.clauses) for (const q of c.text.matchAll(/«([^»]{40,})»/g)) expect(c.text.split(q[1]!).length, q[1]).toBe(2);
    expect(atNumber("254.1")).toBe("254.1-д");
    expect(atNumber("154.6")).toMatch(/^154\.6-(?:д|т)$/);
  });
});
