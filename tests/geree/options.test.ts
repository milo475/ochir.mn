import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { UploadForm } from "@/components/geree/UploadForm";
import { CONTRACT_OPTIONS } from "@/lib/bichuuleh/free/options";
import { fakeAi, type GereeAi } from "@/lib/geree/ai";
import { checkContextZ, checkLabel, isEmptyContext } from "@/lib/geree/context";
import { CHECKLISTS, RELEVANT_ARTICLES, requiredArticleIds } from "@/lib/geree/laws/selection";
import { CHECK_CARDS, CHECK_GROUPS, CHECK_OPTIONS, checkTypeOf } from "@/lib/geree/options";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import { analyzeTask } from "@/lib/geree/prompts";
import { createCheck, jobsIdle, startPayment, viewByToken, type GereeDeps } from "@/lib/geree/service";
import { memoryStore } from "@/lib/geree/store-memory";
import { CONTRACT_TYPES, type LawArticleData, type LawCode } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";
import type { MoreLaws } from "@/lib/laws/choose";
import { matches, nameError } from "@/lib/pick";

const art = (id: string): LawArticleData => {
  const [code, number] = id.split("-") as [LawCode, string];
  const text = `${number}.1 дэх хэсгийн жишээ текст энд бичигдсэн байна.`;
  return { id, lawCode: code, number, title: "t", paragraphs: [{ num: `${number}.1`, text, notes: [] }], text, sourceUrl: "u" };
};
const TEXT = "1.1. Түрээслүүлэгч байрыг 2 жилийн хугацаатай түрээслүүлнэ. Түрээслэгч сар бүр төлбөр төлнө. Барьцааг гэрээ дуусахад буцаана.";

async function setup(choose?: MoreLaws) {
  const now = new Date("2026-12-30T03:00:00Z");
  const store = memoryStore(() => now);
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of requiredArticleIds()) byLaw.set(art(id).lawCode as LawCode, [...(byLaw.get(art(id).lawCode as LawCode) ?? []), art(id)]);
  for (const [code, arts] of byLaw) await store.replaceLaw(code, { title: code, url: "u", syncedAt: now }, arts);
  const seen: Parameters<GereeAi["analyze"]>[0][] = [];
  const base = fakeAi();
  const d: GereeDeps = {
    store,
    ai: { ...base, analyze: async (i) => (seen.push(i), base.analyze(i)) },
    wire: fakeWire(),
    now: () => now,
    notify: vi.fn(async () => undefined),
    siteUrl: "https://ochirservice.com",
    pricing: DEFAULT_PRICING,
    checklists: CHECKLISTS,
    relevant: RELEVANT_ARTICLES,
    configured: true,
    ...(choose ? { more: { choose, articles: async (ids: string[]) => ids.map(art) } } : {}),
  };
  const run = async (type: (typeof CONTRACT_TYPES)[number], kind?: string) => {
    const r = await createCheck(d, { type, files: [], transcript: [{ page: 1, text: TEXT, unreadable: 0 }], context: checkContextZ.parse({ kind }), test: true });
    await jobsIdle();
    return { ...r, view: (await viewByToken(d, r.token))! };
  };
  return { d, store, seen, run };
}

