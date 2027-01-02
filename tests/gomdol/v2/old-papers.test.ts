import { describe, expect, it } from "vitest";
import { fullQuote } from "@/lib/gomdol/quote";
import { EMPTY_ME, claimModel, demandLetter, fmtMnt, renderClaim, renderReport, reportModel } from "@/lib/gomdol/v2/docs";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";
import { SAMPLE_V2_COURT, SAMPLE_V2_INPUT, SAMPLE_V2_ME, SAMPLE_V2_RESULT } from "./sample-v2";

/**
 * Хуучин (2026 оны 12 сар хүртэл AI-аар бичигдсэн) бичгүүд хадгалагдах 30 хоногтоо хэвээр харагдана. Шинэ бичиг ингэж
 * гарахгүй (lib/gomdol/v3): эдгээр нь зөвхөн хуучин үр дүнг харуулах код.
 */
const date = new Date("2026-12-16T03:00:00Z");
const r = SAMPLE_V2_RESULT;
/** Бичиг баримт мянгатын бүлгийг тасрахгүй зайгаар бичдэг */
const sp = <T>(x: T): T => JSON.parse(JSON.stringify(x).replace(/\u00a0/g, " ")) as T;
const signed: ComplaintResultV2 = {
  ...r,
  contract: {
    terms: [
      { segmentId: "S2", page: 2, clause: "5.3", quote: "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй", meaning: "Гэрээгээр барьцааг буцаахгүй гэжээ." },
      { segmentId: "S3", page: 3, clause: "", quote: "өдөр бүр 5 хувийн анз төлнө", meaning: "Анзын нөхцөл." },
    ],
    conflicts: [],
    dropped: { terms: 0, conflicts: 0 },
  },
  attachments: ["Гэрээний хуулбар", ...r.attachments],
};

describe("хуучин нэхэмжлэл (62.1-ийн дараалал)", () => {
  it("шүүх → нэр → огноо → нэхэмжлэгч → хариуцагч → шаардлага → үнэ → үндэслэл → нотлох баримт → хавсралт → гарын үсэг", () => {
    const m = claimModel(r, SAMPLE_V2_INPUT, SAMPLE_V2_ME, date, SAMPLE_V2_COURT);
    expect(m).toMatchObject({ court: SAMPLE_V2_COURT, title: "НЭХЭМЖЛЭЛ", date: "2026.12.16", place: "Улаанбаатар хот", signature: { role: "Нэхэмжлэгч", name: "Б.Сарангэрэл" } });
    expect(m.parties.map((p) => p.role)).toEqual(["Нэхэмжлэгч", "Хариуцагч"]);
    expect(m.parties[1]!.lines[0]).toEqual(["Нэр", "Гэрэлт Электроникс ХХК"]);
    expect(m.sections.map((s) => s.heading)).toEqual(["Нэхэмжлэлийн шаардлага", "Нэхэмжлэлийн үнэ", "Нэхэмжлэлийн үндэслэл", "Нотлох баримт", "Хавсаргасан баримт"]);
    expect(m.sections[1]!.paragraphs).toEqual([`${fmtMnt(450000)} төгрөг`]);
  });
  it("хувийн мэдээлэлгүй бол орлуулагч; мөнгө тасрахгүй зайтай", () => {
    const m = claimModel(r, SAMPLE_V2_INPUT, EMPTY_ME, date, null);
    expect(m.court).toBe("[Шүүхийн нэр]");
    expect(m.signature.name).toBe("[Нэр]");
    expect(renderClaim(m)).toContain("НЭХЭМЖЛЭЛ");
    expect(fmtMnt(1200000)).toBe("1\u00a0200\u00a0000");
  });
});

