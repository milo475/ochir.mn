import { refsIn } from "@/lib/bichuuleh/compose";
import { CHECK_DEFS } from "@/lib/geree/check";
import { checkRefs } from "@/lib/geree/check/report";
import { GUIDE_LAWS } from "@/lib/guide/steps";
import { KINDS } from "@/lib/bichuuleh/papers/kinds";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { flowOf, flowRefs } from "@/lib/gomdol/v3/flow";
import { flowDef } from "../gomdol/v3/walk";
import { casesOf, cover, samples } from "../bichuuleh/walk";

/**
 * Хэрэглэгч бүрийн бүх эшлэл, мөн тайлбар нь тулгуурласан хэсгүүд.
 *  - `draft:<төрөл>` — гэрээ, бичиг. Маргааны төрлөөр салдаг бичигт зөвхөн маягтын нийтлэг хэсгийнх
 *  - `kind:<түлхүүр>` — маргааны төрөл: нэхэмжлэл, шаардах бичиг, гомдлын багцын бүх бичигт
 *  - `guide:<нэр>` — «дараа нь юу хийх вэ» заавар
 *  - `check:<багц>` — гэрээ шалгах дүрэм
 * `only` — зөвхөн эдгээр төрөл («sale», «kind:lent»); `per` — сонголт бүрийг оролцуулах бөглөлтийн тоо
 */
/** `allCites`-ийн нэр бүр: хэсэгчлэн, зэрэг цуглуулахад */
export const everyUse = (): string[] => [
  ...new Set([...CONTRACTS.flatMap((d) => [`draft:${d.type}`, ...casesOf(d).map((x) => x.uses.at(-1)!)]), ...KINDS.map((k) => `kind:${k.key}`), ...Object.keys(GUIDE_LAWS).map((n) => `guide:${n}`), ...CHECK_DEFS.map((d) => `check:${d.key}`)]),
];

export function allCites(only: readonly string[] | null = null, per = 25): Record<string, string[]> {
  const out = new Map<string, Set<string>>();
  const want = (use: string) => !only || only.some((o) => use === o || use === `draft:${o}`);
  const add = (use: string, refs: readonly string[]) => {
    const s = out.get(use) ?? out.set(use, new Set()).get(use)!;
    for (const r of refs) s.add(r);
  };
  for (const d of CONTRACTS) {
    if (want(`draft:${d.type}`)) add(`draft:${d.type}`, d.relies ?? []);
    for (const { uses, start } of casesOf(d)) {
      const use = uses.at(-1)!;
      if (want(use)) for (const x of [...samples(d, start.about ? 120 : 500, 11, start), ...cover(d, per, 13, start)]) add(use, refsIn(d, x));
    }
  }
  for (const k of KINDS) {
    if (!want(`kind:${k.key}`)) continue;
    add(`kind:${k.key}`, k.relies ?? []);
    if (!flowOf(k.key)) continue;
    const d = flowDef(k.key);
    for (const x of [...samples(d, 120, 17), ...cover(d, Math.ceil(per / 3), 19)]) add(`kind:${k.key}`, flowRefs({ kind: k.key, ...x }));
  }
  for (const [name, refs] of Object.entries(GUIDE_LAWS)) if (want(`guide:${name}`)) add(`guide:${name}`, refs);
  for (const d of CHECK_DEFS) if (want(`check:${d.key}`)) add(`check:${d.key}`, checkRefs(d));
  return Object.fromEntries([...out].map(([k, v]) => [k, [...v]]));
}
