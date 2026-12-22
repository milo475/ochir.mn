import { describe, expect, it } from "vitest";
import { NO, YES } from "@/lib/gomdol/v2/questions";
import { wizardProgress, wizardSteps } from "@/lib/gomdol/v2/steps";

const keys = (a: ReturnType<typeof wizardSteps>) => a.map((s) => s.key);

describe("Гомдол v2 — алхмын дараалал", () => {
  it("«Гэрээгээ оруулаад эхлэх»: гэрээтэй хаалганд төрлийн дараа шууд гэрээгээ оруулна", () => {
    const k = keys(wizardSteps({ type: "shop", answers: {}, door: "signed", mode: "create" }));
    expect(k.slice(0, 3)).toEqual(["type", "contract", "party"]);
    expect(k.filter((x) => x === "contract")).toHaveLength(1);
    expect(k.slice(-2)).toEqual(["me", "review"]);
  });

  it("гэрээгүй хаалга, засварт гэрээний алхамгүй", () => {
    expect(keys(wizardSteps({ type: "shop", answers: {}, door: "none", mode: "create" }))).not.toContain("contract");
    const revise = keys(wizardSteps({ type: "shop", answers: {}, door: "signed", mode: "revise" }));
    expect(revise[0]).toBe("party");
    expect(revise).not.toContain("contract");
  });

  it("төрөл сонгоогүй бол зөвхөн эхний алхам", () => {
    expect(keys(wizardSteps({ type: null, answers: {}, door: "signed", mode: "create" }))).toEqual(["type"]);
  });
});

describe("Гомдол v2 — явц", () => {
  const at = (answers: Record<string, string>, key: string, door: "none" | "signed" = "signed") => {
    const o = { type: "shop" as const, answers, door, mode: "create" as const };
    const steps = wizardSteps(o);
    const step = steps.find((s) => (s.key === "q" ? s.q.id === key : s.key === key))!;
    return wizardProgress(step, o);
  };

  it("нийт тоо хариултаас хамаарч өөрчлөгдөхгүй", () => {
    const before = at({}, "party");
    const after = at({ contacted: YES }, "evidence");
    const skipped = at({ contacted: NO }, "evidence");
    expect(after.total).toBe(before.total);
    expect(skipped).toEqual(after);
  });

  it("дараалсан алхамд өсөж, сүүлийнх нь нийт тоотой тэнцэнэ", () => {
    for (const answers of [{}, { contacted: YES }, { contacted: NO }] as Record<string, string>[]) {
      const o = { type: "shop" as const, answers, door: "signed" as const, mode: "create" as const };
      const n = wizardSteps(o).map((s) => wizardProgress(s, o).at);
      expect(n[0]).toBe(1);
      expect(n.every((x, i) => i === 0 || x > n[i - 1]!)).toBe(true);
      expect(n.at(-1)).toBe(wizardProgress(wizardSteps(o).at(-1)!, o).total);
    }
  });
});
