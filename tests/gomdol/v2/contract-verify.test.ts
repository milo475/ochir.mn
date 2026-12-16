import { describe, expect, it } from "vitest";
import type { LawArticleData, LawCode, Segment } from "@/lib/geree/types";
import { fakeGomdolAi } from "@/lib/gomdol/ai";
import { applyConflictReview, clauseOf, verifyContract } from "@/lib/gomdol/v2/contract";
import { complaintInputV2Z } from "@/lib/gomdol/v2/input";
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
    sourceUrl: "https://legalinfo.mn/mn/detail?lawId=299",
  };
};

const IH232 = art("IH-232", [["232.6", "Хэрэв анз нь үүргийн үнийн дүнгээс хэтэрсэн бол шүүх анзын хэмжээг багасгаж болно."]]);
const ARTS = new Map([[IH232.id, IH232]]);

const SEGS: Segment[] = [
  { id: "S1", page: 1, text: "1.1. Түрээслүүлэгч 2 өрөө байрыг 2025 оны 12 дугаар сарын 1-нээс эхлэн түрээслүүлнэ." },
  { id: "S2", page: 2, text: "5.3. Түрээслэгч гэрээг хугацаанаас өмнө цуцалбал барьцаа 1 200 000 төгрөгийг буцаан олгохгүй." },
  { id: "S3", page: 3, text: "7.1) Гэрээний үүргээ биелүүлээгүй тал өдөр бүр 5 хувийн анз төлнө." },
];

const term = (segmentId: string, quote: string, meaning = "Энэ заалтаар барьцааг буцаахгүй гэж тохирсон.") => ({ segmentId, quote, meaning });
const conflict = (over: Partial<{ segmentId: string; quote: string; why: string; lawRef: { articleId: string; paragraph?: string; quote?: string } }> = {}) => ({
  segmentId: "S3",
  quote: "өдөр бүр 5 хувийн анз төлнө",
  why: "Анзын хэмжээ хэт өндөр тул хуульд нийцэхгүй байж болзошгүй.",
  lawRef: { articleId: "IH-232", paragraph: "232.6", quote: "шүүх анзын хэмжээг багасгаж болно" },
  ...over,
});

