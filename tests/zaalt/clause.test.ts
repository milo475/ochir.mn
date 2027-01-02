import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ClauseResult } from "@/components/zaalt/ClauseForm";
import { fakeAi } from "@/lib/geree/ai";
import { memoryStats } from "@/lib/stats/stats";
import { maskIds, readClause, type ClauseAi } from "@/lib/zaalt/clause";
import { clauseConfig, DEFAULT_DAILY } from "@/lib/zaalt/config";
import { checkClause, type ClauseDeps } from "@/lib/zaalt/service";
import { citedLibrary } from "../bichuuleh/library";

/** Нэг заалт: бүтэн шалгалттай ижил уншилт, ижил дүрэм. AI дүгнэлт бичихгүй */
const CLAUSE = "Түрээсийн төлбөрийг хугацаанд нь төлөөгүй бол хоног тутамд төлөгдөөгүй дүнгийн 1 хувиар алданги тооцно.";
const LIBRARY = citedLibrary();
const now = () => new Date("2026-12-28T04:00:00Z");
const read = (text = CLAUSE, ai: ClauseAi = fakeAi(), key: "rental" | "other" = "rental") => readClause({ ai, library: LIBRARY, now }, key, text);

describe("нэг заалт: дүрмээр шалгана", () => {
  it("алданги хуулийн хязгаараас их: хязгаарын дүрэм, хуулийн албан бичвэр, засах үг; хоёр талаас нь", async () => {
    const { answer } = await read();
    expect(answer).toMatchObject({ key: "rental", roles: { a: "Түрээслэгч", b: "Түрээслүүлэгч" } });
    const a = answer.sides.a.items.find((x) => x.id === "penalty.daily")!;
    expect(a).toMatchObject({ level: "limit", topic: "penalty" });
    expect(a.text).toMatch(/0[.,]5/);
    expect(answer.laws[a.law[0]!]!.paragraphs[0]!.text).toMatch(/0[.,]5 хувиас/);
    expect(answer.read.map((t) => t.topic)).toEqual(["penalty"]);
    expect(answer.clauses[0]).toMatchObject({ topic: "penalty", quote: CLAUSE });
    // Нөгөө талын хувьд ч хууль ижил
    expect(answer.sides.b.items.some((x) => x.topic === "penalty")).toBe(true);
  });
  it("бусад заалтыг хараагүй тул тэднээс шалтгаалах дүрэм, «дутуу» гэсэн дүгнэлт гарахгүй", async () => {
    const { answer } = await read("Барьцаа 1 200 000 төгрөгийг гэрээ дуусахад бүрэн буцаан олгоно.");
    expect(answer.read.map((t) => t.topic)).toEqual(["deposit"]);
    for (const s of ["a", "b"] as const) for (const x of answer.sides[s].items) expect(x.topic, x.id).toBe("deposit");
    expect(JSON.stringify(answer)).not.toContain("lacks");
  });
  it("дүрэмд хамаарах зүйл олдоогүй бол хоосон хариу; тохирох дүрэмгүй төрөл нийтлэг дүрмээр", async () => {
    const none = await read("Талууд энэхүү гэрээг харилцан ойлголцож, хүндэтгэлтэй хандана.");
    expect(none.answer).toMatchObject({ read: [], clauses: [], sides: { a: { items: [] }, b: { items: [] } } });
    const other = await read(CLAUSE, fakeAi(), "other");
    expect(other.answer.key).toBe("other");
    expect(other.answer.sides.a.items.some((x) => x.topic === "penalty" && x.level === "limit")).toBe(true);
  });
  it("хоёр уншилт зөрвөл гурав дахь нь шийднэ; тэр нь унавал утга «эргэлзээтэй» үлдэж дүрэмд орохгүй", async () => {
    const f = fakeAi();
    const second: ClauseAi["read"] = async (i) => {
      const r = await f.read(i);
      if (!i.second) return r;
      return { ...r, reading: { ...r.reading, clauses: r.reading.clauses.map((c) => ({ ...c, values: c.values.map((v) => (v.field === "rate" ? { ...v, value: "0.1" } : v)) })) } };
    };
    const settle = vi.fn(async () => Promise.reject(new Error("x")));
    const { answer } = await read(CLAUSE, { read: second, settle });
    expect(settle).toHaveBeenCalledTimes(1);
    expect(answer.clauses[0]!.values.rate).toMatchObject({ sure: false });
    expect(answer.sides.a.items.some((x) => x.id === "penalty.daily")).toBe(false);
  });
  it("регистрийн дугаар AI руу явахгүй; мөнгөн дүн хэвээр", async () => {
    expect(maskIds("Б.Болд (УБ 88010112) төлнө, 12000000 төгрөг")).toBe("Б.Болд ([регистр]) төлнө, 12000000 төгрөг");
    const seen: string[] = [];
    const f = fakeAi();
    await read(`${CLAUSE} Түрээслэгч УБ88010112.`, { ...f, read: async (i) => (seen.push(...i.segments.map((s) => s.text)), f.read(i)) });
    expect(seen.join()).not.toContain("88010112");
    expect(seen.join()).toContain("[регистр]");
  });
  it("хуулийн сан дутуу бол хариу өгөхгүй", async () => {
    await expect(readClause({ ai: fakeAi(), library: citedLibrary(() => []), now }, "rental", CLAUSE)).rejects.toThrow("LawLibraryIncomplete");
  });
});

