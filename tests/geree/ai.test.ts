import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { AiOutputError, anthropicAi, fakeAi, spentOf, type AnthropicLike, type BatchMemo } from "@/lib/geree/ai";
import { pdfPageCount, splitPdf } from "@/lib/geree/pdf";
import { reportZ } from "@/lib/geree/prompts";
import type { LawArticleData, Segment, VerifiedFinding } from "@/lib/geree/types";
import { callCostUsd } from "@/lib/geree/usage";

type Body = Record<string, unknown> & { max_tokens: number; messages: Array<{ role: string; content: Array<Record<string, unknown>> }> };
type Reply = { text: string; stop?: string };

/** Anthropic client-ийн оронд — хүсэлт бүрийг бичиж, хариуг функцээр гаргана */
function stubClient(reply: (body: Body, n: number) => Reply | Promise<Reply>) {
  const calls: Body[] = [];
  const options: Array<{ signal?: AbortSignal } | undefined> = [];
  const client: AnthropicLike = {
    messages: {
      stream(body, opts) {
        const b = body as unknown as Body;
        calls.push(b);
        options.push(opts);
        const n = calls.length;
        return {
          async finalMessage() {
            const r = await reply(b, n);
            return {
              // Opus 5.5 — thinking блок эхэнд ирж болно
              content: [{ type: "thinking", thinking: "" }, { type: "text", text: r.text }],
              stop_reason: r.stop ?? "end_turn",
              usage: { input_tokens: 100, output_tokens: 10, cache_creation_input_tokens: 5, cache_read_input_tokens: 0 },
            };
          },
        };
      },
    },
  };
  return { client, calls, options };
}

const blocks = (b: Body) => b.messages[0]!.content;
const MODEL = "claude-opus-5-5";
const ai = (client: AnthropicLike) => anthropicAi({ apiKey: "k", model: MODEL, client });

const article = (id: string, title: string, paras: [string, string][]): LawArticleData => ({
  id,
  lawCode: "IH",
  number: id.slice(3),
  title,
  paragraphs: paras.map(([num, text]) => ({ num, text, notes: [] })),
  text: paras.map(([n, t]) => `${n}.${t}`).join("\n"),
  sourceUrl: "https://legalinfo.mn/mn/detail?lawId=299",
});
const ARTS = [
  article("IH-232", "Анз", [["232.6", "Алдангийг гүйцэтгээгүй үүргийн үнийн дүнгийн 0.5 хувиас илүүгүй хэмжээгээр хоног тутам тооцно."]]),
  article("IH-233", "Анз төлөх", [["233.1", "Үүрэг гүйцэтгэгч анз төлөх үүрэгтэй."]]),
];
const SEGS: Segment[] = [
  { id: "S1", page: 1, text: "3.2. Төлбөрөө хугацаандаа төлөөгүй бол хоног тутамд 1 хувийн алданги төлнө." },
  { id: "S2", page: 2, text: "5.1. Гэрээ 12 сарын хугацаатай." },
];
const REPORT = {
  isContract: true,
  findings: [
    {
      id: "F1",
      title: "Алданги хэт өндөр",
      severity: "high",
      quotes: [{ segmentId: "S1", text: "хоног тутамд 1 хувийн алданги" }],
      explanation: "Хоногт 1 хувь нь хуулийн дээд хэмжээнээс их.",
      lawRefs: [{ articleId: "IH-232", paragraph: "232.6", quote: "0.5 хувиас илүүгүй" }],
      recommendation: "0.5 хувь болгож бууруулах.",
      suggestedText: "",
    },
  ],
  missing: [],
  questions: ["Алданги бууруулах боломжтой юу?"],
  notChecked: [],
};

describe("prompts — zod", () => {
  it("quotes-гүй finding-ийг татгалзана", () => {
    const { quotes: _q, ...noQuotes } = REPORT.findings[0]!;
    void _q;
    expect(reportZ.safeParse({ ...REPORT, findings: [noQuotes] }).success).toBe(false);
    expect(reportZ.safeParse(REPORT).success).toBe(true);
  });
});