describe("гэрээний заалтын тулгалт", () => {
  it("заалтын дугаар — «4.2.», «7.1)» эхлэлээс, үгүй бол хоосон", () => {
    expect(clauseOf(SEGS[1]!.text)).toBe("5.3");
    expect(clauseOf(SEGS[2]!.text)).toBe("7.1");
    expect(clauseOf("Талууд дараах зүйлийг тохиров")).toBe("");
  });

  it("сегмент дотор ишлэлийн өмнөх хамгийн сүүлийн олон түвшний дугаар («ГЭРЭЭ 1.1. …», «… 5.2. … 5.3. …»); огноо, дүнг дугаар гэж үзэхгүй", () => {
    expect(clauseOf("ОРОН СУУЦ ТҮРЭЭСЛЭХ ГЭРЭЭ 1.1. Түрээслүүлэгч байрыг өгнө.", "Түрээслүүлэгч байрыг өгнө")).toBe("1.1");
    expect(clauseOf("5.2. Төлбөрийг сар бүр төлнө. 5.3. Барьцааг буцаан олгохгүй.", "Барьцааг буцаан олгохгүй")).toBe("5.3");
    expect(clauseOf("Гэрээг 2025.12.01. Өдөр байгуулав, барьцаа 1 200 000. Түрээслэгч хүлээн авав.", "Түрээслэгч хүлээн авав")).toBe("");
  });

  it("сегментэд байгаа ишлэл үлдэнэ (хуудас, заалттай); зохиосон ишлэл хасагдана", () => {
    const r = verifyContract({ terms: [term("S2", "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй"), term("S2", "барьцааг 2 дахин нөхөн төлнө")], conflicts: [] }, SEGS, ARTS, new Set());
    expect(r.section.terms).toHaveLength(1);
    expect(r.section.terms[0]).toMatchObject({ segmentId: "S2", page: 2, clause: "5.3", quote: "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй" });
    expect(r.section.dropped.terms).toBe(1);
  });

  it("өөр сегментэд байвал тэр сегментийн хуудас, заалтаар", () => {
    const r = verifyContract({ terms: [term("S1", "Гэрээний үүргээ биелүүлээгүй тал өдөр бүр")], conflicts: [] }, SEGS, ARTS, new Set());
    expect(r.section.terms[0]).toMatchObject({ segmentId: "S3", page: 3, clause: "7.1" });
  });

  it("гэрээний тоо зөвхөн тулгасан сегментээс: «1 200 000» үлдэнэ, бусад «[…]»; тулгасан сегментийн тоо дараагийн бичвэрт зөвшөөрөгдөнө", () => {
    const r = verifyContract(
      { terms: [term("S2", "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй", "Барьцаа 1 200 000 төгрөгийг буцаахгүй, 3 000 000 төгрөг суутгана гэжээ.")], conflicts: [] },
      SEGS,
      ARTS,
      new Set(),
    );
    expect(r.section.terms[0]!.meaning).toContain("1 200 000");
    expect(r.section.terms[0]!.meaning).not.toContain("3 000 000");
    expect(r.numbers.has("1200000")).toBe(true);
    expect(r.numbers.has("5")).toBe(false);
  });

  it("зөрчил: хуулийн ишлэл тулгагдвал үлдэнэ, тулгагдахгүй бол хасагдана; тодорхой хуулийн нэртэй өгүүлбэр хасагдана", () => {
    const ok = verifyContract({ terms: [], conflicts: [conflict()] }, SEGS, ARTS, new Set());
    expect(ok.section.conflicts).toHaveLength(1);
    expect(ok.section.conflicts[0]).toMatchObject({ clause: "7.1", page: 3 });
    expect(ok.section.conflicts[0]!.law.articleId).toBe("IH-232");
    expect(ok.section.conflicts[0]!.why).toContain("хуульд нийцэхгүй байж болзошгүй");
    const badLaw = verifyContract({ terms: [], conflicts: [conflict({ lawRef: { articleId: "IH-232", paragraph: "232.6", quote: "анз хүчин төгөлдөр бус болно" } })] }, SEGS, ARTS, new Set());
    expect(badLaw.section.conflicts).toHaveLength(0);
    expect(badLaw.section.dropped.conflicts).toBe(1);
    const named = verifyContract(
      { terms: [], conflicts: [conflict({ why: "Хэрэглэгчийн эрхийг хамгаалах тухай хуулийн 11.1-д харшилна. Анз хэт өндөр байж болзошгүй." })] },
      SEGS,
      ARTS,
      new Set(),
    );
    expect(named.section.conflicts[0]!.why).toBe("Анз хэт өндөр байж болзошгүй.");
  });

  it("нягтлалтын шийдвэр: drop хасна, fix тайлбарыг солино", () => {
    const base = verifyContract({ terms: [], conflicts: [conflict(), conflict({ segmentId: "S2", quote: "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй" })] }, SEGS, ARTS, new Set()).section;
    const r = applyConflictReview(base, [
      { findingId: "C1", action: "fix", explanation: "Анзын хэмжээг шүүх багасгаж болох юм." },
      { findingId: "C2", action: "drop" },
    ]);
    expect(r.conflicts).toHaveLength(1);
    expect(r.conflicts[0]!.why).toBe("Анзын хэмжээг шүүх багасгаж болох юм.");
    expect(r.dropped.conflicts).toBe(1);
  });
});

describe("verifyDraftV2 — хаалга 2", () => {
  const input = complaintInputV2Z.parse({
    v: 2,
    type: "rental",
    door: "signed",
    party: { name: "Б.Болд", kind: "person", district: "Баянгол" },
    answers: { contractDate: "2025-12-01", what: "2 өрөө байр", rent: "800000", problem: "Барьцааг буцааж өгөхгүй байна", contacted: "Үгүй" },
    evidence: ["Чат, мессеж"],
    demands: [{ id: "refund", amount: 1200000 }],
  });

  it("гэрээний хэсэг, «Гэрээний хуулбар» хавсралт; тулгасан сегментийн тоо фактад үлдэнэ", async () => {
    const draft = (await fakeGomdolAi().writeV2({ input, articles: [IH232], today: "2026-12-16", segments: SEGS })).draft;
    draft.facts = ["Гэрээгээр барьцаа 1 200 000 төгрөг бөгөөд 5 хувийн анз гэжээ."];
    draft.contract = { terms: [term("S2", "барьцаа 1 200 000 төгрөгийг буцаан олгохгүй")], conflicts: [] };
    const r = verifyDraftV2(draft, input, [IH232], [], SEGS);
    expect(r.contract?.terms).toHaveLength(1);
    expect(r.facts[0]).toContain("1 200 000");
    expect(r.facts[0]).toContain("[…] хувийн");
    expect(r.attachments[0]).toBe("Гэрээний хуулбар");
  });

  it("хаалга 3 (none)-т гэрээний хэсэг байхгүй", async () => {
    const none = complaintInputV2Z.parse({ ...input, door: "none", answers: { what: "2 өрөө байр", rent: "800000", problem: "Барьцаа", contacted: "Үгүй" } });
    const draft = (await fakeGomdolAi().writeV2({ input: none, articles: [IH232], today: "2026-12-16" })).draft;
    const r = verifyDraftV2(draft, none, [IH232], []);
    expect(r.contract).toBeUndefined();
    expect(r.attachments).not.toContain("Гэрээний хуулбар");
  });
});
