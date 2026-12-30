import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProblemPicker } from "@/components/gomdol/v2/ProblemPicker";
import { FREE_KINDS } from "@/lib/bichuuleh/free/kinds";
import { startDraft, type WizardState } from "@/lib/bichuuleh/start";
import { DOOR_TYPES, DOORS } from "@/lib/gomdol/types";
import { allowedNumbers, complaintInputV2Z, inputErrorV2 } from "@/lib/gomdol/v2/input";
import { PAPER_PROBLEMS, PROBLEM_OPTIONS, complaintLabel, paperFor, paperHref, problemGroups, problemTypeOf } from "@/lib/gomdol/v2/options";
import { writeTaskV2 } from "@/lib/gomdol/v2/prompts";
import { withType } from "@/lib/gomdol/v2/start";
import { freeParam } from "@/lib/home/type-param";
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
  it("нэр давхардахгүй; хоёр хаалганд хоёуланд нь зөвхөн тэнд байгаа төрөл", () => {
    const all = [...PROBLEM_OPTIONS, ...PAPER_PROBLEMS].map((o) => o.label);
    expect(new Set(all).size).toBe(all.length);
    for (const l of all) expect(nameError(l)).toBeNull();
    for (const door of DOORS)
      for (const o of problemGroups(door).flatMap((g) => g.options)) {
        expect(DOOR_TYPES[door]).toContain(o.type);
        expect(problemTypeOf(o.label, door), o.label).toBe(o.type);
      }
    expect(problemTypeOf("Тэмээ алдсан", "none")).toBe("other");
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
    const html = (papers: boolean) => renderToStaticMarkup(createElement(ProblemPicker, { door: "signed", type: null, papers, onPick: () => undefined }));
    for (const o of PROBLEM_OPTIONS) expect(html(true)).toContain(o.label);
    expect(html(true)).toContain('id="problem-name"');
    for (const o of PAPER_PROBLEMS) {
      expect(html(true)).toContain(o.label);
      expect(html(false)).not.toContain(o.label);
    }
  });
});

describe("өөр бичиг хэрэгтэй асуудал", () => {
  it.each([
    ["Утсаа хулгайд алдсан", "Гомдол"],
    ["tsagdaad gomdol", "Гомдол"],
    ["Татварын торгууль", "Гомдол"],
    ["Нөхрөөсөө салах", "Шүүхэд өгөх нэхэмжлэл"],
    ["Хүүхдийн тэтгэлэг", "Шүүхэд өгөх нэхэмжлэл"],
    ["Шүүхийн шийдвэрийг зөвшөөрөхгүй", "Шүүхийн шийдвэрт гаргах гомдол"],
  ])("«%s» → %s", (said, doc) => expect(paperFor(said)?.doc).toBe(doc));
  it("жагсаалтын иргэний маргааныг өөр тийш явуулахгүй", () => {
    for (const o of PROBLEM_OPTIONS) expect(paperFor(o.label), o.label).toBeNull();
    for (const said of ["Ямаа алдсан", "Өвлийн гутал эвдэрсэн", "Өвөөгийн машин мөргүүлсэн"]) expect(paperFor(said), said).toBeNull();
  });
  it("холбоос нь бичгийн маягтыг төрөл, нэртэй нь нээнэ", () => {
    for (const x of PAPER_PROBLEMS) {
      expect(FREE_KINDS.map((k) => k.label)).toContain(x.doc);
      const q = new URL(paperHref(x, x.label), "https://x.mn").searchParams;
      expect(q.get("type")).toBe("free");
      expect(freeParam({ doc: q.get("doc"), name: q.get("name") })).toEqual({ doc: x.doc, name: x.label });
    }
    expect(freeParam({ doc: "Зохиомол", name: "x" })).toBeNull();
    expect(freeParam({ doc: "Гомдол", name: "Утас 99112233" })).toEqual({ doc: "Гомдол", name: "" });
    const base: WizardState = { type: null, answers: {}, situation: "" };
    const paper = { doc: "Гомдол", name: "Татварын акт" };
    expect(startDraft({ draft: null, preset: "free", base, paper })).toEqual({ step: 2, restored: false, state: { type: "free", answers: { doc: "Гомдол" }, name: "Татварын акт", situation: "" } });
    // Өмнө ярьсан зүйлийг нь хаяхгүй
    const draft = { step: 3, state: { type: "free" as const, answers: { doc: "Гэрээ" }, name: "Түрээс", situation: "Би ийм зүйл болсон" } };
    expect(startDraft({ draft, preset: "free", base, paper })).toMatchObject({ step: 2, restored: true, state: { answers: { doc: "Гомдол" }, situation: "Би ийм зүйл болсон" } });
  });
});

describe("асуудлын нэр", () => {
  it("хадгалагдаж, AI, хуудсанд очно; байхгүй бол талбаргүй", () => {
    const i = complaintInputV2Z.parse({ ...raw, name: "  Дээд айлаас   ус алдсан 2 удаа " });
    expect(i.name).toBe("Дээд айлаас ус алдсан 2 удаа");
    expect(writeTaskV2(i, "2026-12-30")).toContain("«Дээд айлаас ус алдсан 2 удаа»");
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
  it("төрлөө солиход өмнөх нэр үлдэхгүй", () => {
    const s = { type: "other" as const, name: "Ус алдсан", demands: [], evidence: [] };
    expect(withType(s, "loan", "none").name).toBeUndefined();
    expect(withType(s, "loan", "none", "Ломбард").name).toBe("Ломбард");
  });
});
