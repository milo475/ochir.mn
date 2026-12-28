import { describe, expect, it } from "vitest";
import { faqCategories as categoriesFor } from "@/data/faq";
import { FAQ_EXAMPLES, searchFaq } from "@/lib/faq-search";

const faqCategories = categoriesFor(true);

/** 2026-12-24: хайлт зөвхөн асуултыг хардаг байсан тул өөрийн санал болгосон «хугацаа», «нэхэмжлэл»-д 0 хариу өгч байв */
const hits = (q: string) => searchFaq(faqCategories, q).flatMap((c) => c.items.map((i) => i.q));

describe("Асуултын хайлт", () => {
  it("талбарт санал болгосон үг бүр хариутай", () => {
    expect(FAQ_EXAMPLES.length).toBeGreaterThanOrEqual(3);
    for (const w of FAQ_EXAMPLES) expect(hits(w), w).not.toEqual([]);
  });

  it.each(["төлбөр", "хугацаа", "нэхэмжлэл", "буцаах", "хураамж", "шүүх", "PDF", "устгах", "үнэ"])("түгээмэл үг «%s» хариутай", (w) => {
    expect(hits(w)).not.toEqual([]);
  });

  it("«хугацаа» гэвэл хэр удаан хүлээхийг олно", () => {
    expect(hits("хугацаа")).toContain("Хэр удаан хүлээх вэ?");
  });

  it("хариулт доторх үгээр олно, том жижиг үсэг хамаагүй", () => {
    expect(hits("LEGALINFO")).toContain("Хуулийн ишлэл хэр үнэн зөв вэ?");
  });

  it("хэдэн үгийг дараалал харгалзахгүй хайна", () => {
    expect(hits("  зөвлөгөө   хуулийн ")).toContain("Энэ хуулийн зөвлөгөө мөн үү?");
    expect(hits("төлбөр байхгүйүг")).toEqual([]);
  });

  it("хоосон бол бүх асуулт, байхгүй үг бол хоосон", () => {
    expect(searchFaq(faqCategories, "  ")).toEqual(faqCategories);
    expect(hits("ъъъъ")).toEqual([]);
  });
});