describe("anthropicAi.analyze", () => {
  it("structured output (json_schema), tool_choice-гүй; зүйл бүрийн id, [S1 | х.1], cache_control", async () => {
    const s = stubClient(() => ({ text: JSON.stringify(REPORT) }));
    const r = await ai(s.client).analyze({ type: "rental", segments: SEGS, articles: ARTS, checklist: ["Алданги"] });
    expect(s.calls).toHaveLength(1);
    const b = s.calls[0]!;
    expect(b.model).toBe("claude-opus-5-5");
    expect(b.tool_choice).toBeUndefined();
    expect(b.thinking).toBeUndefined();
    expect((b.output_config as { format: { type: string } }).format.type).toBe("json_schema");
    expect(b.max_tokens).toBeGreaterThanOrEqual(12000);
    const all = JSON.stringify(b.messages);
    for (const a of ARTS) expect(all).toContain(`id=\\"${a.id}\\"`);
    expect(all).toContain("[S1 | х.1]");
    expect(all).toContain("[S2 | х.2]");
    const lawBlock = blocks(b).find((x) => String(x.text).includes('id="IH-232"'))!;
    expect(lawBlock.cache_control).toEqual({ type: "ephemeral" });
    expect(String(lawBlock.text)).toContain("232.6. Алдангийг");
    expect(r.report.findings[0]!.lawRefs[0]).toEqual({ articleId: "IH-232", paragraph: "232.6", quote: "0.5 хувиас илүүгүй" });
    expect(r.report.findings[0]!.suggestedText).toBeUndefined();
    expect(r.usage).toMatchObject({ inputTokens: 105, outputTokens: 10 });
    // 100 энгийн оролт × $4 + 5 кэш бичих × $5 + 10 гаралт × $20 (сая токен)
    expect(r.usage.costUsd).toBeCloseTo(0.000625, 10);
  });

  it("буруу хариу → нэг удаа дахин, дараа нь AiOutputError", async () => {
    const s = stubClient(() => ({ text: "{ not json" }));
    const e = await ai(s.client).analyze({ type: "rental", segments: SEGS, articles: ARTS, checklist: [] }).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(AiOutputError);
    expect(s.calls).toHaveLength(2);
  });

  it("загвар татгалзвал нөөц загвараар дахин асууна, өртгийг хариулсан загвараар нь тооцно", async () => {
    const s = stubClient((_b, n) => (n === 1 ? { text: "", stop: "refusal" } : { text: JSON.stringify(REPORT) }));
    const r = await ai(s.client).analyze({ type: "rental", segments: SEGS, articles: ARTS, checklist: [] });
    expect(s.calls.map((c) => c.model)).toEqual([MODEL, "claude-opus-5"]);
    expect(r.report.findings).toHaveLength(1);
    const one = (m: string) => callCostUsd(m, { input: 100, output: 10, cacheWrite: 5, cacheRead: 0 })!;
    expect(r.usage.costUsd).toBeCloseTo(one(MODEL) + one("claude-opus-5"), 10);
  });

  it("загвар байхгүй болсон (404) бол нөөц загвараар үргэлжлүүлнэ; бусад алдааг дамжуулна", async () => {
    const gone = stubClient((_b, n) => {
      if (n === 1) throw Object.assign(new Error("model: not found"), { status: 404 });
      return { text: JSON.stringify(REPORT) };
    });
    await ai(gone.client).analyze({ type: "rental", segments: SEGS, articles: ARTS, checklist: [] });
    expect(gone.calls.map((c) => c.model)).toEqual([MODEL, "claude-opus-5"]);
    const down = stubClient(() => {
      throw Object.assign(new Error("overloaded"), { status: 529 });
    });
    await expect(ai(down.client).analyze({ type: "rental", segments: SEGS, articles: ARTS, checklist: [] })).rejects.toMatchObject({ status: 529 });
    expect(down.calls).toHaveLength(1);
  });

  it("max_tokens-д тасарвал илүү max_tokens-оор дахин", async () => {
    const s = stubClient((_b, n) => (n === 1 ? { text: JSON.stringify(REPORT).slice(0, 50), stop: "max_tokens" } : { text: JSON.stringify(REPORT) }));
    const r = await ai(s.client).analyze({ type: "rental", segments: SEGS, articles: ARTS, checklist: [] });
    expect(r.report.findings).toHaveLength(1);
    expect(s.calls[1]!.max_tokens).toBeGreaterThan(s.calls[0]!.max_tokens);
  });
});

