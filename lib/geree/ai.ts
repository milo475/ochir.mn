import "server-only";
import type { CheckContext } from "@/lib/geree/context";
import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { pdfPageCount, splitPdf } from "@/lib/geree/pdf";
import {
  ANALYZE_SYSTEM,
  REPORT_SCHEMA,
  REVIEW_SCHEMA,
  REVIEW_SYSTEM,
  TRANSCRIBE_SYSTEM,
  TRANSCRIPT_SCHEMA,
  UNREADABLE,
  analyzeTask,
  articleBlocks,
  reportZ,
  reviewTask,
  reviewZ,
  transcriptZ,
} from "@/lib/geree/prompts";
import type { StoredMime } from "@/lib/geree/store";
import type {
  ContractType,
  LawArticleData,
  RawReport,
  Segment,
  TranscriptPage,
  Usage,
  VerifiedFinding,
} from "@/lib/geree/types";
import { addUsage, callCostUsd, ZERO_USAGE as ZERO } from "@/lib/geree/usage";

export interface AiFile {
  mime: StoredMime;
  bytes: Uint8Array;
}

export interface TranscribeResult {
  pages: TranscriptPage[];
  language: "mn" | "other";
  isContract: boolean;
  usage: Usage;
}

export interface ReviewDecision {
  findingId: string;
  action: "keep" | "drop" | "fix";
  explanation?: string;
  recommendation?: string;
}

export type BatchMemo = Map<number, Pick<TranscribeResult, "language" | "isContract"> & { pages: { page: number; text: string }[] }>;

/** `signal` — шалгалт устгагдвал ажиллаж буй дуудлагыг тасалж, дараагийнхыг эхлүүлэхгүй (зардал хэмнэнэ) */
export interface GereeAi {
  /**
   * `onBatch` — багц бүрийн дараа (ажлын lease сунгахад). `done` — уншсан багцууд: дундуур нь тасарвал дараагийн
   * оролдлогод дахин уншуулж (төлж) байхгүйн тулд дуудагч хадгалж байгаад буцааж өгнө.
   */
  transcribe(files: AiFile[], opts?: { onBatch?: () => Promise<void>; signal?: AbortSignal; done?: BatchMemo }): Promise<TranscribeResult>;
  /** `context` — шалгахаас өмнөх асуултын хариу (хаалга 1): шинжилгээг хүний тал, санаа зовнил руу төвлөрүүлнэ */
  analyze(i: { type: ContractType; segments: Segment[]; articles: LawArticleData[]; checklist: string[]; context?: CheckContext; signal?: AbortSignal }): Promise<{ report: RawReport; usage: Usage }>;
  review(i: { findings: VerifiedFinding[]; segments: Segment[]; articles: LawArticleData[]; signal?: AbortSignal }): Promise<{ decisions: ReviewDecision[]; usage: Usage }>;
}

/** AI-ийн гаралт 2 оролдлогоор ч хэлбэрт таараагүй */
export class AiOutputError extends Error {
  constructor(
    message: string,
    readonly usage: Usage,
  ) {
    super(message);
    this.name = "AiOutputError";
  }
}

const hasUsage = (u: Usage) => u.inputTokens > 0 || u.outputTokens > 0;

/** Алдаа гарахаас өмнө нэгэнт зарцуулсан токен — захиалгын «AI зардал» дутуу гарахгүй */
export function spentOf(e: unknown): Usage {
  if (e instanceof AiOutputError) return e.usage;
  return (e instanceof Error && (e as { spent?: Usage }).spent) || ZERO;
}

function withSpent(e: unknown, before: Usage): unknown {
  if (e instanceof AiOutputError) return new AiOutputError(e.message, addUsage(before, e.usage));
  if (e instanceof Error && hasUsage(before)) Object.assign(e, { spent: addUsage(before, spentOf(e)) });
  return e;
}

/**
 * Үндсэн загвар татгалзвал (stop_reason "refusal") ижил хүсэлтэд дахин татгалзах нь элбэг, загвар хаагдвал (404)
 * дахин оролдоод нэмэргүй — энэ дарааллаар нөөц загварт шилжинэ. Төлсөн хүн бичгээ авах ёстой.
 * Зөвшөөрөгдсөн хосууд: platform.claude.com → refusals and fallback, 2026-12-23-нд шалгасан.
 */
export const FALLBACK_MODELS = ["claude-opus-5", "claude-opus-4-8"];

