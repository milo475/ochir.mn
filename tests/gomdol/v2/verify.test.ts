import { describe, expect, it } from "vitest";
import type { LawArticleData, LawCode } from "@/lib/geree/types";
import { fakeGomdolAi } from "@/lib/gomdol/ai";
import { courtFeeMnt } from "@/lib/gomdol/v2/fee";
import { complaintInputV2Z, type ComplaintInputV2Raw } from "@/lib/gomdol/v2/input";
import { verifyDraftV2 } from "@/lib/gomdol/v2/verify";

const art = (id: string, paras: [string, string][]): LawArticleData => {
  const [code, number] = id.split("-") as [LawCode, string];
  return {
    id,
    lawCode: code,
    number,
    title: `Зүйл ${number}`,
    paragraphs: paras.map(([num, text]) => ({ num, text, notes: [] })),
    text: paras.map(([n, t]) => `${n}.${t}`).join("\n"),
    sourceUrl: "https://legalinfo.mn/mn/detail?lawId=1",
  };
};

const IH254 = art("IH-254", [["254.1", "Худалдан авагч эд хөрөнгийн доголдлыг арилгуулах шаардлага гаргах эрхтэй."]]);
const PROC = [
  art("IHSH-14", [
    ["14.1", "Хууль буюу гэрээнд өөрөөр заагаагүй бол нэхэмжлэлийг хариуцагчийн оршин суугаа газрын шүүхэд гаргана."],
    ["14.2", "Хариуцагч нь хуулийн этгээд байвал нэхэмжлэлийг түүний ажил хэргээ байнга явуулдаг газрын шүүхэд гаргана."],
  ]),
  art("IHSH-62", [
    ["62.1", "Нэхэмжлэлд дараахь зүйлийг тусгасан байна:"],
    ["62.1.1", "нэхэмжлэлийг ямар шүүхэд гаргаж байгаа;"],
    ["62.2", "Нэхэмжлэлд улсын тэмдэгтийн хураамж төлсөн баримтыг хавсаргана."],
    ["62.3", "Нэхэмжлэлийг хариуцагчийн тоогоор хувилж өгнө."],
  ]),
  art("IHSH-65", [
    ["65.1", "Шүүгч дараахь тохиолдолд захирамж гарган нэхэмжлэлийг хүлээн авахаас татгалзана:"],
    ["65.1.1", "хэргийн харьяалал зөрчсөн;"],
    ["65.1.3", "шүүхээс гадуур урьдчилан шийдвэрлүүлэх талаар хуульд заасан журмыг нэхэмжлэгч зөрчсөн;"],
    ["65.1.9", "хариуцагчийн хаяг тодорхойгүй;"],
  ]),
];
const HT154 = art("HT-154", [
  ["154.2", "Хөдөлмөрийн эрхийн маргааныг дараах хугацаанд комисст хандах эрхтэй:"],
  ["154.2.1", "ажил олгогчийн шийдвэрийг хүлээн авсан өдрөөс хойш 30 хоногийн дотор;"],
  ["154.2.2", "бусад асуудлыг 90 хоногийн дотор."],
  ["154.8", "Шийдвэрийг хүлээн авснаас хойш ажлын 10 өдрийн дотор маргалдагч тал шүүхэд нэхэмжлэл гаргах эрхтэй."],
]);

const raw: ComplaintInputV2Raw = {
  v: 2,
  type: "shop",
  party: { name: "Гэрэлт ХХК", kind: "org", district: "Баянзүрх", address: "26-р хороо", regNo: "", phone: "" },
  answers: { item: "Угаалгын машин", purchaseDate: "2026-11-03", price: "450000", problem: "Ус гоожсон", contacted: "Үгүй" },
  evidence: ["Баталгаат хуудас"],
  evidenceOther: "Худалдагчийн нэрийн хуудас; хуучин баримт",
  demands: [{ id: "refund", amount: 450000 }, { id: "compensation", amount: 50000 }],
};
const input = complaintInputV2Z.parse(raw);

async function draftFor(i = input, articles = [IH254]) {
  return (await fakeGomdolAi().writeV2({ input: i, articles, today: "2026-12-16" })).draft;
}

