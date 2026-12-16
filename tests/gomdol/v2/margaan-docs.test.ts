import { describe, expect, it } from "vitest";
import type { LawArticleData, Segment } from "@/lib/geree/types";
import { fakeGomdolAi } from "@/lib/gomdol/ai";
import { EMPTY_ME, claimModel, demandLetter, renderReport, reportModel } from "@/lib/gomdol/v2/docs";
import { complaintInputV2Z } from "@/lib/gomdol/v2/input";
import { verifyDraftV2 } from "@/lib/gomdol/v2/verify";

const IH232: LawArticleData = {
  id: "IH-232",
  lawCode: "IH",
  number: "232",
  title: "Анз",
  paragraphs: [{ num: "232.6", text: "Хэрэв анз нь үүргийн үнийн дүнгээс хэтэрсэн бол шүүх анзын хэмжээг багасгаж болно.", notes: [] }],
  text: "232.6.Хэрэв анз …",
  sourceUrl: "https://legalinfo.mn/mn/detail?lawId=299",
};
const SEGS: Segment[] = [
  { id: "S1", page: 1, text: "Талууд дараах нөхцөлөөр гэрээ байгуулав." },
  { id: "S2", page: 2, text: "5.3. Түрээслэгч гэрээг хугацаанаас өмнө цуцалбал барьцаа 1 200 000 төгрөгийг буцаан олгохгүй." },
  { id: "S3", page: 3, text: "Үүргээ биелүүлээгүй тал өдөр бүр 5 хувийн анз төлнө." },
];
const input = complaintInputV2Z.parse({
  v: 2,
  type: "rental",
  door: "signed",
  party: { name: "Б.Болд", kind: "person", district: "Баянгол" },
  answers: { contractDate: "2025-12-01", what: "2 өрөө байр", rent: "800000", problem: "Барьцааг буцааж өгөхгүй байна", contacted: "Үгүй" },
  evidence: [],
  demands: [{ id: "refund", amount: 1200000 }],
});

async function result(withContract = true) {
  const draft = (await fakeGomdolAi().writeV2({ input, articles: [IH232], today: "2026-12-16", segments: SEGS })).draft;
  draft.contract = withContract
    ? {
        terms: [
          { segmentId: "S2", quote: "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй", meaning: "Гэрээгээр барьцааг буцаахгүй гэжээ." },
          { segmentId: "S3", quote: "өдөр бүр 5 хувийн анз төлнө", meaning: "Анзын нөхцөл." },
        ],
        conflicts: [
          { segmentId: "S3", quote: "өдөр бүр 5 хувийн анз төлнө", why: "Анз хэт өндөр байж болзошгүй.", lawRef: { articleId: "IH-232", paragraph: "232.6", quote: "шүүх анзын хэмжээг багасгаж болно" } },
        ],
      }
    : { terms: [], conflicts: [] };
  return verifyDraftV2(draft, input, [IH232], [], SEGS);
}

const D = new Date("2026-12-16T04:00:00Z");
/** Бичиг баримт мянгатын бүлгийг тасрахгүй зайгаар (U+00A0) бичдэг — харьцуулахдаа энгийн зай болгоно */
const sp = <T>(x: T): T => JSON.parse(JSON.stringify(x).replace(/\u00a0/g, " ")) as T;

describe("хаалга 2 — бичиг баримт", () => {
  it("тайлан: «ГУРАВ. ГЭРЭЭНИЙ ЗААЛТ», дараагийн бүлгүүд ДОЛОО хүртэл", async () => {
    const m = sp(reportModel(await result(), input, D));
    expect(m.chapters.map((c) => c.heading)).toEqual([
      "НЭГ. ТОВЧ ДҮГНЭЛТ",
      "ХОЁР. ҮЙЛ БАРИМТ",
      "ГУРАВ. ГЭРЭЭНИЙ ЗААЛТ",
      "ДӨРӨВ. ХУУЛИЙН ҮНДЭСЛЭЛ",
      "ТАВ. НОТЛОХ БАРИМТ",
      "ЗУРГАА. ДАРААГИЙН АЛХАМ",
      "ДОЛОО. АНХААРУУЛГА",
    ]);
    const c = m.chapters[2]!.blocks;
    expect(c).toContainEqual({ kind: "quote", lead: "5.3 дахь заалт (2 дугаар хуудас)", quote: "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй", note: "Гэрээгээр барьцааг буцаахгүй гэжээ." });
    expect(c).toContainEqual(expect.objectContaining({ kind: "quote", lead: "3 дугаар хуудас" }));
    expect(c.some((b) => b.kind === "law" && b.law.articleId === "IH-232")).toBe(true);
    const text = sp(renderReport(reportModel(await result(), input, D)));
    expect(text).toContain("ГУРАВ. ГЭРЭЭНИЙ ЗААЛТ");
    expect(text).toContain("5.3 дахь заалт (2 дугаар хуудас): «барьцаа 1 200 000 төгрөгийг буцаан олгохгүй»");
  });

  it("тайлан: тулгагдсан заалт байхгүй бол өөрөө шалгах заавар", async () => {
    const m = reportModel(await result(false), input, D);
    expect(m.chapters[2]!.heading).toBe("ГУРАВ. ГЭРЭЭНИЙ ЗААЛТ");
    expect(m.chapters[2]!.blocks[0]).toMatchObject({ kind: "p", text: expect.stringMatching(/баттай олж чадсангүй/) });
  });

  it("шаардлага: фактын дараа гэрээний заалт (3 хүртэл); гэрээний хуулбар хавсралтгүй", async () => {
    const l = sp(demandLetter(await result(), EMPTY_ME, D));
    expect(l.paragraphs.some((p) => p.includes("Гэрээний 5.3 дахь заалтад «барьцаа 1 200 000 төгрөгийг буцаан олгохгүй» гэж заасан."))).toBe(true);
    expect(l.paragraphs.some((p) => p.includes("Гэрээний 3 дугаар хуудсанд «өдөр бүр 5 хувийн анз төлнө» гэж заасан."))).toBe(true);
    expect(l.attachments).not.toContain("Гэрээний хуулбар");
  });

  it("нэхэмжлэл: үндэслэлд гэрээний заалт, хавсралтын эхэнд «Гэрээний хуулбар»", async () => {
    const m = sp(claimModel(await result(), input, EMPTY_ME, D, null));
    const grounds = m.sections.find((s) => s.heading === "Нэхэмжлэлийн үндэслэл")!.paragraphs!;
    expect(grounds.some((p) => p.includes("Талуудын байгуулсан гэрээний 5.3 дахь заалтад «барьцаа 1 200 000 төгрөгийг буцаан олгохгүй» гэж заасан."))).toBe(true);
    expect(m.sections.find((s) => s.heading === "Хавсаргасан баримт")!.items![0]).toBe("Гэрээний хуулбар");
  });
});