const deps = (over: Partial<ClauseDeps> = {}) => {
  const clock = { at: now().getTime() };
  const log: string[] = [];
  const d: ClauseDeps = { ai: fakeAi(), library: LIBRARY, stats: memoryStats(), dailyCap: 5, now: () => new Date(clock.at), log: (l) => log.push(l), ...over };
  return { d, clock, log };
};
const ask = (d: ClauseDeps, ip = "1") => checkClause(d, { ip, key: "rental", text: CLAUSE });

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
    const reading = vi.fn(fakeAi().read);
    const { d } = deps({ ai: { ...fakeAi(), read: reading } });
    const all = await Promise.all(Array.from({ length: 12 }, (_, i) => ask(d, `ip${i}`)));
    expect(all.filter((r) => r.ok)).toHaveLength(5);
    expect(reading).toHaveBeenCalledTimes(10);
    // Шинэ процесс: санах ой хоосон, сан хэвээр
    const again = { ...d, stats: { ...d.stats } };
    expect(await ask(again, "шинэ")).toEqual({ ok: false, reason: "full" });
    expect(reading).toHaveBeenCalledTimes(10);
  });
  it("AI алдвал хүний оролдлого буцна, нийт хязгаарт тооцогдоно; текст логд орохгүй", async () => {
    const { d, log } = deps({ ai: { ...fakeAi(), read: () => Promise.reject(new Error(CLAUSE)) }, dailyCap: 4 });
    for (let i = 0; i < 4; i += 1) expect(await ask(d)).toEqual({ ok: false, reason: "failed" });
    expect(await ask(d)).toEqual({ ok: false, reason: "full" });
    expect(log.join()).not.toContain("алданги");
  });
  it("тоолуур ажиллахгүй бол AI дуудахгүй", async () => {
    const reading = vi.fn();
    const { d } = deps({ ai: { ...fakeAi(), read: reading }, stats: { ...memoryStats(), bump: () => Promise.reject(new Error("db")) } });
    expect(await ask(d)).toEqual({ ok: false, reason: "failed" });
    expect(reading).not.toHaveBeenCalled();
  });
  it("тохиргоо", () => {
    expect(clauseConfig({})).toEqual({ enabled: true, dailyCap: DEFAULT_DAILY, model: null });
    expect(clauseConfig({ ZAALT_ENABLED: "0", ZAALT_DAILY: "50" })).toMatchObject({ enabled: false, dailyCap: 50 });
    expect(clauseConfig({ ZAALT_DAILY: "олон" }).dailyCap).toBe(DEFAULT_DAILY);
  });
});

describe("дэлгэц", () => {
  it("зөрсөн заалт: хуулийн эх, засах үг, бүтэн шалгалт руу төрлөөрөө; AI дүгнээгүй гэдгийг хэлнэ", async () => {
    const html = renderToStaticMarkup(createElement(ClauseResult, { a: (await read()).answer, fromMnt: 15000, left: 2 }));
    for (const t of ["Хуультай зөрсөн зүйл байна", "232.6", "legalinfo.mn", "Ингэж засуулахыг санал болгоно", "/geree?type=rental", "AI зөвхөн заалтыг уншсан", "Хуулийн зөвлөгөө биш", "дахин 2 заалт"]) expect(html, t).toContain(t);
  });
  it("дүрэмд хамаараагүй заалт: «зүгээр» гэж хэлэхгүй, хууль хайх руу заана", async () => {
    const html = renderToStaticMarkup(createElement(ClauseResult, { a: (await read("Талууд энэхүү гэрээг харилцан ойлголцож, хүндэтгэлтэй хандана.")).answer, fromMnt: 15000, left: 0 }));
    expect(html).toContain("Энэ заалтад тохирох дүрэм алга");
    expect(html).toContain("заалт зүгээр гэсэн үг биш");
    expect(html).not.toContain("Та аль тал нь вэ?");
  });
});
