import { describe, expect, it } from "vitest";
import { COMPLAINT_TYPES } from "@/lib/gomdol/types";
import { EVIDENCE, QUESTIONS, UNKNOWN, visibleQuestions } from "@/lib/gomdol/v2/questions";
import { allowedNumbers, claimValueMnt, complaintInputV2Z, inputErrorV2, parseMoney } from "@/lib/gomdol/v2/input";

const base = {
  v: 2,
  type: "shop",
  party: { name: "Гэрэлт ХХК", kind: "org", district: "Баянзүрх", address: "Баянзүрх дүүрэг, 26-р хороо", regNo: "", phone: "" },
  answers: {
    item: "Угаалгын машин, 7 кг",
    purchaseDate: "2026-11-03",
    price: "450 000₮",
    problem: "Хоёр долоо хоногийн дараа ус гоожиж эхэлсэн",
    contacted: "Тийм",
    contactedDate: UNKNOWN,
    contactedAnswer: "Засварт өгөөрэй гэсэн",
  },
  evidence: ["Төлбөрийн баримт (е-баримт)"],
  evidenceOther: "",
  demands: [{ id: "refund", amount: 450000 }, { id: "compensation", amount: 50000 }],
  demandOther: "",
  extra: "",
};

describe("асуултын багц", () => {
  it("төрөл бүрт асуулттай, id давхардалгүй, төгсгөлд хандсан эсэх, баримтын жагсаалттай", () => {
    for (const t of COMPLAINT_TYPES) {
      const ids = QUESTIONS[t].map((q) => q.id);
      expect(new Set(ids).size, t).toBe(ids.length);
      expect(ids.slice(-4), t).toEqual(["contacted", "contactedHow", "contactedDate", "contactedAnswer"]);
      expect(QUESTIONS[t].filter((q) => q.required).length, t).toBeGreaterThanOrEqual(2);
      expect(EVIDENCE[t].length, t).toBeGreaterThanOrEqual(4);
    }
  });

  it("showIf: хандаагүй бол огноо, хариу асуухгүй; халагдсан бол шийдвэр хүлээн авсан огноо", () => {
    const ids = (t: (typeof COMPLAINT_TYPES)[number], a: Record<string, string>) => visibleQuestions(t, a).map((q) => q.id);
    expect(ids("shop", { contacted: "Үгүй" })).not.toContain("contactedDate");
    expect(ids("shop", { contacted: "Тийм" })).toContain("contactedDate");
    expect(ids("employment", { status: "Халагдсан" })).toContain("decisionDate");
    expect(ids("employment", { status: "Ажиллаж байгаа" })).not.toContain("decisionDate");
    expect(ids("employment", { status: "Ажиллаж байгаа" })).not.toContain("endDate");
  });
});

