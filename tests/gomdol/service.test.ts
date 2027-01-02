import { describe, expect, it, vi } from "vitest";
import { compose, contractText } from "@/lib/bichuuleh/compose";
import { LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import { fakeWire } from "@/lib/geree/wire";
import { adminRetry, cleanup, createComplaint, deleteComplaint, gomdolClosed, gomdolOpen, jobsIdle, markRefunded, payWithPass, reissueLink, revise, startPayment, sweep, undoRefund, viewByToken, type GomdolDeps } from "@/lib/gomdol/service";
import { memoryGomdolStore } from "@/lib/gomdol/store-memory";
import type { ComplaintInputAny, ComplaintResultAny } from "@/lib/gomdol/types";
import { letterOf } from "@/lib/gomdol/v3/flow";
import type { ComplaintInputV3, ComplaintResultV3 } from "@/lib/gomdol/v3/types";
import type { Library } from "@/lib/laws/library";
import { memoryStats } from "@/lib/stats/stats";
import { changedLaw, citedLibrary } from "../bichuuleh/library";
import { onePass } from "../pass/one";
import { flow } from "./v3/sample";

/** Гэрээ хийгээгүй маргаан: бичгийг код бэлэн заалтаас угсарна, AI оролцохгүй */
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** 282.3 — зээлийн хүү: зөвхөн зээлсэн мөнгөний маргаанд */
const loanLawChanged = () => citedLibrary(changedLaw("IH-282", "282.3"));

function setup(o: { enabled?: boolean; configured?: boolean; library?: Library } = {}) {
  let now = new Date("2026-12-28T02:00:00Z");
  const wire = fakeWire();
  const notify = vi.fn(async () => undefined);
  const stats = memoryStats();
  const d: GomdolDeps = {
    store: memoryGomdolStore(() => now),
    library: o.library ?? citedLibrary(),
    wire,
    now: () => now,
    notify,
    siteUrl: "https://ochirservice.com",
    priceMnt: 15000,
    configured: o.configured ?? true,
    aiReady: false,
    enabled: o.enabled ?? true,
    stats,
  };
  const counts = async () => Object.fromEntries((await stats.range("2000-01-01", "2100-01-01")).map((r) => [r.key, r.count]));
  return { d, wire, notify, counts, advance: (ms: number) => void (now = new Date(now.getTime() + ms)) };
}
type S = ReturnType<typeof setup>;
const input = flow();
const pay = async (s: S, id: string) => s.wire.pay((await s.d.store.getById(id))!.wirePaymentId!);
const view = async (s: S, token: string) => (await viewByToken(s.d, token))!;

async function paid(s: S, i: ComplaintInputV3 = input) {
  const c = await createComplaint(s.d, { input: i });
  await startPayment(s.d, c.token);
  await pay(s, c.id);
  await view(s, c.token);
  await jobsIdle();
  return c;
}
/** Хуучин AI бичдэг байсан маягтаар үүссэн захиалга */
async function old(s: S, o: { input: ComplaintInputAny | null; result?: ComplaintResultAny }) {
  const c = await createComplaint(s.d, { input });
  await s.d.store.update(c.id, { input: o.input, status: o.result ? "DONE" : "PAID", paidAt: s.d.now(), ...(o.result ? { result: o.result, doneAt: s.d.now(), deliveredAt: s.d.now() } : {}) });
  await view(s, c.token);
  await jobsIdle();
  return c;
}
const v1 = { type: "loan" as const, recipient: "Болд", facts: "Би найздаа 5 000 000 төгрөг зээлсэн, өдөр нь өнгөрсөн ч өгөхгүй байна.", demands: ["refund" as const], demandOther: "", evidence: "Гэрээ" };

describe("нээлттэй эсэх", () => {
  it("тохиргоо, сан; AI-ийн түлхүүр хэрэггүй", async () => {
    expect(await gomdolOpen(setup().d)).toEqual({ open: true, reason: null });
    expect((await gomdolOpen(setup({ enabled: false }).d)).reason).toBe("disabled");
    expect((await gomdolOpen(setup({ configured: false }).d)).reason).toBe("config");
    expect((await gomdolOpen(setup({ library: citedLibrary(() => []) }).d)).reason).toBe("library");
    expect((await gomdolOpen(setup().d, "signed")).reason).toBe("config");
  });
  it("нэг хууль өөрчлөгдөхөд түүнд тулгуурласан маргаан л зогсоно; нийтлэг хууль өөрчлөгдвөл бүгд", async () => {
    const s = setup({ library: loanLawChanged() });
    expect(await gomdolClosed(s.d)).toEqual([{ kind: "lent", option: flow().name, from: null, refs: ["282.3"] }]);
    expect((await gomdolOpen(s.d)).open).toBe(true);
    // ИХШХШТХ 62.1.1 — нэхэмжлэл бүрт
    const all = setup({ library: citedLibrary(changedLaw("IHSH-62", "62.1.1")) });
    expect(await gomdolClosed(all.d)).toHaveLength(LETTER_KINDS.length);
    expect((await gomdolOpen(all.d)).reason).toBe("library");
  });
});

describe("захиалга", () => {
  it("төлөхөөс өмнө бичиг харагдахгүй; төлмөгц шууд бэлэн, хуулийн албан бичвэртэй, AI дуудахгүй", async () => {
    const s = setup();
    const c = await createComplaint(s.d, { input });
    expect(c.priceMnt).toBe(15000);
    expect(await view(s, c.token)).toMatchObject({ status: "AWAITING_PAYMENT", door: "none", type: "loan", input: null, result: null, revisionAvailable: false });
    expect((await startPayment(s.d, c.token)).url).toContain("dev-pay");
    await pay(s, c.id);
    await view(s, c.token);
    await jobsIdle();
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "DONE", revisionAvailable: true, kindFixed: false, input: { kind: "lent" }, result: { version: 3 } });
    const letter = letterOf(v.input as ComplaintInputV3);
    const m = compose(letter.def, letter.input, { version: 2, clauses: [], laws: (v.result as ComplaintResultV3).laws });
    expect(contractText(m)).toContain("Найздаа мөнгө зээлсэн");
    const refs = m.sections.flatMap((x) => x.clauses.flatMap((k) => k.law));
    expect(refs.length).toBeGreaterThan(1);
    for (const r of refs) expect((v.result as ComplaintResultV3).laws[r]!.paragraphs[0]!.text.length, r).toBeGreaterThan(5);
    // AI огт холбоогүй: гэрээ уншигч ч өгөөгүй
    expect(s.d.contractAi).toBeUndefined();
    // Мэдэгдэлд хүний бичсэн зүйл орохгүй
    expect(s.notify).toHaveBeenCalledTimes(1);
    expect(s.notify).toHaveBeenCalledWith(expect.stringMatching(/15[\s\u00a0]000₮/));
    expect(s.notify.mock.calls.flat().join()).not.toContain("Найздаа");
    expect(await s.counts()).toEqual({ "gomdol:created": 1, "gomdol:paid": 1, "gomdol:done": 1 });
  });
  it("хууль нь өөрчлөгдсөн бол төлбөр авахгүй; төлсний дараа өөрчлөгдвөл бичиг гаргахгүй, эзэнд хэлж, засмагц гаргана", async () => {
    const s = setup();
    const c = await createComplaint(s.d, { input });
    s.d.library = loanLawChanged();
    await expect(startPayment(s.d, c.token)).rejects.toMatchObject({ code: "paused" });
    expect((await s.d.store.getById(c.id))!.wirePaymentId).toBeNull();
    s.d.library = citedLibrary();
    await startPayment(s.d, c.token);
    s.d.library = loanLawChanged();
    await pay(s, c.id);
    await view(s, c.token);
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "WRITING", result: null });
    for (let i = 0; i < 60 && (await s.d.store.getById(c.id))!.attempts <= 3; i += 1) {
      s.advance(2 * HOUR);
      await sweep(s.d);
      await jobsIdle();
    }
    expect((await s.d.store.getById(c.id))!.error).toContain("LawChanged");
    expect(s.notify.mock.calls.flat().join()).toMatch(/Гомдол бичих/);
    s.d.library = citedLibrary();
    if ((await view(s, c.token)).status === "FAILED") expect(await adminRetry(s.d, c.id)).toBe(true);
    s.advance(DAY / 2);
    await sweep(s.d);
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", result: { version: 3 } });
  });
  it("хариултаа хэдэн ч удаа засна: шууд гарна, дахин төлбөргүй; асуудлаа нэг удаа сольж болно", async () => {
    const s = setup();
    const c = await paid(s);
    for (const lent of ["6000000", "7000000", "8000000"]) await revise(s.d, c.token, flow("lent", { lent }));
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", revisionAvailable: true, input: { answers: { lent: "8000000" } } });
    await revise(s.d, c.token, flow("job"));
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", type: "employment", kindFixed: true, input: { kind: "job" } });
    await expect(revise(s.d, c.token, input)).rejects.toMatchObject({ code: "bad_state" });
    // Сольсны дараа ч хариултаа засаж болно
    await revise(s.d, c.token, flow("job"));
    expect((await s.counts())["gomdol:done"]).toBe(1);
  });
  it("засвар: хууль нь зөрсөн бол өмнөх бичиг хэвээр; төлөөгүй, өөр хаалганы маягтыг авахгүй", async () => {
    const s = setup();
    const c = await paid(s);
    s.d.library = loanLawChanged();
    await expect(revise(s.d, c.token, flow("lent", { lent: "9000000" }))).rejects.toMatchObject({ code: "paused" });
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", input: { answers: { lent: input.answers.lent } } });
    s.d.library = citedLibrary();
    await expect(revise(s.d, c.token, v1 as never)).rejects.toMatchObject({ code: "bad_state" });
    const unpaid = await createComplaint(s.d, { input });
    await expect(revise(s.d, unpaid.token, input)).rejects.toMatchObject({ code: "bad_state" });
    await expect(createComplaint(s.d, { input: v1 as never })).rejects.toMatchObject({ code: "bad_state" });
  });
  it("туршилтын захиалга: төлбөргүй шууд гарна, тоологдохгүй", async () => {
    const s = setup({ enabled: false });
    const c = await createComplaint(s.d, { input: flow("job"), test: true });
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", type: "employment" });
    expect(await s.counts()).toEqual({});
  });
});

