import { describe, expect, it } from "vitest";
import type { LawArticleData } from "@/lib/geree/types";
import { dateDots, letterModel, parseSender, renderLetter, type Sender } from "@/lib/gomdol/letter";
import type { ComplaintInput, RawDraft } from "@/lib/gomdol/types";
import { verifyDraft } from "@/lib/gomdol/verify";

/**
 * Гомдлын албан бичгийн бүрдэл, дараалал:
 *  - Өргөдөл, гомдлыг шийдвэрлэх тухай хууль 10.1 — овог, нэр, оршин суугаа газрын буюу шуудангийн хаяг, гарын үсэг;
 *  - Төрийн албан хэрэг хөтлөх үндсэн заавар — огноо «2007.03.06» (он.сар.өдөр, араб тоогоор), хавсралтын тэмдэглэл
 *    бичвэрийн дараа, гарын үсэг (албан тушаал, гарын үсэг, тайлал).
 */
const art = (id: string, lawCode: LawArticleData["lawCode"], paras: [string, string][]): LawArticleData => ({
  id,
  lawCode,
  number: id.split("-")[1]!,
  title: "Туршилт",
  paragraphs: paras.map(([num, text]) => ({ num, text, notes: [] })),
  text: paras.map(([n, t]) => `${n}.${t}`).join("\n"),
  sourceUrl: `https://legalinfo.mn/x/${id}`,
});
const articles = [
  art("IH-254", "IH", [["254.1", "Худалдан авагч нь доголдолтой эд хөрөнгийн оронд доголдолгүй эд хөрөнгө шаардах эрхтэй."]]),
  art("HEHT-8", "HEHT", [["8.1", "Хэрэглэгч өөрийн шаардлагыг хүлээн аваагүй бол шүүхэд нэхэмжлэл гаргах эрхтэй."]]),
];
const input: ComplaintInput = {
  type: "shop",
  recipient: "Гэрэл дэлгүүр",
  facts: "12 сарын 1-нд 450 000 төгрөгөөр утас авсан. 3 хоногийн дараа дэлгэц нь асахаа больсон.",
  demands: ["replace"],
  demandOther: "",
  evidence: "Төлбөрийн баримт, утасны хайрцаг",
};
const draft: RawDraft = {
  ok: true,
  reason: "",
  docTitle: "ШААРДЛАГА",
  addressee: "«Гэрэл» дэлгүүрийн удирдлагад",
  subject: "Гэмтэлтэй утсыг солих тухай",
  facts: ["Би 12 сарын 1-нд 450 000 төгрөгөөр утас худалдаж авсан."],
  legal: [{ claim: "Миний утас доголдолтой.", lawRef: { articleId: "IH-254", paragraph: "254.1", quote: "доголдолгүй эд хөрөнгө шаардах эрхтэй" } }],
  demands: ["Утсыг шинэ утсаар солихыг хүсье."],
  deadlineDays: 10,
  escalation: [{ body: "шүүх", note: "Шаардлагыг хүлээн аваагүй бол.", lawRef: { articleId: "HEHT-8", paragraph: "8.1", quote: "шүүхэд нэхэмжлэл гаргах эрхтэй" } }],
  missingInfo: [],
};
const result = verifyDraft(draft, input, articles);
const empty: Sender = { name: "", address: "", phone: "", email: "" };
const date = new Date("2026-12-15T03:00:00Z");

