import { describe, expect, it } from "vitest";
import { DRAFT_TTL_MS, clearDraft, draftKey, readDraft, sameDraft, writeDraft, type DraftFields } from "@/lib/gomdol/draft";

/** localStorage-тэй ижил гадаргуутай санах ой */
function memoryStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

const broken = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
  removeItem: () => {
    throw new Error("SecurityError");
  },
};

const fields: DraftFields = {
  type: "shop",
  recipient: "Номин супермаркет",
  facts: "12-р сарын 1-нд 450 000 төгрөгөөр утас авсан. 3 хоногийн дараа эвдэрсэн, солихоос татгалзсан.",
  demands: ["replace", "refund"],
  demandOther: "",
  evidence: "төлбөрийн баримт",
};

const NOW = 1_800_000_000_000;

describe("гомдлын ноорог (refresh хийхэд бичсэн зүйл алга болохгүй)", () => {
  it("шинэ гомдол ба засвар (token тус бүр) тусдаа түлхүүртэй", () => {
    expect(draftKey()).toBe("ochir-gomdol-draft");
    expect(draftKey("abc")).toBe("ochir-gomdol-draft:abc");
    expect(draftKey("abc")).not.toBe(draftKey("xyz"));
  });

  it("бичсэнээ хадгалаад буцааж уншина", () => {
    const s = memoryStore();
    writeDraft(s, draftKey(), fields, NOW);
    expect(readDraft(s, draftKey(), NOW + 60_000)).toEqual(fields);
  });

  it("ноорог байхгүй, эвдэрсэн JSON, буруу төрөл — null", () => {
    expect(readDraft(memoryStore(), draftKey(), NOW)).toBeNull();
    expect(readDraft(memoryStore({ "ochir-gomdol-draft": "{оо" }), draftKey(), NOW)).toBeNull();
    const wrongType = JSON.stringify({ ...fields, type: "hack", savedAt: NOW });
    expect(readDraft(memoryStore({ "ochir-gomdol-draft": wrongType }), draftKey(), NOW)).toBeNull();
  });

  it("30 хоногоос хуучин ноорог сэргээгдэхгүй, устгагдана", () => {
    const s = memoryStore();
    writeDraft(s, draftKey(), fields, NOW);
    expect(readDraft(s, draftKey(), NOW + DRAFT_TTL_MS + 1)).toBeNull();
    expect(s.m.has(draftKey())).toBe(false);
    expect(DRAFT_TTL_MS).toBe(30 * 24 * 60 * 60 * 1000);
  });

  it("тухайн төрөлд байхгүй, мэдэгдэхгүй шаардлагыг хаяна; урт текстийг хязгаарт нь тайрна", () => {
    const raw = JSON.stringify({ ...fields, type: "employment", demands: ["pay", "replace", "x"], facts: "а".repeat(5000), savedAt: NOW });
    const d = readDraft(memoryStore({ "ochir-gomdol-draft": raw }), draftKey(), NOW);
    expect(d?.demands).toEqual(["pay"]);
    expect(d?.facts.length).toBe(4000);
  });

  it("бүх талбар хоосон бол хадгалахгүй, хуучныг нь арилгана", () => {
    const s = memoryStore();
    writeDraft(s, draftKey(), fields, NOW);
    writeDraft(s, draftKey(), { type: "shop", recipient: " ", facts: "", demands: [], demandOther: "", evidence: "" }, NOW);
    expect(s.m.has(draftKey())).toBe(false);
  });

  it("clearDraft зөвхөн тухайн түлхүүрийг арилгана", () => {
    const s = memoryStore();
    writeDraft(s, draftKey(), fields, NOW);
    writeDraft(s, draftKey("abc"), fields, NOW);
    clearDraft(s, draftKey());
    expect(s.m.has(draftKey())).toBe(false);
    expect(s.m.has(draftKey("abc"))).toBe(true);
  });

  it("хөтөч хадгалахыг хориглосон (хувийн горим) үед алдаа шидэхгүй", () => {
    expect(readDraft(broken, draftKey(), NOW)).toBeNull();
    expect(() => writeDraft(broken, draftKey(), fields, NOW)).not.toThrow();
    expect(() => clearDraft(broken, draftKey())).not.toThrow();
  });

  it("засварын маягт: анхны утгаасаа өөрчлөгдөөгүй бол ижил гэж үзнэ (хадгалах шаардлагагүй)", () => {
    expect(sameDraft(fields, { ...fields, demands: [...fields.demands] })).toBe(true);
    expect(sameDraft(fields, { ...fields, facts: fields.facts + " Дахин очсон." })).toBe(false);
    expect(sameDraft(fields, { ...fields, demands: ["replace"] })).toBe(false);
    expect(sameDraft(fields, { ...fields, demands: ["refund", "replace"] })).toBe(true);
  });

  it("давхардсан шаардлагыг нэг болгоно", () => {
    const raw = JSON.stringify({ ...fields, demands: ["refund", "refund", "replace"], savedAt: NOW });
    expect(readDraft(memoryStore({ "ochir-gomdol-draft": raw }), draftKey(), NOW)?.demands).toEqual(["refund", "replace"]);
  });
});