/** @anthropic-ai/sdk-ийн хэрэглэдэг хэсэг (тестэд stub) */
export interface AnthropicLike {
  messages: {
    stream(body: Record<string, unknown>, options?: { signal?: AbortSignal }): {
      finalMessage(): Promise<{
        content: Array<{ type: string; text?: string }>;
        stop_reason: string | null;
        usage: {
          input_tokens: number;
          output_tokens: number;
          cache_creation_input_tokens?: number | null;
          cache_read_input_tokens?: number | null;
        };
      }>;
    };
  };
}

/** Нэг дуудлагад илгээх хуудасны дээд тоо */
export const PAGES_PER_CALL = 5;
/** Opus 5.5-д thinking үргэлж асаалттай — max_tokens түүнийг ч багтаана */
const MAX_TOKENS = { transcribe: 32_000, analyze: 32_000, review: 16_000 } as const;
const MAX_TOKENS_CAP = 64_000;

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
const countUnreadable = (t: string) => t.split(UNREADABLE).length - 1;

export type Block = Record<string, unknown>;

export interface JsonCallArgs<S extends z.ZodTypeAny> {
  system: string;
  content: Block[];
  schema: object;
  zod: S;
  maxTokens: number;
  effort: "low" | "medium" | "high";
  check?: (v: z.output<S>) => string | null;
  signal?: AbortSignal;
}

export type JsonCall = <S extends z.ZodTypeAny>(x: JsonCallArgs<S>) => Promise<{ data: z.output<S>; usage: Usage }>;

/** Жинхэнэ Anthropic клиент (гэрээ шалгагч, гомдол бичих хоёул хэрэглэнэ) */
export function anthropicClient(apiKey: string): AnthropicLike {
  return new Anthropic({ apiKey, maxRetries: 2, timeout: 10 * 60_000 }) as unknown as AnthropicLike;
}

/** Нэг хүсэлт → JSON → zod. Буруу бол нэг удаа дахин (max_tokens-д тасарвал 2 дахин их), татгалзвал нөөц загвараар. */
export function jsonCaller(client: AnthropicLike, model: string): JsonCall {
  return async function callJson<S extends z.ZodTypeAny>(x: JsonCallArgs<S>): Promise<{ data: z.output<S>; usage: Usage }> {
    let usage = ZERO;
    let maxTokens = x.maxTokens;
    let last = "";
    const models = [model, ...FALLBACK_MODELS.filter((m) => m !== model)];
    let using = 0;
    for (let rejected = 0; rejected < 2; ) {
      x.signal?.throwIfAborted();
      const current = models[using]!;
      let msg: Awaited<ReturnType<ReturnType<AnthropicLike["messages"]["stream"]>["finalMessage"]>>;
      try {
        msg = await client.messages
          .stream(
            {
              model: current,
              max_tokens: maxTokens,
              system: x.system,
              messages: [{ role: "user", content: x.content }],
              // Opus 4.8 талбаргүй бол бодохгүй ажилладаг; бусдад нь анхнаасаа асаалттай
              ...(current === "claude-opus-4-8" ? { thinking: { type: "adaptive" } } : {}),
              output_config: { effort: x.effort, format: { type: "json_schema", schema: x.schema } },
            },
            { signal: x.signal },
          )
          .finalMessage();
      } catch (e) {
        if ((e as { status?: unknown } | null)?.status === 404 && using < models.length - 1) {
          using += 1;
          continue;
        }
        throw withSpent(e, usage);
      }
      const u = msg.usage;
      const cacheWrite = u.cache_creation_input_tokens ?? 0;
      const cacheRead = u.cache_read_input_tokens ?? 0;
      const costUsd = callCostUsd(current, { input: u.input_tokens, output: u.output_tokens, cacheWrite, cacheRead });
      usage = addUsage(usage, {
        inputTokens: u.input_tokens + cacheWrite + cacheRead,
        outputTokens: u.output_tokens,
        ...(costUsd === undefined ? {} : { costUsd }),
      });
      if (msg.stop_reason === "max_tokens") {
        last = "max_tokens";
        maxTokens = Math.min(maxTokens * 2, MAX_TOKENS_CAP);
        rejected += 1;
        continue;
      }
      if (msg.stop_reason === "refusal") {
        last = "refusal";
        if (using === models.length - 1) break;
        using += 1;
        continue;
      }
      const text = msg.content
        .filter((b) => b.type === "text")
        .map((b) => b.text ?? "")
        .join("");
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        last = "bad_json";
        rejected += 1;
        continue;
      }
      const parsed = x.zod.safeParse(json);
      if (!parsed.success) {
        last = "bad_shape";
        rejected += 1;
        continue;
      }
      const problem = x.check?.(parsed.data) ?? null;
      if (problem) {
        last = problem;
        rejected += 1;
        continue;
      }
      return { data: parsed.data, usage };
    }
    throw new AiOutputError(`AI output rejected: ${last}`, usage);
  };
}

