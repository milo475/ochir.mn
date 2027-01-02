import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import type { CheckKey } from "@/lib/geree/check/kinds";
import {
  KIND_SYSTEM,
  READ_SYSTEM,
  SETTLE_SCHEMA,
  SETTLE_SYSTEM,
  kindSchema,
  kindTask,
  kindZ,
  readSchema,
  readTask,
  readZ,
  settleTask,
  settleZ,
  type KindInput,
  type Question,
  type RawReading,
  type RawSettle,
  type ReadInput,
} from "@/lib/geree/check/read";
import { pdfPageCount, splitPdf } from "@/lib/geree/pdf";
import { TRANSCRIBE_SYSTEM, TRANSCRIPT_SCHEMA, transcriptZ } from "@/lib/geree/prompts";
import type { StoredMime } from "@/lib/geree/store";
import { UNREADABLE, type TranscriptPage, type Usage } from "@/lib/geree/types";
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

export type BatchMemo = Map<number, Pick<TranscribeResult, "language" | "isContract"> & { pages: { page: number; text: string }[] }>;

/** Шалгалт устгагдвал ажиллаж буй дуудлагыг тасалж, дараагийнхыг эхлүүлэхгүй (зардал хэмнэнэ) */
interface Signal {
  signal?: AbortSignal;
}

export interface GereeAi {
  /**
   * `onBatch` — багц бүрийн дараа (ажлын lease сунгахад). `done` — уншсан багцууд: дундуур нь тасарвал дараагийн
   * оролдлогод дахин уншуулж (төлж) байхгүйн тулд дуудагч хадгалж байгаад буцааж өгнө.
   */
  transcribe(files: AiFile[], opts?: { onBatch?: () => Promise<void>; signal?: AbortSignal; done?: BatchMemo }): Promise<TranscribeResult>;
  /** Гэрээ мөн үү, аль төрлийнх вэ. Гэрээ биш бол `key` нь null */
  kind(i: KindInput & Signal): Promise<{ key: CheckKey | null; usage: Usage }>;
  /** Тогтсон сэдвүүдийн заалтыг олж хуулна (lib/geree/check/read.ts). `second` — хоёр дахь, бие даасан уншилт */
  read(i: ReadInput & Signal & { second?: boolean }): Promise<{ reading: RawReading; usage: Usage }>;
  /** Хоёр уншилт таараагүй хэсгийг гурав дахь удаа */
  settle(i: ReadInput & Signal & { questions: readonly Question[] }): Promise<{ answers: RawSettle; usage: Usage }>;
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
const MAX_TOKENS = { transcribe: 32_000, kind: 8_000, read: 32_000, settle: 16_000 } as const;
const MAX_TOKENS_CAP = 64_000;

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
const countUnreadable = (t: string) => t.split(UNREADABLE).length - 1;

export type Block = Record<string, unknown>;
const say = (text: string): Block[] => [{ type: "text", text }];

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

    async kind(i) {
      const r = await callJson({ system: KIND_SYSTEM, content: say(kindTask(i)), schema: kindSchema(i.defs), zod: kindZ, maxTokens: MAX_TOKENS.kind, effort: "low", signal: i.signal });
      return { key: r.data.contract ? r.data.kind : null, usage: r.usage };
    },

    async read(i) {
      const r = await callJson({ system: READ_SYSTEM, content: say(readTask(i, i.second)), schema: readSchema(i.topics), zod: readZ, maxTokens: MAX_TOKENS.read, effort: "high", signal: i.signal });
      return { reading: r.data, usage: r.usage };
    },

    async settle(i) {
      const r = await callJson({ system: SETTLE_SYSTEM, content: say(settleTask(i, i.questions)), schema: SETTLE_SCHEMA, zod: settleZ, maxTokens: MAX_TOKENS.settle, effort: "high", signal: i.signal });
      return { answers: r.data, usage: r.usage };
    },

  };
}

// ───────────────────────── Локал/тестийн fake ─────────────────────────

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

/** Жишээ гэрээнээс «уншсан» нь: сэдэв, түүний заалт, утгууд */
const SAMPLE_CLAUSES: readonly { topic: string; find: RegExp; values?: Readonly<Record<string, string>> }[] = [
  { topic: "object", find: /орон сууцыг/, values: { what: "home" } },
  { topic: "owner", find: /өмчлөлийн/ },
  { topic: "term", find: /сарын хугацаагаар/ },
  { topic: "price", find: /Түрээсийн төлбөр сард/, values: { sum: "1200000", day: "5", when: "month" } },
  { topic: "penalty", find: /алданги/, values: { who: "a", form: "daily", rate: "1" } },
  { topic: "end", find: /цуцлах эрхтэй/, values: { who: "b", ground: "free", notice: "0" } },
  { topic: "deposit", find: /Барьцаа/, values: { sum: "1200000", back: "full" } },
];
const SAMPLE_DUTIES: readonly { who: "a" | "b"; kind: "pay" | "do" | "not"; find: RegExp }[] = [
  { who: "a", kind: "pay", find: /Түрээсийн төлбөр сард/ },
  { who: "b", kind: "do", find: /түрээслүүлнэ/ },
  { who: "b", kind: "pay", find: /Барьцаа/ },
];
const oneLine = (t: string) => t.replace(/\s+/g, " ").trim();

export function fakeAi(script: Partial<GereeAi> = {}): GereeAi {
  const base: GereeAi = {
    async transcribe(files) {
      const pages: TranscriptPage[] = files.map((_, i) => {
        const text = SAMPLE_PAGES[i % SAMPLE_PAGES.length]!;
        return { page: i + 1, text, unreadable: countUnreadable(text) };
      });
      return { pages, language: "mn", isContract: true, usage: ZERO };
    },
    async kind(i) {
      return { key: i.chosen === "other" && i.defs.some((d) => d.key === "rental") && i.segments.some((s) => /түрээс/i.test(s.text)) ? "rental" : i.chosen, usage: ZERO };
    },
    async read(i) {
      const topics = new Map(i.topics.map((t) => [t.id, t]));
      const at = (find: RegExp) => i.segments.find((s) => find.test(s.text));
      return {
        reading: {
          roles: { a: "Түрээслэгч", b: "Түрээслүүлэгч" },
          clauses: SAMPLE_CLAUSES.flatMap((c) => {
            const seg = at(c.find);
            const topic = topics.get(c.topic);
            return seg && topic ? [{ topic: c.topic, segmentId: seg.id, quote: oneLine(seg.text), values: (topic.fields ?? []).map((f) => ({ field: f.id, value: c.values?.[f.id] ?? "" })) }] : [];
          }),
          duties: SAMPLE_DUTIES.flatMap(({ who, kind, find }) => {
            const seg = at(find);
            return seg ? [{ who, kind, segmentId: seg.id, quote: oneLine(seg.text) }] : [];
          }),
          worry: i.worry && topics.has("deposit") ? ["deposit"] : [],
        },
        usage: ZERO,
      };
    },
    async settle() {
      return { answers: { answers: [] }, usage: ZERO };
    },
  };
  return { ...base, ...script };
}