describe("гомдлын албан бичгийн бүрдэл", () => {
  it("огноо он.сар.өдөр, араб тоогоор (Улаанбаатарын цагаар)", () => {
    expect(dateDots(date)).toBe("2026.12.15");
    expect(dateDots(new Date("2026-12-15T20:00:00Z"))).toBe("2026.12.16");
    expect(dateDots(new Date("2027-01-05T03:00:00Z"))).toBe("2027.01.05");
  });

  it("гаргагчийн овог нэр, оршин суугаа хаяг (хууль 10.1) — бөглөөгүй бол хаалттай хоосон зай", () => {
    const m = letterModel(result, empty, date);
    expect(m.sender).toMatchObject({ name: "[Таны овог нэр]", address: "[Оршин суугаа хаяг]", phone: "[Утасны дугаар]", email: "" });
    expect(m.signature.name).toBe("[Таны овог нэр]");
    const f = letterModel(result, { name: " Б.Болд ", address: "БЗД, 3-р хороо", phone: "99112233", email: "" }, date);
    expect(f.sender).toMatchObject({ name: "Б.Болд", address: "БЗД, 3-р хороо", phone: "99112233" });
    expect(f.signature.name).toBe("Б.Болд");
  });

  it("баримтын нэрээс хамаарч гаргагчийн нэршил", () => {
    expect(letterModel(result, empty, date)).toMatchObject({ title: "ШААРДЛАГА", sender: { role: "Шаардлага гаргагч" }, signature: { role: "Шаардлага гаргасан" } });
    expect(letterModel({ ...result, docTitle: "ГОМДОЛ" }, empty, date)).toMatchObject({
      title: "ГОМДОЛ",
      sender: { role: "Гомдол гаргагч" },
      signature: { role: "Гомдол гаргасан" },
    });
  });

  it("бичвэр: баримт → хуулийн үндэслэл → шаардлага → хариу өгөх хугацаа; хавсралт бичвэрийн дараа", () => {
    const m = letterModel(result, empty, date);
    expect(m.addressee).toBe("«Гэрэл» дэлгүүрийн удирдлагад");
    expect(m.date).toBe("2026.12.15");
    expect(m.subject).toBe("Гэмтэлтэй утсыг солих тухай");
    expect(m.paragraphs).toEqual([
      "Би 12 сарын 1-нд 450 000 төгрөгөөр утас худалдаж авсан.",
      "Иргэний хуулийн 254 дүгээр зүйлийн 254.1-д «Худалдан авагч нь доголдолтой эд хөрөнгийн оронд доголдолгүй эд хөрөнгө шаардах эрхтэй» гэж заасан. Миний утас доголдолтой.",
    ]);
    expect(m.demandsIntro).toBe("Иймд дараах шаардлагыг тавьж байна:");
    expect(m.demands).toEqual(["Утсыг шинэ утсаар солихыг хүсье."]);
    expect(m.closing).toEqual([
      "Хариуг 10 хоногийн дотор бичгээр өгнө үү.",
      "Шаардлагыг хүлээн авахгүй эсвэл хариу өгөхгүй бол хуульд заасан журмаар холбогдох байгууллагад хандах болно.",
    ]);
    expect(m.attachments).toEqual(result.attachments);
    expect(letterModel({ ...result, escalation: [] }, empty, date).closing).toHaveLength(1);
  });

  it("хуулах текст албан бичгийн дарааллаар, урт огноогүй", () => {
    const t = renderLetter(result, empty, date);
    const order = [
      "«Гэрэл» дэлгүүрийн удирдлагад",
      "Шаардлага гаргагч: [Таны овог нэр]",
      "Хаяг: [Оршин суугаа хаяг]",
      "Утас: [Утасны дугаар]",
      "2026.12.15",
      "ШААРДЛАГА",
      "Гэмтэлтэй утсыг солих тухай",
      "Иймд дараах шаардлагыг тавьж байна:",
      "1. Утсыг шинэ утсаар солихыг хүсье.",
      "Хариуг 10 хоногийн дотор бичгээр өгнө үү.",
      "Хавсралт:\n1. Төлбөрийн баримт",
      "Шаардлага гаргасан: ................ /[Таны овог нэр]/",
    ];
    let at = -1;
    for (const s of order) {
      const i = t.indexOf(s);
      expect(i, s).toBeGreaterThan(at);
      at = i;
    }
    expect(t).not.toContain("И-мэйл");
    expect(t).not.toContain("2026 оны 12");
    expect(t).toContain("450 000");
    expect(renderLetter(result, { ...empty, email: "bold@mail.mn" }, date)).toContain("И-мэйл: bold@mail.mn");
  });

  it("хуучин хадгалсан мэдээлэл ({contact}) хаяг болж уншигдана", () => {
    expect(parseSender({ name: "Б.Болд", phone: "99", contact: "БЗД 3-р хороо" })).toEqual({ name: "Б.Болд", address: "БЗД 3-р хороо", phone: "99", email: "" });
    expect(parseSender({ name: 5, address: "А", email: "e@x.mn" })).toEqual({ name: "", address: "А", phone: "", email: "e@x.mn" });
    expect(parseSender(null)).toEqual(empty);
  });
});
