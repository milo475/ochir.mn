import { describe, expect, it, vi } from "vitest";
import { fakeAi, type GereeAi } from "@/lib/geree/ai";
import type { StoredFile } from "@/lib/geree/store";
import { memoryStore } from "@/lib/geree/store-memory";
import type { LawArticleData, LawCode } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";
import { fakeGomdolAi, type GomdolAi } from "@/lib/gomdol/ai";
import { PROCEDURE_ARTICLES, gomdolRequiredIds } from "@/lib/gomdol/selection";
import { GomdolError, cleanup, createComplaint, deleteComplaint, gomdolOpen, jobsIdle, reuploadComplaint, revise, runJob, startPayment, viewByToken, type GomdolDeps } from "@/lib/gomdol/service";
import { memoryGomdolStore } from "@/lib/gomdol/store-memory";
import { complaintInputV2Z } from "@/lib/gomdol/v2/input";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";
import { memoryStats, type StatsStore } from "@/lib/stats/stats";

function lawArticle(id: string): LawArticleData {
  const [code, number] = id.split("-") as [LawCode, string];
  const text = "Туршилтын хуулийн заалтын текст энд байна гэж үзье.";
  return { id, lawCode: code, number, title: "Туршилт", paragraphs: [{ num: `${number}.1`, text, notes: [] }], text: `${number}.1.${text}`, sourceUrl: `https://legalinfo.mn/t/${id}` };
}

const jpg = (i: number): StoredFile => ({ index: i, mime: "image/jpeg", bytes: new Uint8Array([0xff, 0xd8, 0xff, i]) });

async function setup(o: { contractAi?: Partial<GereeAi>; now?: Date; ai?: GomdolAi; stats?: StatsStore } = {}) {
  let now = o.now ?? new Date("2026-12-16T02:00:00Z");
  const clock = () => now;
  const laws = memoryStore(clock);
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of [...gomdolRequiredIds("signed"), ...PROCEDURE_ARTICLES]) {
    const a = lawArticle(id);
    byLaw.set(a.lawCode as LawCode, [...(byLaw.get(a.lawCode as LawCode) ?? []), a]);
  }
  for (const [code, list] of byLaw) await laws.replaceLaw(code, { title: code, url: "u", syncedAt: now }, list);
  const transcribe = vi.fn(fakeAi().transcribe);
  const review = vi.fn(fakeAi().review);
  const d: GomdolDeps = {
    store: memoryGomdolStore(clock),
    laws,
    ai: o.ai ?? fakeGomdolAi(),
    wire: fakeWire(),
    now: clock,
    notify: vi.fn(async () => undefined),
    siteUrl: "https://ochirservice.com",
    priceMnt: 15000,
    configured: true,
    enabled: true,
    contractAi: { transcribe, review, ...o.contractAi },
    signedPriceMnt: 25000,
    margaanEnabled: true,
    stats: o.stats,
  };
  return { d, transcribe, review, advance: (ms: number) => (now = new Date(now.getTime() + ms)) };
}

const signed = complaintInputV2Z.parse({
  v: 2,
  type: "rental",
  door: "signed",
  party: { name: "Б.Болд", kind: "person", district: "Баянгол" },
  answers: { contractDate: "2025-12-01", what: "2 өрөө байр", rent: "800000", problem: "Барьцааг буцааж өгөхгүй байна", contacted: "Үгүй" },
  evidence: [],
  demands: [{ id: "refund", amount: 800000 }],
});

const unreadable: Partial<GereeAi> = {
  transcribe: async () => ({ pages: [{ page: 1, text: "[уншигдахгүй] [уншигдахгүй]", unreadable: 2 }], language: "mn", isContract: true, usage: { inputTokens: 1, outputTokens: 1 } }),
};

