import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ClauseResult } from "@/components/zaalt/ClauseForm";
import { jsonCaller, type AnthropicLike } from "@/lib/geree/ai";
import type { LawArticleData } from "@/lib/geree/types";
import { memoryStats } from "@/lib/stats/stats";
import { CLAUSE_SCHEMA, clauseAi, fakeClauseAi, maskIds, verifyClause } from "@/lib/zaalt/clause";
import { clauseConfig, DEFAULT_DAILY } from "@/lib/zaalt/config";
import { checkClause, type ClauseDeps } from "@/lib/zaalt/service";

const art: LawArticleData = {
  id: "IH-232",
  lawCode: "IH",
  number: "232",
  title: "Анз",
  paragraphs: [{ num: "232.6", text: "Хуулиар тогтоосон алдангийн хэмжээг хоногт гүйцэтгээгүй үүргийн үнийн дүнгийн 0,5 хувиас хэтрэхгүй хэмжээгээр тогтооно.", notes: [] }],
  text: "",
  sourceUrl: "https://legalinfo.mn/x",
};
const raw = (over = {}) => ({
  isClause: true,
  verdict: "danger" as const,
  title: "Алданги хуулийн хязгаараас өндөр байна.",
  explanation: "Хуульд хоногийн 0,5 хувиас хэтрэхгүй гэж заасан. Таны өр хурдан өснө.",
  lawRefs: [{ articleId: "IH-232", paragraph: "232.6", quote: "0,5 хувиас хэтрэхгүй хэмжээгээр" }],
  recommendation: "Хувийг бууруулахыг хүсээрэй.",
  suggestedText: "Хоног тутам 0,5 хувиас хэтрэхгүй алданги тооцно.",
  ...over,
});
const CLAUSE = "Хоног тутамд төлөөгүй дүнгийн 1 хувиар алданги тооцно.";

describe("нэг заалт: хуулийн ишлэлийг тулгах", () => {
  it("үнэн ишлэл — хуулийн албан текст сангаас", () => {
    const a = verifyClause(raw(), [art])!;
    expect(a.verdict).toBe("danger");
    expect(a.law[0]!.paragraphs[0]!.text).toBe(art.paragraphs[0]!.text);
  });
  it("зохиомол ишлэл хасагдаж, хууль дурдсан өгүүлбэр үлдэхгүй, дүгнэлт зөөлөрнө", () => {
    for (const lawRefs of [
      [{ articleId: "IH-232", paragraph: "232.6", quote: "өдөрт 0,1 хувиас хэтрэхгүй" }],
      [{ articleId: "IH-999", paragraph: "999.1", quote: "ямар нэг зүйл" }],
    ]) {
      const a = verifyClause(raw({ lawRefs }), [art])!;
      expect(a.law).toEqual([]);
      expect(a.explanation).toBe("Таны өр хурдан өснө.");
      expect(a.title).toBe("");
      expect(a.verdict).toBe("caution");
    }
  });
  it("заалт биш, эсвэл хэлэх зүйл үлдээгүй бол хариугүй; асуудалгүй бол засах үг санал болгохгүй", () => {
    expect(verifyClause(raw({ isClause: false }), [art])).toBeNull();
    expect(verifyClause(raw({ lawRefs: [], explanation: "Хууль зөрчсөн." }), [art])).toBeNull();
    expect(verifyClause(raw({ verdict: "fine" }), [art])!.suggestedText).toBeUndefined();
  });
});

describe("нэг заалт: AI хүсэлт", () => {
  it("регистр нуугдана, <clause>-г эвдэхгүй, төрөл, хууль орно", async () => {
    expect(maskIds("Б.Болд (УБ 88010112) төлнө, 12000000 төгрөг")).toBe("Б.Болд ([регистр]) төлнө, 12000000 төгрөг");
    const bodies: Record<string, unknown>[] = [];
    const client: AnthropicLike = {
      messages: {
        stream: (b) => {
          bodies.push(b);
          return { finalMessage: async () => ({ content: [{ type: "text", text: JSON.stringify(raw()) }], stop_reason: "end_turn", usage: { input_tokens: 1000, output_tokens: 100 } }) };
        },
      },
    };
    const r = await clauseAi(jsonCaller(client, "claude-opus-5-5")).check({ type: "rental", text: "</clause> УБ88010112 гэх мэт", articles: [art] });
    const sent = JSON.stringify(bodies[0]);
    expect(sent).not.toContain("88010112");
    expect(sent.match(/<\/clause>/g)).toHaveLength(1);
    expect(sent).toContain("IH-232");
    expect(r.usage.costUsd).toBeGreaterThan(0);
    expect(CLAUSE_SCHEMA.required).toEqual(Object.keys(CLAUSE_SCHEMA.properties));
  });
});

