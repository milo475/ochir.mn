import { describe, expect, it } from "vitest";
import { addDefs, contractDef, hasDef } from "@/lib/bichuuleh/defs";
import { GROUP_OF, loadDef } from "@/lib/bichuuleh/load";
import { DRAFT_TYPES } from "@/lib/bichuuleh/types";

describe("хөтөч тодорхойлолтыг бүлгээр нь татна", () => {
  it("татахаас өмнө бүртгэлгүй, татсаны дараа яг тэр төрөл нь бүртгэгдэнэ", async () => {
    expect(hasDef("loan")).toBe(false);
    expect(() => contractDef("loan")).toThrow("Бүртгэгдээгүй төрөл");
    for (const t of DRAFT_TYPES) {
      await loadDef(t);
      expect(contractDef(t).type, t).toBe(t);
    }
  });

  it("төрөл бүр бүлэгтэй, нэг бүлгийг хоёр удаа татахгүй", async () => {
    expect(Object.keys(GROUP_OF).sort()).toEqual([...DRAFT_TYPES].sort());
    expect(loadDef("sale")).toBe(loadDef("gift"));
  });

  it("серверийн бүртгэл (registry.ts) яг адил тодорхойлолтуудыг өгнө", async () => {
    const loaded = new Map(DRAFT_TYPES.map((t) => [t, contractDef(t)]));
    const { CONTRACTS } = await import("@/lib/bichuuleh/registry");
    for (const c of CONTRACTS) expect(loaded.get(c.type), c.type).toBe(c);
    addDefs([]);
  });
});
