import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TypePicker } from "@/components/bichuuleh/TypePicker";
import { FREE_KINDS } from "@/lib/bichuuleh/free/kinds";
import { CONTRACT_GROUPS, CONTRACT_OPTIONS, PAPER_OPTIONS, guessDoc } from "@/lib/bichuuleh/free/options";
import { freeMatter, freeReviewTask, freeTask } from "@/lib/bichuuleh/free/prompts";
import { draftInputZ } from "@/lib/bichuuleh/input";
import { matches, nameError } from "@/lib/pick";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { startDraft, withDraftType, type WizardState } from "@/lib/bichuuleh/start";

const find = (q: string) => [...CONTRACT_OPTIONS, ...PAPER_OPTIONS].filter((o) => matches(q, `${o.label} ${o.also ?? ""}`)).map((o) => o.label);
const STORY = "Би машинаа хүнд сарын 800 000 төгрөгөөр 6 сарын хугацаатай түрээслүүлэх гэж байна. Түлшийг нь түрээслэгч хариуцна.";
const parse = (name?: string) => draftInputZ.safeParse({ v: 1, type: "free", answers: { doc: "Гэрээ" }, name, situation: STORY });

describe("түгээмэл бичгийн жагсаалт", () => {
  it("төрөл бүр нь байгаа төрөл, нэр давхардахгүй, нэрнээс нь таасантай таарна", () => {
    const all = [...CONTRACT_OPTIONS, ...PAPER_OPTIONS];
    expect(new Set(all.map((o) => o.label)).size).toBe(all.length);
    for (const o of all) {
      expect(FREE_KINDS.map((k) => k.label)).toContain(o.doc);
      expect(guessDoc(o.label), o.label).toBe(o.doc);
      expect(nameError(o.label)).toBeNull();
    }
  });

  it.each([
    ["машин түрээс", "Машин түрээслэх гэрээ"],
    ["mashin tureesleh geree", "Машин түрээслэх гэрээ"],
    ["хөдөлмөрийн гэрээ", "Ажилд авах гэрээ"],
    ["байрны гэрээ", "Байр, газар худалдах гэрээ"],
    ["газрын гэрээ", "Байр, газар худалдах гэрээ"],
    ["itgemjlel", "Итгэмжлэл"],
    ["batlan daalt", "Батлан даалтын гэрээ"],
    ["хүүхэд асрагч", "Гэрийн үйлчлэгч, хүүхэд асрагчийн гэрээ"],
    ["барилгын гэрээ", "Барилга, засварын гэрээ"],
    ["вэб сайт", "Веб, программ хийлгэх гэрээ"],
    ["франчайз", "Франчайзын гэрээ"],
  ])("хайлт: «%s»", (q, label) => expect(find(q)).toContain(label));

  it("хамаагүй үгэнд юу ч олохгүй, хоосонд бүгдийг гаргахгүй", () => {
    expect(find("малчин хөлслөх гэрээ")).not.toContain("Бэлэглэх гэрээ");
    expect(find("сансрын хөлөг")).toEqual([]);
    expect(find("  ")).toEqual([]);
  });
});

describe("өөрөө бичсэн нэрнээс төрлийг таах", () => {
  it.each([
    ["Малчин хөлслөх гэрээ", "Гэрээ"],
    ["malchin hulsluh geree", "Гэрээ"],
    ["Гэрээ цуцлах шаардлага", "Шаардах бичиг"],
    ["Нэхэмжлэлд өгөх хариу тайлбар", "Хариу тайлбар"],
    ["Шаардах эрх шилжүүлэх гэрээ", "Гэрээ"],
    ["Хариуцлагын гэрээ хийх", "Гэрээ"],
    ["Барилгын хяналтын гэрээ", "Гэрээ"],
    ["Нэхэмжлэлд хариу өгөх", "Хариу тайлбар"],
    ["Хүүхдийн тэтгэлгийн нэхэмжлэл", "Шүүхэд өгөх нэхэмжлэл"],
    ["Давж заалдах гомдол", "Шүүхийн шийдвэрт гаргах гомдол"],
    ["Цагдаад өгөх гомдол", "Гомдол"],
    ["Гэрээслэл", "Гэрээслэл"],
    ["Чөлөө авах өргөдөл", "Өргөдөл, хүсэлт"],
    ["Гэрээ дуусгавар болгох мэдэгдэл", "Бусад бичиг"],
  ])("«%s» → %s", (name, doc) => expect(guessDoc(name)).toBe(doc));
  it("тодорхойгүй бол таамаглахгүй", () => expect(guessDoc("Хөршийн маргаан")).toBeNull());
});

