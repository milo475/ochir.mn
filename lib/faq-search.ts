import type { FaqCategory, FaqItem } from "@/data/faq";

/** Хайлтын талбарт санал болгох үгс — бүгд хариутай байхыг tests/site/faq-search.test.ts шалгана */
export const FAQ_EXAMPLES = ["төлбөр", "хугацаа", "нэхэмжлэл"] as const;

const words = (s: string) => s.toLocaleLowerCase("mn").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** «буцаах» гэж хайхад «буцаана», «буцаадаггүй»-г ч олно */
const stem = (w: string) => (w.length >= 5 && w.endsWith("х") ? w.slice(0, -1) : w);

/** Асуулт, хариулт, түлхүүр үгээр; хэд хэдэн үг бичвэл бүгд орсон байх ёстой (дараалал хамаагүй) */
export function searchFaq(categories: FaqCategory[], query: string): FaqCategory[] {
  const need = words(query).map(stem);
  if (!need.length) return categories;
  const found = (i: FaqItem) => {
    const have = words(`${i.q} ${i.a} ${i.k ?? ""}`);
    return need.every((n) => have.some((h) => h.startsWith(n)));
  };
  return categories.map((c) => ({ ...c, items: c.items.filter(found) })).filter((c) => c.items.length > 0);
}