describe("хуучин тайлан, шаардах бичиг", () => {
  it("6 бүлэг; хураамж, эх сурвалж; зөвлөгөө биш гэдгээ хэлнэ", () => {
    const m = reportModel(r, SAMPLE_V2_INPUT, date);
    expect(m.chapters.map((c) => c.heading)).toEqual(["НЭГ. ТОВЧ ДҮГНЭЛТ", "ХОЁР. ҮЙЛ БАРИМТ", "ГУРАВ. ХУУЛИЙН ҮНДЭСЛЭЛ", "ДӨРӨВ. НОТЛОХ БАРИМТ", "ТАВ. ДАРААГИЙН АЛХАМ", "ЗУРГАА. АНХААРУУЛГА"]);
    const text = renderReport(m);
    for (const t of [`${fmtMnt(14150)}₮`, "Улсын тэмдэгтийн хураамжийн тухай хуулийн 7.1.1", "хуулийн зөвлөгөө биш"]) expect(text).toContain(t);
  });
  it("шаардлага: гаргагч, хуулийн үг бүтэн өгүүлбэрээр", () => {
    const l = demandLetter(r, SAMPLE_V2_ME, date);
    expect(l).toMatchObject({ title: "ШААРДЛАГА", sender: { name: "Б.Сарангэрэл" } });
    expect(JSON.stringify(l)).toContain(r.legal[0]!.quote);
  });
  it("гэрээтэй маргаан: «ГУРАВ. ГЭРЭЭНИЙ ЗААЛТ» бүлэг, бичигт гэрээний заалт, хавсралтын эхэнд гэрээний хуулбар", () => {
    const m = sp(reportModel(signed, { ...SAMPLE_V2_INPUT, door: "signed" }, date));
    expect(m.chapters.map((c) => c.heading)).toEqual(["НЭГ. ТОВЧ ДҮГНЭЛТ", "ХОЁР. ҮЙЛ БАРИМТ", "ГУРАВ. ГЭРЭЭНИЙ ЗААЛТ", "ДӨРӨВ. ХУУЛИЙН ҮНДЭСЛЭЛ", "ТАВ. НОТЛОХ БАРИМТ", "ЗУРГАА. ДАРААГИЙН АЛХАМ", "ДОЛОО. АНХААРУУЛГА"]);
    expect(m.chapters[2]!.blocks).toContainEqual({ kind: "quote", lead: "5.3 дахь заалт (2 дугаар хуудас)", quote: "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй", note: "Гэрээгээр барьцааг буцаахгүй гэжээ." });
    const l = sp(demandLetter(signed, EMPTY_ME, date));
    expect(l.paragraphs.some((p) => p.includes("Гэрээний 5.3 дахь заалтад «барьцаа 1 200 000 төгрөгийг буцаан олгохгүй» гэж заасан."))).toBe(true);
    const c = sp(claimModel(signed, { ...SAMPLE_V2_INPUT, door: "signed" }, EMPTY_ME, date, null));
    expect(c.sections.find((s) => s.heading === "Хавсаргасан баримт")!.items![0]).toBe("Гэрээний хуулбар");
  });
});

describe("хуулийн ишлэл бүтэн өгүүлбэрээр", () => {
  const p = (num: string, text: string) => ({ articleId: "IH-1", lawTitle: "Иргэний хууль", articleNumber: "1", articleTitle: "", paragraphs: [{ num, text, notes: [] }], sourceUrl: "" });
  const T205 = "Хууль буюу гэрээнд заасны дагуу аль нэг тал нь гэрээнээс татгалзсан бол талууд гэрээний гүйцэтгэлийг биет байдлаар нь, түүнчлэн гэрээ биелсэнээс олсон ашгийг харилцан буцааж өгөх үүрэгтэй.";
  it("өгүүлбэрийн дундаас тасарсан ишлэлийг албан текстээр гүйцээнэ, төгсгөлийн цэггүй", () => {
    expect(fullQuote({ quote: "талууд гэрээний гүйцэтгэлийг биет байдлаар нь", law: p("205.1", T205) })).toBe(T205.slice(0, -1));
  });
  it("олон өгүүлбэрээс зөвхөн ишилсэн өгүүлбэр (хоёрыг дамнавал хоёулаа)", () => {
    const law = p("12.5", "Худалдагч шаардлага хангасан бараа борлуулах үүрэгтэй. Шаардлага хангаагүй бол үнийг олгоно.");
    expect(fullQuote({ quote: "хангаагүй бол үнийг олгоно", law })).toBe("Шаардлага хангаагүй бол үнийг олгоно");
    expect(fullQuote({ quote: "борлуулах үүрэгтэй. Шаардлага хангаагүй бол", law })).toBe(law.paragraphs[0]!.text.slice(0, -1));
  });
  it("«;», «:»-ээр төгссөн хэсэг; хэт урт эсвэл олдоогүй бол хадгалсан ишлэл хэвээр", () => {
    expect(fullQuote({ quote: "нэг сарын өмнө мэдэгдсэн", law: p("1.1", "хөлслүүлэгчид нэг сарын өмнө мэдэгдсэн бол гэрээг цуцлах;") })).toBe("хөлслүүлэгчид нэг сарын өмнө мэдэгдсэн бол гэрээг цуцлах");
    expect(fullQuote({ quote: "тэр хэсэг", law: p("1.1", `тэр хэсэг ${"урт ".repeat(300)}`) })).toBe("тэр хэсэг");
    expect(fullQuote({ quote: "өөр зүйл", law: p("1.1", T205) })).toBe("өөр зүйл");
  });
  it("шаардлага, нэхэмжлэл хоёуланд бүтэн өгүүлбэр орно", () => {
    const cut = { ...r, legal: [{ claim: "Би шаардаж байна.", quote: "талууд гэрээний гүйцэтгэлийг биет байдлаар нь", paragraph: "205.1", law: p("205.1", T205) }] };
    for (const doc of [demandLetter(cut, SAMPLE_V2_ME, date), claimModel(cut, SAMPLE_V2_INPUT, SAMPLE_V2_ME, date, null)]) expect(JSON.stringify(doc)).toContain(`«${T205.slice(0, -1)}» гэж заасан.`);
  });
});
