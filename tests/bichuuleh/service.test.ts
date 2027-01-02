import { describe, expect, it, vi } from "vitest";
import { buildContract, contractText } from "@/lib/bichuuleh/build";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { adminRetry, cleanup, closedTypes, createDraft, deleteDraft, draftOpen, jobsIdle, markRefunded, payWithPass, reissueLink, reviseDraft, startPayment, sweep, viewDraft, type DraftDeps } from "@/lib/bichuuleh/service";
import { memoryDraftStore } from "@/lib/bichuuleh/store-memory";
import type { DraftInput } from "@/lib/bichuuleh/types";
import { fakeWire } from "@/lib/geree/wire";
import type { Library } from "@/lib/laws/library";
import { onePass } from "../pass/one";
import { FULL_ANSWERS, make } from "./fixtures";
import { changedLaw, citedLibrary } from "./library";

const DAY = 24 * 3_600_000;

function setup(o: { enabled?: boolean; library?: Library } = {}) {
  let now = new Date("2026-12-28T02:00:00Z");
  const wire = fakeWire();
  const notify = vi.fn(async () => undefined);
  const d: DraftDeps = {
    store: memoryDraftStore(() => now),
    library: o.library ?? citedLibrary(),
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
async function paid(s: ReturnType<typeof setup>, i: DraftInput = input) {
  const c = await createDraft(s.d, { input: i });
  await startPayment(s.d, c.token);
  s.wire.pay((await s.d.store.getById(c.id))!.wirePaymentId!);
  await viewDraft(s.d, c.token);
  await jobsIdle();
  return c;
}
const view = async (s: ReturnType<typeof setup>, t: string) => (await viewDraft(s.d, t))!;

describe("нээлттэй эсэх", () => {
  it("тохиргоо хаалттай, сан хоосон үед захиалга авахгүй", async () => {
    expect(await draftOpen(setup({ enabled: false }).d)).toEqual({ open: false, reason: "disabled" });
    expect(await draftOpen(setup({ library: citedLibrary(() => []) }).d)).toEqual({ open: false, reason: "library" });
    expect(await draftOpen(setup().d)).toEqual({ open: true, reason: null });
    expect(await draftOpen(setup().d, { type: "loan", answers: {} })).toEqual({ open: true, reason: null });
    expect((await draftOpen(setup().d, { type: "free", answers: {} })).open).toBe(false);
  });
  it("нэг хуулийн хэсэг өөрчлөгдвөл түүнд тулгуурласан бичгүүд л хаагдана", async () => {
    // 282.3 — зээлийн хүү: зөвхөн зээлтэй холбоотой
    const s = setup({ library: citedLibrary(changedLaw("IH-282", "282.3")) });
    const shut = await closedTypes(s.d);
    expect(shut.map((x) => x.type)).toContain("loan");
    expect(shut.find((x) => x.type === "loan")).toEqual({ type: "loan", from: null, refs: ["282.3"] });
    expect(shut.map((x) => x.type)).not.toContain("vehicle");
    expect(await draftOpen(s.d)).toEqual({ open: true, reason: null });
    expect(await draftOpen(s.d, { type: "loan", answers: {} })).toEqual({ open: false, reason: "library" });
    expect((await draftOpen(s.d, { type: "vehicle", answers: {} })).open).toBe(true);
    expect(shut.length).toBeLessThan(CONTRACTS.length);
  });
});

describe("гэрээ бичүүлэх захиалга", () => {
  it("төлөхөөс өмнө гэрээ харагдахгүй; төлмөгц шууд бэлэн, хуулийн үндэслэлтэй", async () => {
    const s = setup();
    const c = await createDraft(s.d, { input });
    expect(await view(s, c.token)).toMatchObject({ status: "AWAITING_PAYMENT", input: null, result: null, priceMnt: 15000 });
    const p = await paid(s);
    const v = await view(s, p.token);
    expect(v).toMatchObject({ status: "DONE", editable: true, result: { version: 2, clauses: [] } });
    const m = buildContract(v.input!, v.result);
    expect(contractText(m)).toContain("Мөнгийг зөвхөн машинд зарцуулна.");
    // Заалт бүрийн эшлэл албан бичвэртэйгээ хамт очно
    const refs = m.sections.flatMap((x) => x.clauses.flatMap((k) => k.law));
    expect(refs.length).toBeGreaterThan(10);
    for (const r of refs) expect(v.result!.laws![r]!.paragraphs[0]!.text.length, r).toBeGreaterThan(5);
    expect(s.notify).toHaveBeenCalledTimes(1);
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
  it("хууль нь өөрчлөгдсөн бол төлбөр авахгүй; төлсний дараа өөрчлөгдвөл бичиг гаргахгүй, эзэнд хэлж, засмагц гаргана", async () => {
    const s = setup();
    const c = await createDraft(s.d, { input });
    s.d.library = citedLibrary(changedLaw("IH-282", "282.3"));
    await expect(startPayment(s.d, c.token)).rejects.toMatchObject({ code: "paused" });
    expect((await s.d.store.getById(c.id))!.wirePaymentId).toBeNull();

    s.d.library = citedLibrary();
    await startPayment(s.d, c.token);
    s.d.library = citedLibrary(changedLaw("IH-282", "282.3"));
    s.wire.pay((await s.d.store.getById(c.id))!.wirePaymentId!);
    await view(s, c.token);
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "WRITING", result: null });
    for (let i = 0; i < 60 && (await view(s, c.token)).status !== "FAILED"; i++) {
      s.advance(2 * 3_600_000);
      await sweep(s.d);
      await jobsIdle();
      if ((await s.d.store.getById(c.id))!.attempts > 3) break;
    }
    expect((await s.d.store.getById(c.id))!.error).toContain("LawChanged");
    expect(s.notify.mock.calls.flat().join()).toMatch(/Гэрээ бичүүлэх/);
    expect((await view(s, c.token)).result).toBeNull();

    s.d.library = citedLibrary();
    if ((await view(s, c.token)).status === "FAILED") expect(await adminRetry(s.d, c.id)).toBe(true);
    s.advance(DAY / 2);
    await sweep(s.d);
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", result: { version: 2 } });
    expect(await markRefunded(s.d, c.id)).toBe(false); // бичгээ авсан
  });
  it("нөхцөлөө хэдэн ч удаа засна: шууд гарна, дахин төлбөргүй", async () => {
    const s = setup();
    const c = await paid(s);
    for (const amount of ["6000000", "7000000", "8000000"]) await reviseDraft(s.d, c.token, make({ ...FULL_ANSWERS, amount }, "Мөнгийг зөвхөн сургалтад зарцуулна."));
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "DONE", editable: true, input: { answers: { amount: "8000000" } } });
    expect(contractText(buildContract(v.input!, v.result))).toContain("сургалтад зарцуулна");
    // Өөр төрлийн бичиг болгож болохгүй
    await expect(reviseDraft(s.d, c.token, { ...input, type: "work" })).rejects.toMatchObject({ code: "bad_state" });
    s.d.library = citedLibrary(changedLaw("IH-282", "282.3"));
    s.advance(DAY / 2);
    await expect(reviseDraft(s.d, c.token, input)).rejects.toMatchObject({ code: "paused" });
    expect((await view(s, c.token)).input!.answers.amount).toBe("8000000");
  });
  it("буцаасан захиалгад гэрээ харагдахгүй", async () => {
    const s = setup();
    const c = await createDraft(s.d, { input });
    await startPayment(s.d, c.token);
    s.d.library = citedLibrary(() => []);
    s.wire.pay((await s.d.store.getById(c.id))!.wirePaymentId!);
    await view(s, c.token);
    await jobsIdle();
    expect(await markRefunded(s.d, c.id)).toBe(true);
    expect(await view(s, c.token)).toMatchObject({ refunded: true, input: null, editable: false });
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

describe("AI-аар бичүүлсэн хуучин бичиг", () => {
  const old: DraftInput = { v: 1, type: "free", answers: { doc: "Гэрээ" }, name: "Мөнгө зээлэх гэрээ", situation: "Би хүнд таван сая төгрөг зээлүүлсэн. Нэг жилийн дараа буцааж авна." };
  it("төлсөн ч гараагүй байсан бол маягтаа дахин бөглөөд үнэгүй шууд авна", async () => {
    const s = setup();
    const c = await createDraft(s.d, { input: old, test: true });
    await jobsIdle();
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "NEEDS_REVISION", editable: true, reviseInput: { type: "loan" } });
    expect(v.message).toContain("Дахин төлбөр авахгүй");
    await reviseDraft(s.d, c.token, input);
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", type: "loan", result: { version: 2 } });
  });
});

it("багцаас эхлүүлнэ: төлбөргүй, бүртгэлд орно; буцаавал багцад нэмэгдэнэ; хууль нь зөрсөн бол багцаас хасахгүй", async () => {
  const s = setup();
  const p = await onePass(s.d.now);
  s.d.pass = p.pass;
  const c = await createDraft(s.d, { input });
  s.d.library = citedLibrary(changedLaw("IH-282", "282.3"));
  expect(await payWithPass(s.d, c.token, "a")).toBe("closed");
  expect(await p.used()).toBe(0);
  s.d.library = citedLibrary();
  expect(await payWithPass(s.d, c.token, "b")).toBe("none");
  expect(await payWithPass(s.d, c.token, "a")).toBe("ok");
  await jobsIdle();
  expect(await s.d.store.getById(c.id)).toMatchObject({ status: "DONE", priceMnt: 0, passId: "p", accountId: "a" });
  expect(await p.used()).toBe(1);
  await s.d.store.update(c.id, { status: "FAILED", deliveredAt: null });
  expect(await markRefunded(s.d, c.id)).toBe(true);
  expect(await p.used()).toBe(0);
});
