import { describe, expect, it } from "vitest";
import { LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import { visibleIn } from "@/lib/bichuuleh/questions";
import { stopsOf } from "@/lib/bichuuleh/types";
import { COMPLAINT_TYPES } from "@/lib/gomdol/types";
import { PROBLEM_OPTIONS, typeChoices } from "@/lib/gomdol/v2/options";
import { flowOf } from "@/lib/gomdol/v3/flow";
import { ELSE, kindIn, likely, problemOf, problemsIn } from "@/lib/gomdol/v3/problems";
import { EMPTY_FLOW, OWN, kindStep, startFlow, withKind, withPick, type FlowState } from "@/lib/gomdol/v3/start";

describe("жагсаалтын асуудал → маргааны төрөл", () => {
  it.each(PROBLEM_OPTIONS.map((o) => [o.label] as const))("«%s»: асуултууд нь бий, урьдчилсан хариулт нь жинхэнэ сонголт", (label) => {
    const p = problemOf(` ${label.toUpperCase()} `);
    expect(p).toMatchObject({ label });
    const flow = flowOf(p!.kind);
    expect(flow, p!.kind).not.toBeNull();
    const shown = visibleIn(flow!.questions, p!.answers ?? {});
    for (const [id, v] of Object.entries(p!.answers ?? {})) {
      const q = shown.find((x) => x.id === id);
      expect(q, `${p!.kind}.${id}`).toBeDefined();
      for (const one of v.split(" | ")) {
        expect(q!.options, `${p!.kind}.${id}`).toContain(one);
        // Маягт нээгдэхэд шууд зогсоохгүй
        expect(stopsOf(q!).map((s) => s.is)).not.toContain(one);
      }
    }
  });
  it("том товч бүрт өөрийн асуудлууд; ганц төрөлтэй бол асуухгүй", () => {
    for (const card of COMPLAINT_TYPES) for (const l of problemsIn(card)) expect(problemOf(l), `${card}: ${l}`).not.toBeNull();
    for (const card of typeChoices("none")) expect(problemsIn(card).length, card).toBeGreaterThan(0);
    expect(kindIn("employment")).toBe("job");
    expect(kindIn("shop")).toBeNull();
  });
  it("жагсаалтад байхгүй асуудал", () => expect(problemOf("Тэмээ алдсан")).toBeNull());
  it.each([
    ["найз зээлсэн мөнгөө өгөхгүй байна", "lent"],
    ["нохой хазсан", "hurt"],
    ["ажлаас халсан", "job"],
    ["худал мэдээ тараасан", "name"],
  ])("өөрийн үгээр: «%s» → ойролцоо нь %s", (said, kind) => {
    expect(likely(said)).toContain(kind);
    expect(likely(said).length).toBeLessThanOrEqual(4);
  });
});

describe("эхний алхам", () => {
  const lent = problemOf("Хүнд зээлсэн мөнгөө буцааж авах")!;
  it("жагсаалтаас сонговол төрөл нь шууд, нэрнээсээ тодорхой хариулт нь бөглөгдөнө", () => {
    expect(withPick(EMPTY_FLOW, { name: lent.label })).toMatchObject({ kind: "lent", name: lent.label });
    expect(withPick(EMPTY_FLOW, { name: "Захиалсан бараа ирээгүй" })).toEqual({ kind: "ref", name: "Захиалсан бараа ирээгүй", answers: { refFor: "Бараа, эд зүйл", refThing: "Барааг өгөөгүй" }, known: ["refFor", "refThing"], situation: "" });
  });
  it("том товч: олон төрөлтэй бол дараагийн алхамд тодруулна, ганц бол шууд", () => {
    expect(withPick(EMPTY_FLOW, { card: "shop" })).toEqual({ kind: null, ask: "shop", answers: {}, situation: "" });
    expect(withPick(EMPTY_FLOW, { card: "employment" })).toMatchObject({ kind: "job" });
  });
  it("өөрийн үгээр бичсэнийг хүн өөрөө тодруулна: таамаглахгүй", () => {
    const s = withPick(EMPTY_FLOW, { name: "Нохой хазсан" });
    expect(s).toMatchObject({ kind: null, ask: OWN, name: "Нохой хазсан" });
    const step = kindStep(s);
    expect(step.value).toBe("");
    expect(step.question.groups![0]).toMatchObject({ title: "Таны бичсэнд ойр" });
    // Төрөл бүр нэг л удаа, «Аль нь ч биш» сүүлд
    expect(new Set(step.question.options).size).toBe(step.question.options!.length);
    expect(step.question.options).toHaveLength(LETTER_KINDS.length);
    expect(step.kindOf(step.question.options!.at(-1)!)).toBe(ELSE);
    for (const k of LETTER_KINDS) if (k.key !== ELSE) expect(step.kindOf(k.option)).toBe(k.key);
    expect(step.pick(LETTER_KINDS.find((k) => k.key === "hurt")!.option)).toMatchObject({ kind: "hurt", ask: OWN, name: "Нохой хазсан" });
  });
  it("товчны асуудлуудаас нэрлэвэл төрөл, хариулт нь тогтоно; «Өөр зүйл болсон» → өөрийн үгээр", () => {
    const step = kindStep(withPick(EMPTY_FLOW, { card: "shop" }));
    expect(step.question.options).toEqual([...problemsIn("shop"), "Өөр зүйл болсон"]);
    const s = step.pick("Захиалсан бараа ирээгүй");
    expect(s).toMatchObject({ kind: "ref", ask: "shop", name: "Захиалсан бараа ирээгүй", answers: { refThing: "Барааг өгөөгүй" } });
    expect(kindStep(s).value).toBe("Захиалсан бараа ирээгүй");
    const other = kindStep(s).pick("Өөр зүйл болсон");
    expect(other).toMatchObject({ kind: ELSE, ask: "shop" });
    expect(kindStep(other).value).toBe("Өөр зүйл болсон");
  });
  it("төрлөө сольж буцахад хариулт, бичсэн түүх нь алга болохгүй", () => {
    let s: FlowState = { ...withPick(EMPTY_FLOW, { name: lent.label }), answers: { lent: "5000000" }, situation: "Би мөнгө зээлсэн." };
    s = withPick(s, { card: "employment" });
    expect(s).toMatchObject({ kind: "job", answers: {}, situation: "Би мөнгө зээлсэн.", kept: { lent: { lent: "5000000" } } });
    s = withKind(s, "lent", lent.label);
    expect(s).toMatchObject({ kind: "lent", answers: { lent: "5000000" } });
    expect(s.kept).toBeUndefined();
  });
});

describe("маягт нээгдэх", () => {
  const draft = { step: 4, state: { ...withPick(EMPTY_FLOW, { name: "Захиалсан бараа ирээгүй" }), situation: "Би гутал захиалсан." } };
  it("ноорог, холбоосгүй бол эхнээс; ноорог байвал зогссон газраас", () => {
    expect(startFlow({ draft: null, pick: null, base: EMPTY_FLOW })).toBeNull();
    expect(startFlow({ draft, pick: null, base: EMPTY_FLOW })).toEqual({ ...draft, restored: true });
  });
  it("холбоосоор ирвэл сонголттой нь хоёр дахь алхмаас; ижил холбоос бол зогссон газраас", () => {
    expect(startFlow({ draft: null, pick: { card: "shop" }, base: EMPTY_FLOW })).toMatchObject({ step: 1, restored: false, state: { ask: "shop" } });
    expect(startFlow({ draft, pick: { name: "Захиалсан бараа ирээгүй" }, base: EMPTY_FLOW })).toMatchObject({ step: 4, restored: true });
  });
  it("өөр сонголтоор ирвэл шинээр, бичсэн түүх нь үлдэнэ", () => {
    expect(startFlow({ draft, pick: { card: "employment" }, base: EMPTY_FLOW })).toMatchObject({ step: 1, restored: true, state: { kind: "job", situation: "Би гутал захиалсан." } });
  });
});
