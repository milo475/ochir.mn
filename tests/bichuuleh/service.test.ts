import { describe, expect, it, vi } from "vitest";
import { fakeDraftAi, type DraftAi } from "@/lib/bichuuleh/ai";
import { requiredDraftIds } from "@/lib/bichuuleh/registry";
import { adminRetry, cleanup, createDraft, deleteDraft, draftOpen, jobsIdle, markRefunded, payWithPass, reissueLink, reviseDraft, startPayment, sweep, viewDraft, type DraftDeps } from "@/lib/bichuuleh/service";
import { memoryDraftStore } from "@/lib/bichuuleh/store-memory";
import { AiOutputError } from "@/lib/geree/ai";
import type { LawArticleData } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";
import { FULL_ANSWERS, make } from "./fixtures";
import { onePass } from "../pass/one";

const DAY = 24 * 3_600_000;
const law = (id: string): LawArticleData => {
  const number = id.split("-")[1]!;
  return { id, lawCode: "IH", number, title: "Т", paragraphs: [{ num: `${number}.1`, text: "Туршилтын хуулийн заалтын текст энд байна.", notes: [] }], text: "x", sourceUrl: "u" };
};

function setup(o: { ai?: DraftAi; enabled?: boolean; skip?: string; laws?: number } = {}) {
  let now = new Date("2026-12-28T02:00:00Z");
  const wire = fakeWire();
  const notify = vi.fn(async () => undefined);
  const d: DraftDeps = {
    store: memoryDraftStore(() => now),
    laws: { articles: async (ids) => ids.filter((x) => x !== o.skip).map(law) },
    library: {
      laws: async () => Array.from({ length: o.laws ?? 0 }, (_, i) => ({ code: `L${i + 1}` as const, title: `Хууль ${i + 1}` })),
      titles: async (codes) => codes.map((c) => ({ id: `${c}-1`, lawCode: c as `L${number}`, title: "Т" })),
      articles: async (ids) => ids.map(law),
    },
    ai: o.ai ?? fakeDraftAi(),
    wire,
    now: () => now,
    notify,
    siteUrl: "https://ochirservice.com",
    priceMnt: 15000,
    configured: true,
    enabled: o.enabled ?? true,
  };
  return { d, wire, notify, advance: (ms: number) => void (now = new Date(now.getTime() + ms)) };
}
const input = make(FULL_ANSWERS, "Мөнгийг зөвхөн машинд зарцуулна.");
async function paid(s: ReturnType<typeof setup>) {
  const c = await createDraft(s.d, { input });
  await startPayment(s.d, c.token);
  s.wire.pay((await s.d.store.getById(c.id))!.wirePaymentId!);
  await viewDraft(s.d, c.token);
  await jobsIdle();
  return c;
}
const view = async (s: ReturnType<typeof setup>, t: string) => (await viewDraft(s.d, t))!;
const broken = () => fakeDraftAi({ draft: async () => Promise.reject(new AiOutputError("bad", { inputTokens: 1, outputTokens: 1 })) });

