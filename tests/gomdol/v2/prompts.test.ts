import { describe, expect, it } from "vitest";
import type { LawArticleData } from "@/lib/geree/types";
import { fakeGomdolAi } from "@/lib/gomdol/ai";
import { complaintInputV2Z } from "@/lib/gomdol/v2/input";
import { DRAFT_V2_SCHEMA, WRITE_V2_SYSTEM, draftV2Z, writeTaskV2 } from "@/lib/gomdol/v2/prompts";
import { UNKNOWN } from "@/lib/gomdol/v2/questions";

type Schema = { type?: string; properties?: Record<string, Schema>; required?: string[]; additionalProperties?: boolean; items?: Schema };
function checkStrict(s: Schema, path = "root") {
  if (s.type === "object") {
    expect(s.required?.sort(), path).toEqual(Object.keys(s.properties ?? {}).sort());
    expect(s.additionalProperties, path).toBe(false);
    for (const [k, v] of Object.entries(s.properties ?? {})) checkStrict(v, `${path}.${k}`);
  }
  if (s.type === "array" && s.items) checkStrict(s.items, `${path}[]`);
}

const input = complaintInputV2Z.parse({
  v: 2,
  type: "shop",
  party: { name: "Гэрэлт <b>ХХК</b>", kind: "org", district: "Баянзүрх", address: "26-р хороо", regNo: "", phone: "" },
  answers: { item: "Угаалгын машин", purchaseDate: "2026-11-03", price: UNKNOWN, problem: "Ус гоожсон", contacted: "Үгүй" },
  evidence: ["Баталгаат хуудас"],
  demands: [{ id: "refund", amount: 450000 }],
  extra: "Дахиад нэг зүйл",
  followUps: [{ q: "Хэдэн төгрөг төлсөн бэ?", a: "450000" }],
});

const art: LawArticleData = {
  id: "IH-254",
  lawCode: "IH",
  number: "254",
  title: "Доголдол",
  paragraphs: [{ num: "254.1", text: "Худалдан авагч эд хөрөнгийн доголдлыг арилгуулах шаардлага гаргах эрхтэй.", notes: [] }],
  text: "254.1.Худалдан авагч эд хөрөнгийн доголдлыг арилгуулах шаардлага гаргах эрхтэй.",
  sourceUrl: "https://legalinfo.mn/mn/detail?lawId=299",
};

describe("v2 AI гэрээ", () => {
  it("schema strict, zod-тэй ижил талбарууд", () => {
    checkStrict(DRAFT_V2_SCHEMA as Schema);
    expect(Object.keys(DRAFT_V2_SCHEMA.properties).sort()).toEqual(Object.keys(draftV2Z.shape).sort());
  });

  it("даалгавар: харагдах асуулт бүрийн нэр, хариулт; «Мэдэхгүй»; шаардлагын дүн; хашилт эвдэхгүй", () => {
    const t = writeTaskV2(input, "2026-12-16");
    for (const s of ["Юу худалдаж авсан бэ?", "Угаалгын машин", "2026-11-03", `Хэдэн төгрөг төлсөн бэ?: ${UNKNOWN}`, "Мөнгөө буцааж авах — 450 000 төгрөг", "Баталгаат хуудас", "Дахиад нэг зүйл", "Гэрэлт ‹b›ХХК‹/b›"]) {
      expect(t, s).toContain(s);
    }
    expect(t).not.toContain("contactedDate");
    // эсрэг талын хаяг AI-д хэрэггүй — бичигт код оруулна
    expect(t).not.toContain("26-р хороо");
    expect(t).toContain("court claim");
    expect(t.match(/<person>/g)).toHaveLength(1);
  });

  it("ажил олгогч — комисст өгөх өргөдөл гэж заана", () => {
    const e = complaintInputV2Z.parse({
      ...input,
      type: "employment",
      evidence: [],
      demands: [{ id: "pay", amount: 1200000 }],
      answers: { position: "Нягтлан", startDate: "2025-01-10", salary: "1200000", contract: "Бичгээр байгуулсан", status: "Ажиллаж байгаа", problem: "Цалин олгоогүй", commission: "Байхгүй", contacted: "Үгүй" },
    });
    const t = writeTaskV2(e, "2026-12-16");
    expect(t).toContain("labor dispute");
    // мөнгөн хариултыг мянгатаар бүлэглэж өгнө — AI мөн тэгж бичнэ
    expect(t).toContain("Сарын цалин хэд байсан бэ?: 1 200 000");
    expect(WRITE_V2_SYSTEM).toContain("154.2");
    expect(WRITE_V2_SYSTEM).toContain('"ажил олгогч"');
    expect(WRITE_V2_SYSTEM).toContain("In every text you write, write dates");
  });

  it("fake: зөв хэлбэртэй ноорог (zod), бодит ишлэл, «ТЕСТ_БОЛОХГҮЙ» → ok=false", async () => {
    const ai = fakeGomdolAi();
    const r = await ai.writeV2({ input, articles: [art], today: "2026-12-16" });
    expect(draftV2Z.safeParse(r.draft).success).toBe(true);
    expect(r.draft.legal[0]?.lawRef.articleId).toBe("IH-254");
    expect(r.draft.claim.demands).toHaveLength(1);
    const bad = await ai.writeV2({ input: { ...input, answers: { ...input.answers, problem: "ТЕСТ_БОЛОХГҮЙ" } }, articles: [art], today: "2026-12-16" });
    expect(bad.draft.ok).toBe(false);
  });
});