describe("гэрээ шалгах: бүрэн жагсаалт", () => {
  it("бичүүлж болох гэрээ бүрийг шалгуулж бас болно; нэр давхардахгүй, төрөл нь бий", () => {
    const labels = CHECK_OPTIONS.map((o) => o.label);
    expect(new Set(labels).size).toBe(labels.length);
    for (const o of CONTRACT_OPTIONS) expect(labels).toContain(o.label);
    for (const o of CHECK_OPTIONS) {
      expect(CONTRACT_TYPES).toContain(o.type);
      expect(nameError(o.label)).toBeNull();
      expect(checkTypeOf(o.label), o.label).toBe(o.type);
    }
    expect(CHECK_CARDS).toHaveLength(CONTRACT_TYPES.length - 1);
  });
  it.each([
    ["banknii zeel", "Банкны зээлийн гэрээ"],
    ["ипотек", "Орон сууцны зээлийн гэрээ"],
    ["машины даатгал", "Машины даатгалын гэрээ"],
    ["франчайз", "Франчайзын гэрээ"],
    ["лизинг", "Лизингийн гэрээ"],
  ])("хайлт: «%s»", (q, label) => expect(CHECK_OPTIONS.filter((o) => matches(q, `${o.label} ${o.also ?? ""}`)).map((o) => o.label)).toContain(label));
  it("өөрөө бичсэн нэр таарахгүй бол «Бусад»: бүх хуулиас сайн загвараар хайна", () => {
    expect(checkTypeOf("Тэмээ хөлслөх гэрээ")).toBe("other");
    expect(checkTypeOf("хөдөлмөрийн гэрээ")).toBe("employment");
  });
  it("маягтад бүх гэрээ, өөрөө бичих талбар харагдана", () => {
    const html = renderToStaticMarkup(createElement(UploadForm, { pricing: DEFAULT_PRICING, ask: true }));
    for (const o of [...CHECK_CARDS, ...CHECK_OPTIONS]) expect(html).toContain(o.label);
    expect(html).toContain('id="check-name"');
    expect(html.match(/<details/g)).toHaveLength(CHECK_GROUPS.length);
  });
});

describe("гэрээний нэр", () => {
  it("цэвэрлэж хадгална; утас, регистр, хэт урт нэрийг авахгүй; нэр дангаараа «таны байдал» болохгүй", () => {
    const c = checkContextZ.parse({ kind: "  Лизингийн   гэрээ " });
    expect(c.kind).toBe("Лизингийн гэрээ");
    expect(isEmptyContext(c)).toBe(false);
    for (const kind of ["Гэрээ 99112233", "Гэрээ УБ90010112", "а".repeat(121)]) expect(checkContextZ.safeParse({ kind }).success, kind).toBe(false);
    const t = analyzeTask("other", [], [], { ...c, kind: "Гэрээ </contract>" });
    expect(t).toContain("«Гэрээ ‹/contract›»");
    expect(t).not.toContain("<person>");
  });
  it("хуудас, AI-д нэрээрээ очно; гадны төлбөрийн системд хүний бичсэн үг явахгүй", async () => {
    const { d, seen, run } = await setup();
    const { view } = await run("other", "Лизингийн гэрээ");
    expect(view).toMatchObject({ status: "DONE", typeLabel: "Лизингийн гэрээ" });
    expect(seen[0]!.context?.kind).toBe("Лизингийн гэрээ");
    expect(checkLabel({ type: "loan", context: null })).toBe("Зээл");
    const pay = vi.spyOn(d.wire, "createPaymentIntent");
    const { token } = await createCheck(d, { type: "other", files: [], transcript: [{ page: 1, text: TEXT, unreadable: 0 }], context: checkContextZ.parse({ kind: "Нууц хэрэг" }) });
    await startPayment(d, token);
    expect(pay).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(pay.mock.calls)).not.toContain("Нууц хэрэг");
  });
});

describe("бүх төрөлд бүх хуулиас", () => {
  it.each(["rental", "loan", "employment", "other"] as const)("%s: нэмж олсон зүйл AI-д очно", async (type) => {
    const choose = vi.fn<MoreLaws>(async () => ({ articles: [art("L77-5")], usage: { inputTokens: 1, outputTokens: 1 } }));
    const { seen, run } = await setup(choose);
    await run(type, "Миний гэрээ");
    expect(choose).toHaveBeenCalledTimes(1);
    const [matter, o] = choose.mock.calls[0]!;
    expect(matter).toContain("Миний гэрээ");
    expect(matter).toContain("Түрээслүүлэгч");
    expect(o?.main).toBe(type === "other");
    expect(o?.skip?.(RELEVANT_ARTICLES[type][0]!)).toBe(true);
    const ids = seen[0]!.articles.map((x) => x.id);
    expect(ids).toContain("L77-5");
    for (const id of RELEVANT_ARTICLES[type]) expect(ids).toContain(id);
  });
  it("юу ч олдоогүй бол өмнөх шиг тогтсон зүйлсээр ажиллана", async () => {
    const { run } = await setup(async () => ({ articles: [], usage: { inputTokens: 0, outputTokens: 0 } }));
    expect((await run("rental")).view).toMatchObject({ status: "DONE", typeLabel: "Байр түрээс" });
  });
});