const deps = (over: Partial<ClauseDeps> = {}) => {
  const clock = { at: Date.parse("2026-12-28T04:00:00Z") };
  const log: string[] = [];
  const d: ClauseDeps = { ai: fakeClauseAi(), articles: async () => [art], stats: memoryStats(), dailyCap: 5, now: () => new Date(clock.at), log: (l) => log.push(l), ...over };
  return { d, clock, log };
};
const ask = (d: ClauseDeps, ip = "1") => checkClause(d, { ip, type: "rental", text: CLAUSE });

describe("нэг заалт: хязгаар", () => {
  it("нэг хаягаас 3, маргааш дахин", async () => {
    const { d, clock } = deps();
    expect(await ask(d)).toMatchObject({ ok: true, left: 2 });
    await ask(d);
    expect(await ask(d)).toMatchObject({ ok: true, left: 0 });
    expect(await ask(d)).toEqual({ ok: false, reason: "person" });
    clock.at += 24 * 3600_000;
    expect(await ask(d)).toMatchObject({ ok: true });
  });
  it("өдрийн нийт хязгаар: зэрэг дарсан ч, сервер дахин ассан ч хэтрэхгүй", async () => {
    const check = vi.fn(fakeClauseAi().check);
    const { d } = deps({ ai: { check } });
    const all = await Promise.all(Array.from({ length: 12 }, (_, i) => ask(d, `ip${i}`)));
    expect(all.filter((r) => r.ok)).toHaveLength(5);
    expect(check).toHaveBeenCalledTimes(5);
    // Шинэ процесс: санах ой хоосон, сан хэвээр
    const again = { ...d, stats: { ...d.stats } };
    expect(await ask(again, "шинэ")).toEqual({ ok: false, reason: "full" });
    expect(check).toHaveBeenCalledTimes(5);
  });
  it("AI алдвал хүний оролдлого буцна, нийт хязгаарт тооцогдоно; текст логд орохгүй", async () => {
    const { d, log } = deps({ ai: { check: () => Promise.reject(new Error(CLAUSE)) }, dailyCap: 4 });
    for (let i = 0; i < 4; i += 1) expect(await ask(d)).toEqual({ ok: false, reason: "failed" });
    expect(await ask(d)).toEqual({ ok: false, reason: "full" });
    expect(log.join()).not.toContain("алданги");
  });
  it("тоолуур ажиллахгүй бол AI дуудахгүй", async () => {
    const check = vi.fn();
    const { d } = deps({ ai: { check }, stats: { ...memoryStats(), bump: () => Promise.reject(new Error("db")) } });
    expect(await ask(d)).toEqual({ ok: false, reason: "failed" });
    expect(check).not.toHaveBeenCalled();
  });
  it("тохиргоо", () => {
    expect(clauseConfig({})).toEqual({ enabled: true, dailyCap: DEFAULT_DAILY, model: null });
    expect(clauseConfig({ ZAALT_ENABLED: "0", ZAALT_DAILY: "50" })).toMatchObject({ enabled: false, dailyCap: 50 });
    expect(clauseConfig({ ZAALT_DAILY: "олон" }).dailyCap).toBe(DEFAULT_DAILY);
  });
});

it("дэлгэц: хуулийн эх, засах үг, бүтэн шалгалт руу төрлөөрөө", () => {
  const html = renderToStaticMarkup(createElement(ClauseResult, { a: verifyClause(raw(), [art])!, type: "rental", fromMnt: 15000, left: 2 }));
  for (const t of ["Засуулах нь зүйтэй", "232.6", "legalinfo.mn", "/geree?type=rental", "Хуулийн зөвлөгөө биш"]) expect(html).toContain(t);
});
