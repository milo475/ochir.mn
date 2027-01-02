import "server-only";
import { fakeAi } from "@/lib/geree/ai";
import { checkDefByKey } from "@/lib/geree/check";
import { compare, finish, type ReadInput } from "@/lib/geree/check/read";
import { buildReport, reportRefs, topicsOf } from "@/lib/geree/check/report";
import type { CheckReport } from "@/lib/geree/check/types";
import { segmentTranscript } from "@/lib/geree/verify";
import { citedArticles, lawTexts } from "@/lib/laws/cited";

/**
 * Танилцуулгын жишээ тайлан: зохиомол түрээсийн гэрээг жинхэнэ дүрмээр нь шалгасан. Гэрээ, уншилт нь локал туршилтынхтай нэг
 * (lib/geree/ai.ts), хуулийн текст нь legalinfo.mn-тэй тулгасан хуулбараас (lib/laws/cited.json).
 */
async function build(): Promise<CheckReport> {
  const ai = fakeAi();
  const blank = { mime: "image/jpeg" as const, bytes: Buffer.alloc(0) };
  const { pages } = await ai.transcribe([blank, blank]);
  const def = checkDefByKey("rental")!;
  const segments = segmentTranscript(pages);
  const worry = "Хугацаанаас өмнө гарвал барьцаагаа буцааж авч чадах уу?";
  const input: ReadInput = { def, topics: topicsOf(def), segments, worry };
  const [one, two] = await Promise.all([ai.read(input), ai.read({ ...input, second: true })]);
  const reading = finish(input, compare(input, one.reading, two.reading), null);
  const report = buildReport({ def, type: "rental", guessed: false, like: null, reading, pages, segments, side: "a", askSide: false, org: null, worry, closed: new Set() });
  const known = citedArticles();
  return { ...report, laws: await lawTexts({ articles: async (ids) => known.filter((a) => ids.includes(a.id)) }, reportRefs(report)) };
}

let made: Promise<CheckReport> | undefined;
export const sampleReport = (): Promise<CheckReport> => (made ??= build());
/** Жишээ гэрээ хоёр хуудастай */
export const SAMPLE_PAGES = 2;