describe("хаалга 2 — үйлчилгээ", () => {
  it("гэрээ унших → бичих → DONE: 25 000₮, гэрээний заалттай, файл устсан, transcript хадгалсан", async () => {
    const { d, transcribe } = await setup();
    const { id, token, priceMnt } = await createComplaint(d, { input: signed, files: [jpg(0), jpg(1)], pageCount: 2, test: true });
    expect(priceMnt).toBe(25000);
    await jobsIdle();
    const v = (await viewByToken(d, token))!;
    expect(v.status).toBe("DONE");
    expect(v.door).toBe("signed");
    expect(transcribe).toHaveBeenCalledTimes(1);
    const r = v.result as ComplaintResultV2;
    expect(r.contract?.terms.length).toBeGreaterThan(0);
    expect(r.attachments[0]).toBe("Гэрээний хуулбар");
    expect(await d.store.files(id)).toEqual([]);
    expect((await d.store.getById(id))!.transcript?.length).toBeGreaterThan(0);
  });

  it("AI зардал: гэрээ унших + бичих + зөрчил нягтлахын нийлбэр хадгалагдана, хэрэглэгчид харагдахгүй", async () => {
    const usage = (costUsd: number) => ({ inputTokens: 1000, outputTokens: 100, costUsd });
    const g = fakeGomdolAi();
    const { d } = await setup({
      contractAi: {
        transcribe: async (f, x) => ({ ...(await fakeAi().transcribe(f, x)), usage: usage(0.25) }),
        review: async (i) => ({ ...(await fakeAi().review(i)), usage: usage(0.125) }),
      },
      ai: { write: g.write, writeV2: async (i) => ({ ...(await g.writeV2(i)), usage: usage(0.5) }) },
    });
    const input = { ...signed, answers: { ...signed.answers, problem: "ТЕСТ_ЗӨРЧИЛ барьцаа" } };
    const { id, token } = await createComplaint(d, { input, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    expect((await d.store.getById(id))!.usage).toEqual({ inputTokens: 3000, outputTokens: 300, costUsd: 0.875 });
    expect(JSON.stringify(await viewByToken(d, token))).not.toMatch(/costUsd|inputTokens/);
  });

  it("«ТЕСТ_ЗӨРЧИЛ» → зөрчлийг нягтална (review), drop бол хасагдана", async () => {
    const { d, review } = await setup({ contractAi: { review: async (i) => ({ decisions: i.findings.map((f) => ({ findingId: f.id, action: "drop" as const })), usage: { inputTokens: 0, outputTokens: 0 } }) } });
    const input = { ...signed, answers: { ...signed.answers, problem: "ТЕСТ_ЗӨРЧИЛ барьцаа" } };
    const { token } = await createComplaint(d, { input, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    const r = (await viewByToken(d, token))!.result as ComplaintResultV2;
    expect(review).not.toHaveBeenCalled(); // override-оор солигдсон
    expect(r.contract?.conflicts).toEqual([]);
    expect(r.contract?.dropped.conflicts).toBeGreaterThan(0);
  });

  it("уншигдахгүй → NEEDS_REUPLOAD (файл устна) → дахин оруулах → DONE; дахин бүтэлгүйтсэн ч нээлттэй", async () => {
    const ok = await setup({ contractAi: unreadable });
    const a = await createComplaint(ok.d, { input: signed, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    let v = (await viewByToken(ok.d, a.token))!;
    expect(v.status).toBe("NEEDS_REUPLOAD");
    expect(v.reuploadAvailable).toBe(true);
    expect(v.message).toMatch(/тод/);
    expect(await ok.d.store.files(a.id)).toEqual([]);
    ok.d.contractAi = { transcribe: fakeAi().transcribe, review: fakeAi().review };
    await reuploadComplaint(ok.d, a.token, [jpg(1)], 1);
    await jobsIdle();
    expect((await viewByToken(ok.d, a.token))!.status).toBe("DONE");

    const bad = await setup({ contractAi: unreadable });
    const b = await createComplaint(bad.d, { input: signed, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    await reuploadComplaint(bad.d, b.token, [jpg(3)], 1);
    await jobsIdle();
    v = (await viewByToken(bad.d, b.token))!;
    expect(v).toMatchObject({ status: "NEEDS_REUPLOAD", reuploadAvailable: true });
    bad.d.contractAi = { transcribe: fakeAi().transcribe, review: fakeAi().review };
    await reuploadComplaint(bad.d, b.token, [jpg(4)], 1);
    await jobsIdle();
    expect((await viewByToken(bad.d, b.token))!.status).toBe("DONE");
    await expect(reuploadComplaint(bad.d, b.token, [jpg(4)], 1)).rejects.toBeInstanceOf(GomdolError);
  });

  it("үнэгүй дахин илгээх тоо 10-аар хязгаарлагдана — дараа нь холбогдож шийднэ, захиалга нээлттэй хэвээр", async () => {
    const s = await setup({ contractAi: unreadable });
    const c = await createComplaint(s.d, { input: signed, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    for (let i = 0; i < 10; i++) {
      await reuploadComplaint(s.d, c.token, [jpg(i)], 1);
      await jobsIdle();
    }
    expect((await viewByToken(s.d, c.token))!).toMatchObject({ status: "NEEDS_REUPLOAD", reuploadAvailable: false });
    await expect(reuploadComplaint(s.d, c.token, [jpg(1)], 1)).rejects.toBeInstanceOf(GomdolError);
  });

  it("зөрчлийг нягтлагч унтарсан ч бичиг гарна: гурав дахь оролдлогод нягтлагдаагүй зөрчлийг хасаад өгнө", async () => {
    const s = await setup({ contractAi: { review: async () => Promise.reject(Object.assign(new Error("x"), { status: 500 })) } });
    const c = await createComplaint(s.d, { input: { ...signed, answers: { ...signed.answers, problem: "ТЕСТ_ЗӨРЧИЛ барьцааг буцаахгүй байна" } }, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    for (let i = 0; i < 2; i++) {
      s.advance(31 * 60_000);
      await runJob(s.d, c.id);
    }
    const v = (await viewByToken(s.d, c.token))!;
    expect(v.status).toBe("DONE");
    const r = v.result as ComplaintResultV2;
    expect(r.contract!.conflicts).toEqual([]);
    expect(r.contract!.dropped.conflicts).toBeGreaterThan(0);
  });

  it("засвар: transcript хадгалагдана, дахин уншихгүй; хаалга солигдохгүй", async () => {
    const { d, transcribe } = await setup();
    const { id, token } = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    await revise(d, token, { ...signed, door: "none", answers: { ...signed.answers, problem: "Барьцаа 800 000 төгрөгийг буцаахгүй" } });
    await jobsIdle();
    const c = (await d.store.getById(id))!;
    expect(c.status).toBe("DONE");
    expect(c.door).toBe("signed");
    expect((c.input as typeof signed).door).toBe("signed");
    expect(transcribe).toHaveBeenCalledTimes(1);
  });

  it("устгах, хугацаа дуусах — файл ба transcript устна; төлбөрийн тайлбар", async () => {
    const { d, advance } = await setup();
    const a = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1 });
    const { url } = await startPayment(d, a.token);
    expect(url).toContain("dev-pay");
    const pi = await d.wire.retrievePaymentIntent((await d.store.getById(a.id))!.wirePaymentId!);
    expect(pi.amount).toBe(25000);
    expect(await deleteComplaint(d, a.token)).toBe(true);
    expect(await d.store.files(a.id)).toEqual([]);
    const b = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1 });
    advance(25 * 3600_000);
    await cleanup(d);
    expect((await d.store.getById(b.id))!.status).toBe("EXPIRED");
    expect(await d.store.files(b.id)).toEqual([]);
  });

  it("админы туршилт: хуулийн ишлэл бүрийн шалтгааныг лог-д бичнэ; жинхэнэ (төлсөн) гомдолд бичихгүй", async () => {
    const { d } = await setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const t = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1, test: true });
      await jobsIdle();
      const testLines = warn.mock.calls.map((c) => String(c[0])).filter((l) => l.startsWith(`[gomdol-test] ${t.id} `));
      expect(testLines.some((l) => l.includes("contract terms"))).toBe(true);
      warn.mockClear();
      const real = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1 });
      await startPayment(d, real.token);
      (d.wire as ReturnType<typeof fakeWire>).pay((await d.store.getById(real.id))!.wirePaymentId!);
      await viewByToken(d, real.token);
      await jobsIdle();
      expect((await viewByToken(d, real.token))!.status).toBe("DONE");
      expect(warn.mock.calls.map((c) => String(c[0])).some((l) => l.startsWith("[gomdol-test]"))).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });

  // 12/19 худалдан авалтын хэрэгт AI 5 хуулийн ишлэл бичсэн ч бүгд нягтлалтад унаж, тайлан хуулийн хэсэггүй гарсан
  const unverifiedLegal = (calls: { n: number }, failCalls: number): GomdolAi => {
    const base = fakeGomdolAi();
    return {
      ...base,
      writeV2: async (i) => {
        calls.n += 1;
        const w = await base.writeV2(i);
        if (calls.n > failCalls || !w.draft.ok) return w;
        return { ...w, draft: { ...w.draft, legal: w.draft.legal.map((l) => ({ ...l, lawRef: { ...l.lawRef, articleId: "IH-9999" } })) } };
      },
    };
  };

  it("AI-ийн бүх хуулийн ишлэл нягтлалтад унавал дахин бичүүлнэ (гэрээг дахин уншихгүй)", async () => {
    const calls = { n: 0 };
    const { d, transcribe, advance } = await setup({ ai: unverifiedLegal(calls, 1) });
    const { id, token } = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    expect((await d.store.getById(id))!.status).toBe("WRITING");
    advance(5 * 60_000);
    await runJob(d, id);
    const v = (await viewByToken(d, token))!;
    expect(v.status).toBe("DONE");
    expect(calls.n).toBe(2);
    expect(transcribe).toHaveBeenCalledTimes(1);
    expect((v.result as ComplaintResultV2).legal.length).toBeGreaterThan(0);
  });

  it("сүүлийн оролдлогод ч унавал FAILED биш — хуулийн хэсэггүйгээр DONE", async () => {
    const calls = { n: 0 };
    const { d, advance } = await setup({ ai: unverifiedLegal(calls, 99) });
    const { id, token } = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1, test: true });
    await jobsIdle();
    for (let i = 0; i < 2; i++) {
      advance(5 * 60_000);
      await runJob(d, id);
    }
    const v = (await viewByToken(d, token))!;
    expect(v.status).toBe("DONE");
    expect(calls.n).toBe(3);
    const r = v.result as ComplaintResultV2;
    expect(r.legal).toEqual([]);
    expect(r.dropped.legal).toBeGreaterThan(0);
  });

  async function payAndFinish(d: GomdolDeps, c: { id: string; token: string }) {
    await startPayment(d, c.token);
    (d.wire as ReturnType<typeof fakeWire>).pay((await d.store.getById(c.id))!.wirePaymentId!);
    await viewByToken(d, c.token);
    await jobsIdle();
    expect((await viewByToken(d, c.token))!.status).toBe("DONE");
  }

  it("хэмжилт: үүссэн, төлсөн, бичиг гарсан; үнэгүй засвар, туршилт тоологдохгүй; хаалга 3 → gomdol", async () => {
    const stats = memoryStats();
    const { d } = await setup({ stats });
    const real = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1 });
    await payAndFinish(d, real);
    await revise(d, real.token, signed);
    await jobsIdle();
    expect((await viewByToken(d, real.token))!.status).toBe("DONE");
    await createComplaint(d, { input: { ...signed, door: "none" } });
    await createComplaint(d, { input: signed, files: [jpg(1)], pageCount: 1, test: true });
    await jobsIdle();
    const counts = Object.fromEntries((await stats.range("2000-01-01", "2100-01-01")).map((r) => [r.key, r.count]));
    expect(counts).toEqual({ "margaan:created": 1, "margaan:paid": 1, "margaan:done": 1, "gomdol:created": 1 });
  });

  it("хэмжилт алдвал ч гомдол үүсэж, төлөгдөж, бичиг гарна", async () => {
    let calls = 0;
    const broken: StatsStore = {
      bump: async () => {
        calls += 1;
        throw new Error("db down");
      },
      range: async () => [],
      bumpMany: async () => undefined,
      since: async () => ({ view: null, entry: null }),
      pruneSearches: async () => undefined,
    };
    const { d } = await setup({ stats: broken });
    const c = await createComplaint(d, { input: signed, files: [jpg(0)], pageCount: 1 });
    await payAndFinish(d, c);
    expect(calls).toBe(3);
  });

  it("нээлттэй эсэх: хаалга 2 MARGAAN_ENABLED-тэй л; хаалга 3 өөрчлөгдөхгүй", async () => {
    const { d } = await setup();
    expect((await gomdolOpen(d, "signed")).open).toBe(true);
    d.margaanEnabled = false;
    expect(await gomdolOpen(d, "signed")).toEqual({ open: false, reason: "disabled" });
    expect((await gomdolOpen(d)).open).toBe(true);
  });
});