export function anthropicAi(o: { apiKey: string; model: string; client?: AnthropicLike }): GereeAi {
  const callJson = jsonCaller(o.client ?? anthropicClient(o.apiKey), o.model);

  /** Зураг ≤5-аар, PDF ≤5 хуудастай хэсгээр */
  async function batches(files: AiFile[]): Promise<{ blocks: Block[]; pages: number }[]> {
    const out: { blocks: Block[]; pages: number }[] = [];
    let imgs: AiFile[] = [];
    const flush = () => {
      if (!imgs.length) return;
      const blocks: Block[] = [];
      imgs.forEach((f, i) => {
        blocks.push({ type: "text", text: `Page ${i + 1}:` });
        blocks.push({ type: "image", source: { type: "base64", media_type: f.mime, data: b64(f.bytes) } });
      });
      out.push({ blocks, pages: imgs.length });
      imgs = [];
    };
    for (const f of files) {
      if (f.mime === "application/pdf") {
        flush();
        for (const part of await splitPdf(f.bytes, PAGES_PER_CALL)) {
          const pages = await pdfPageCount(part);
          out.push({
            blocks: [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: b64(part) } }],
            pages,
          });
        }
      } else {
        imgs.push(f);
        if (imgs.length === PAGES_PER_CALL) flush();
      }
    }
    flush();
    return out;
  }

  return {
    async transcribe(files, opts) {
      let usage = ZERO;
      const pages: TranscriptPage[] = [];
      let mnPages = 0;
      let isContract = false;
      for (const [i, b] of (await batches(files)).entries()) {
        opts?.signal?.throwIfAborted();
        const hit = opts?.done?.get(i);
        const r = hit ? { data: hit, usage: ZERO } : await callJson({
          system: TRANSCRIBE_SYSTEM,
          content: [...b.blocks, { type: "text", text: `Transcribe these ${b.pages} page(s).` }],
          schema: TRANSCRIPT_SCHEMA,
          zod: transcriptZ,
          maxTokens: MAX_TOKENS.transcribe,
          effort: "medium",
          check: (v) => (v.pages.length === b.pages ? null : "page_count"),
          signal: opts?.signal,
        }).catch((e: unknown) => {
          throw withSpent(e, usage);
        });
        opts?.done?.set(i, r.data);
        usage = addUsage(usage, r.usage);
        const sorted = [...r.data.pages].sort((a, c) => a.page - c.page);
        for (const p of sorted) {
          pages.push({ page: pages.length + 1, text: p.text, unreadable: countUnreadable(p.text) });
        }
        if (r.data.language === "mn") mnPages += b.pages;
        isContract ||= r.data.isContract;
        await opts?.onBatch?.();
      }
      const language = pages.length > 0 && mnPages * 2 >= pages.length ? "mn" : "other";
      return { pages, language, isContract, usage };
    },

    async analyze(i) {
      const r = await callJson({
        system: ANALYZE_SYSTEM,
        content: [
          { type: "text", text: `Laws:\n\n${articleBlocks(i.articles)}`, cache_control: { type: "ephemeral" } },
          { type: "text", text: analyzeTask(i.type, i.checklist, i.segments, i.context) },
        ],
        schema: REPORT_SCHEMA,
        zod: reportZ,
        maxTokens: MAX_TOKENS.analyze,
        effort: "high",
        signal: i.signal,
      });
      return { report: r.data, usage: r.usage };
    },

    async review(i) {
      const cited = new Set(i.findings.flatMap((f) => f.law.map((l) => l.articleId)));
      const articles = i.articles.filter((a) => cited.has(a.id));
      const r = await callJson({
        system: REVIEW_SYSTEM,
        content: [
          { type: "text", text: articles.length ? `Laws:\n\n${articleBlocks(articles)}` : "Laws: none cited." },
          { type: "text", text: reviewTask(i.findings, i.segments) },
        ],
        schema: REVIEW_SCHEMA,
        zod: reviewZ,
        maxTokens: MAX_TOKENS.review,
        effort: "high",
        signal: i.signal,
      });
      return { decisions: r.data.decisions, usage: r.usage };
    },
  };
}

// ───────────────────────── Локал/тестийн fake ─────────────────────────

export interface FakeAiScript {
  transcribe: GereeAi["transcribe"];
  analyze: GereeAi["analyze"];
  review: GereeAi["review"];
}

