import { KINDS, LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import type { Kind } from "@/lib/bichuuleh/papers/kinds/kind";
import type { DraftInput, DraftType } from "@/lib/bichuuleh/types";

/** Маргааны төрлөөр салдаг бичгүүд: хууль өөрчлөгдвөл зөвхөн тэр маргаан нь зогсоно, бичиг бүхэлдээ биш */
export const kindsOf = (type: DraftType): readonly Kind[] => (type === "claim" ? KINDS : type === "demand" ? LETTER_KINDS : []);

/** Энэ бичиг тулгуурладаг эшлэлүүдийн нэр (lib/laws/cited.json-ийн `by`) */
export function usesOf(input: Pick<DraftInput, "type" | "answers">): string[] {
  const kind = kindsOf(input.type).find((k) => k.option === input.answers.about);
  return [`draft:${input.type}`, ...(kind ? [`kind:${kind.key}`] : [])];
}
