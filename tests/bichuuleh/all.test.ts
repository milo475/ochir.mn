import { describe, expect, it } from "vitest";
import { CATALOG, LABELS, POPULAR } from "@/lib/bichuuleh/catalog";
import { normalizeDraftAnswer } from "@/lib/bichuuleh/input";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { DRAFT_TYPES } from "@/lib/bichuuleh/types";
import { KINDS } from "@/lib/bichuuleh/papers/kinds";
import { usesOfLaw } from "@/lib/laws/cited";
import { nameError } from "@/lib/pick";

/** Бүх төрлийн бүртгэл, жагсаалт. Төрөл бүрийн бичвэрийг every-*.test.ts шалгана */
describe("бүх төрөл", () => {
  it("нэрлэсэн төрөл бүр бэлэн заалттай; нэр давхардахгүй", () => {
    const have = CONTRACTS.map((d) => d.type);
    expect(DRAFT_TYPES.filter((t) => t !== "free" && !have.includes(t))).toEqual([]);
    expect(new Set(CONTRACTS.map((d) => d.title)).size).toBe(CONTRACTS.length);
    expect(usesOfLaw("draft:").sort()).toEqual(have.map((t) => `draft:${t}`).sort());
    expect(usesOfLaw("kind:").sort()).toEqual(KINDS.map((k) => `kind:${k.key}`).sort());
    for (const [what, list] of [["түлхүүр", KINDS.map((k) => k.key)], ["нэр", KINDS.map((k) => k.option)], ["асуулт", KINDS.flatMap((k) => k.questions.map((q) => q.id))]] as const) expect(new Set(list).size, what).toBe(list.length);
    for (const o of CATALOG) expect(have, o.label).toContain(o.type);
    for (const t of POPULAR) expect(have).toContain(t);
    for (const [t, x] of Object.entries(LABELS)) expect(nameError(x.label), t).toBeNull();
  });
  it("жагсаалтын нэрийн урьдчилсан хариулт маягтын шалгалтад тэнцэнэ", () => {
    for (const o of CATALOG)
      for (const [id, v] of Object.entries(o.answers ?? {})) {
        const q = CONTRACTS.find((d) => d.type === o.type)!.questions.find((x) => x.id === id);
        expect(q, `${o.label}: ${id}`).toBeDefined();
        expect(normalizeDraftAnswer(q!, v), `${o.label}: ${id}`).toBe(v);
      }
  });
});
