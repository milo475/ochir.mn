import { describe, expect, it } from "vitest";
import type { LawArticleData } from "@/lib/geree/types";
import { citationLead, dateMn, renderLetter } from "@/lib/gomdol/letter";
import type { ComplaintInput, RawDraft } from "@/lib/gomdol/types";
import { hasArticleNumber, sanitizeNumbers, verifyDraft } from "@/lib/gomdol/verify";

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
  art("DT-82¹", "DT", [["82¹.1", "Маргааныг арбитраар шийдвэрлүүлж болно."]]),
];

const input: ComplaintInput = {
  type: "shop",
  recipient: "Гэрэл дэлгүүр",
  facts: "12 сарын 1-нд 450 000 төгрөгөөр утас авсан. 3 хоногийн дараа дэлгэц нь асахаа больсон.",
  demands: ["replace"],
  demandOther: "",
  evidence: "Төлбөрийн баримт, утасны хайрцаг; зураг",
};

const base: RawDraft = {
  ok: true,
  reason: "",
  docTitle: "ШААРДЛАГА",
  addressee: "«Гэрэл» дэлгүүрийн удирдлагад",
  subject: "Гэмтэлтэй утсыг солих тухай",
  facts: ["Би 12 сарын 1-нд 450 000 төгрөгөөр утас худалдаж авсан."],
  legal: [],
  demands: ["Утсыг шинэ утсаар солихыг хүсье."],
  deadlineDays: 10,
  escalation: [],
  missingInfo: [],
};

describe("verifyDraft — үнэн зөв байдлын давхарга", () => {
  it("зөв ишлэлийг үлдээж, хуулийн нэрийг сангаас авна", () => {
    const r = verifyDraft(
      { ...base, legal: [{ claim: "Миний утас доголдолтой тул солиулах эрхтэй.", lawRef: { articleId: "IH-254", paragraph: "254.1", quote: "доголдолгүй эд хөрөнгө шаардах эрхтэй" } }] },
      input,
      articles,
    );
    expect(r.legal).toHaveLength(1);
    expect(r.legal[0]).toMatchObject({ paragraph: "254.1", quote: "доголдолгүй эд хөрөнгө шаардах эрхтэй" });
    expect(r.legal[0]!.law.lawTitle).toBe("Иргэний хууль");
  });

  it("таарахгүй ишлэл, байхгүй зүйл, ишлэлгүй лавлагааг хасна", () => {
    const r = verifyDraft(
      {
        ...base,
        legal: [
          { claim: "А.", lawRef: { articleId: "IH-254", paragraph: "254.1", quote: "мөнгөө гурав дахин буцааж авах эрхтэй" } },
          { claim: "Б.", lawRef: { articleId: "IH-999", paragraph: "999.1", quote: "доголдолгүй эд хөрөнгө шаардах" } },
          { claim: "В.", lawRef: { articleId: "IH-254", paragraph: "254.1" } },
        ],
      },
      input,
      articles,
    );
    expect(r.legal).toHaveLength(0);
    expect(r.dropped.legal).toBe(3);
  });

  it("AI-ийн өгүүлбэрт зүйл, хэсгийн дугаар байвал тэр үндэслэлийг хасна", () => {
    const r = verifyDraft(
      { ...base, legal: [{ claim: "Иргэний хуулийн 254 дүгээр зүйлд заасан.", lawRef: { articleId: "IH-254", paragraph: "254.1", quote: "доголдолгүй эд хөрөнгө шаардах эрхтэй" } }] },
      input,
      articles,
    );
    expect(r.legal).toHaveLength(0);
    expect(hasArticleNumber("254.1-д заасны дагуу")).toBe(true);
    expect(hasArticleNumber("12 сарын 1-нд 450 000 төгрөг")).toBe(false);
  });

  it("хэрэглэгчийн бичээгүй тоог «[…]» болгож, сануулна", () => {
    const r = verifyDraft({ ...base, facts: ["Би 450 000 төгрөг төлсөн, хохирол 750 000 төгрөг болсон."] }, input, articles);
    expect(r.facts[0]).toBe("Би 450 000 төгрөг төлсөн, хохирол […] төгрөг болсон.");
    expect(r.dropped.numbers).toBe(1);
    expect(r.missingInfo.join(" ")).toMatch(/\[…\]/);
    expect(sanitizeNumbers("2026 онд 450,000", new Set(["450000"])).text).toBe("[…] онд 450,000");
  });

  it("баримт, шаардлагад «хууль» гэж бичсэн өгүүлбэрийг хасна", () => {
    const r = verifyDraft({ ...base, facts: ["Би утас авсан. Энэ нь хууль бус үйлдэл юм."] }, input, articles);
    expect(r.facts).toEqual(["Би утас авсан."]);
    expect(r.dropped.sentences).toBe(1);
  });

  it("«Хариу ирэхгүй бол» — байгууллага тухайн хэсэгт нэрлэгдсэн байх ёстой", () => {
    const r = verifyDraft(
      {
        ...base,
        escalation: [
          { body: "шүүх", note: "Шаардлагыг хүлээн аваагүй бол.", lawRef: { articleId: "HEHT-8", paragraph: "8.1", quote: "шүүхэд нэхэмжлэл гаргах эрхтэй" } },
          { body: "Хөдөлмөрийн хяналтын газар", note: "Хандана.", lawRef: { articleId: "HEHT-8", paragraph: "8.1", quote: "шүүхэд нэхэмжлэл гаргах эрхтэй" } },
        ],
      },
      input,
      articles,
    );
    expect(r.escalation.map((e) => e.body)).toEqual(["шүүх"]);
    expect(r.dropped.escalation).toBe(1);
  });

  it("хавсралтыг хэрэглэгчийн талбараас, хугацааг 3–30 хооронд, хүлээн авагчийг шалгана", () => {
    const r = verifyDraft({ ...base, deadlineDays: 90, addressee: "Нэр нь өөр компанид" }, input, articles);
    expect(r.attachments).toEqual(["Төлбөрийн баримт", "Утасны хайрцаг", "Зураг"]);
    expect(r.deadlineDays).toBe(30);
    // Нөхцөл залгахгүй (дэлгүүр-д гэх мэт буруу хэлбэр гарахгүй) — шошготой мөр
    expect(r.addressee).toBe("Хэнд: Гэрэл дэлгүүр");
    expect(verifyDraft({ ...base, deadlineDays: 0 }, input, articles).deadlineDays).toBe(10);
  });

  it("хавсралтын эхний кирилл жижиг үсгийг томруулна, латин үгийг хэвээр үлдээнэ", () => {
    const r = verifyDraft(base, { ...input, evidence: "eBarimt баримт\nөргөдлийн хуулбар" }, articles);
    expect(r.attachments).toEqual(["eBarimt баримт", "Өргөдлийн хуулбар"]);
  });
});

