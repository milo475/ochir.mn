import { compose } from "@/lib/bichuuleh/compose";
import { parseCite } from "@/lib/laws/cite";
import { claimOf, flowOf, letterOf, stagesOf } from "@/lib/gomdol/v3/flow";
import type { ComplaintInputV3 } from "@/lib/gomdol/v3/types";

/** Шийдвэрийн сан дахь бичлэг: «IH-302.1», зүйл бүхэлдээ бол «IH-302» */
const caseLaw = (ref: string): string => {
  const { code, articleId, paragraph } = parseCite(ref);
  return paragraph && !ref.includes("#") ? `${code}-${paragraph}` : articleId;
};

/**
 * Төстэй шүүхийн шийдвэр хайх түлхүүр: хүний бичсэн үг, асуудлын нэр, маргаанд нь хамаарах хуулийн заалтууд. Процессын хууль, нийтлэг
 * заалт бүх хэрэгт адил тул зөвхөн үндэслэл хэсгийнхийг авна.
 */
export function searchOf(input: ComplaintInputV3): { text: string; laws: string[] } {
  const court = claimOf(input, { given: true, givenOn: "", stage: stagesOf(input)[0]?.value ?? "" });
  const p = "input" in court ? court : letterOf(input);
  const grounds = compose(p.def, p.input).sections.flatMap((s) => s.clauses.filter((c) => c.key.startsWith("law_")).flatMap((c) => c.law));
  return {
    text: [input.name, flowOf(input.kind)?.kind.option ?? "", ...Object.values(input.answers), input.situation].join("\n"),
    laws: [...new Set(grounds.map(caseLaw))],
  };
}