describe("хуучин маягтаар эхэлсэн захиалга", () => {
  it("төлсөн ч бичиг нь гараагүй бол шинэ асуултад хариулаад үнэгүй шууд авна", async () => {
    const s = setup();
    const c = await old(s, { input: v1 });
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "NEEDS_REVISION", revisionAvailable: true, kindFixed: false, reviseInput: v1 });
    expect(v.message).toContain("Дахин төлбөр авахгүй");
    await revise(s.d, c.token, input);
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", result: { version: 3 }, kindFixed: false });
  });
  it("AI-аар бичигдсэн бэлэн бичиг хэвээр харагдана; хүсвэл үнэгүй шинэчилнэ", async () => {
    const s = setup();
    const result = { version: 1, docTitle: "ШААРДЛАГА", addressee: "Болдод", subject: "", facts: ["Би мөнгө зээлсэн."], legal: [], demands: ["Мөнгийг буцааж өгөх."], deadlineDays: 10, escalation: [], attachments: [], missingInfo: [], dropped: { lawRefs: 0, legal: 0, escalation: 0, numbers: 0, sentences: 0 } } as const;
    const c = await old(s, { input: v1, result: structuredClone(result) as unknown as ComplaintResultAny });
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", result, revisionAvailable: true });
    await revise(s.d, c.token, input);
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", result: { version: 3 }, kindFixed: false, revisionAvailable: true });
  });
  it("мэдээлэл нь устсаны дараа төлбөр орсон бол дахин бөглөөд бичгээ авна", async () => {
    const s = setup();
    const c = await createComplaint(s.d, { input });
    await startPayment(s.d, c.token);
    s.advance(25 * HOUR);
    await cleanup(s.d);
    await pay(s, c.id);
    s.advance(HOUR + 1);
    await sweep(s.d);
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "NEEDS_REVISION", revisionAvailable: true, input: null });
    await revise(s.d, c.token, input);
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", revisionAvailable: true });
  });
});