describe("renderLetter — гомдлын текст", () => {
  const result = verifyDraft(
    {
      ...base,
      legal: [{ claim: "Миний утас доголдолтой.", lawRef: { articleId: "IH-254", paragraph: "254.1", quote: "доголдолгүй эд хөрөнгө шаардах эрхтэй" } }],
      escalation: [{ body: "шүүх", note: "Шаардлагыг хүлээн аваагүй бол.", lawRef: { articleId: "HEHT-8", paragraph: "8.1", quote: "шүүхэд нэхэмжлэл гаргах эрхтэй" } }],
    },
    input,
    articles,
  );
  const date = new Date("2026-12-15T03:00:00Z");

  it("хуулийн ишлэлийг кодоор, монгол нөхцөлтэй бичнэ", () => {
    expect(citationLead(result.legal[0]!.law, "254.1")).toBe("Иргэний хуулийн 254 дүгээр зүйлийн 254.1-д");
    expect(citationLead({ ...result.legal[0]!.law, lawTitle: "Хөдөлмөрийн тухай хууль", articleNumber: "104" }, "")).toBe("Хөдөлмөрийн тухай хуулийн 104 дүгээр зүйлд");
    expect(citationLead({ ...result.legal[0]!.law, lawTitle: "Даатгалын тухай хууль", articleNumber: "82¹" }, "82¹.1")).toBe(
      "Даатгалын тухай хуулийн 82¹ дүгээр зүйлийн 82¹.1-д",
    );
    expect(dateMn(date)).toBe("2026 оны 12 дугаар сарын 15");
  });

  it("нэр, утас бөглөөгүй бол хаалттай хоосон зай; бөглөвөл орлуулна", () => {
    const empty = renderLetter(result, { name: "", phone: "", contact: "" }, date);
    expect(empty).toContain("[Таны овог нэр]");
    expect(empty).toContain("[Утасны дугаар]");
    expect(empty).toContain("ШААРДЛАГА");
    expect(empty).toContain("Иргэний хуулийн 254 дүгээр зүйлийн 254.1-д «доголдолгүй эд хөрөнгө шаардах эрхтэй» гэж заасан. Миний утас доголдолтой.");
    expect(empty).toContain("1. Утсыг шинэ утсаар солихыг хүсье.");
    expect(empty).toContain("Хариуг 10 хоногийн дотор бичгээр өгнө үү.");
    expect(empty).toMatch(/холбогдох байгууллагад хандах болно/);
    expect(empty).toContain("Хавсралт:\n1. Төлбөрийн баримт");
    expect(empty).toContain("2026 оны 12 дугаар сарын 15");
    const filled = renderLetter(result, { name: "Б.Болд", phone: "99112233", contact: "" }, date);
    expect(filled).toContain("Илгээгч: Б.Болд");
    expect(filled).toContain("/Б.Болд/");
    expect(filled).not.toContain("[Таны овог нэр]");
  });

  it("«хандах болно» өгүүлбэр зөвхөн шалгагдсан байгууллага байвал", () => {
    expect(renderLetter({ ...result, escalation: [] }, { name: "", phone: "", contact: "" }, date)).not.toMatch(/хандах болно/);
  });
});