describe("complaintInputV2Z", () => {
  it("зөв оролт: мөнгийг цифр болгоно, хувийн мэдээллийн түлхүүрийг хасна", () => {
    const r = complaintInputV2Z.parse({ ...base, me: { rd: "АА00000000" }, rd: "x", party: { ...base.party, rd: "y" } });
    expect(r.answers.price).toBe("450000");
    expect(r).not.toHaveProperty("me");
    expect(r).not.toHaveProperty("rd");
    expect(r.party).not.toHaveProperty("rd");
    expect(r.followUps).toEqual([]);
  });

  it("заавал асуулт хоосон → алдаа, асуултын нэрийг хэлнэ", () => {
    const p = complaintInputV2Z.safeParse({ ...base, answers: { ...base.answers, problem: "" } });
    expect(p.success).toBe(false);
    if (!p.success) expect(inputErrorV2(p.error, "shop")).toContain(QUESTIONS.shop.find((q) => q.id === "problem")!.label);
  });

  it("«Мэдэхгүй» зөвхөн зөвшөөрсөн асуултад", () => {
    expect(complaintInputV2Z.safeParse({ ...base, answers: { ...base.answers, purchaseDate: UNKNOWN } }).success).toBe(true);
    expect(complaintInputV2Z.safeParse({ ...base, answers: { ...base.answers, problem: UNKNOWN } }).success).toBe(false);
  });

  it("«Мэдэхгүй» сонголт (комисс, гэрээ, баталгаа) болон заавал биш текстэд зөвшөөрнө; заавал текстэд «хариулна уу»", () => {
    const emp = {
      ...base,
      type: "employment",
      evidence: [],
      demands: [{ id: "pay", amount: null }],
      answers: { position: "Нярав", startDate: "2025-03-01", salary: "1200000", contract: UNKNOWN, status: "Ажиллаж байгаа", problem: "Цалин олгоогүй", commission: UNKNOWN, contacted: "Үгүй" },
    };
    expect(complaintInputV2Z.safeParse(emp).success).toBe(true);
    expect(complaintInputV2Z.safeParse({ ...base, answers: { ...base.answers, warranty: UNKNOWN, branch: UNKNOWN } }).success).toBe(true);
    const loan = { ...base, type: "loan", evidence: [], demands: [{ id: "refund", amount: 1 }], answers: { loanDate: "2026-08-15", amount: "5000000", contractNo: UNKNOWN, problem: "Шимтгэл", contacted: "Үгүй" } };
    expect(complaintInputV2Z.parse(loan).answers.contractNo).toBe(UNKNOWN);
    const p = complaintInputV2Z.safeParse({ ...base, answers: { ...base.answers, item: UNKNOWN } });
    expect(p.success).toBe(false);
    if (!p.success) expect(inputErrorV2(p.error, "shop")).toBe("«Юу худалдаж авсан бэ?» асуултад хариулна уу");
  });

  it("далд асуултын хариуг хасна; огноо, сонголтын хэлбэр шалгана", () => {
    const r = complaintInputV2Z.parse({ ...base, answers: { ...base.answers, contacted: "Үгүй" } });
    expect(r.answers).not.toHaveProperty("contactedAnswer");
    expect(complaintInputV2Z.safeParse({ ...base, answers: { ...base.answers, purchaseDate: "11/03" } }).success).toBe(false);
    expect(complaintInputV2Z.safeParse({ ...base, answers: { ...base.answers, contacted: "Магадгүй" } }).success).toBe(false);
  });

  it("шаардлага төрөлд тохирсон, «Бусад» бол текст; баримт жагсаалтаас", () => {
    expect(complaintInputV2Z.safeParse({ ...base, demands: [{ id: "reinstate", amount: null }] }).success).toBe(false);
    expect(complaintInputV2Z.safeParse({ ...base, demands: [{ id: "other", amount: null }] }).success).toBe(false);
    expect(complaintInputV2Z.safeParse({ ...base, evidence: ["Зохиосон баримт"] }).success).toBe(false);
    expect(complaintInputV2Z.safeParse({ ...base, demands: [] }).success).toBe(false);
  });
});

describe("тоо, дүн", () => {
  it.each([
    ["450 000₮", 450000],
    ["450,000", 450000],
    ["450.000 төгрөг", 450000],
    ["1 200 000", 1200000],
    ["450000", 450000],
    [UNKNOWN, null],
    ["", null],
    ["дөрвөн зуу", null],
  ])("parseMoney(%s) → %s", (s, n) => {
    expect(parseMoney(s)).toBe(n);
  });

  it("allowedNumbers: огноог хэсэгчилж, эхний тэггүй хувилбартай; дүн", () => {
    const r = complaintInputV2Z.parse(base);
    const a = allowedNumbers(r);
    for (const n of ["2026", "11", "03", "3", "450000", "50000", "26", "7"]) expect(a.has(n), n).toBe(true);
    expect(a.has("999")).toBe(false);
  });

  it("claimValueMnt — мөнгөн шаардлагын нийлбэр (63.1.3), мөнгөн бус бол null", () => {
    expect(claimValueMnt(complaintInputV2Z.parse(base))).toBe(500000);
    expect(claimValueMnt(complaintInputV2Z.parse({ ...base, demands: [{ id: "replace", amount: null }] }))).toBeNull();
  });
});
