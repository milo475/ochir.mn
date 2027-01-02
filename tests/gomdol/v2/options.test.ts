import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProblemPicker } from "@/components/gomdol/ProblemPicker";
import { isPaper } from "@/lib/bichuuleh/catalog";
import { contractDef } from "@/lib/bichuuleh/registry";
import { startDraft, type WizardState } from "@/lib/bichuuleh/start";
import { DOORS } from "@/lib/gomdol/types";
import { allowedNumbers, complaintInputV2Z, inputErrorV2 } from "@/lib/gomdol/v2/input";
import { PAPER_PROBLEMS, PROBLEM_OPTIONS, complaintLabel, paperFor, paperHref, problemTypeOf } from "@/lib/gomdol/v2/options";
import { draftParam } from "@/lib/home/type-param";
import { matches, nameError } from "@/lib/pick";

const raw = {
  v: 2 as const,
  type: "other" as const,
  door: "none" as const,
  party: { name: "Дээд айл", kind: "person" as const, district: "other" as const },
  answers: { problem: "Дээд айлаас ус алдаж манай тааз нурсан", date: "2026-12-20", contacted: "Үгүй" },
  demands: [{ id: "compensation" as const, amount: 900000 }],
};

describe("гомдол: бүрэн жагсаалт", () => {
  it("нэр давхардахгүй; жагсаалтын нэр бүр өөрийн төрөлтэй", () => {
    const all = [...PROBLEM_OPTIONS, ...PAPER_PROBLEMS].map((o) => o.label);
    expect(new Set(all).size).toBe(all.length);
    for (const l of all) expect(nameError(l)).toBeNull();
    for (const o of PROBLEM_OPTIONS) expect(problemTypeOf(` ${o.label.toUpperCase()} `), o.label).toBe(o.type);
    expect(problemTypeOf("Тэмээ алдсан")).toBe("other");
  });
  it.each([
    ["dalai ailaas us", null],
    ["us aldsan", "Дээд айлаас ус алдсан"],
    ["барьцаа", "Түрээсийн барьцаагаа буцааж авах"],
    ["цалин", "Цалингаа аваагүй"],
    ["хөрш", "Хөршийн чимээ, саад"],
    ["зээлсэн мөнгө", "Хүнд зээлсэн мөнгөө буцааж авах"],
  ])("хайлт: «%s»", (q, label) => {
    const hits = PROBLEM_OPTIONS.filter((o) => matches(q, `${o.label} ${o.also ?? ""}`)).map((o) => o.label);
    if (label) expect(hits).toContain(label);
    else expect(hits).toEqual([]);
  });
  it("эхний алхамд бүгд, өөрөө бичих талбар; өөр бичгийн холбоос зөвхөн тэр хэсэг нээлттэй үед", () => {
    for (const door of DOORS) {
      const html = (papers: boolean) => renderToStaticMarkup(createElement(ProblemPicker, { door, card: null, papers, onCard: () => undefined, onName: () => undefined }));
      for (const o of PROBLEM_OPTIONS) expect(html(true)).toContain(o.label);
      expect(html(true)).toContain('id="problem-name"');
      for (const o of PAPER_PROBLEMS) {
        expect(html(true)).toContain(o.label);
        expect(html(false)).not.toContain(o.label);
      }
    }
  });
  it("хууль нь өөрчлөгдсөн асуудлыг сонгуулахгүй, шалтгааныг нь хэлнэ", () => {
    const off = (label: string) => (label === "Цалингаа аваагүй" ? "Хуулийг шалгаж байна" : undefined);
    const html = renderToStaticMarkup(createElement(ProblemPicker, { door: "none", card: null, papers: false, off, onCard: () => undefined, onName: () => undefined }));
    expect(html).toContain("Хуулийг шалгаж байна");
    expect(html.match(/<button[^>]* disabled/g)).toHaveLength(1);
  });
});

