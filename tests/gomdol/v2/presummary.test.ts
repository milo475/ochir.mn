import { describe, expect, it } from "vitest";
import { complaintInputV2Z, type ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import { preSummary } from "@/lib/gomdol/v2/presummary";

const parse = (v: unknown): ComplaintInputV2 => {
  const r = complaintInputV2Z.safeParse(v);
  if (!r.success) throw new Error(JSON.stringify(r.error.issues));
  return r.data;
};

const rental = (o: Record<string, unknown> = {}) =>
  parse({
    v: 2,
    type: "rental",
    door: "none",
    party: { name: "Б.Болд", kind: "person", district: "Баянгол" },
    answers: { what: "2 өрөө байр", rent: "800000", problem: "Барьцааг буцааж өгөхгүй байна", contacted: "Үгүй" },
    evidence: ["Түрээс, барьцаа төлсөн баримт", "Чат, мессеж"],
    demands: [{ id: "refund", amount: 1200000 }],
    ...o,
  });

const employment = (commission: string) =>
  parse({
    v: 2,
    type: "employment",
    door: "none",
    party: { name: "Жишээ ХХК", kind: "org", district: "Сүхбаатар" },
    answers: { position: "Нягтлан", startDate: "2025-03-01", salary: "1500000", contract: "Бичгээр байгуулсан", status: "Ажиллаж байгаа", commission, problem: "2 сарын цалин олгоогүй", contacted: "Үгүй" },
    evidence: [],
    demands: [{ id: "pay", amount: 3000000 }],
  });

describe("preSummary — төлөхөөс өмнөх товч дүн (кодоор)", () => {
  it("түрээс, 1 200 000₮, Баянгол: үнэ, хураамж, шүүх, бичгүүд", () => {
    const p = preSummary(rental());
    expect(p.valueMnt).toBe(1200000);
    expect(p.feeMnt).toBe(33350);
    expect(p.labor).toBe(false);
    expect(p.courts?.civil).toContain("Баянгол, Хан-Уул, Сонгинохайрхан");
    expect(p.courts?.simplified).not.toBeNull();
    expect(p.docs).toEqual(["Тайлан", "Шаардлага", "Нэхэмжлэл"]);
    expect(p.minutes).toBe("2–4");
  });

  it("«Гэрээ хийсэн» хаалга — 2–5 минут", () => {
    const p = preSummary(rental({ door: "signed", answers: { contractDate: "2025-12-01", what: "2 өрөө байр", rent: "800000", problem: "Барьцааг буцааж өгөхгүй байна", contacted: "Үгүй" } }));
    expect(p.minutes).toBe("2–5");
  });

  it("ажил олгогч, комисс байхгүй: хураамж, шүүхгүй, дүүргийн гурван талт хороо, өргөдөл", () => {
    const p = preSummary(employment("Байхгүй"));
    expect(p.labor).toBe(true);
    expect(p.feeMnt).toBeNull();
    expect(p.courts).toBeNull();
    expect(p.laborWhere).toBe("Сүхбаатар дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо");
    expect(p.docs[2]).toBe("Өргөдөл");
  });

  it("ажил олгогч, комисс «Мэдэхгүй»: ерөнхий текст", () => {
    expect(preSummary(employment("Мэдэхгүй")).laborWhere).toBe(
      "Ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комисс, комиссгүй бол сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо",
    );
    expect(preSummary(employment("Байгаа")).laborWhere).toBe("Ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комисс");
  });

  it("зөвхөн мөнгөн бус шаардлага, аймаг/сум: үнэ, хураамж, шүүхгүй", () => {
    const p = preSummary(rental({ party: { name: "Б.Болд", kind: "person", district: "other" }, demands: [{ id: "repair", amount: null }] }));
    expect(p.valueMnt).toBeNull();
    expect(p.nonMoney).toBe(true);
    expect(p.feeMnt).toBeNull();
    expect(p.courts).toBeNull();
    expect(p.district).toBe("other");
  });

  it("нотлох баримт: төрөлд байхгүй зүйл хасагдаж, «бусад»-ыг таслалаар хуваана", () => {
    // Маягтын шалгалт төрөлд байхгүй баримтыг хүлээж авдаггүй — хамгаалалтыг шалгахын тулд parse-ийн дараа нэмэв
    const input = rental({ evidence: ["Чат, мессеж"], evidenceOther: "чат, зураг" });
    const p = preSummary({ ...input, evidence: [...input.evidence, "Огт өөр зүйл"] });
    expect(p.evidence).toEqual(["Чат, мессеж", "чат", "зураг"]);
  });
});
