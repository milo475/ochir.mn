import { describe, expect, it } from "vitest";
import type { ComplaintType, Demand } from "@/lib/gomdol/types";
import { startWizard, withType } from "@/lib/gomdol/v2/start";

type State = { type: ComplaintType | null; demands: Demand[]; evidence: string[]; answers: Record<string, string>; extra: string };
const base: State = { type: null, demands: [], evidence: [], answers: {}, extra: "" };
const draft: State = { ...base, type: "rental", demands: ["refund"], answers: { x: "миний бичсэн" }, extra: "нэмэлт" };

describe("маягтыг эхлүүлэх: ноорог, нүүрнээс сонгосон төрөл", () => {
  it("юу ч байхгүй бол эхнээс", () => {
    expect(startWizard({ draft: null, preset: null, base, door: "none" })).toBeNull();
  });

  it("нүүрнээс төрөл сонгосон бол төрлийн алхмыг давтан асуухгүй", () => {
    expect(startWizard({ draft: null, preset: "shop", base, door: "none" })).toEqual({ state: { ...base, type: "shop" }, step: 1, restored: false });
  });

  it("ноорог ганцаараа бол байсан алхамдаа", () => {
    expect(startWizard({ draft: { step: 4, state: draft }, preset: null, base, door: "none" })).toEqual({ state: draft, step: 4, restored: true });
  });

  it("ижил төрлийн ноорог бол байсан алхамдаа, гэхдээ төрлийн алхам руу буцаахгүй", () => {
    expect(startWizard({ draft: { step: 4, state: draft }, preset: "rental", base, door: "none" })).toMatchObject({ step: 4, restored: true });
    expect(startWizard({ draft: { step: 0, state: draft }, preset: "rental", base, door: "none" })).toMatchObject({ step: 1, restored: true });
  });

  it("өөр төрөл сонгосон бол төрөл солигдоно, бичсэн хариулт нь алга болохгүй", () => {
    const r = startWizard({ draft: { step: 4, state: draft }, preset: "shop", base, door: "none" })!;
    expect(r).toMatchObject({ step: 1, restored: true });
    expect(r.state).toMatchObject({ type: "shop", answers: draft.answers, extra: "нэмэлт" });
  });

  it("төрөл солиход тухайн төрөлд байхгүй шаардлагыг хасна", () => {
    expect(withType({ ...draft, demands: ["reinstate"], evidence: ["байхгүй баримт"] }, "shop", "none")).toMatchObject({ type: "shop", demands: [], evidence: [] });
  });
});
