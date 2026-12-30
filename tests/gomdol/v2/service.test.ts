import { describe, expect, it, vi } from "vitest";
import { memoryStore } from "@/lib/geree/store-memory";
import type { LawArticleData, LawCode } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";
import { fakeGomdolAi } from "@/lib/gomdol/ai";
import { PROCEDURE_ARTICLES, gomdolRequiredIds } from "@/lib/gomdol/selection";
import { GomdolError, createComplaint, jobsIdle, revise, viewByToken, type GomdolDeps } from "@/lib/gomdol/service";
import type { MoreLaws } from "@/lib/laws/choose";
import { memoryGomdolStore } from "@/lib/gomdol/store-memory";
import type { ComplaintInput } from "@/lib/gomdol/types";
import { complaintInputV2Z } from "@/lib/gomdol/v2/input";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";

function lawArticle(id: string): LawArticleData {
  const [code, number] = id.split("-") as [LawCode, string];
  const text = "Туршилтын хуулийн заалтын текст энд байна гэж үзье.";
  return { id, lawCode: code, number, title: "Туршилт", paragraphs: [{ num: `${number}.1`, text, notes: [] }], text: `${number}.1.${text}`, sourceUrl: `https://legalinfo.mn/t/${id}` };
}

async function setup() {
  const now = new Date("2026-12-16T02:00:00Z");
  const clock = () => now;
  const laws = memoryStore(clock);
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of [...gomdolRequiredIds(), ...PROCEDURE_ARTICLES]) {
    const a = lawArticle(id);
    byLaw.set(a.lawCode as LawCode, [...(byLaw.get(a.lawCode as LawCode) ?? []), a]);
  }
  for (const [code, list] of byLaw) await laws.replaceLaw(code, { title: code, url: "u", syncedAt: now }, list);
  const d: GomdolDeps = {
    store: memoryGomdolStore(clock),
    laws,
    ai: fakeGomdolAi(),
    wire: fakeWire(),
    now: clock,
    notify: vi.fn(async () => undefined),
    siteUrl: "https://ochirservice.com",
    priceMnt: 15000,
    configured: true,
    enabled: true,
  };
  return d;
}

const v2 = complaintInputV2Z.parse({
  v: 2,
  type: "shop",
  party: { name: "Гэрэлт ХХК", kind: "person", district: "Баянзүрх", address: "26-р хороо", regNo: "", phone: "" },
  answers: { item: "Угаалгын машин", purchaseDate: "Мэдэхгүй", price: "450000", problem: "Ус гоожсон", contacted: "Үгүй" },
  evidence: ["Баталгаат хуудас"],
  demands: [{ id: "refund", amount: 450000 }],
});

const v1: ComplaintInput = {
  type: "shop",
  recipient: "Гэрэл дэлгүүр",
  facts: "12 сарын 1-нд 450 000 төгрөгөөр утас авсан. 3 хоногийн дараа дэлгэц нь асахаа больсон, солиулахаар очиход татгалзсан.",
  demands: ["replace"],
  demandOther: "",
  evidence: "Төлбөрийн баримт",
};

describe("гомдол v2 — үйлчилгээ", () => {
  it("үүсгэх → бичих → DONE, үр дүн version 2, процессын заалттай, нэмэлт асуулттай", async () => {
    const d = await setup();
    const { token } = await createComplaint(d, { input: v2, test: true });
    await jobsIdle();
    const v = (await viewByToken(d, token))!;
    expect(v.status).toBe("DONE");
    const r = v.result as ComplaintResultV2;
    expect(r.version).toBe(2);
    expect(r.kind).toBe("court");
    expect(r.claim.valueMnt).toBe(450000);
    expect(r.procedure.map((p) => p.key)).toEqual(["where", "contents", "refuse", "simple"]);
    expect(r.followUps).toEqual(["Хэзээ худалдаж авсан бэ?"]);
    expect(v.revisionAvailable).toBe(true);
  });

  it.each(["shop", "other"] as const)("%s: бүх хуулиас нэмж хайна, асуудлын нэр хуудсанд гарна", async (type) => {
    const d = await setup();
    const extra: LawArticleData = { ...lawArticle("IH-1"), id: "L77-5" };
    const more = vi.fn<MoreLaws>(async () => ({ articles: [extra], usage: { inputTokens: 1, outputTokens: 1 } }));
    const write = vi.spyOn(d.ai, "writeV2");
    const input = complaintInputV2Z.parse({ ...v2, type, name: "Угаалгын машин ус гоожсон", evidence: [], answers: { ...v2.answers, date: "2026-12-01" } });
    const { token } = await createComplaint({ ...d, more }, { input, test: true });
    await jobsIdle();
    expect(await viewByToken(d, token)).toMatchObject({ status: "DONE", typeLabel: "Угаалгын машин ус гоожсон" });
    expect(more.mock.calls[0]![0]).toContain("Угаалгын машин ус гоожсон");
    expect(more.mock.calls[0]![1]?.main).toBe(type === "other");
    expect(write.mock.calls[0]![0].articles.map((x) => x.id)).toContain("L77-5");
  });

  it("нэмэлт асуултын хариугаар нэг удаа дахин бичнэ; 2 дахь удаа болохгүй", async () => {
    const d = await setup();
    const { token } = await createComplaint(d, { input: v2, test: true });
    await jobsIdle();
    const more = complaintInputV2Z.parse({ ...v2, followUps: [{ q: "Хэзээ худалдаж авсан бэ?", a: "11 сарын 3-нд" }] });
    await revise(d, token, more);
    await jobsIdle();
    const v = (await viewByToken(d, token))!;
    expect(v.status).toBe("DONE");
    expect(v.revisionAvailable).toBe(false);
    expect((v.input as typeof more).followUps).toHaveLength(1);
    await expect(revise(d, token, more)).rejects.toBeInstanceOf(GomdolError);
  });

  it("v1 гомдол хэвээр (version 1); хувилбар холих засвар → bad_state", async () => {
    const d = await setup();
    const a = await createComplaint(d, { input: v1, test: true });
    const b = await createComplaint(d, { input: v2, test: true });
    await jobsIdle();
    expect(((await viewByToken(d, a.token))!.result as { version: number }).version).toBe(1);
    await expect(revise(d, a.token, v2)).rejects.toMatchObject({ code: "bad_state" });
    await expect(revise(d, b.token, v1)).rejects.toMatchObject({ code: "bad_state" });
  });

  it("процессын зүйлс санд байхгүй ч бичнэ (заавал биш)", async () => {
    const d = await setup();
    const articles = d.laws.articles.bind(d.laws);
    d.laws = { articles: async (ids: string[]) => (await articles(ids)).filter((x) => !x.id.startsWith("IHSH-")) };
    const { token } = await createComplaint(d, { input: v2, test: true });
    await jobsIdle();
    const r = (await viewByToken(d, token))!.result as ComplaintResultV2;
    expect(r.procedure).toEqual([]);
    expect(r.facts.length).toBeGreaterThan(0);
  });
});
