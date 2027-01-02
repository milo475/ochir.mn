import { describe, expect, it } from "vitest";
import type { LawArticleData } from "@/lib/geree/types";
import type { Library, LibraryLaw } from "@/lib/laws/library";
import { articleHref, hrefOfArticleId, lawArticle, lawContents, lawNamed, parseQuery, rank, searchLaws, stem } from "@/lib/laws/open";

const art = (lawCode: string, lawTitle: string, number: string, title: string, parts: [string, string][]): LawArticleData => ({
  id: `${lawCode}-${number}`,
  lawCode: lawCode as LawArticleData["lawCode"],
  lawTitle,
  number,
  title,
  paragraphs: parts.map(([num, text]) => ({ num, text, notes: [] })),
  text: parts.map(([n, t]) => `${n}.${t}`).join("\n"),
  sourceUrl: "https://legalinfo.mn/mn/detail?lawId=1",
});
const ARTICLES = [
  art("IH", "Иргэний хууль", "232", "Анз", [
    ["232.4", "Анз нь торгууль, алданги гэсэн төрөлтэй байна. Анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй."],
    ["232.8", "Анзын хэмжээ илт их байвал шүүх түүнийг багасгаж болно."],
  ]),
  art("IH", "Иргэний хууль", "318", "Эд хөрөнгө хөлслөх гэрээ", [["318.1", "Хөлслүүлэгч нь хөлслөгчийн эзэмшил, ашиглалтад эд хөрөнгө шилжүүлнэ."]]),
  art("HT", "Хөдөлмөрийн тухай хууль", "124", "Цалин хөлсийг тогтоосон хугацаанд олгоогүй үед алданги тооцох", [["124.1", "Хугацаа хэтэрсэн хоног тутамд алданги тооцож ажилтанд нөхөн олгоно."]]),
];
const LAWS: LibraryLaw[] = [
  { code: "IH", title: "Иргэний хууль", articles: 2 },
  { code: "IHSH", title: "Иргэний хэрэг шүүхэд хянан шийдвэрлэх тухай хууль", articles: 0 },
  { code: "HT", title: "Хөдөлмөрийн тухай хууль", articles: 1 },
];
const library = (): Library & { searched: string[][] } => {
  const searched: string[][] = [];
  return {
    searched,
    laws: async () => LAWS,
    titles: async (codes) => ARTICLES.filter((a) => codes.includes(a.lawCode)).map((a) => ({ id: a.id, lawCode: a.lawCode, title: a.title })),
    articles: async (ids) => ids.flatMap((id) => ARTICLES.filter((a) => a.id === id)),
    search: async (words) => {
      searched.push([...words]);
      return ARTICLES.filter((a) => words.every((w) => `${a.title}\n${a.text}`.toLowerCase().includes(w)));
    },
  };
};
const NOW = new Date("2027-01-02T10:00:00Z");

describe("хуулийн сангийн хайлт", () => {
  it("залгаварыг тайлж язгуураар хайна", () => {
    expect(stem("түрээсийн")).toBe("түрээс");
    expect(stem("гэрээг")).toBe("гэрээ");
    expect(stem("анзын")).toBe("анз");
    // Богино үгийг тайрахгүй
    expect(stem("анз")).toBe("анз");
    expect(stem("гэрээ")).toBe("гэрээ");
  });

  it("асуултаас үг, зүйлийн дугаарыг ялгана", () => {
    const q = parseQuery("Иргэний хууль 232.4 анзын хэмжээ");
    expect(q.number).toBe("232.4");
    expect(q.words).toEqual(["иргэ", "анз", "хэмжээ"]);
    expect(parseQuery("42¹ зүйл").number).toBe("42¹");
    expect(parseQuery("  ").words).toEqual([]);
    expect(parseQuery("а".repeat(500)).words.join("").length).toBeLessThanOrEqual(80);
  });

  it("хуулийг нэрээр нь танина: богино нэртэй нь түрүүлнэ", () => {
    expect(lawNamed(LAWS, parseQuery("иргэний хууль 232"))?.code).toBe("IH");
    expect(lawNamed(LAWS, parseQuery("хөдөлмөрийн 124"))?.code).toBe("HT");
    expect(lawNamed(LAWS, parseQuery("иргэний хэрэг шүүхэд 62"))?.code).toBe("IHSH");
    expect(lawNamed(LAWS, parseQuery("анзын хэмжээ"))).toBeNull();
    expect(lawNamed(LAWS, parseQuery("232"))).toBeNull();
  });

  it("гарчигт таарсныг дээр тавьж, таарсан хэсгийг харуулна", () => {
    const hits = rank(ARTICLES, parseQuery("алданги"));
    expect(hits[0]!.href).toBe("/huuli/HT/124");
    expect(hits[0]!.part?.num).toBe("124.1");
    expect(hits.map((h) => h.href)).toContain("/huuli/IH/232");
  });

  it("нэр, дугаар бичвэл тэр заалт руу шууд очно", async () => {
    const lib = library();
    const found = await searchLaws(lib, "иргэний хууль 232.4", NOW);
    expect(found.direct?.href).toBe("/huuli/IH/232#p-232.4");
    expect(found.direct?.part?.text).toContain("50 хувиас");
    // Шууд олдсон зүйл жагсаалтад давхардахгүй
    expect(found.hits.some((h) => h.href === "/huuli/IH/232")).toBe(false);
  });

  it("байхгүй зүйлийн дугаарт шууд хариу өгөхгүй", async () => {
    const found = await searchLaws(library(), "иргэний хууль 9999", NOW);
    expect(found.direct).toBeNull();
    expect(found.law?.code).toBe("IH");
  });

  it("үгээр хайж, ижил асуултыг дахин хайхгүй хадгална", async () => {
    const lib = library();
    const a = await searchLaws(lib, "хөлслөх гэрээ", NOW);
    expect(a.hits.map((h) => h.href)).toEqual(["/huuli/IH/318"]);
    await searchLaws(lib, "хөлслөх гэрээ", new Date(NOW.getTime() + 60_000));
    expect(lib.searched).toHaveLength(1);
    await searchLaws(lib, "хөлслөх гэрээ", new Date(NOW.getTime() + 11 * 60_000));
    expect(lib.searched).toHaveLength(2);
  });

  it("утга багатай үгээр л асуувал хайхгүй", async () => {
    const lib = library();
    const found = await searchLaws(lib, "ямар хууль вэ", NOW);
    expect(found.hits).toEqual([]);
    expect(lib.searched).toHaveLength(0);
  });

  it("хуулийн гарчиг, зүйл, өмнөх дараах зүйл", async () => {
    const lib = library();
    expect((await lawContents(lib, "IH"))?.articles.map((a) => a.number)).toEqual(["232", "318"]);
    expect(await lawContents(lib, "XX")).toBeNull();
    const a = await lawArticle(lib, "IH", "232");
    expect(a?.next).toBe("318");
    expect(a?.prev).toBeNull();
    expect(await lawArticle(lib, "IH", "1")).toBeNull();
  });

  it("хаягт тусгай тэмдэгтийг кодолно", () => {
    expect(articleHref("IH", "42¹")).toBe(`/huuli/IH/${encodeURIComponent("42¹")}`);
    expect(hrefOfArticleId("L16530832935711-6")).toBe("/huuli/L16530832935711/6");
    expect(hrefOfArticleId("IHSH-75¹")).toBe(`/huuli/IHSH/${encodeURIComponent("75¹")}`);
  });
});
