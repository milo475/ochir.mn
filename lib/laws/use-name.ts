import { typeLabel } from "@/lib/bichuuleh/catalog";
import { KINDS } from "@/lib/bichuuleh/papers/kinds";
import { DRAFT_TYPES } from "@/lib/bichuuleh/types";
import { isCheckKey, kindLabel } from "@/lib/geree/check/kinds";

const GUIDES: Record<string, string> = { gomdol: "Гомдлын «Дараа нь юу хийх вэ» заавар", calc: "Нээлттэй тооцоолуур", aid: "Үнэ төлбөргүй хууль зүйн туслалцааны тайлбар" };

/** cited.json-ийн хэрэглэгчийн нэр: «draft:loan» → «Мөнгө зээлэх гэрээ», «kind:lent» → «Гомдол, нэхэмжлэл: Зээлсэн мөнгөө буцааж өгөхгүй байна» */
export function useName(use: string): string {
  const [kind, id] = [use.slice(0, use.indexOf(":")), use.slice(use.indexOf(":") + 1)];
  if (kind === "draft") {
    const t = DRAFT_TYPES.find((x) => x === id);
    if (t) return typeLabel(t);
  }
  if (kind === "guide") return GUIDES[id] ?? use;
  if (kind === "check") return isCheckKey(id) ? `Гэрээ шалгах: ${kindLabel(id)}` : use;
  const k = kind === "kind" ? KINDS.find((x) => x.key === id) : undefined;
  return k ? `Гомдол, нэхэмжлэл: ${k.option}` : use;
}
