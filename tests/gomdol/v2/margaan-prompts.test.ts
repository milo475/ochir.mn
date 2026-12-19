import { describe, expect, it } from "vitest";
import type { Segment } from "@/lib/geree/types";
import { complaintInputV2Z } from "@/lib/gomdol/v2/input";
import { CONTRACT_RULES, DRAFT_V2C_SCHEMA, DRAFT_V2_SCHEMA, draftV2cZ, writeTaskV2 } from "@/lib/gomdol/v2/prompts";

const input = (over: Record<string, unknown> = {}) =>
  complaintInputV2Z.parse({
    v: 2,
    type: "rental",
    door: "signed",
    party: { name: "Б.Болд", kind: "person", district: "Баянгол" },
    answers: { contractDate: "2025-12-01", contractClause: "5.3", what: "2 өрөө байр", rent: "1200000", problem: "Барьцааг буцааж өгөхгүй <script>", contacted: "Үгүй" },
    evidence: [],
    demands: [{ id: "refund", amount: 1200000 }],
    ...over,
  });

const segments: Segment[] = [
  { id: "S1", page: 1, text: "1.1. Түрээслүүлэгч 2 өрөө байрыг түрээслүүлнэ." },
  { id: "S2", page: 2, text: "5.3. Барьцаа <б> 1 200 000 төгрөгийг гэрээ дуусахад буцаан олгоно." },
];

describe("хаалга 2 — AI-ийн даалгавар", () => {
  it("гэрээтэй бол <contract> ба сегментийн мөр, хариултын хэсэг хэвээр", () => {
    const t = writeTaskV2(input(), "2026-12-16", segments);
    expect(t).toContain("<contract>");
    expect(t).toContain("[S2 | х.2] 5.3. Барьцаа ‹б› 1 200 000");
    expect(t).toContain("Гэрээг хэзээ байгуулсан бэ?: 2025-12-01");
    expect(t).toContain("‹script›");
    expect(t).toMatch(/rules 17–20/);
  });

  it("гэрээгүй (хаалга 3) даалгавар өөрчлөгдөхгүй", () => {
    const none = input({ door: "none", answers: { what: "2 өрөө байр", rent: "1200000", problem: "Барьцаа", contacted: "Үгүй" } });
    const t = writeTaskV2(none, "2026-12-16");
    expect(t).not.toContain("<contract>");
    expect(t).not.toMatch(/rules 17–20/);
  });

  it("«Орон сууц, машин, газар» төрөлд бүлгийн тайлбар (ажил гүйцэтгэх / худалдах)", () => {
    const p = input({
      type: "purchase",
      party: { name: "Шинэ Хотхон ХХК", kind: "org", district: "Хан-Уул" },
      answers: { contractDate: "2024-05-10", object: "Захиалгат орон сууц", price: "180000000", paid: "90000000", handed: "Хүлээж аваагүй", problem: "Хугацаа хэтэрсэн", contacted: "Үгүй" },
      demands: [{ id: "perform", amount: null }],
    });
    const t = writeTaskV2(p, "2026-12-16", segments);
    expect(t).toContain("IH-343");
    expect(t).toContain("IH-243");
  });

  it("гэрээний схем зөвхөн C хувилбарт; дүрэм 17–20", () => {
    expect(JSON.stringify(DRAFT_V2_SCHEMA)).not.toContain('"contract"');
    expect(JSON.stringify(DRAFT_V2C_SCHEMA)).toContain('"contract"');
    expect(CONTRACT_RULES).toMatch(/17\. contract\.terms/);
    expect(CONTRACT_RULES).toMatch(/18\. contract\.conflicts/);
    const ok = draftV2cZ.safeParse({
      ok: true, reason: "", summary: "", keyPoints: [], timeline: [], facts: [], legal: [],
      letter: { docTitle: "ШААРДЛАГА", addressee: "", subject: "", demands: [], deadlineDays: 10 },
      claim: { subject: "", demands: [] }, evidence: { have: [], missing: [] }, escalation: [], followUps: [], missingInfo: [],
      contract: { terms: [{ segmentId: "S2", quote: "Барьцаа 1 200 000 төгрөгийг гэрээ дуусахад", meaning: "" }], conflicts: [] },
    });
    expect(ok.success).toBe(true);
  });

  it("гэрээ оруулсан бол contract.terms хоосон байж болохгүй (12/19 бодит туршилтад түрээсийн хэрэгт 0 заалт гарсан)", () => {
    expect(CONTRACT_RULES).toContain("Never leave contract.terms empty");
    expect(JSON.stringify(DRAFT_V2C_SCHEMA)).toContain("1–6 contract clauses");
  });
});
