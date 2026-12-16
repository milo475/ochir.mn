import { describe, expect, it } from "vitest";
import { gomdolConfig } from "@/lib/gomdol/config";
import { GOMDOL_ARTICLES, gomdolRequiredIds } from "@/lib/gomdol/selection";
import { memoryGomdolStore } from "@/lib/gomdol/store-memory";
import { COMPLAINT_STATUSES, DOOR_TYPES, DEMANDS_FOR } from "@/lib/gomdol/types";
import { complaintInputV2Z } from "@/lib/gomdol/v2/input";
import { CONTRACT_QUESTIONS, QUESTIONS, UNKNOWN, evidenceFor, visibleQuestions } from "@/lib/gomdol/v2/questions";

const rental = (over: Record<string, unknown> = {}) => ({
  v: 2,
  type: "rental",
  door: "signed",
  party: { name: "Б.Болд", kind: "person", district: "Баянгол" },
  answers: { contractDate: "2025-12-01", what: "2 өрөө байр", rent: "1 200 000", problem: "Барьцааг буцааж өгөхгүй байна", contacted: "Үгүй" },
  evidence: [],
  demands: [{ id: "refund", amount: 1200000 }],
  ...over,
});

describe("хаалга 2 — «Гэрээ хийсэн» оролт", () => {
  it("signed-д гэрээний огноо заавал, «Мэдэхгүй» болно", () => {
    const rest: Record<string, string> = { ...rental().answers };
    delete rest.contractDate;
    expect(complaintInputV2Z.safeParse(rental({ answers: rest })).success).toBe(false);
    const ok = complaintInputV2Z.parse(rental({ answers: { ...rental().answers, contractDate: UNKNOWN } }));
    expect(ok.door).toBe("signed");
    expect(ok.answers.contractDate).toBe(UNKNOWN);
  });

  it("door байхгүй бол none (хаалга 3 өөрчлөгдөхгүй), none-д гэрээний асуулт хаягдана", () => {
    const r = complaintInputV2Z.parse({ ...rental(), door: undefined });
    expect(r.door).toBe("none");
    expect(r.answers.contractDate).toBeUndefined();
  });

  it("«purchase» төрөл зөвхөн хаалга 2-т", () => {
    expect(DOOR_TYPES.none).not.toContain("purchase");
    expect(DOOR_TYPES.signed).toContain("purchase");
    expect(DOOR_TYPES.none).toHaveLength(9);
    const purchase = {
      ...rental(),
      type: "purchase",
      party: { name: "Шинэ Хотхон ХХК", kind: "org", district: "Хан-Уул" },
      answers: { contractDate: "2024-05-10", object: "Захиалгат орон сууц", price: "180 000 000", paid: "90 000 000", handed: "Хүлээж аваагүй", problem: "Хугацаа хэтэрсэн", contacted: "Үгүй" },
      demands: [{ id: "perform", amount: null }],
    };
    expect(complaintInputV2Z.safeParse(purchase).success).toBe(true);
    expect(complaintInputV2Z.safeParse({ ...purchase, door: "none" }).success).toBe(false);
    expect(DEMANDS_FOR.purchase).toEqual(["refund", "perform", "compensation", "discount", "repair", "cancel", "other"]);
    expect(QUESTIONS.purchase.map((q) => q.id)).toEqual(expect.arrayContaining(["object", "price", "paid", "dueDate", "handed", "problem", "contacted"]));
  });

  it("signed-д ажлын «бичгээр гэрээ байгуулсан уу» асуулт нуугдана, гэрээний асуулт эхэнд", () => {
    const none = visibleQuestions("employment", {}, "none").map((q) => q.id);
    const signed = visibleQuestions("employment", {}, "signed").map((q) => q.id);
    expect(none).toContain("contract");
    expect(signed).not.toContain("contract");
    expect(signed.slice(0, CONTRACT_QUESTIONS.length)).toEqual(CONTRACT_QUESTIONS.map((q) => q.id));
  });

  it("signed-д нотлох баримтаас «гэрээ» мөрүүд хасагдана (гэрээ хавсралтад автоматаар)", () => {
    expect(evidenceFor("employment", "none")).toContain("Хөдөлмөрийн гэрээ");
    expect(evidenceFor("employment", "signed")).not.toContain("Хөдөлмөрийн гэрээ");
    expect(evidenceFor("employment", "signed").length).toBeGreaterThan(0);
  });

  it("хаалга 3-ын нээлттэй эсэх зөвхөн none төрлүүдээр; purchase-ийн зүйлс давхардалгүй", () => {
    const none = new Set(gomdolRequiredIds());
    for (const id of GOMDOL_ARTICLES.purchase) if (!Object.entries(GOMDOL_ARTICLES).some(([t, ids]) => t !== "purchase" && ids.includes(id))) expect(none.has(id)).toBe(false);
    expect(new Set(GOMDOL_ARTICLES.purchase).size).toBe(GOMDOL_ARTICLES.purchase.length);
    expect(GOMDOL_ARTICLES.purchase).toEqual(expect.arrayContaining(["IH-243", "IH-343", "IH-75"]));
  });

  it("NEEDS_REUPLOAD төлөв, үнэ 25 000₮, MARGAAN_ENABLED", () => {
    expect(COMPLAINT_STATUSES).toContain("NEEDS_REUPLOAD");
    expect(gomdolConfig({}).signedPriceMnt).toBe(25000);
    expect(gomdolConfig({}).margaanEnabled).toBe(true);
    expect(gomdolConfig({ MARGAAN_ENABLED: "0", MARGAAN_PRICE_MNT: "100" })).toMatchObject({ margaanEnabled: false, signedPriceMnt: 100 });
  });
});

describe("гомдлын файл (memory store)", () => {
  it("үүсгэх, солих, устгах; door, pageCount, transcript хадгалагдана", async () => {
    const s = memoryGomdolStore();
    const f = (i: number) => ({ index: i, mime: "image/jpeg" as const, bytes: new Uint8Array([0xff, 0xd8, 0xff, i]) });
    const c = await s.create({ id: "c1", tokenHash: "h1", type: "rental", priceMnt: 25000, input: null, door: "signed", pageCount: 2, files: [f(0), f(1)] });
    expect(c).toMatchObject({ door: "signed", pageCount: 2, reuploadUsed: false, transcript: null });
    expect((await s.files("c1")).map((x) => x.index)).toEqual([0, 1]);
    await s.replaceFiles("c1", [f(5)]);
    expect((await s.files("c1")).map((x) => x.index)).toEqual([5]);
    await s.deleteFiles("c1");
    expect(await s.files("c1")).toEqual([]);
    const t = await s.create({ id: "c2", tokenHash: "h2", type: "other", priceMnt: 15000, input: null });
    expect(t).toMatchObject({ door: "none", pageCount: 0, transcript: null });
  });
});