describe("anthropicAi.transcribe", () => {
  // 12 зураг = 3 багц. Гурав дахь дээр нь сүлжээ тасарвал эхний хоёрыг дахин төлж уншуулахгүй
  it("дундуур нь тасарвал бэлэн багцыг дахин уншуулахгүй, зарцуулсныг нь алдаагүй", async () => {
    let down = true;
    const s = stubClient((b, n) => {
      if (n === 3 && down) throw Object.assign(new Error("overloaded"), { status: 529 });
      const imgs = blocks(b).filter((x) => x.type === "image").length;
      return { text: JSON.stringify({ language: "mn", isContract: true, pages: Array.from({ length: imgs }, (_, i) => ({ page: i + 1, text: `дуудлага ${n} хуудас ${i + 1}` })) }) };
    });
    const files = Array.from({ length: 12 }, (_, i) => ({ mime: "image/jpeg" as const, bytes: new Uint8Array([0xff, 0xd8, i]) }));
    const done: BatchMemo = new Map();
    const e = await ai(s.client).transcribe(files, { done }).catch((x: unknown) => x);
    expect(e).toMatchObject({ status: 529 });
    expect(spentOf(e)).toMatchObject({ inputTokens: 210, outputTokens: 20 });
    down = false;
    const r = await ai(s.client).transcribe(files, { done });
    expect(s.calls).toHaveLength(4);
    expect(r.pages).toHaveLength(12);
    expect(r.pages.map((p) => p.page)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    expect(r.usage).toMatchObject({ inputTokens: 105, outputTokens: 10 });
  });


  // Шалгалт устгагдвал (signal) ажиллаж буй дуудлага тасарч, дараагийн багцыг илгээхгүй — зардал хэмнэнэ
  it("signal-ыг stream-д дамжуулна; тасарсны дараа дараагийн багцыг илгээхгүй", async () => {
    const ctl = new AbortController();
    const s = stubClient((b, n) => {
      if (n === 1) ctl.abort();
      const imgs = blocks(b).filter((x) => x.type === "image").length;
      return { text: JSON.stringify({ language: "mn", isContract: true, pages: Array.from({ length: imgs }, (_, i) => ({ page: i + 1, text: `хуудас ${i + 1}` })) }) };
    });
    const files = Array.from({ length: 12 }, (_, i) => ({ mime: "image/jpeg" as const, bytes: new Uint8Array([0xff, 0xd8, i]) }));
    await expect(ai(s.client).transcribe(files, { signal: ctl.signal })).rejects.toThrow();
    expect(s.calls).toHaveLength(1);
    expect(s.options[0]?.signal).toBe(ctl.signal);
  });

  it("12 зураг → 3 дуудлага (5/5/2), хуудас 1–12", async () => {
    const s = stubClient((b) => {
      const imgs = blocks(b).filter((x) => x.type === "image").length;
      return { text: JSON.stringify({ language: "mn", isContract: true, pages: Array.from({ length: imgs }, (_, i) => ({ page: i + 1, text: `хуудас [уншигдахгүй] ${i + 1}` })) }) };
    });
    const files = Array.from({ length: 12 }, (_, i) => ({ mime: "image/jpeg" as const, bytes: new Uint8Array([0xff, 0xd8, i]) }));
    const r = await ai(s.client).transcribe(files);
    expect(s.calls.map((b) => blocks(b).filter((x) => x.type === "image").length)).toEqual([5, 5, 2]);
    expect(r.pages.map((p) => p.page)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(r.pages[11]!.text).toBe("хуудас [уншигдахгүй] 2");
    expect(r.pages.every((p) => p.unreadable === 1)).toBe(true);
    expect(r).toMatchObject({ language: "mn", isContract: true });
  });

  it("12 хуудас PDF → 3 document блок, хуудас 1–12", async () => {
    const s = stubClient(async (b) => {
      const doc = blocks(b).find((x) => x.type === "document") as { source: { data: string } };
      const n = await pdfPageCount(new Uint8Array(Buffer.from(doc.source.data, "base64")));
      return { text: JSON.stringify({ language: "mn", isContract: true, pages: Array.from({ length: n }, (_, i) => ({ page: i + 1, text: "т" })) }) };
    });
    const r = await ai(s.client).transcribe([{ mime: "application/pdf", bytes: await pdf(12) }]);
    expect(s.calls).toHaveLength(3);
    expect(r.pages.map((p) => p.page)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it("хуудасны тоо таарахгүй бол дахин оролдоно", async () => {
    const s = stubClient((_b, n) => ({ text: JSON.stringify({ language: "mn", isContract: true, pages: n === 1 ? [{ page: 1, text: "a" }] : [{ page: 1, text: "a" }, { page: 2, text: "b" }] }) }));
    const r = await ai(s.client).transcribe([0, 1].map((i) => ({ mime: "image/png" as const, bytes: new Uint8Array([i]) })));
    expect(s.calls).toHaveLength(2);
    expect(r.pages).toHaveLength(2);
  });
});

describe("anthropicAi.review", () => {
  it("шийдвэр; хоосон мөр → undefined", async () => {
    const s = stubClient(() => ({ text: JSON.stringify({ decisions: [{ findingId: "F1", action: "fix", explanation: "Шинэ тайлбар.", recommendation: "" }] }) }));
    const f: VerifiedFinding = { id: "F1", title: "t", severity: "high", quotes: [{ segmentId: "S1", text: "хоног тутамд 1 хувийн алданги", page: 1 }], explanation: "e", basis: "advice", law: [], recommendation: "r", needsReview: true };
    const r = await ai(s.client).review({ findings: [f], segments: SEGS, articles: ARTS });
    expect(r.decisions).toEqual([{ findingId: "F1", action: "fix", explanation: "Шинэ тайлбар." }]);
    expect(JSON.stringify(s.calls[0]!.messages)).toContain("F1");
  });
});

describe("pdf", () => {
  it("splitPdf 12 хуудас → 5/5/2", async () => {
    const parts = await splitPdf(await pdf(12), 5);
    expect(await Promise.all(parts.map(pdfPageCount))).toEqual([5, 5, 2]);
  });
});

describe("fakeAi", () => {
  it("оролтоос тодорхой гаралт гаргана", async () => {
    const f = fakeAi();
    const t = await f.transcribe([{ mime: "image/jpeg", bytes: new Uint8Array([1]) }]);
    expect(t).toMatchObject({ language: "mn", isContract: true });
    expect(t.pages).toHaveLength(1);
    const a = await f.analyze({ type: "rental", segments: SEGS, articles: ARTS, checklist: [] });
    expect(a.report.findings[0]!.quotes[0]!.segmentId).toBe("S1");
    expect(SEGS[0]!.text).toContain(a.report.findings[0]!.quotes[0]!.text);
    const custom = fakeAi({ transcribe: async () => ({ pages: [], language: "other", isContract: false, usage: { inputTokens: 0, outputTokens: 0 } }) });
    expect((await custom.transcribe([])).language).toBe("other");
  });
});

async function pdf(pages: number): Promise<Uint8Array> {
  const d = await PDFDocument.create();
  for (let i = 0; i < pages; i++) d.addPage([200, 200]);
  return d.save();
}