describe("бичгийн нэр", () => {
  it("цэвэрлэж хадгална; байхгүй бол талбаргүй", () => {
    expect(parse("  Машин   түрээслэх гэрээ ").data).toMatchObject({ name: "Машин түрээслэх гэрээ" });
    expect(parse().data).not.toHaveProperty("name");
  });
  it("утас, регистр, хэт урт нэрийг авахгүй", () => {
    for (const n of ["Гэрээ 99112233", "Гэрээ УБ90010112", "а".repeat(121)]) expect(parse(n).success, n).toBe(false);
  });
  it("AI-д хуулиа сонгоход, бичихэд, шалгахад очно", () => {
    const input = parse("Машин түрээслэх гэрээ").data!;
    const result = { doc: { title: "", subject: "", addressee: "", roles: { a: "", b: "" }, signers: [], sections: [], attachments: [] }, unused: [], questions: [], cautions: [], explanation: [] };
    for (const s of [freeMatter(input), freeTask(input, "2027-01-05"), freeReviewTask(input, result as never, "2027-01-05")]) expect(s).toContain("Машин түрээслэх гэрээ");
  });
});

describe("эхний алхам", () => {
  const html = (free: boolean) => renderToStaticMarkup(createElement(TypePicker, { free, type: null, onPick: () => undefined }));
  it("бэлэн загвар, бусад гэрээ, бичиг, өөрөө бичих талбар", () => {
    for (const x of [...CONTRACTS, ...CONTRACT_OPTIONS, ...PAPER_OPTIONS]) expect(html(true)).toContain(x.label);
    expect(html(true)).toContain('id="draft-name"');
  });
  it("бүлэг бүр хаалттай эхэлнэ; сонгосон гэрээний бүлэг нээлттэй", () => {
    expect(html(true).match(/<details/g)).toHaveLength(CONTRACT_GROUPS.length);
    expect(html(true)).not.toMatch(/<details[^>]* open/);
    const back = renderToStaticMarkup(createElement(TypePicker, { free: true, type: "free", doc: "Гэрээ", name: "Эвлэрлийн гэрээ", onPick: () => undefined }));
    expect(back.match(/<details[^>]* open/g)).toHaveLength(1);
  });
  it("хуулийн сан дутуу бол зөвхөн бэлэн загвар", () => {
    expect(html(false)).toContain(CONTRACTS[0]!.label);
    expect(html(false)).not.toContain("draft-name");
    expect(html(false)).not.toContain(CONTRACT_OPTIONS[0]!.label);
  });
  it("нүүрнээс «Өөр гэрээ, бичиг» дарсан хүн жагсаалтаас эхэлнэ; нэр нь төрөл сольж буцахад үлдэнэ", () => {
    const base: WizardState = { type: null, answers: {}, situation: "" };
    expect(startDraft({ draft: null, preset: "free", base })).toMatchObject({ step: 0, state: { type: "free" } });
    const named: WizardState = { type: "free", answers: { doc: "Гэрээ" }, name: "Бэлэглэх гэрээ", situation: "" };
    expect(withDraftType(withDraftType(named, "loan"), "free")).toEqual(named);
    expect(withDraftType(named, "loan")).not.toHaveProperty("name");
  });
});