describe("verifyDraftV2", () => {
  it("хариултад байхгүй тоо → […]; огноо «3» (03-аас) үлдэнэ; хуулийн тухай өгүүлбэр хасагдана", async () => {
    const d = await draftFor();
    d.facts = ["Би 2026 оны 11 дүгээр сарын 3-нд 450000 төгрөгөөр угаалгын машин авсан.", "Дэлгүүр 999 хоногт засна гэсэн. Иргэний хуулиар буцаах ёстой."];
    const r = verifyDraftV2(d, input, [IH254], PROC);
    expect(r.facts[0]).toBe("Би 2026 оны 11 дүгээр сарын 3-нд 450000 төгрөгөөр угаалгын машин авсан.");
    expect(r.facts[1]).toBe("Дэлгүүр […] хоногт засна гэсэн.");
    expect(r.dropped.sentences).toBe(1);
  });

  it("хуулийн ишлэл: худал → хасна, жинхэнэ → хуулийн нэртэй", async () => {
    const d = await draftFor();
    d.legal.push({ claim: "Худал.", lawRef: { articleId: "IH-254", paragraph: "254.1", quote: "огт байхгүй үг хэллэг энд байна" } });
    const r = verifyDraftV2(d, input, [IH254], PROC);
    expect(r.legal).toHaveLength(1);
    expect(r.legal[0]!.law.lawTitle).toBe("Иргэний хууль");
  });

  it("шүүх: үнэ = нийлбэр, хураамж 7.1.1, процесс (14.2 — байгууллага, 62, 65.1.3/65.1.9), шүүхүүд, хавсралт", async () => {
    const r = verifyDraftV2(await draftFor(), input, [IH254], PROC);
    expect(r.kind).toBe("court");
    expect(r.claim.valueMnt).toBe(500000);
    expect(r.claim.feeMnt).toBe(courtFeeMnt(500000));
    expect(r.claim.nonMoney).toBe(false);
    const where = r.procedure.find((p) => p.key === "where")!;
    expect(where.law.paragraphs.map((p) => p.num)).toEqual(["14.2"]);
    expect(r.procedure.find((p) => p.key === "contents")!.law.paragraphs.map((p) => p.num)).toEqual(["62.1", "62.1.1", "62.2", "62.3"]);
    expect(r.procedure.find((p) => p.key === "refuse")!.law.paragraphs.map((p) => p.num)).toEqual(["65.1", "65.1.3", "65.1.9"]);
    expect(r.courts?.civil).toContain("Баянзүрх, Сүхбаатар, Чингэлтэй");
    expect(r.attachments).toEqual([
      "Баталгаат хуудас",
      "Худалдагчийн нэрийн хуудас",
      "Хуучин баримт",
      "Шаардлага хүргүүлсэн бичгийн хуулбар",
      "Улсын тэмдэгтийн хураамж төлсөн баримт",
    ]);
  });

  it("хувь хүн хариуцагч → 14.1; процессын зүйл санд байхгүй бол алгасна", async () => {
    const p = complaintInputV2Z.parse({ ...raw, party: { ...raw.party, kind: "person", district: "other" } });
    const r = verifyDraftV2(await draftFor(p), p, [IH254], PROC);
    expect(r.procedure.find((x) => x.key === "where")!.law.paragraphs.map((x) => x.num)).toEqual(["14.1"]);
    expect(r.courts).toBeNull();
    expect(verifyDraftV2(await draftFor(p), p, [IH254], []).procedure).toEqual([]);
  });

  it("мөнгөн бус шаардлага л бол хураамжийг тооцохгүй", async () => {
    const p = complaintInputV2Z.parse({ ...raw, demands: [{ id: "replace", amount: null }] });
    const r = verifyDraftV2(await draftFor(p), p, [IH254], PROC);
    expect(r.claim).toMatchObject({ valueMnt: null, feeMnt: null, nonMoney: true });
  });

  it("ажил олгогч → өргөдөл (labor): хураамжгүй, 154.2 + дэд заалт + 154.8, шүүхийн хавсралтгүй", async () => {
    const e = complaintInputV2Z.parse({
      ...raw,
      type: "employment",
      evidence: ["Хөдөлмөрийн гэрээ"],
      evidenceOther: "",
      demands: [{ id: "pay", amount: 3600000 }],
      answers: { position: "Нягтлан", startDate: "2025-01-10", salary: "1200000", contract: "Бичгээр байгуулсан", status: "Ажиллаж байгаа", problem: "Цалин олгоогүй", commission: "Байхгүй", contacted: "Үгүй" },
    });
    const r = verifyDraftV2(await draftFor(e, [HT154]), e, [HT154], PROC);
    expect(r.kind).toBe("labor");
    expect(r.claim.feeMnt).toBeNull();
    expect(r.claim.valueMnt).toBe(3600000);
    expect(r.procedure.map((p) => p.key)).toEqual(["labor"]);
    expect(r.procedure[0]!.law.paragraphs.map((p) => p.num)).toEqual(["154.2", "154.2.1", "154.2.2", "154.8"]);
    expect(r.attachments).toEqual(["Хөдөлмөрийн гэрээ"]);
  });

  it("нотлох баримт: жагсаалтын нэг мөрийг хуваасан хэсгийг хүлээн авна (Цалингийн хуудас, дансны хуулга)", async () => {
    const e = complaintInputV2Z.parse({
      ...raw,
      type: "employment",
      evidence: ["Цалингийн хуудас, дансны хуулга"],
      evidenceOther: "",
      demands: [{ id: "pay", amount: 3600000 }],
      answers: { position: "Нярав", startDate: "2025-03-01", salary: "1200000", contract: "Бичгээр байгуулсан", status: "Ажиллаж байгаа", problem: "Цалин олгоогүй", commission: "Байхгүй", contacted: "Үгүй" },
    });
    const d = await draftFor(e, [HT154]);
    d.evidence.have = [
      { item: "Цалингийн хуудас", proves: "Цалингийн хэмжээг харуулна." },
      { item: "Дансны хуулга", proves: "Цалин ороогүйг харуулна." },
      { item: "Зохиосон гэрээ", proves: "x" },
    ];
    const r = verifyDraftV2(d, e, [HT154], PROC);
    expect(r.evidence.have.map((h) => h.item)).toEqual(["Цалингийн хуудас", "Дансны хуулга"]);
    expect(r.dropped.evidence).toBe(1);
  });

  it("ISO огноо бичвэрт → «2026 оны 11 дүгээр сарын 3»", async () => {
    const d = await draftFor();
    d.summary = "Та 2026-11-03-нд угаалгын машин авсан.";
    d.facts = ["Би 2026-11-03-нд 450000 төгрөг төлсөн."];
    const r = verifyDraftV2(d, input, [IH254], PROC);
    expect(r.summary).toBe("Та 2026 оны 11 дүгээр сарын 3-нд угаалгын машин авсан.");
    expect(r.facts[0]).toBe("Би 2026 оны 11 дүгээр сарын 3-нд 450000 төгрөг төлсөн.");
    expect(r.dropped.numbers).toBe(0);
  });

  it("нэмэлт асуулт ≤5, хувийн мэдээлэл эсвэл хариултад байхгүй тоо асуусныг хасна; жагсаагүй баримтын «have»-ийг хасна; хаяглалт", async () => {
    const d = await draftFor();
    d.followUps = ["Таны регистрийн дугаар?", "10 сард болон 12 сард хэдэн удаа?", "Хэзээ худалдаж авсан бэ?", "А?", "Б?", "В?", "Г?", "Д?"];
    d.evidence.have.push({ item: "Зохиосон гэрээ", proves: "x" });
    d.letter.addressee = "Өөр компанид";
    d.timeline = [{ date: "2026-10-01", text: "Худалдаж авсан." }];
    const r = verifyDraftV2(d, input, [IH254], PROC);
    expect(r.followUps).toEqual(["Хэзээ худалдаж авсан бэ?", "А?", "Б?", "В?", "Г?"]);
    expect(r.evidence.have.map((h) => h.item)).toEqual(["Баталгаат хуудас"]);
    expect(r.letter.addressee).toBe("Хэнд: Гэрэлт ХХК");
    expect(r.timeline).toEqual([{ date: "", text: "Худалдаж авсан." }]);
  });
});
