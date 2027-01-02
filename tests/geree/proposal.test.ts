import { describe, expect, it } from "vitest";
import { checkContextZ } from "@/lib/geree/context";
import { proposalItems, proposalModel, renderProposal } from "@/lib/geree/proposal";
import type { TranscriptPage, VerifiedReport } from "@/lib/geree/types";
import { EMPTY_ME } from "@/lib/gomdol/v2/docs";

const transcript: TranscriptPage[] = [
  { page: 1, text: "ОРОН СУУЦ ТҮРЭЭСЛЭХ ГЭРЭЭ\n1.1. Түрээслүүлэгч 2 өрөө байрыг түрээслүүлнэ.", unreadable: 0 },
  { page: 2, text: "5.2. Түрээсийн төлбөрийг сар бүр төлнө. 5.3. Түрээслэгч гэрээг хугацаанаас өмнө цуцалбал барьцааг буцаан олгохгүй.", unreadable: 0 },
];

const report = (over: Partial<VerifiedReport> = {}): VerifiedReport => ({
  version: 1,
  riskLevel: "high",
  top: [],
  findings: [
    {
      id: "F1",
      title: "Барьцаа буцаахгүй",
      severity: "high",
      quotes: [{ segmentId: "S2", text: "Түрээслэгч гэрээг хугацаанаас өмнө цуцалбал барьцааг буцаан олгохгүй", page: 2 }],
      explanation: "…",
      basis: "law",
      law: [],
      recommendation: "…",
      suggestedText: "Түрээслэгч гэрээг хугацаанаас өмнө цуцалбал 30 хоногийн өмнө мэдэгдэж, барьцааг хохирлыг суутгаад буцаан олгоно.",
    },
    { id: "F2", title: "Тодорхойгүй", severity: "low", quotes: [{ segmentId: "S1", text: "Түрээслүүлэгч 2 өрөө байрыг түрээслүүлнэ", page: 1 }], explanation: "…", basis: "advice", law: [], recommendation: "…" },
  ],
  missing: [{ id: "M1", title: "Байрны байдал", why: "…", basis: "advice", law: [], suggestedText: "Байрыг хүлээлгэн өгөх, буцаан авахдаа акт үйлдэнэ." }],
  questions: [],
  notChecked: [],
  dropped: { findings: 0, quotes: 0, lawRefs: 0, missing: 0 },
  ...over,
});

const D = new Date("2026-12-16T04:00:00Z");
const sp = (s: string) => s.replace(/ /g, " ");

describe("«Гэрээнд нэмэлт, өөрчлөлт оруулах санал»", () => {
  it("зөвхөн санал болгосон текст (suggestedText)-тэй зүйлс, заалтын дугаартай; нэмэх зүйл", () => {
    const m = proposalModel(proposalItems(report(), transcript), checkContextZ.parse({ party: "Б.Болд" }), EMPTY_ME, D)!;
    expect(m.title).toBe("САНАЛ");
    expect(m.subject).toBe("Гэрээнд нэмэлт, өөрчлөлт оруулах тухай");
    expect(m.addressee).toBe("Хэнд: Б.Болд");
    expect(m.demands.map(sp)).toEqual([
      "Гэрээний 5.3 дахь заалтын «Түрээслэгч гэрээг хугацаанаас өмнө цуцалбал барьцааг буцаан олгохгүй» гэснийг «Түрээслэгч гэрээг хугацаанаас өмнө цуцалбал 30 хоногийн өмнө мэдэгдэж, барьцааг хохирлыг суутгаад буцаан олгоно.» гэж өөрчлөх.",
      "Гэрээнд «Байрыг хүлээлгэн өгөх, буцаан авахдаа акт үйлдэнэ.» гэсэн заалт нэмэх.",
    ]);
    expect(m.sender.name).toBe("[Таны овог нэр]");
  });

  it("хүлээн авагчгүй бол орлуулагч; Me бөглөсөн бол нэр", () => {
    const m = proposalModel(proposalItems(report(), transcript), null, { ...EMPTY_ME, surname: "Боржигин", parentName: "Бат", givenName: "Сарангэрэл", phone: "99110000" }, D)!;
    expect(m.addressee).toBe("Хэнд: [Гэрээний нөгөө тал]");
    expect(m.sender.name).toBe("Б.Сарангэрэл");
    expect(m.signature).toEqual({ role: "Санал гаргасан", name: "Б.Сарангэрэл" });
  });

  it("дугааргүй заалт — хуудсаар; санал алга бол бичиг гаргахгүй (null)", () => {
    const r = report({
      findings: [{ ...report().findings[0]!, quotes: [{ segmentId: "S1", text: "Түрээслүүлэгч 2 өрөө байрыг түрээслүүлнэ", page: 1 }] }],
      missing: [],
    });
    const noNum: TranscriptPage[] = [{ page: 1, text: "Түрээслүүлэгч 2 өрөө байрыг түрээслүүлнэ.", unreadable: 0 }];
    expect(sp(proposalModel(proposalItems(r, noNum), null, EMPTY_ME, D)!.demands[0]!)).toMatch(/^Гэрээний 1 дүгээр хуудасны «/);
    expect(proposalModel(proposalItems(report({ findings: [], missing: [] }), transcript), null, EMPTY_ME, D)).toBeNull();
  });

  it("хуулах текст", () => {
    const t = sp(renderProposal(proposalModel(proposalItems(report(), transcript), null, EMPTY_ME, D)!));
    expect(t).toContain("САНАЛ");
    expect(t).toContain("1. Гэрээний 5.3 дахь заалтын");
    expect(t).toContain("Санал гаргасан: ................ /[Таны овог нэр]/");
  });
});
