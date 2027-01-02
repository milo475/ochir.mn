import { STANDARD } from "@/lib/geree/check/topics/general";
import type { CheckCtx, Rule } from "@/lib/geree/check/types";

/** Даатгал, утас интернэт, цахилгаан дулаан ус, апп: хэвлэмэл гэрээний багцуудад нийтлэг жижиг хэсгүүд */

/** «1 200 000» */
export const group = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/**
 * Ерөнхий дүрмийн «Та бизнес эрхэлдэггүй бол…» гэсэн өгүүлбэр, түүний эшлэл (202) нь зөвхөн жирийн хүнд хамаатай. Энэ багцуудад
 * нөгөө тал нь үргэлж компани тул түүний уншилтад тэр хэсгийг хасаж, дүрмийг хоёр хуваана.
 */
export function forPrivate(r: Rule, person: (c: CheckCtx) => boolean): Rule[] {
  if (typeof r.explain !== "string" || !r.explain.includes(STANDARD)) return [r];
  const law = (r.law ?? []).filter((x) => !x.startsWith("202."));
  const own: Rule = { ...r, when: (f, c) => person(c) && r.when(f, c) };
  // Өөр хуулийн үндэслэлгүй бол компанид хэлэх зүйл үлдэхгүй
  if (!law.length) return [own];
  return [
    own,
    { ...r, id: `${r.id}Firm`, when: (f, c) => !person(c) && r.when(f, c), explain: r.explain.replace(STANDARD, "").trim(), law },
  ];
}
