import { describe, expect, it } from "vitest";
import { fakeAi, type GereeAi } from "@/lib/geree/ai";
import { gereeConfig } from "@/lib/geree/config";
import { CONTRACT_SIDES, checkContextZ, isEmptyContext } from "@/lib/geree/context";
import { CHECKLISTS, RELEVANT_ARTICLES, requiredArticleIds } from "@/lib/geree/laws/selection";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import { analyzeTask } from "@/lib/geree/prompts";
import { createCheck, jobsIdle, viewByToken, type GereeDeps } from "@/lib/geree/service";
import { memoryStore } from "@/lib/geree/store-memory";
import { CONTRACT_TYPES, type LawArticleData, type LawCode, type Segment } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";

const SEGS: Segment[] = [{ id: "S1", page: 1, text: "1.1. Түрээслүүлэгч байрыг түрээслүүлнэ." }];

async function setup() {
  const now = new Date("2026-12-16T03:00:00Z");
  const store = memoryStore(() => now);
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of requiredArticleIds()) {
    const [code, number] = id.split("-") as [LawCode, string];
    const text = `${number}.1 дэх хэсгийн жишээ текст энд бичигдсэн байна.`;
    byLaw.set(code, [...(byLaw.get(code) ?? []), { id, lawCode: code, number, title: "t", paragraphs: [{ num: `${number}.1`, text, notes: [] }], text, sourceUrl: "u" }]);
  }
  for (const [code, arts] of byLaw) await store.replaceLaw(code, { title: code, url: "u", syncedAt: now }, arts);
  const seen: Parameters<GereeAi["analyze"]>[0][] = [];
  const base = fakeAi();
  const ai: GereeAi = { ...base, analyze: async (i) => (seen.push(i), base.analyze(i)) };
  const d: GereeDeps = {
    store,
    ai,
    wire: fakeWire(),
    now: () => now,
    notify: async () => undefined,
    siteUrl: "https://ochirservice.com",
    pricing: DEFAULT_PRICING,
    checklists: CHECKLISTS,
    relevant: RELEVANT_ARTICLES,
    configured: true,
  };
  return { d, store, seen };
}

describe("хаалга 1 — шалгахаас өмнөх асуулт (context)", () => {
  it("схем: бүгд заавал биш, урт хязгаартай; хоосон эсэх", () => {
    const c = checkContextZ.parse({});
    expect(c).toEqual({ party: "", partyKind: "", side: "", amountMnt: null, worry: "" });
    expect(isEmptyContext(c)).toBe(true);
    expect(checkContextZ.safeParse({ worry: "а".repeat(1001) }).success).toBe(false);
    expect(isEmptyContext(checkContextZ.parse({ worry: "Барьцаа" }))).toBe(false);
  });

  it("гэрээний төрөл бүрт талын сонголт (бусад — чөлөөтэй)", () => {
    for (const t of CONTRACT_TYPES) expect(Array.isArray(CONTRACT_SIDES[t]), t).toBe(true);
    expect(CONTRACT_SIDES.rental).toEqual(["Түрээслэгч", "Түрээслүүлэгч"]);
    expect(CONTRACT_SIDES.other).toEqual([]);
  });

  it("analyzeTask: context байвал <person> хэсэг ба тал, санаа зовнил; байхгүй бол өөрчлөлтгүй", () => {
    const ctx = checkContextZ.parse({ party: "Б.Болд <x>", partyKind: "person", side: "Түрээслэгч", amountMnt: 1200000, worry: "Барьцаагаа буцааж авч чадах уу" });
    const t = analyzeTask("rental", [], SEGS, ctx);
    expect(t).toContain("<person>");
    expect(t).toContain("The person's side in the contract: Түрээслэгч");
    expect(t).toContain("Contract amount: 1 200 000 төгрөг");
    expect(t).toContain("What worries them: Барьцаагаа буцааж авч чадах уу");
    expect(t).toContain("Б.Болд ‹x›");
    expect(analyzeTask("rental", [], SEGS)).not.toContain("<person>");
    expect(analyzeTask("rental", [], SEGS, checkContextZ.parse({}))).not.toContain("<person>");
  });

  it("createCheck → context хадгалагдаж analyze-д очно; гэрээний текстээр (файлгүй) шалгаж болно", async () => {
    const { d, store, seen } = await setup();
    const ctx = checkContextZ.parse({ side: "Түрээслэгч", worry: "Барьцаа" });
    const { id, token, pageCount } = await createCheck(d, { type: "rental", files: [], transcript: [{ page: 1, text: "1.1. Түрээслүүлэгч байрыг 2 жилийн хугацаатай түрээслүүлнэ. Түрээслэгч сар бүр төлбөр төлнө. Барьцааг гэрээ дуусахад буцаана.", unreadable: 0 }], context: ctx, test: true });
    expect(pageCount).toBe(1);
    await jobsIdle();
    expect((await store.getById(id))!.context).toEqual(ctx);
    expect(seen[0]!.context).toEqual(ctx);
    expect((await viewByToken(d, token))!.status).toBe("DONE");
  });

  it("GEREE_V2 туг (анхдагч асаалттай, 0 бол хуучнаараа)", () => {
    expect(gereeConfig({}).v2).toBe(true);
    expect(gereeConfig({ GEREE_V2: "0" }).v2).toBe(false);
  });
});
