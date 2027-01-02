import "server-only";
import { buildReport, checkRefs, reportRefs, type BuildInput } from "@/lib/geree/check/report";
import type { CheckReport } from "@/lib/geree/check/types";
import { lawProblems, lawTexts, refsOf } from "@/lib/laws/cited";
import type { Library } from "@/lib/laws/library";

/**
 * Уншилтаас бүрэн тайлан: дүрмийн эшилсэн хуулийг өнөөдрийн албан бичвэртэй тулгаж, өөрчлөгдсөн нь байвал тэр дүрмийг алгасна.
 * Санд ихэнх нь алга (хараахан татагдаагүй) бол null: хагас дутуу тайлан гаргахгүй, дараа дахин оролдоно.
 */
export async function makeReport(library: Library, now: Date, i: Omit<BuildInput, "closed">): Promise<CheckReport | null> {
  const use = `check:${i.def.key}`;
  const known = new Set(refsOf(use) ?? []);
  const broken = new Set(await lawProblems(library, use, now));
  // Бүртгэлд ороогүй эшлэл хуультай тулгагдаагүй гэсэн үг: мөн адил хэрэглэхгүй
  const refs = checkRefs(i.def);
  const closed = new Set(refs.filter((r) => !known.has(r) || broken.has(r)));
  if (closed.size * 2 > refs.length) return null;
  const report = buildReport({ ...i, closed });
  const cited = reportRefs(report);
  const laws = await lawTexts(library, cited);
  return cited.some((r) => !laws[r]) ? null : { ...report, laws };
}
