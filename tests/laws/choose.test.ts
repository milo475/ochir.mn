import { describe, expect, it, vi } from "vitest";
import type { LawArticleData } from "@/lib/geree/types";
import { changingSoon, chooseArticles, moreLaws, notNeeded, trimCompetence, withBasics, withMore, withinSize, type LawChooser } from "@/lib/laws/choose";
import type { Library } from "@/lib/laws/library";

const a = (id: string, size = 10): LawArticleData => ({ id, lawCode: "L1", number: "1", title: "Т", paragraphs: [], text: "х".repeat(size), sourceUrl: "u" });
const usage = { inputTokens: 1, outputTokens: 1 };
const library = (): Library => ({
  laws: async () => [{ code: "IH", title: "Иргэний хууль" }, { code: "L1", title: "Хууль" }],
  titles: async (codes) => codes.map((c) => ({ id: `${c}-1`, lawCode: c as "L1", title: "Т" })),
  articles: async (ids) => ids.filter((i) => i !== "L9-1").map((i) => a(i)),
});
const chooser = (o: Partial<LawChooser> = {}): LawChooser => ({ laws: async () => ({ codes: ["L1", "ЗОХИОМОЛ"], usage }), articles: async () => ({ ids: ["L1-1", "L1-999"], usage }), ...o });

describe("хуулийн зүйл сонгох", () => {
  it("урт зүйл дараагийн зүйлсийг шахаж гаргахгүй", () => {
    expect(withinSize([a("1"), a("2", 1000), a("3")], { count: 5, chars: 100 }).map((x) => x.id)).toEqual(["1", "3"]);
    expect(withinSize([a("1", 1000)], { count: 5, chars: 100 })).toHaveLength(1);
    expect(withinSize([a("1"), a("2"), a("3")], { count: 2, chars: 100 })).toHaveLength(2);
  });
  it("зохиомол дугаар орохгүй, үргэлж хэрэгтэй нь гол зүйлсийн дараа, байхгүйг алгасна", async () => {
    const r = await chooseArticles({ chooser: chooser(), library: library(), matter: "x", always: ["IH-5", "L9-1"] });
    expect(r.articles.map((x) => x.id)).toEqual(["L1-1", "IH-5"]);
    expect(r.usage).toMatchObject({ inputTokens: 2, outputTokens: 2 });
  });
  it("тохирох хууль алга бол хоёр дахь асуулт явахгүй", async () => {
    const articles = vi.fn();
    const r = await chooseArticles({ chooser: chooser({ laws: async () => ({ codes: [], usage }), articles }), library: library(), matter: "x" });
    expect(r.articles).toEqual([]);
    expect(articles).not.toHaveBeenCalled();
  });
  it("гэмт хэрэг, зөрчлийн зүйлтэй хамт нэгжийн үнэ, хохирлын хэмжээг өгнө", () => {
    expect(withBasics(["L11634-17.1", "L11634-8.1"])).toEqual(["L11634-17.1", "L12695-8.6", "L11634-2.5", "L11634-5.3", "L12695-3.4", "L11634-8.1"]);
    expect(withBasics(["L12695-11.19"])).toEqual(["L12695-11.19", "L12695-3.4"]);
    expect(withBasics(["L11634-8.1", "IH-232"])).toEqual(["L11634-8.1", "IH-232"]);
  });
  it("гэмт хэрэг, түүний хөнгөн хэлбэрийн зөрчил хосоороо очно: бага дүнтэй хулгайг «хуульд алга» гэж хэлэхгүй", () => {
    expect(withBasics(["IH-1", "L11634-17.8"])).toEqual(["IH-1", "L11634-2.5", "L11634-5.3", "L12695-3.4", "L11634-17.8", "L12695-8.8"]);
    expect(withBasics(["L12695-8.6"])).toContain("L11634-17.1");
  });
  it("торгуулийн гомдол: хэн шийтгэдэг тухай зүйлийн хамаатай хэсгийг л өгнө", () => {
    expect(withBasics(["L12695-3.10", "L12696-7.7"])).toEqual(expect.arrayContaining(["L12695-14.7", "L12696-1.8"]));
    // AI гомдлын зүйлийг сонгоогүй ч хугацаа нь хариултад хэрэгтэй
    for (const id of ["L12695-3.10", "L12695-14.7", "L12696-1.8", "L12696-6.6"]) expect(withBasics([id])).toEqual(expect.arrayContaining(["L12696-7.7", "L12696-1.8"]));
    expect(withBasics(["L12695-8.6"])).not.toContain("L12696-7.7");
    const p = (num: string, text: string) => ({ num, text, notes: [] });
    const c = { ...a("L12696-1.8"), number: "1.8", paragraphs: [p("6", "Дараахь албан тушаалтан:"), p("6.8", "цагдаа 14.7, 15.1 дүгээр зүйл"), p("6.9", "байцаагч 14.6 дугаар зүйлийн 7, 14.70, 5.14.7")] };
    const [, r] = trimCompetence([{ ...a("L12695-14.7"), number: "14.7" }, c]);
    expect(r!.paragraphs.map((x) => x.num)).toEqual(["6", "6.8"]);
    expect(r!.text).not.toContain("байцаагч");
    expect(trimCompetence([c])[0]).toBe(c);
  });
  it("удахгүй өөрчлөгдөх заалтыг хуулиар нь бүлэглэнэ", () => {
    const x = (title: string, num: string, from?: string) => ({ title, num, from });
    expect(changingSoon([x("А хууль", "5.2", "2027-01-01"), x("А хууль", "5.3", "2027-01-01"), x("А хууль", "5.2", "2027-01-01"), x("Б хууль", "1.1")])).toBe("А хууль, 5.2, 5.3 (2027-01-01-ээс); Б хууль, 1.1");
  });
  it("бүх төрөлд нэмнэ: «Бусад»-д сайн загвараар, бусдад хямд загвараар цөөн зүйл; байгаа зүйл багтаамж эзлэхгүй", async () => {
    const big = chooser();
    const quick = chooser({ articles: async () => ({ ids: ["L1-1", "IH-1"], usage }) });
    const [b, q] = [vi.spyOn(big, "laws"), vi.spyOn(quick, "laws")];
    const more = moreLaws(big, library, quick);
    expect((await more("x", { main: true })).articles.map((x) => x.id)).toEqual(["L1-1"]);
    expect(q).not.toHaveBeenCalled();
    const all: LawChooser["laws"] = async () => ({ codes: ["IH", "L1"], usage });
    q.mockImplementation(all);
    expect((await more("x", { skip: notNeeded("loan", [a("IH-1")]) })).articles.map((x) => x.id)).toEqual(["L1-1"]);
    expect((await more("x", { skip: notNeeded("loan", []) })).articles.map((x) => x.id)).toEqual(["L1-1", "IH-1"]);
    // Хөдөлмөрийн маргаанд Иргэний хуулийн хугацаа холилдохгүй
    expect((await more("x", { skip: notNeeded("employment", []) })).articles.map((x) => x.id)).toEqual(["L1-1"]);
    expect(b).toHaveBeenCalledTimes(1);
  });
  it("сонголт алдвал үйлчилгээ зогсохгүй", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const more = moreLaws(chooser({ laws: () => Promise.reject(new Error("503")) }), library);
    expect((await more("x")).articles).toEqual([]);
    expect(withMore([a("1")], [a("1"), a("2")]).map((x) => x.id)).toEqual(["1", "2"]);
  });
});
