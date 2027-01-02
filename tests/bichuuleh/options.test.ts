import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TypePicker } from "@/components/bichuuleh/TypePicker";
import { CATALOG, CONTRACT_GROUPS, CONTRACT_OPTIONS, LABELS, PAPER_OPTIONS, POPULAR, catalogHref, guessType, similar, typeLabel } from "@/lib/bichuuleh/catalog";
import { startDraft, withDraftType, type WizardState } from "@/lib/bichuuleh/start";
import { closedNote } from "@/lib/bichuuleh/text";
import { DRAFT_TYPES } from "@/lib/bichuuleh/types";
import { draftParam } from "@/lib/home/type-param";
import { nameError } from "@/lib/pick";

const find = (q: string) => similar(q).map((o) => o.label);

describe("бичгийн жагсаалт", () => {
  it("төрөл бүр жагсаалтад бий, нэр давхардахгүй", () => {
    expect(new Set(CATALOG.map((o) => o.label)).size).toBe(CATALOG.length);
    for (const o of CATALOG) expect(nameError(o.label)).toBeNull();
    // «Өөр гэрээ», «Өөр бичиг» нь өөрөө бичсэн нэрээс, `free` нь хуучин
    expect(DRAFT_TYPES.filter((t) => !CATALOG.some((o) => o.type === t))).toEqual(["general", "paper", "free"]);
    for (const t of new Set(CATALOG.map((o) => o.type))) expect(CATALOG.map((o) => o.label)).toContain(typeLabel(t));
  });

  it.each([
    ["машин түрээс", "Машин түрээслэх гэрээ"],
    ["mashin tureesleh geree", "Машин түрээслэх гэрээ"],
    ["хөдөлмөрийн гэрээ", "Ажилд авах гэрээ"],
    ["байрны гэрээ", "Байр, газар худалдах гэрээ"],
    ["газрын гэрээ", "Байр, газар худалдах гэрээ"],
    ["itgemjlel", "Итгэмжлэл"],
    ["batlan daalt", "Батлан даалтын гэрээ"],
    ["хүүхэд асрагч", LABELS.household.label],
    ["барилгын гэрээ", "Барилга, засварын гэрээ"],
    ["вэб сайт", "Веб, программ хийлгэх гэрээ"],
    ["франчайз", "Франчайзын гэрээ"],
  ])("хайлт: «%s»", (q, label) => expect(find(q)).toContain(label));

  it("хамаагүй үгэнд юу ч олохгүй, хоосонд бүгдийг гаргахгүй", () => {
    expect(find("малчин хөлслөх гэрээ")).not.toContain("Бэлэглэх гэрээ");
    expect(find("сансрын хөлөг")).toEqual([]);
    expect(find("  ")).toEqual([]);
  });

  it("холбоос нь маягтыг тэр нэр, урьдчилсан хариулттай нь нээнэ", () => {
    for (const o of CATALOG) {
      const q = Object.fromEntries(new URL(catalogHref(o), "https://x.mn").searchParams);
      expect(draftParam(q), o.label).toEqual({ type: o.type, ...(q.name ? { name: o.label } : {}), ...(q.name && o.answers ? { answers: o.answers } : {}) });
    }
  });
});

describe("өөрөө бичсэн нэрнээс төрлийг таах", () => {
  it.each([
    ["Малчин хөлслөх гэрээ", "general"],
    ["malchin hulsluh geree", "general"],
    ["Гэрээ цуцлах шаардлага", "demand"],
    ["Нэхэмжлэлд өгөх хариу тайлбар", "reply"],
    ["Шаардах эрх шилжүүлэх гэрээ", "general"],
    ["Хариуцлагын гэрээ хийх", "general"],
    ["Барилгын хяналтын гэрээ", "general"],
    ["Нэхэмжлэлд хариу өгөх", "reply"],
    ["Хүүхдийн тэтгэлгийн нэхэмжлэл", "claim"],
    ["Давж заалдах гомдол", "appeal"],
    ["Цагдаад өгөх гомдол", "complaint"],
    ["Гэрээслэл", "will"],
    ["Чөлөө авах өргөдөл", "petition"],
    ["Хөршийн маргаан", "general"],
  ])("«%s» → %s", (name, type) => expect(guessType(name)).toBe(type));
});

describe("эхний алхам", () => {
  const html = (o: Partial<Parameters<typeof TypePicker>[0]> = {}) => renderToStaticMarkup(createElement(TypePicker, { type: null, onPick: () => undefined, ...o }));
  it("түгээмэл нь том товчоор, бүх гэрээ, бичиг, өөрөө бичих талбар", () => {
    for (const x of [...POPULAR.map((t) => LABELS[t]), ...CONTRACT_OPTIONS, ...PAPER_OPTIONS]) expect(html()).toContain(x.label);
    expect(html()).toContain('id="draft-name"');
  });
  it("бүлэг бүр хаалттай эхэлнэ; сонгосон гэрээний бүлэг нээлттэй", () => {
    expect(html().match(/<details/g)).toHaveLength(CONTRACT_GROUPS.length);
    expect(html()).not.toMatch(/<details[^>]* open/);
    expect(html({ type: "gift", name: "Бэлэглэх гэрээ" }).match(/<details[^>]* open/g)).toHaveLength(1);
  });
  it("хууль нь өөрчлөгдсөн төрлийг сонгуулахгүй, хэзээ нээгдэхийг хэлнэ", () => {
    const shut = html({ closed: [{ type: "loan", from: null }, { type: "marital", from: "2027-01-01" }] });
    expect(shut).toContain(closedNote(null));
    expect(shut).toContain(closedNote("2027-01-01"));
    expect(closedNote("2027-01-01")).toContain("2027");
    // Зээл — том товч, жагсаалтын мөр; гэр бүлийн гэрээ — мөр
    expect(shut.match(/<button[^>]* disabled/g)).toHaveLength(3);
    expect(html()).not.toMatch(/<button[^>]* disabled/);
  });
});

describe("маягтын эхлэл", () => {
  const base: WizardState = { type: null, answers: {}, situation: "" };
  it("жагсаалтаас нэртэй нь сонгоход урьдчилсан хариулт бөглөгдөнө; хүн өөрчилснийг дарахгүй", () => {
    const picked = withDraftType(base, { type: "sale", name: "Мал худалдах гэрээ", answers: { kind: "Мал" } });
    expect(picked).toEqual({ type: "sale", name: "Мал худалдах гэрээ", answers: { kind: "Мал" }, situation: "" });
    const said = { ...picked, answers: { ...picked.answers, price: "100000" } };
    expect(withDraftType(withDraftType(said, { type: "loan" }), { type: "sale" })).toEqual(said);
  });
  it("хөтөчид үлдсэн хуучин «Өөр бичиг» ноорог шинэ төрөлд шилжинэ, бичсэн үг нь хэвээр", () => {
    const state = { type: "free" as const, answers: { doc: "Гомдол" }, name: "Татварын акт", situation: "Би ийм зүйл болсон" };
    expect(startDraft({ draft: { step: 3, state }, preset: null, base })).toEqual({ step: 1, restored: true, state: { type: "complaint", answers: {}, name: "Татварын акт", situation: "Би ийм зүйл болсон" } });
    expect(startDraft({ draft: { step: 3, state }, preset: { type: "loan" }, base })).toMatchObject({ step: 1, state: { type: "loan", answers: {}, kept: { complaint: { situation: "Би ийм зүйл болсон" } } } });
  });
});
