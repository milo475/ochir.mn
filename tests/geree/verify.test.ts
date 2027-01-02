import { describe, expect, it } from "vitest";
import { containsAtWordBoundary, normalizeForMatch, segmentTranscript, verifyLawRefs, withSubParagraphs } from "@/lib/geree/verify";
import type { LawArticleData, LawRef } from "@/lib/geree/types";

const IH232: LawArticleData = {
  id: "IH-232",
  lawCode: "IH",
  number: "232",
  title: "Анз",
  sourceUrl: "https://legalinfo.mn/mn/detail?lawId=299",
  paragraphs: [
    {
      num: "232.1",
      text: "Хүлээсэн үүргээ гүйцэтгээгүй буюу зохих ёсоор гүйцэтгээгүй тал хууль болон гэрээнд зааснаар нөгөө талдаа төлөх ёстой мөнгөн төлбөрийг анз гэнэ.",
      notes: [],
    },
    {
      num: "232.4",
      text: "Анз нь торгууль, алданги гэсэн төрөлтэй байна. Анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй.",
      notes: [],
    },
  ],
  text: "",
};

describe("normalizeForMatch", () => {
  it("мөр шилжилт, олон зай, том жижиг үсэг", () => {
    expect(normalizeForMatch("Хоног  тутамд\nТӨЛБӨРИЙН")).toBe("хоног тутамд төлбөрийн");
  });
  it("хашилт, зөөлөн зураас, тэг өргөнтэй тэмдэгт", () => {
    expect(normalizeForMatch("«гэрээ дуу­сахад»​")).toBe(normalizeForMatch('"гэрээ дуусахад"'));
  });
  it("латин ижил төстэй үсэг кирилл болно", () => {
    expect(normalizeForMatch("т\u006fлг\u006fй")).toBe(normalizeForMatch("толгой"));
    expect(normalizeForMatch("Typ")).toBe(normalizeForMatch("Тур"));
  });
});

describe("containsAtWordBoundary", () => {
  it("үгийн дундаас таарсныг ишлэл гэж үзэхгүй", () => {
    const text = normalizeForMatch("Алдангийн нийт хэмжээ хязгааргүй.");
    expect(containsAtWordBoundary(text, normalizeForMatch("нийт хэмжээ"))).toBe(true);
    expect(containsAtWordBoundary(text, normalizeForMatch("ийт хэмж"))).toBe(false);
  });
});

describe("хуулийн лавлагаа", () => {
  const verify = (...refs: LawRef[]) => {
    const dropped = { lawRefs: 0 };
    return { law: verifyLawRefs(refs, new Map([[IH232.id, IH232]]), dropped), dropped: dropped.lawRefs };
  };
  it("зөв хэсэг + тэр хэсгийн ишлэл → албан ёсны текстээр үлдэнэ", () => {
    const r = verify({ articleId: "IH-232", paragraph: "232.4", quote: "50 хувиас хэтэрч болохгүй" });
    expect(r.law[0]).toMatchObject({ articleId: "IH-232", articleNumber: "232", articleTitle: "Анз", sourceUrl: IH232.sourceUrl });
    expect(r.law[0]!.paragraphs).toEqual([IH232.paragraphs[1]]);
    expect(r.dropped).toBe(0);
  });
  it("ишлэл нь өөр хэсгээс, хэсэг нь байхгүй, зүйл нь өгөөгүй бол хасагдана", () => {
    expect(verify({ articleId: "IH-232", paragraph: "232.1", quote: "50 хувиас хэтэрч болохгүй" })).toEqual({ law: [], dropped: 1 });
    expect(verify({ articleId: "IH-232", paragraph: "232.9" }, { articleId: "IH-999" })).toEqual({ law: [], dropped: 2 });
  });
  it("давхардсан лавлагаа нэг удаа", () => expect(verify({ articleId: "IH-232", paragraph: "232.4" }, { articleId: "IH-232", paragraph: "232.4" }).law).toHaveLength(1));
});

