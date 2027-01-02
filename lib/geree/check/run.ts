import "server-only";
import { AiOutputError, spentOf, type GereeAi } from "@/lib/geree/ai";
import { CHECK_DEFS, OTHER, checkDefByKey } from "@/lib/geree/check";
import type { CheckKey } from "@/lib/geree/check/kinds";
import { makeReport } from "@/lib/geree/check/make";
import { compare, finish, type RawSettle, type ReadInput } from "@/lib/geree/check/read";
import { topicsOf } from "@/lib/geree/check/report";
import type { CheckReport, CheckWork, Side } from "@/lib/geree/check/types";
import { REVIEW_PATIENCE, jobError } from "@/lib/geree/delivery";
import type { ContractType, TranscriptPage, Usage } from "@/lib/geree/types";
import { segmentTranscript } from "@/lib/geree/verify";
import type { Library } from "@/lib/laws/library";

export interface RunInput {
  ai: Pick<GereeAi, "kind" | "read" | "settle">;
  library: Library;
  now(): Date;
  /** Уншсан гэрээ */
  pages: TranscriptPage[];
  type: ContractType;
  /** Хүний хэлсэн нэр */
  name?: string;
  /** Сонгосон дүрмийн багц; мэдэгдэхгүй бол "other" */
  chosen: CheckKey;
  worry: string;
  /** Хүн аль тал нь вэ; мэдэгдэхгүй бол тайлан дээр асууна */
  side(key: CheckKey): Side | null;
  org: boolean | null;
  /** Дундуур нь тасарсан ажлын бэлэн болсон хэсэг */
  saved: CheckWork | null;
  /** Бэлэн болсон хэсгийг хадгална; false — захиалга устсан */
  keep(work: CheckWork): Promise<boolean>;
  /** Дуудлага бүрийн зарцуулалт. Шидсэн алдааных нь зардлыг дуудсан тал өөрөө тооцно (`spentOf`) */
  spend(u: Usage): void;
  attempts: number;
  signal: AbortSignal;
}

/**
 * Уншсан гэрээнээс тайлан: төрлийг таних → заалтуудыг хоёр удаа бие даан унших → зөрсөнг гурав дахь удаа → тогтсон дүрэм.
 * AI дүгнэлт өгөхгүй, хууль дурдахгүй. Гэрээ шалгах (lib/geree/service.ts), гэрээтэй маргаан (lib/gomdol/service.ts) хоёр ижил ажиллана.
 * Алдаа гарвал шиднэ: дуудсан тал нь дараа нь `saved`-тэй нь дахин дуудна.
 */
export async function runCheck(i: RunInput): Promise<CheckReport | "notContract" | "gone"> {
  const { ai, signal, saved } = i;
  const segments = segmentTranscript(i.pages);
  let work = saved;
  if (!work) {
    const k = await ai.kind({ defs: CHECK_DEFS, segments, name: i.name ?? "", chosen: i.chosen, signal });
    i.spend(k.usage);
    if (!k.key) return "notContract";
    // Хүний сонголт давуу; өөр төрөлтэй төстэй бол тайлан дээр хэлж, солих боломж өгнө
    const open = i.chosen === "other";
    const seems = k.key !== "other" && k.key !== i.chosen ? k.key : null;
    work = { work: true, key: open ? k.key : i.chosen, guessed: open && !!seems, like: open ? null : seems, one: null, two: null, prev: null };
    if (!(await i.keep(work))) return "gone";
  }
  const def = checkDefByKey(work.key) ?? OTHER;
  const input: ReadInput = { def, topics: topicsOf(def), segments, worry: i.worry, name: i.name };

  // Хоёр бие даасан уншилт зэрэг; аль нэг нь тасарвал бэлэн болсныг нь хадгалж, дараа зөвхөн үлдсэнийг нь хийнэ
  const need = (["one", "two"] as const).filter((k) => !saved?.[k]);
  if (need.length) {
    const got = await Promise.allSettled(need.map((k) => ai.read({ ...input, second: k === "two", signal })));
    const bad: unknown[] = [];
    for (const [n, r] of got.entries()) {
      if (r.status === "rejected") {
        bad.push(r.reason);
        continue;
      }
      i.spend(r.value.usage);
      work = { ...work, [need[n]!]: r.value.reading };
    }
    if (!(await i.keep(work))) return "gone";
    for (const e of bad.slice(1)) i.spend(spentOf(e));
    if (bad.length) throw bad[0];
  }

  const draft = compare(input, work.one!, work.two!);
  let settled: RawSettle | null = null;
  if (draft.questions.length) {
    try {
      const r = await ai.settle({ ...input, questions: draft.questions, signal });
      i.spend(r.usage);
      settled = r.answers;
    } catch (e) {
      // Гурав дахь уншилт дахиад л болохгүй бол тайланг барихгүй: зөрсөн хэсгийг хүн өөрөө сонгоно
      const enough = !need.length && (e instanceof AiOutputError || i.attempts >= REVIEW_PATIENCE);
      if (signal.aborted || !enough) throw e;
      i.spend(spentOf(e));
    }
  }
  const side = i.side(def.key as CheckKey);
  const report = await makeReport(i.library, i.now(), {
    def,
    type: i.type,
    guessed: work.guessed,
    like: work.like,
    reading: finish(input, draft, settled),
    pages: i.pages,
    segments,
    side: side ?? "a",
    askSide: !side,
    org: i.org,
    worry: i.worry,
  });
  if (!report) throw jobError("LawLibraryIncomplete");
  return report;
}
