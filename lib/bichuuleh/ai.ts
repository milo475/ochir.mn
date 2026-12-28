import "server-only";
import { anthropicClient, jsonCaller, type AnthropicLike } from "@/lib/geree/ai";
import { articleBlocks } from "@/lib/geree/prompts";
import type { LawArticleData, Usage } from "@/lib/geree/types";
import { DRAFT_SCHEMA, DRAFT_SYSTEM, REVIEW_SCHEMA, REVIEW_SYSTEM, draftTask, draftZ, reviewTask, reviewZ, type Decisions, type RawExtra } from "@/lib/bichuuleh/prompts";
import type { AiCaution, AiClause, DraftInput } from "@/lib/bichuuleh/types";

export interface DraftAi {
  /** Нэмэлт заалт, тайлбар, анхааруулга */
  draft(i: { input: DraftInput; articles: LawArticleData[]; today: string; signal?: AbortSignal }): Promise<{ raw: RawExtra; usage: Usage }>;
  /** Хоёр дахь AI: зүйл бүрийг үлдээх, хасах */
  review(i: { input: DraftInput; items: { clauses: AiClause[]; cautions: AiCaution[]; explanation: string[] }; articles: LawArticleData[]; signal?: AbortSignal }): Promise<{ decisions: Decisions; usage: Usage }>;
}

const MAX_TOKENS = 20_000;

export function anthropicDraftAi(o: { apiKey: string; model: string; client?: AnthropicLike }): DraftAi {
  const callJson = jsonCaller(o.client ?? anthropicClient(o.apiKey), o.model);
  return {
    async draft(i) {
      const r = await callJson({
        system: DRAFT_SYSTEM,
        content: [
          { type: "text", text: `Laws:\n\n${articleBlocks(i.articles)}` },
          { type: "text", text: draftTask(i.input, i.today) },
        ],
        schema: DRAFT_SCHEMA,
        zod: draftZ,
        maxTokens: MAX_TOKENS,
        effort: "high",
        check: (v) => (v.explanation.length ? null : "no_explanation"),
        signal: i.signal,
      });
      return { raw: r.data, usage: r.usage };
    },
    async review(i) {
      const r = await callJson({
        system: REVIEW_SYSTEM,
        content: [
          { type: "text", text: `Laws:\n\n${articleBlocks(i.articles)}` },
          { type: "text", text: reviewTask(i.input, i.items) },
        ],
        schema: REVIEW_SCHEMA,
        zod: reviewZ,
        maxTokens: MAX_TOKENS,
        effort: "high",
        check: (v) => (v.decisions.length ? null : "no_decisions"),
        signal: i.signal,
      });
      return { decisions: r.data.decisions, usage: r.usage };
    },
  };
}

// ───────────────────────── Локал/тестийн fake ─────────────────────────

const ZERO: Usage = { inputTokens: 0, outputTokens: 0 };

/** Локал туршилт: өгүүлбэр бүрийг заалт болгоно; «ТЕСТ_ХАСАХ»-тай заалтыг нягтлагч хасна */
export function fakeDraftAi(script: Partial<DraftAi> = {}): DraftAi {
  return {
    async draft({ input, articles }) {
      const wishes = input.situation.split(/(?<=[.!?])\s+/u).map((s) => s.trim()).filter((s) => s.length >= 5);
      const art = articles.find((a) => a.paragraphs.some((p) => p.num && p.text.split(/\s+/).length >= 4));
      const para = art?.paragraphs.find((p) => p.num && p.text.split(/\s+/).length >= 4);
      return {
        raw: {
          clauses: wishes.map((w) => ({ text: `Талууд дараах зүйлийг тохиров: ${w}`, basis: w })),
          unused: [],
          questions: ["Мөнгө хүлээж авах хүнээ хоёулаа тохирсон уу?"],
          cautions: [
            { text: "Мөнгө өгсөн баримтаа заавал хадгалаарай.", lawRefs: [] },
            ...(art && para ? [{ text: "Энэ заалт таны гэрээнд хамаарна.", lawRefs: [{ articleId: art.id, paragraph: para.num, quote: para.text.split(/\s+/).slice(0, 5).join(" ") }] }] : []),
          ],
          explanation: ["Нэг тал мөнгө өгч, нөгөө тал тохирсон хугацаанд буцааж төлнө.", "Гарын үсэг зурсны дараа хоёулаа гэрээгээ биелүүлэх үүрэгтэй."],
        },
        usage: ZERO,
      };
    },
    async review({ items }) {
      return {
        decisions: [
          ...items.clauses.map((c) => ({ id: c.id, keep: !c.text.includes("ТЕСТ_ХАСАХ"), reason: "" })),
          ...items.cautions.map((_, i) => ({ id: `W${i + 1}`, keep: true, reason: "" })),
          ...items.explanation.map((_, i) => ({ id: `E${i + 1}`, keep: true, reason: "" })),
        ],
        usage: ZERO,
      };
    },
    ...script,
  };
}
