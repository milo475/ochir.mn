import { z } from "zod";
import { UNREADABLE, type LawArticleData } from "@/lib/geree/types";
import { titleOfLaw } from "@/lib/geree/laws/sources";

/**
 * AI-ийн заавар, гаралтын хэлбэр (structured outputs — JSON schema), zod шалгалт.
 * Claude Opus 5.5 нь tool_choice-оор хэрэгсэл албадахыг хүлээж авдаггүй тул
 * `output_config.format` (json_schema) ашиглана. Бүх талбар заавал (optional-ийн хязгаар 24),
 * «байхгүй» бол хоосон мөр "" — zod үүнийг undefined болгоно.
 */


// ───────────────────────── JSON schema (Claude-д) ─────────────────────────

const str = (description?: string) => (description ? { type: "string", description } : { type: "string" });
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const arr = (items: unknown, description?: string) => (description ? { type: "array", items, description } : { type: "array", items });

export const lawRefSchema = obj({
  articleId: str('Exact id of a provided article, e.g. "IH-232".'),
  paragraph: str('Paragraph number exactly as written in the article, e.g. "232.6"; "Тайлбар" for the unnumbered explanatory note of an article.'),
  quote: str("Words copied exactly from that paragraph that support the statement (at least 3 words)."),
});

export const TRANSCRIPT_SCHEMA = obj({
  pages: arr(obj({ page: { type: "integer" }, text: str() }), "One entry per page, in order; page numbers start at 1 for this request."),
  language: { type: "string", enum: ["mn", "other"] },
  isContract: { type: "boolean" },
});

const opt = z
  .string()
  .optional()
  .transform((s) => (s && s.trim() ? s : undefined));

export const lawRefZ = z
  .object({ articleId: z.string(), paragraph: opt, quote: opt })
  .transform((r) => ({
    articleId: r.articleId,
    ...(r.paragraph ? { paragraph: r.paragraph } : {}),
    ...(r.quote ? { quote: r.quote } : {}),
  }));

export const transcriptZ = z.object({
  pages: z.array(z.object({ page: z.number().int(), text: z.string() })),
  language: z.enum(["mn", "other"]),
  isContract: z.boolean(),
});

// ───────────────────────── Заавар ─────────────────────────

export const TRANSCRIBE_SYSTEM = `You transcribe photographed or scanned pages of a document into plain text.

Rules:
- Copy the text exactly as written, character for character. Do not correct spelling, grammar, punctuation or numbers. Do not translate, summarize, reorder or skip anything, including repeated text and small print.
- Keep the original line breaks and clause numbering (for example "3.2.").
- If a word, number or name cannot be read with confidence, write ${UNREADABLE} in its place. Never guess.
- Handwritten fill-ins (names, amounts, dates) are part of the text: copy them if legible, otherwise write ${UNREADABLE}.
- Do not describe pictures, stamps, signatures or layout. Copy only legible text that appears on them.
- Return one entry per page in the order the pages were given; the first page of this request is page 1.
- language: "mn" if the main text is Mongolian, otherwise "other".
- isContract: true if the pages are a contract or agreement (гэрээ), or an annex or schedule to one; otherwise false.`;

// ───────────────────────── Оролтын текст ─────────────────────────

const attr = (s: string) => s.replace(/[&"<>]/g, (c) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[c]!);

/** Удахгүй шинэ найруулгаар мөрдөгдөх тул хассан хэсгүүд: AI дүнг нь таамаглахгүй, эсвэл «ийм заалт алга» гэж хэлэхгүйн тулд */
const pendingAttr = (a: LawArticleData) =>
  a.pending?.length ? ` withheld="${attr(a.pending.map((p) => p.num).join(", "))}: these paragraphs exist, but their wording is about to change and the wording in force today is not available here. Do not guess what they say"` : "";
const changingAttr = (a: LawArticleData) =>
  a.changing?.length ? ` changes="${attr(a.changing.map((p) => `${p.num} from ${p.from}`).join(", "))}: the text below is the wording in force today; other words apply from that day"` : "";

export function articleBlocks(articles: LawArticleData[]): string {
  return articles
    .map((a) => {
      const body = a.paragraphs.map((p) => (p.num ? `${p.num}. ${p.text}` : p.text)).join("\n");
      return `<article id="${attr(a.id)}" law="${attr(titleOfLaw(a))}" title="${attr(a.title)}"${pendingAttr(a)}${changingAttr(a)}>\n${body}\n</article>`;
    })
    .join("\n\n");
}
