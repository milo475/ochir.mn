import { describe, expect, it } from "vitest";
import type { LawArticleData, LawCode } from "@/lib/geree/types";
import { fakeGomdolAi } from "@/lib/gomdol/ai";
import { claimModel, demandLetter, fmtMnt, reportModel, renderClaim, renderReport, type Me } from "@/lib/gomdol/v2/docs";
import { fullQuote } from "@/lib/gomdol/quote";
import { complaintInputV2Z, type ComplaintInputV2Raw } from "@/lib/gomdol/v2/input";
import { verifyDraftV2 } from "@/lib/gomdol/v2/verify";

const art = (id: string, paras: [string, string][]): LawArticleData => {
  const [code, number] = id.split("-") as [LawCode, string];
  return { id, lawCode: code, number, title: `Зүйл ${number}`, paragraphs: paras.map(([num, text]) => ({ num, text, notes: [] })), text: "", sourceUrl: "https://legalinfo.mn/x" };
};
const IH254 = art("IH-254", [["254.1", "Худалдан авагч эд хөрөнгийн доголдлыг арилгуулах шаардлага гаргах эрхтэй."]]);
const HT154 = art("HT-154", [
  ["154.2", "Маргааныг дараах хугацаанд комисст хандах эрхтэй:"],
  ["154.2.1", "шийдвэрийг хүлээн авсан өдрөөс хойш 30 хоногийн дотор;"],
]);
const raw: ComplaintInputV2Raw = {
  v: 2,
  type: "shop",
  party: { name: "Гэрэлт ХХК", kind: "org", district: "Баянзүрх", address: "Баянзүрх дүүрэг, 26-р хороо", regNo: "1234567", phone: "" },
  answers: { item: "Угаалгын машин", purchaseDate: "2026-11-03", price: "450000", problem: "Ус гоожсон", contacted: "Үгүй" },
  evidence: ["Баталгаат хуудас"],
  demands: [{ id: "refund", amount: 450000 }],
};
const me: Me = { surname: "Боржигин", parentName: "Бат", givenName: "Сарангэрэл", rd: "", address: "Сүхбаатар дүүрэг, 1-р хороо", phone: "9911-0000", email: "" };
const empty: Me = { surname: "", parentName: "", givenName: "", rd: "", address: "", phone: "", email: "" };
const date = new Date("2026-12-16T03:00:00Z");

async function result(r = raw, articles = [IH254]) {
  const input = complaintInputV2Z.parse(r);
  const d = (await fakeGomdolAi().writeV2({ input, articles, today: "2026-12-16" })).draft;
  return { input, r: verifyDraftV2(d, input, articles, []) };
}

describe("нэхэмжлэл (62.1-ийн дараалал)", () => {
  it("шүүх → нэр → огноо → нэхэмжлэгч → хариуцагч → шаардлага → үнэ → үндэслэл → нотлох баримт → хавсралт → гарын үсэг", async () => {
    const { input, r } = await result();
    const m = claimModel(r, input, me, date, null);
    expect(m.court).toBe("[Шүүхийн нэр]");
    expect(m.title).toBe("НЭХЭМЖЛЭЛ");
    expect(m.date).toBe("2026.12.16");
    expect(m.place).toBe("Улаанбаатар хот");
    expect(m.parties.map((p) => p.role)).toEqual(["Нэхэмжлэгч", "Хариуцагч"]);
    expect(m.parties[0]!.lines).toEqual([
      ["Ургийн овог", "Боржигин"],
      ["Эцэг (эх)-ийн нэр", "Бат"],
      ["Нэр", "Сарангэрэл"],
      ["Оршин суугаа хаяг", "Сүхбаатар дүүрэг, 1-р хороо"],
      ["Утас", "9911-0000"],
    ]);
    expect(m.parties[1]!.lines).toEqual([
      ["Нэр", "Гэрэлт ХХК"],
      ["Улсын бүртгэлийн дугаар", "1234567"],
      ["Хаяг", "Баянзүрх дүүрэг, 26-р хороо"],
    ]);
    expect(m.sections.map((s) => s.heading)).toEqual(["Нэхэмжлэлийн шаардлага", "Нэхэмжлэлийн үнэ", "Нэхэмжлэлийн үндэслэл", "Нотлох баримт", "Хавсаргасан баримт"]);
    expect(m.sections[1]!.paragraphs).toEqual([`${fmtMnt(450000)} төгрөг`]);
    expect(m.signature).toEqual({ role: "Нэхэмжлэгч", name: "Б.Сарангэрэл" });
  });

  it("хувийн мэдээлэлгүй бол орлуулагч, сонгосон шүүхийн нэр", async () => {
    const { input, r } = await result();
    const m = claimModel(r, input, empty, date, "Баянзүрх, Сүхбаатар, Чингэлтэй дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх");
    expect(m.court).toBe("Баянзүрх, Сүхбаатар, Чингэлтэй дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх");
    expect(m.parties[0]!.lines[2]).toEqual(["Нэр", "[Нэр]"]);
    expect(m.signature.name).toBe("[Нэр]");
    expect(renderClaim(m)).toContain("НЭХЭМЖЛЭЛ");
  });

  it("мөнгө 450 000 → тасрахгүй зайтай", () => {
    expect(fmtMnt(450000)).toBe("450 000");
    expect(fmtMnt(1200000)).toBe("1 200 000");
  });
});