describe("гэрээ бичүүлэх захиалга", () => {
  it("хаалттай, хуулийн сан дутуу үед нээгдэхгүй", async () => {
    expect(await draftOpen(setup({ enabled: false }).d)).toEqual({ open: false, reason: "disabled" });
    expect(await draftOpen(setup({ skip: requiredDraftIds()[0] }).d)).toEqual({ open: false, reason: "library" });
    expect((await draftOpen(setup().d)).open).toBe(true);
  });
  it("төлөхөөс өмнө гэрээ харагдахгүй; төлмөгц AI-ийн хэсэгтэй бэлэн болно", async () => {
    const s = setup();
    const c = await createDraft(s.d, { input });
    expect(await view(s, c.token)).toMatchObject({ status: "AWAITING_PAYMENT", input: null, priceMnt: 15000 });
    const p = await paid(s);
    const v = await view(s, p.token);
    expect(v).toMatchObject({ status: "DONE", editable: true, redraftAvailable: true });
    expect(v.result!.clauses).toHaveLength(1);
    expect(s.notify).toHaveBeenCalledTimes(1);
  });
  it("эхний AI юу ч буцаагаагүй ч бичсэн хүсэлт чимээгүй алга болохгүй", async () => {
    const quote = "Мөнгийг зөвхөн машинд зарцуулна.";
    const none = { clauses: [], unused: [], questions: [], cautions: [], explanation: [] };
    const review = vi.fn(async () => ({ review: { decisions: [], missing: [{ quote, note: "Энэ тохиролцоо гэрээнд ороогүй байна." }] }, usage: { inputTokens: 1, outputTokens: 1 } }));
    const s = setup({ ai: fakeDraftAi({ draft: async () => ({ raw: none, usage: { inputTokens: 1, outputTokens: 1 } }), review }) });
    const c = await paid(s);
    expect(review).toHaveBeenCalledTimes(1);
    expect((await view(s, c.token)).result!.unused).toEqual([{ quote, reason: "Энэ тохиролцоо гэрээнд ороогүй байна." }]);
  });
  it("дүн таарахгүй төлбөрийг хүлээж авахгүй", async () => {
    const s = setup();
    const c = await createDraft(s.d, { input });
    await startPayment(s.d, c.token);
    await s.d.store.update(c.id, { priceMnt: 99 });
    s.wire.pay((await s.d.store.getById(c.id))!.wirePaymentId!);
    expect((await view(s, c.token)).status).toBe("AWAITING_PAYMENT");
    expect(await s.d.store.listOwed(10)).toHaveLength(1);
  });
  it("AI бүтэлгүйтсэн ч үндсэн гэрээ өгөгдөнө; буцаалт, дахин ажиллуулалт", async () => {
    const s = setup({ ai: broken() });
    const c = await paid(s);
    expect((await view(s, c.token)).input).not.toBeNull();
    for (let i = 0; i < 60 && (await view(s, c.token)).status !== "FAILED"; i++) {
      s.advance(2 * 3_600_000);
      await sweep(s.d);
      await jobsIdle();
    }
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "FAILED", result: null });
    expect(v.input).not.toBeNull();
    s.d.ai = fakeDraftAi();
    expect(await adminRetry(s.d, c.id)).toBe(true);
    await jobsIdle();
    expect((await view(s, c.token)).status).toBe("DONE");
    expect(await markRefunded(s.d, c.id)).toBe(false); // гэрээгээ бүтэн авсан
  });
  it("буцаасан захиалгад гэрээ харагдахгүй", async () => {
    const s = setup({ ai: broken() });
    const c = await paid(s);
    expect(await markRefunded(s.d, c.id)).toBe(true);
    expect(await view(s, c.token)).toMatchObject({ refunded: true, input: null, editable: false, redraftAvailable: false });
  });
  it("нөхцөлөө AI-гүй хэдэн ч удаа засна; AI-аар нэг л удаа", async () => {
    const draft = vi.fn(fakeDraftAi().draft);
    const s = setup({ ai: fakeDraftAi({ draft }) });
    const c = await paid(s);
    for (const amount of ["6000000", "7000000"]) await reviseDraft(s.d, c.token, make({ ...FULL_ANSWERS, amount }, input.situation), false);
    expect(draft).toHaveBeenCalledTimes(1);
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", input: { answers: { amount: "7000000" } }, result: { stale: true }, redraftAvailable: true });

    const changed = make(FULL_ANSWERS, "Мөнгийг зөвхөн сургалтад зарцуулна.");
    await reviseDraft(s.d, c.token, changed, false);
    await jobsIdle();
    expect(draft).toHaveBeenCalledTimes(2);
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", result: { stale: false }, redraftAvailable: false, editable: true, input: { situation: changed.situation } });
    await expect(reviseDraft(s.d, c.token, input, true)).rejects.toMatchObject({ code: "bad_state" });
    await reviseDraft(s.d, c.token, make({ ...FULL_ANSWERS, amount: "8000000" }, changed.situation), false);
    expect((await view(s, c.token)).input!.answers.amount).toBe("8000000");
  });
  it("дахин найруулалт бүтэхгүй бол өмнөх гэрээ хэвээр, боломж нь ашиглагдаагүй", async () => {
    const s = setup();
    const c = await paid(s);
    s.d.ai = broken();
    await reviseDraft(s.d, c.token, make(FULL_ANSWERS, "Өөр тохиролцоо бичлээ."), true);
    for (let i = 0; i < 60 && (await view(s, c.token)).status !== "DONE"; i++) {
      await jobsIdle();
      s.advance(2 * 3_600_000);
      await sweep(s.d);
      await jobsIdle();
    }
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "DONE", redraftAvailable: true, input: { situation: input.situation }, reviseInput: { situation: "Өөр тохиролцоо бичлээ." } });
    expect(v.message).toContain("Өмнөх гэрээ");
  });
  it("устгал, 24 цаг, 30 хоног, шинэ линк", async () => {
    const s = setup();
    const unpaid = await createDraft(s.d, { input });
    const c = await paid(s);
    const url = await reissueLink(s.d, c.id);
    expect(await viewDraft(s.d, c.token)).toBeNull();
    const token = url!.split("/").pop()!;
    s.advance(DAY + 1000);
    expect(await cleanup(s.d)).toEqual({ expired: 1, purged: 0 });
    expect((await s.d.store.getById(unpaid.id))!.input).toBeNull();
    s.advance(30 * DAY);
    expect((await cleanup(s.d)).purged).toBe(1);
    expect(await s.d.store.getById(c.id)).toMatchObject({ status: "DELETED", input: null, result: null });
    const again = await paid(s);
    expect(await deleteDraft(s.d, again.token)).toBe(true);
    expect((await s.d.store.getById(again.id))!.input).toBeNull();
    expect(token).not.toBe(c.token);
  });
});

it("багцаас эхлүүлнэ: төлбөргүй, бүртгэлд орно; буцаавал багцад нэмэгдэнэ", async () => {
  const s = setup();
  const p = await onePass(s.d.now);
  s.d.pass = p.pass;
  const c = await createDraft(s.d, { input });
  expect(await payWithPass(s.d, c.token, "b")).toBe("none");
  expect(await payWithPass(s.d, c.token, "a")).toBe("ok");
  await jobsIdle();
  expect(await s.d.store.getById(c.id)).toMatchObject({ status: "DONE", priceMnt: 0, passId: "p", accountId: "a" });
  expect(await p.used()).toBe(1);
  await s.d.store.update(c.id, { status: "FAILED", deliveredAt: null });
  expect(await markRefunded(s.d, c.id)).toBe(true);
  expect(await p.used()).toBe(0);
});
