import { describe, expect, it } from "vitest";
import { CONTRACT_SIDES } from "@/lib/geree/context";
import { roleWord } from "@/lib/bichuuleh/kit/words";
import { CHECK_DEFS } from "@/lib/geree/check";
import { CHECK_KINDS, isCheckKey, kindSides } from "@/lib/geree/check/kinds";
import { CHECK_OPTIONS } from "@/lib/geree/options";
import { checkRefs } from "@/lib/geree/check/report";
import { refsOf } from "@/lib/laws/cited";
import { lintCheck } from "./walk";

/** Дүрэм бүр: бүх боломжит уншилтаар ажиллуулж үг, эшлэлийг нь шалгана */
describe.each(CHECK_DEFS.map((d) => [d.key, d] as const))("гэрээ шалгах дүрэм: %s", (key, def) => {
  it("үг, цэг таслал, эшлэл; ажилладаггүй дүрэм алга", () => expect(lintCheck(def)).toEqual([]), 60_000);
  it("эшлэл бүр хуулийн бүртгэлд бий (scripts/laws-cited.ts ажиллуулаагүй бол энд унана)", () => {
    const known = refsOf(`check:${key}`);
    expect(known).not.toBeNull();
    expect(checkRefs(def).filter((r) => !known!.includes(r))).toEqual([]);
  });
});

describe("багцын жагсаалт", () => {
  it("талуудын нэр ерөнхий төрлийнхтэй ижил дараалалтай, тийн ялгалд орно", () => {
    for (const [key, k] of Object.entries(CHECK_KINDS)) for (const s of k.sides) expect(() => roleWord(s), `${key}: ${s}`).not.toThrow();
    for (const [type, sides] of Object.entries(CONTRACT_SIDES)) {
      if (!sides.length) continue;
      expect(isCheckKey(type), type).toBe(true);
      kindSides(type).forEach((s, i) => expect(sides[i]!.toLowerCase(), type).toContain(s.toLowerCase()));
    }
  });
  it("сонгож болох нэр бүр өөрийн багцтай", () => {
    for (const o of CHECK_OPTIONS) expect(o.rules, o.label).not.toBe("other");
    const used = new Set<string>(CHECK_OPTIONS.map((o) => o.rules));
    expect(Object.keys(CHECK_KINDS).filter((k) => !used.has(k))).toEqual(["apartment", "other"]);
  });
});