describe("«:»-ээр төгссөн хэсэг", () => {
  const par = (num: string, text: string) => ({ num, text, notes: [] });
  const LAW: LawArticleData = { ...IH232, id: "IH-1", number: "1", title: "Жишээ", paragraphs: [par("1.2", "Дараах үндэслэлээр гэрээг цуцалж болно:"), par("1.2.1", "төлбөрөө төлөөгүй;"), par("1.2.2", "эд хөрөнгийг гэмтээсэн."), par("1.3", "Бусад хэсэг.")] };
  const map = new Map([[LAW.id, LAW]]);
  const shown = (paragraph: string) => withSubParagraphs(verifyLawRefs([{ articleId: "IH-1", paragraph }], map, { lawRefs: 0 })[0]!, map).paragraphs.map((p) => p.num);
  it("дэд заалттайгаа хамт гарна, өөр хэсэг нэмэгдэхгүй", () => {
    expect(shown("1.2")).toEqual(["1.2", "1.2.1", "1.2.2"]);
    expect(shown("1.2.1")).toEqual(["1.2.1"]);
    expect(shown("1.3")).toEqual(["1.3"]);
  });
});

describe("segmentTranscript", () => {
  it("дугаарласан заалтаар хувааж, хуудсыг хадгална", () => {
    const segs = segmentTranscript([
      { page: 1, unreadable: 0, text: "ТҮРЭЭСИЙН ГЭРЭЭ\n\n1. Талууд: Түрээслүүлэгч Б.Бат, түрээслэгч Д.Дорж нар энэхүү гэрээг байгуулав.\n2. Гэрээний хугацаа нэг жил бөгөөд талууд тохиролцож сунгаж болно." },
      { page: 2, unreadable: 0, text: "3. Сарын түрээсийн төлбөр 1 200 000 төгрөг байна.\n\n\nГарын үсэг:" },
    ]);
    expect(segs.map((s) => s.id)).toEqual(segs.map((_, i) => `S${i + 1}`));
    expect(segs.every((s) => s.text.trim().length > 0)).toBe(true);
    expect(segs.find((s) => s.text.includes("1 200 000"))!.page).toBe(2);
    expect(segs.some((s) => s.text.startsWith("ТҮРЭЭСИЙН ГЭРЭЭ") && s.text.includes("1. Талууд"))).toBe(true);
    expect(segs.find((s) => s.text.includes("2. Гэрээний хугацаа"))!.text).not.toContain("1. Талууд");
  });

  it("хоосон хуудас хэсэггүй", () => {
    expect(segmentTranscript([{ page: 1, unreadable: 0, text: "   \n " }])).toEqual([]);
  });
});

describe("зүйлийн «Тайлбар»", () => {
  const note = "Тайлбар: Энэ зүйлийн 1 дэх хэсэгт заасан үйлдлийн улмаас бага хэмжээний хохирол учруулсан бол гэмт хэрэгт тооцохгүй.";
  const a: LawArticleData = { ...IH232, id: "L11634-17.1", lawCode: "L11634", number: "17.1", paragraphs: [{ num: "1", text: "Бусдын эд хөрөнгийг хулгайлсан бол шийтгэнэ.", notes: [] }, { num: "", text: note, notes: [] }] };
  const check = (quote: string | undefined) => verifyLawRefs([{ articleId: a.id, paragraph: "Тайлбар", ...(quote ? { quote } : {}) }], new Map([[a.id, a]]), { lawRefs: 0 });
  it("дугааргүй ч ишлэл нь яг таарвал зөвшөөрнө", () => {
    expect(check("бага хэмжээний хохирол учруулсан бол гэмт хэрэгт тооцохгүй")[0]!.paragraphs).toEqual([{ num: "", text: note, notes: [] }]);
    expect(check("их хэмжээний хохирол учруулсан бол")).toEqual([]);
    expect(check(undefined)).toEqual([]);
  });
});
