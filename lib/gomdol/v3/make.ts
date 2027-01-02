import "server-only";
import { LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import { flowRefs } from "@/lib/gomdol/v3/flow";
import { guideRefs } from "@/lib/gomdol/v3/guide";
import type { ComplaintInputV3, ComplaintResultV3 } from "@/lib/gomdol/v3/types";
import { lawProblems, lawTexts, opensOn } from "@/lib/laws/cited";
import type { Library } from "@/lib/laws/library";

/** Бүх маргаанд хамаатай: шаардах бичиг, нэхэмжлэлийн нийтлэг хэсэг */
const COMMON = ["draft:demand", "draft:claim"];

/** Энэ маргааны бичгүүдийн эшилсэн хуулиас өөрчлөгдсөн, олдохгүй байгаа нь; хоосон бол бичиг гаргаж болно */
export async function kindProblems(library: Library, kind: string, now: Date, fresh = false): Promise<string[]> {
  const out = new Set<string>();
  for (const [i, use] of [...COMMON, `kind:${kind}`].entries()) for (const r of await lawProblems(library, use, now, fresh && !i)) out.add(r);
  return [...out];
}

export interface ClosedKind {
  kind: string;
  option: string;
  /** Мөрдөж эхлээгүй хуулиас болсон бол нээгдэх өдөр */
  from: string | null;
  refs: string[];
}
/** Хууль нь өөрчлөгдөж түр зогссон маргаанууд */
export async function closedKinds(library: Library, now: Date, fresh = false): Promise<ClosedKind[]> {
  const out: ClosedKind[] = [];
  for (const [i, k] of LETTER_KINDS.entries()) {
    const refs = await kindProblems(library, k.key, now, fresh && !i);
    if (refs.length) out.push({ kind: k.key, option: k.option, from: opensOn(refs, now), refs });
  }
  return out;
}

/**
 * Хариултаас гарах бүх бичгийн эшилсэн хуулийг өнөөдрийн албан бичвэрээр нь. Хууль нь зөрсөн бол null: бичиг гаргахгүй.
 * «Дараа нь юу хийх вэ» зааврынх нь хуулийг хамт авна; тэнд нь зөрсөн бол бичиг гарна, зөвхөн тэр алхам нь харагдахгүй.
 */
export async function makeFlow(library: Library, input: ComplaintInputV3, now: Date): Promise<ComplaintResultV3 | null> {
  if ((await kindProblems(library, input.kind, now)).length) return null;
  const refs = flowRefs(input);
  const old = new Set(await lawProblems(library, "guide:gomdol", now));
  const laws = await lawTexts(library, [...new Set([...refs, ...guideRefs(input).filter((r) => !old.has(r))])]);
  return refs.some((r) => !laws[r]) ? null : { version: 3, laws };
}