describe("хадгалах, буцаах, устгах", () => {
  it("24 цаг төлөөгүй бол бичсэн нь устна; 30 хоногийн дараа бичиг устна; шинэ линк хуучныг нь хаана", async () => {
    const s = setup();
    const unpaid = await createComplaint(s.d, { input });
    const c = await paid(s);
    const url = await reissueLink(s.d, c.id);
    expect(await viewByToken(s.d, c.token)).toBeNull();
    expect((await view(s, url!.split("/").pop()!)).status).toBe("DONE");
    s.advance(DAY + 1000);
    expect(await cleanup(s.d)).toEqual({ expired: 1, purged: 0 });
    expect(await s.d.store.getById(unpaid.id)).toMatchObject({ status: "EXPIRED", input: null });
    s.advance(30 * DAY);
    expect((await cleanup(s.d)).purged).toBe(1);
    expect(await s.d.store.getById(c.id)).toMatchObject({ status: "DELETED", input: null, result: null });
  });
  it("төлсөн ч бичиг гараагүй бол 30 хоногийн дараа алга болохгүй, дахин бөглөж болно", async () => {
    const s = setup();
    const c = await old(s, { input: v1 });
    s.advance(31 * DAY);
    await cleanup(s.d);
    expect(await s.d.store.getById(c.id)).toMatchObject({ status: "NEEDS_REVISION", input: null, result: null });
    await revise(s.d, c.token, input);
    expect((await view(s, c.token)).status).toBe("DONE");
  });
  it("буцаасан гэж зөвхөн бичиг гараагүйд тэмдэглэнэ; болиулж болно", async () => {
    const s = setup();
    expect(await markRefunded(s.d, (await paid(s)).id)).toBe(false);
    const c = await old(s, { input: v1 });
    expect(await markRefunded(s.d, c.id)).toBe(true);
    expect(await view(s, c.token)).toMatchObject({ status: "FAILED", refunded: true, revisionAvailable: false });
    await expect(revise(s.d, c.token, input)).rejects.toMatchObject({ code: "bad_state" });
    expect(await undoRefund(s.d, c.id)).toBe(true);
    expect(await adminRetry(s.d, c.id)).toBe(true);
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "NEEDS_REVISION", refunded: false });
  });
  it("устгавал агуулга тэр дор устна", async () => {
    const s = setup();
    const c = await paid(s);
    expect(await deleteComplaint(s.d, c.token)).toBe(true);
    expect(await view(s, c.token)).toMatchObject({ status: "DELETED", result: null, input: null });
  });
});

it("багцаас эхлүүлнэ: төлбөргүй, бүртгэлд орно; буцаавал багцад нэмэгдэнэ; хууль нь зөрсөн бол багцаас хасахгүй", async () => {
  const s = setup();
  const p = await onePass(s.d.now);
  s.d.pass = p.pass;
  const c = await createComplaint(s.d, { input });
  s.d.library = loanLawChanged();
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