/** Жишээ түрээсийн гэрээ — локалд зураг оруулахад «уншсан» текст */
const SAMPLE_PAGES = [
  `ОРОН СУУЦ ТҮРЭЭСЛЭХ ГЭРЭЭ

1.1. Түрээслүүлэгч нь өөрийн өмчлөлийн орон сууцыг Түрээслэгчид 12 сарын хугацаагаар түрээслүүлнэ.

2.1. Түрээсийн төлбөр сард 1 200 000 төгрөг бөгөөд сар бүрийн 5-ны дотор төлнө.

3.2. Түрээсийн төлбөрийг хугацаандаа төлөөгүй бол хоног тутамд төлбөрийн 1 хувиар алданги тооцно.`,
  `4.1. Түрээслүүлэгч нь гэрээг хүссэн үедээ мэдэгдэлгүйгээр цуцлах эрхтэй.

4.2. Барьцаа 1 200 000 төгрөгийг гэрээ дуусахад буцаан олгоно.

Түрээслүүлэгч: ${UNREADABLE}            Түрээслэгч: Б.Болд`,
];

/** Сегментээс (эхнээс нь, үгийн заагаар) ишлэл тасдах */
function quoteFrom(text: string, max = 110): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return sp > 20 ? cut.slice(0, sp) : cut;
}

export function fakeAi(script: Partial<FakeAiScript> = {}): GereeAi {
  const base: FakeAiScript = {
    async transcribe(files) {
      const pages: TranscriptPage[] = files.map((_, i) => {
        const text = SAMPLE_PAGES[i % SAMPLE_PAGES.length]!;
        return { page: i + 1, text, unreadable: countUnreadable(text) };
      });
      return { pages, language: "mn", isContract: true, usage: ZERO };
    },
    async analyze(i) {
      const findings: RawReport["findings"] = [];
      const penalty = i.segments.find((s) => /алданги/i.test(s.text)) ?? i.segments[0];
      const a232 = i.articles.find((a) => a.id === "IH-232");
      const p = a232?.paragraphs.find((x) => x.num === "232.6");
      if (penalty) {
        findings.push({
          id: "F1",
          title: "Алдангийн хэмжээг шалгах",
          severity: "high",
          quotes: [{ segmentId: penalty.id, text: quoteFrom(penalty.text) }],
          explanation: "Энэ заалт хоцорсон төлбөрт хоног тутам алданги тооцно. Хэмжээ нь өндөр бол нийт дүн хурдан өснө.",
          lawRefs: p ? [{ articleId: "IH-232", paragraph: "232.6", quote: quoteFrom(p.text, 60) }] : [],
          recommendation: "Алдангийн хувийг бууруулж, дээд хязгаар тогтоохыг санал болгоорой.",
        });
      }
      const cancel = i.segments.find((s) => /цуцла/i.test(s.text));
      if (cancel) {
        findings.push({
          id: "F2",
          title: "Нэг тал дангаараа цуцлах эрхтэй",
          severity: "medium",
          quotes: [{ segmentId: cancel.id, text: quoteFrom(cancel.text) }],
          explanation: "Нөгөө тал гэрээг хүссэн үедээ цуцалж чадвал та гэнэт байргүй болж болзошгүй.",
          lawRefs: [],
          recommendation: "Цуцлахаас 30 хоногийн өмнө бичгээр мэдэгдэх нөхцөл нэмүүлээрэй.",
          suggestedText: "Талууд гэрээг цуцлахаас 30 хоногийн өмнө нөгөө талдаа бичгээр мэдэгдэнэ.",
        });
      }
      return {
        report: {
          isContract: true,
          findings,
          missing: [
            {
              id: "M1",
              title: "Маргаан шийдвэрлэх журам",
              why: "Санал зөрөлдвөл хэрхэн шийдэх нь тодорхойгүй байна.",
              searchTerms: ["маргаан"],
              lawRefs: [],
              suggestedText: "Гэрээтэй холбоотой маргааныг талууд эхлээд харилцан тохиролцож шийдвэрлэнэ.",
            },
          ],
          questions: ["Барьцааг ямар нөхцөлд суутгах вэ?"],
          notChecked: ["Байрны өмчлөлийн гэрчилгээ"],
        },
        usage: ZERO,
      };
    },
    async review(i) {
      return {
        decisions: i.findings.map((f) => ({ findingId: f.id, action: f.needsReview ? ("drop" as const) : ("keep" as const) })),
        usage: ZERO,
      };
    },
  };
  return { ...base, ...script };
}