describe("өөр бичиг хэрэгтэй асуудал", () => {
  it.each([
    ["Утсаа хулгайд алдсан", "complaint"],
    ["tsagdaad gomdol", "complaint"],
    ["Татварын торгууль", "complaint"],
    ["Нөхрөөсөө салах", "claim"],
    ["Хүүхдийн тэтгэлэг", "claim"],
    ["Шүүхийн шийдвэрийг зөвшөөрөхгүй", "appeal"],
  ])("«%s» → %s", (said, paper) => expect(paperFor(said)?.paper).toBe(paper));
  it("жагсаалтын иргэний маргааныг өөр тийш явуулахгүй", () => {
    for (const o of PROBLEM_OPTIONS) expect(paperFor(o.label), o.label).toBeNull();
    for (const said of ["Ямаа алдсан", "Өвлийн гутал эвдэрсэн", "Өвөөгийн машин мөргүүлсэн"]) expect(paperFor(said), said).toBeNull();
  });
  it("холбоос нь бичгийн маягтыг төрөл, нэртэй нь нээнэ", () => {
    for (const x of PAPER_PROBLEMS) {
      expect(isPaper(x.paper), x.label).toBe(true);
      const q = new URL(paperHref(x, x.label), "https://x.mn").searchParams;
      expect(draftParam({ type: q.get("type"), name: q.get("name") })).toEqual({ type: x.paper, name: x.label, ...(x.answers ? { answers: x.answers } : {}) });
      // Урьдчилсан хариулт нь тэр бичигт байгаа сонголт
      for (const [id, v] of Object.entries(x.answers ?? {})) expect(contractDef(x.paper)?.questions.find((k) => k.id === id)?.options, `${x.label}: ${id}`).toContain(v);
    }
    // Хуучин холбоос, утастай нэр
    expect(draftParam({ type: "free", doc: "Гомдол", name: "Татварын акт" })).toEqual({ type: "complaint", name: "Татварын акт" });
    expect(draftParam({ type: "free" })).toBeNull();
    expect(draftParam({ type: "complaint", name: "Утас 99112233" })).toEqual({ type: "complaint" });
    const base: WizardState = { type: null, answers: {}, situation: "" };
    const preset = { type: "complaint" as const, name: "Татварын акт" };
    expect(startDraft({ draft: null, preset, base })).toEqual({ step: 1, restored: false, state: { type: "complaint", answers: {}, name: "Татварын акт", situation: "" } });
    // Өмнө ярьсан зүйлийг нь хаяхгүй
    const draft = { step: 3, state: { type: "complaint" as const, answers: {}, name: "Торгууль", situation: "Би ийм зүйл болсон" } };
    expect(startDraft({ draft, preset, base })).toMatchObject({ step: 3, restored: true, state: { name: "Татварын акт", situation: "Би ийм зүйл болсон" } });
  });
});

describe("асуудлын нэр", () => {
  it("хадгалагдаж, хуудсанд очно; байхгүй бол талбаргүй", () => {
    const i = complaintInputV2Z.parse({ ...raw, name: "  Дээд айлаас   ус алдсан 2 удаа " });
    expect(i.name).toBe("Дээд айлаас ус алдсан 2 удаа");
    expect(allowedNumbers(i).has("2")).toBe(true);
    expect(complaintLabel("other", i)).toBe("Дээд айлаас ус алдсан 2 удаа");
    const plain = complaintInputV2Z.parse(raw);
    expect(plain).not.toHaveProperty("name");
    expect(complaintLabel("other", plain)).toBe("Бусад");
    expect(complaintLabel("other", null)).toBe("Бусад");
  });
  it("утас, регистртэй нэрийг ойлгомжтой тайлбартай буцаана", () => {
    const r = complaintInputV2Z.safeParse({ ...raw, name: "Болд 99112233" });
    expect(r.success).toBe(false);
    expect(inputErrorV2(r.error!)).toContain("утас");
  });
});