describe("ажил олгогч — өргөдөл", () => {
  const emp = (commission: string): ComplaintInputV2Raw => ({
    ...raw,
    type: "employment",
    evidence: [],
    demands: [{ id: "pay", amount: 3600000 }],
    answers: { position: "Нягтлан", startDate: "2025-01-10", salary: "1200000", contract: "Бичгээр байгуулсан", status: "Ажиллаж байгаа", problem: "Цалин олгоогүй", commission, contacted: "Үгүй" },
  });

  it("комисс байгаа → ажил олгогчийн комисст; байхгүй → дүүргийн гурван талт хороонд", async () => {
    const a = await result(emp("Байгаа"), [HT154]);
    expect(claimModel(a.r, a.input, me, date, null).court).toBe("Гэрэлт ХХК-ийн Хөдөлмөрийн эрхийн маргаан таслах комисст");
    const b = await result(emp("Байхгүй"), [HT154]);
    const m = claimModel(b.r, b.input, me, date, null);
    expect(m.court).toBe("Баянзүрх дүүргийн Хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороонд");
    expect(m.title).toBe("ӨРГӨДӨЛ");
    expect(m.parties.map((p) => p.role)).toEqual(["Өргөдөл гаргагч", "Ажил олгогч"]);
    expect(m.signature.role).toBe("Өргөдөл гаргагч");
  });
});

describe("тайлан", () => {
  it("6 бүлэг; хураамжийн мөрөнд эх сурвалж, огноо; шүүхийн нэрс", async () => {
    const { input, r } = await result();
    const m = reportModel(r, input, date);
    expect(m.chapters.map((c) => c.heading)).toEqual(["НЭГ. ТОВЧ ДҮГНЭЛТ", "ХОЁР. ҮЙЛ БАРИМТ", "ГУРАВ. ХУУЛИЙН ҮНДЭСЛЭЛ", "ДӨРӨВ. НОТЛОХ БАРИМТ", "ТАВ. ДАРААГИЙН АЛХАМ", "ЗУРГАА. АНХААРУУЛГА"]);
    const text = renderReport(m);
    expect(text).toContain(`${fmtMnt(14150)}₮`);
    expect(text).toContain("Улсын тэмдэгтийн хураамжийн тухай хуулийн 7.1.1");
    expect(text).toContain("2026-12-16");
    expect(text).toContain("Баянзүрх, Сүхбаатар, Чингэлтэй дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх");
    expect(text).toContain("хуулийн зөвлөгөө биш");
  });

  it("шаардлагын бичиг: шүүхийн хавсралтгүй, гаргагч нь Б.Сарангэрэл", async () => {
    const { r } = await result();
    const l = demandLetter(r, me, date);
    expect(l.title).toBe("ШААРДЛАГА");
    expect(l.sender.name).toBe("Б.Сарангэрэл");
    expect(l.attachments).toEqual(["Баталгаат хуудас"]);
  });
});

describe("хөөн хэлэлцэх хугацааны сануулга", () => {
  const IH75 = art("IH-75", [["75.2.1", "гэрээний үүрэгтэй холбоотой шаардлага гаргах хөөн хэлэлцэх хугацаа гурван жил;"]]);
  const advice = "Шүүхэд хандахыг удаан хойшлуулахгүй байх нь зүйтэй.";

  it("тайланд гарна, шаардлага, нэхэмжлэлд орохгүй; бусад үндэслэл гурвууланд нь үлдэнэ", async () => {
    const { input, r } = await result();
    expect(r.legal.length).toBeGreaterThan(0);
    const other = r.legal[0]!;
    const law = { articleId: IH75.id, lawTitle: "Иргэний хууль", articleNumber: IH75.number, articleTitle: IH75.title, paragraphs: IH75.paragraphs, sourceUrl: IH75.sourceUrl };
    const withLimit = { ...r, legal: [...r.legal, { claim: advice, quote: "хөөн хэлэлцэх хугацаа гурван жил", paragraph: "75.2.1", law }] };

    const report = JSON.stringify(reportModel(withLimit, input, date));
    const letter = JSON.stringify(demandLetter(withLimit, me, date));
    const claim = JSON.stringify(claimModel(withLimit, input, me, date, null));
    expect(report).toContain(advice);
    for (const doc of [letter, claim]) {
      expect(doc).not.toContain(advice);
      expect(doc).not.toContain("хөөн хэлэлцэх");
      expect(doc).toContain(other.quote);
    }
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
  it("«;», «:»-ээр төгссөн хэсэг; хэт урт эсвэл олдоогүй бол AI-ийн ишлэл хэвээр", () => {
    expect(fullQuote({ quote: "нэг сарын өмнө мэдэгдсэн", law: p("1.1", "хөлслүүлэгчид нэг сарын өмнө мэдэгдсэн бол гэрээг цуцлах;") })).toBe("хөлслүүлэгчид нэг сарын өмнө мэдэгдсэн бол гэрээг цуцлах");
    expect(fullQuote({ quote: "тэр хэсэг", law: p("1.1", `тэр хэсэг ${"урт ".repeat(300)}`) })).toBe("тэр хэсэг");
    expect(fullQuote({ quote: "өөр зүйл", law: p("1.1", T205) })).toBe("өөр зүйл");
  });
  it("шаардлага, нэхэмжлэл хоёуланд бүтэн өгүүлбэр орно", async () => {
    const { input, r } = await result();
    const cut = { ...r, legal: [{ claim: "Би шаардаж байна.", quote: "талууд гэрээний гүйцэтгэлийг биет байдлаар нь", paragraph: "205.1", law: p("205.1", T205) }] };
    for (const doc of [demandLetter(cut, me, date), claimModel(cut, input, me, date, null)]) expect(JSON.stringify(doc)).toContain(`«${T205.slice(0, -1)}» гэж заасан.`);
  });
});
