import { describe, expect, it } from "vitest";
import { AiOutputError, fakeAi, type FakeAiScript, type GereeAi } from "@/lib/geree/ai";
import { CHECKLISTS, RELEVANT_ARTICLES, requiredArticleIds } from "@/lib/geree/laws/selection";
import { acceptPayment, adminRetry, cleanup, confirmById, createCheck, deleteCheck, gereeOpen, jobsIdle, markRefunded, payWithPass, reupload, runJob, startPayment, sweep, undoRefund, viewByToken, type GereeDeps } from "@/lib/geree/service";
import { memoryStore } from "@/lib/geree/store-memory";
import type { StoredFile } from "@/lib/geree/store";
import { hashToken, newToken } from "@/lib/geree/token";
import type { ContractType, LawArticleData, LawCode } from "@/lib/geree/types";
import { fakeWire, type WirePort } from "@/lib/geree/wire";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import { memoryStats, type StatsStore } from "@/lib/stats/stats";
import { orderNo } from "@/lib/order-no";
import { onePass } from "../pass/one";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const jpeg = (i: number): StoredFile => ({ index: i, mime: "image/jpeg", bytes: new Uint8Array([0xff, 0xd8, 0xff, i]) });

const P2326 = "Анзын нэг төрөл болох алдангийг гүйцэтгээгүй үүргийн үнийн дүнгийн 0.5 хувиас илүүгүй хэмжээгээр хоног тутам тооцно.";
function libraryArticles(): Map<LawCode, LawArticleData[]> {
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of requiredArticleIds()) {
    const [code, number] = id.split("-") as [LawCode, string];
    const text = id === "IH-232" ? P2326 : `${number}.1 дэх хэсгийн жишээ текст энд бичигдсэн байна.`;
    const num = id === "IH-232" ? "232.6" : `${number}.1`;
    const a: LawArticleData = { id, lawCode: code, number, title: `Зүйл ${number}`, paragraphs: [{ num, text, notes: [] }], text: `${num}.${text}`, sourceUrl: "u" };
    byLaw.set(code, [...(byLaw.get(code) ?? []), a]);
  }
  return byLaw;
}

async function setup(o: { ai?: Partial<FakeAiScript>; wire?: (w: WirePort) => WirePort; stats?: StatsStore } = {}) {
  let now = new Date("2026-12-14T03:00:00Z");
  const clock = () => now;
  const store = memoryStore(clock);
  for (const [code, arts] of libraryArticles()) await store.replaceLaw(code, { title: code, url: "u", syncedAt: now }, arts);
  const fw = fakeWire();
  const wire = o.wire ? o.wire(fw) : fw;
  const notes: string[] = [];
  const calls = { transcribe: 0, analyze: 0, review: 0 };
  const base = fakeAi(o.ai);
  const ai: GereeAi = {
    transcribe: async (f, x) => (calls.transcribe++, base.transcribe(f, x)),
    analyze: async (i) => (calls.analyze++, base.analyze(i)),
    review: async (i) => (calls.review++, base.review(i)),
  };
  const d: GereeDeps = {
    store,
    ai,
    wire,
    now: clock,
    notify: async (t) => void notes.push(t),
    siteUrl: "https://ochirservice.com",
    pricing: DEFAULT_PRICING,
    checklists: CHECKLISTS,
    relevant: RELEVANT_ARTICLES,
    configured: true,
    stats: o.stats,
  };
  return { d, store, fw, notes, calls, advance: (ms: number) => void (now = new Date(now.getTime() + ms)) };
}

/** Төлбөрийн шатыг алгасаад PAID шалгалт үүсгэнэ */
async function paidCheck(s: Awaited<ReturnType<typeof setup>>, id = "chk1", type: ContractType = "rental") {
  const token = newToken();
  await s.store.createCheck({ id, tokenHash: hashToken(token), type, priceMnt: 15000, pageCount: 2, files: [jpeg(0), jpeg(1)], status: "PAID" });
  return token;
}

describe("бүтэн мөчлөг", () => {
  it("үүсгэх → төлөх → Wire төлөгдсөн → тайлан; файл уншсаны дараа устна", async () => {
    const s = await setup();
    const { id, token } = await createCheck(s.d, { type: "rental", files: [jpeg(0), jpeg(1)] });
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "AWAITING_PAYMENT", pageCount: 2, priceMnt: 15000, typeLabel: "Байр түрээс" });
    const { url } = await startPayment(s.d, token);
    const pi = (await s.store.getById(id))!.wirePaymentId!;
    expect(url).toBe(`/geree/dev-pay?pi=${pi}`);
    s.fw.pay(pi);
    s.advance(11_000);
    await viewByToken(s.d, token);
    await jobsIdle();
    const v = (await viewByToken(s.d, token))!;
    expect(v.status).toBe("DONE");
    expect(v.report!.findings.length).toBeGreaterThan(0);
    expect(v.report!.findings[0]!.basis).toBe("law");
    expect(v.report!.findings.some((f) => f.needsReview)).toBe(false);
    expect(v.transcript).toHaveLength(2);
    expect(v.deleteAt).toBe(new Date(s.d.now().getTime() + 30 * DAY).toISOString());
    expect(await s.store.files(id)).toEqual([]);
    expect(s.notes).toEqual([`💳 Гэрээ шалгалт ${orderNo(id)}: 15 000₮ орлоо — Байр түрээс, 2 хуудас`]);
    const rec = (await s.store.getById(id))!;
    expect(rec.tokenHash).toBe(hashToken(token));
    expect(rec.tokenHash).not.toContain(token);
  });

  it("AI зардал: унших + шинжлэх + нягтлахын нийлбэр хадгалагдана, хэрэглэгчид харагдахгүй", async () => {
    const f = fakeAi();
    const usage = (costUsd: number) => ({ inputTokens: 1000, outputTokens: 100, costUsd });
    const s = await setup({
      ai: {
        transcribe: async (x, o) => ({ ...(await f.transcribe(x, o)), usage: usage(0.25) }),
        analyze: async (i) => ({ ...(await f.analyze(i)), usage: usage(0.5) }),
        review: async (i) => ({ ...(await f.review(i)), usage: usage(0.125) }),
      },
    });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect(s.calls).toEqual({ transcribe: 1, analyze: 1, review: 1 });
    expect((await s.store.getById("chk1"))!.usage).toEqual({ inputTokens: 3000, outputTokens: 300, costUsd: 0.875 });
    expect(JSON.stringify(await viewByToken(s.d, token))).not.toMatch(/costUsd|inputTokens/);
  });

  it("confirmById (Wire-аас буцаж ирэхэд) төлбөрийг баталгаажуулна", async () => {
    const s = await setup();
    const { id, token } = await createCheck(s.d, { type: "loan", files: [jpeg(0)] });
    await startPayment(s.d, token);
    s.fw.pay((await s.store.getById(id))!.wirePaymentId!);
    expect((await confirmById(s.d, id))!.status).not.toBe("AWAITING_PAYMENT");
    await jobsIdle();
    expect((await s.store.getById(id))!.status).toBe("DONE");
  });
});

describe("хэмжилт", () => {
  it("үүссэн, төлсөн, тайлан гарсныг тоолно; админы туршилт тоологдохгүй", async () => {
    const stats = memoryStats();
    const s = await setup({ stats });
    const { id, token } = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, token);
    s.fw.pay((await s.store.getById(id))!.wirePaymentId!);
    s.advance(11_000);
    await viewByToken(s.d, token);
    await jobsIdle();
    expect((await viewByToken(s.d, token))!.status).toBe("DONE");
    await createCheck(s.d, { type: "rental", files: [jpeg(1)], test: true });
    await jobsIdle();
    const counts = Object.fromEntries((await stats.range("2000-01-01", "2100-01-01")).map((r) => [r.key, r.count]));
    expect(counts).toEqual({ "geree:created": 1, "geree:paid": 1, "geree:done": 1 });
  });
});

describe("төлбөр", () => {
  it("startPayment reuses PI", async () => {
    const s = await setup();
    const { id, token } = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    const a = await startPayment(s.d, token);
    const pi1 = (await s.store.getById(id))!.wirePaymentId;
    const b = await startPayment(s.d, token);
    expect((await s.store.getById(id))!.wirePaymentId).toBe(pi1);
    expect(a.url).toBe(b.url);
  });

  it("Wire-аас 10 секундэд нэгээс олон удаа асуухгүй", async () => {
    let retrieves = 0;
    const s = await setup({ wire: (w) => ({ ...w, retrievePaymentIntent: (x) => (retrieves++, w.retrievePaymentIntent(x)) }) });
    const { token } = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, token);
    await viewByToken(s.d, token);
    await viewByToken(s.d, token);
    expect(retrieves).toBe(1);
    s.advance(10_001);
    await viewByToken(s.d, token);
    expect(retrieves).toBe(2);
  });

  it("өөр шалгалтын эсвэл өөр дүнтэй PI-г төлбөрт тооцохгүй", async () => {
    const s = await setup({
      wire: (w) => ({ ...w, retrievePaymentIntent: async (x) => ({ ...(await w.retrievePaymentIntent(x)), amount: 100 }) }),
    });
    const { id, token } = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, token);
    s.fw.pay((await s.store.getById(id))!.wirePaymentId!);
    s.advance(11_000);
    expect((await viewByToken(s.d, token))!.status).toBe("AWAITING_PAYMENT");
  });
});

describe("ажил гүйцэтгэгч", () => {
  it("runJob runs once concurrently", async () => {
    const s = await setup();
    await paidCheck(s);
    await Promise.all([runJob(s.d, "chk1"), runJob(s.d, "chk1")]);
    expect(s.calls.transcribe).toBe(1);
    expect((await s.store.getById("chk1"))!.status).toBe("DONE");
  });

  it("монгол биш → NEEDS_REUPLOAD; нэг удаа дахин оруулаад DONE", async () => {
    let n = 0;
    const s = await setup({
      ai: { transcribe: async (f) => ({ ...(await fakeAi().transcribe(f)), language: n++ === 0 ? "other" : "mn" }) },
    });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    const v = (await viewByToken(s.d, token))!;
    expect(v).toMatchObject({ status: "NEEDS_REUPLOAD", reuploadAvailable: true });
    expect(v.message).toMatch(/монгол/i);
    expect(await s.store.files("chk1")).toEqual([]);
    await reupload(s.d, token, [jpeg(0)]);
    await jobsIdle();
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "DONE", pageCount: 1, reuploadAvailable: false });
    await expect(reupload(s.d, token, [jpeg(0)])).rejects.toThrow();
  });

  it("дахин оруулсан ч уншигдахгүй бол хаахгүй: уншигдтал дахин оруулж болно, эзэнд мэдэгдэнэ", async () => {
    let bad = true;
    const s = await setup({ ai: { transcribe: async (f) => ({ ...(await fakeAi().transcribe(f)), isContract: !bad }) } });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    for (let i = 0; i < 4; i++) {
      expect((await viewByToken(s.d, token))!).toMatchObject({ status: "NEEDS_REUPLOAD", reuploadAvailable: true });
      await reupload(s.d, token, [jpeg(0)]);
      await jobsIdle();
    }
    expect(s.notes.filter((n) => n.includes(orderNo("chk1")))).toHaveLength(1);
    bad = false;
    await reupload(s.d, token, [jpeg(0)]);
    await jobsIdle();
    expect((await viewByToken(s.d, token))!.status).toBe("DONE");
  });

  it("хэт олон «[уншигдахгүй]» → NEEDS_REUPLOAD", async () => {
    const bad = Array.from({ length: 30 }, (_, i) => (i % 3 ? "үг" : "[уншигдахгүй]")).join(" ");
    const s = await setup({ ai: { transcribe: async () => ({ pages: [{ page: 1, text: bad, unreadable: 10 }], language: "mn", isContract: true, usage: { inputTokens: 1, outputTokens: 1 } }) } });
    await paidCheck(s);
    await runJob(s.d, "chk1");
    expect((await s.store.getById("chk1"))!.status).toBe("NEEDS_REUPLOAD");
  });

  it("Anthropic унтарсан ч орхихгүй: сэргэтэл нь дахин оролдож тайланг гаргана, гэрээг дахин уншихгүй", async () => {
    let down = true;
    const s = await setup({ ai: { analyze: async (i) => (down ? Promise.reject(Object.assign(new Error("Түрээс алданги"), { name: "APIError", status: 529 })) : fakeAi().analyze(i)) } });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect((await s.store.getById("chk1"))!).toMatchObject({ status: "ANALYZING", attempts: 1, error: "APIError 529" });
    await runJob(s.d, "chk1"); // хүлээх хугацаа дуусаагүй — юу ч хийхгүй
    expect(s.calls.analyze).toBe(1);
    for (let i = 0; i < 60; i++) {
      s.advance(30 * 60_000 + 1);
      await sweep(s.d);
      await jobsIdle();
    }
    expect(s.calls.analyze).toBe(61);
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "ANALYZING", delayed: true });
    // 3 дахь оролдлогод нэг л удаа мэдэгдэнэ, агуулгагүй
    expect(s.notes).toHaveLength(1);
    expect(s.notes[0]).toContain(orderNo("chk1"));
    expect(s.notes.join(" ")).not.toMatch(/Түрээс алданги/);
    down = false;
    s.advance(30 * 60_000 + 1);
    await sweep(s.d);
    await jobsIdle();
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "DONE", delayed: false, message: null });
    expect(s.calls.transcribe).toBe(1);
  });

  it("эвдэрсэн зургийг мөнхөд оролдохгүй: хэрэглэгчээс дахин оруулахыг хүснэ", async () => {
    let bad = true;
    const s = await setup({
      ai: { transcribe: async (f, o) => (bad ? Promise.reject(Object.assign(new Error("Could not process image"), { name: "BadRequestError", status: 400 })) : fakeAi().transcribe(f, o)) },
    });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "NEEDS_REUPLOAD", reuploadAvailable: true });
    bad = false;
    await reupload(s.d, token, [jpeg(0)]);
    await jobsIdle();
    expect((await viewByToken(s.d, token))!.status).toBe("DONE");
  });

  it("түлхүүр, үлдэгдлийн алдаанд эхний удаад нь шууд мэдэгдэнэ", async () => {
    const s = await setup({ ai: { transcribe: async () => Promise.reject(Object.assign(new Error("credit balance is too low"), { name: "APIError", status: 400 })) } });
    await paidCheck(s);
    await runJob(s.d, "chk1");
    expect(s.notes).toHaveLength(1);
    expect(s.notes[0]).toMatch(/Anthropic/);
  });

  it("AI-ийн хариу 5 удаа ашиглах боломжгүй бол зардлыг зогсоож эзэнд өгнө — төлсөн захиалга алга болохгүй", async () => {
    const s = await setup({ ai: { analyze: async () => Promise.reject(new AiOutputError("bad", { inputTokens: 10, outputTokens: 10, costUsd: 0.1 })) } });
    const token = await paidCheck(s);
    for (let i = 0; i < 8; i++) {
      await sweep(s.d);
      await jobsIdle();
      s.advance(31 * 60_000);
    }
    expect(s.calls.analyze).toBe(5);
    const c = (await s.store.getById("chk1"))!;
    expect(c).toMatchObject({ status: "FAILED", aiFailures: 5, deliveredAt: null });
    expect(c.usage!.costUsd).toBeCloseTo(0.5);
    expect(s.notes.at(-1)).toContain(orderNo("chk1"));
    expect((await viewByToken(s.d, token))!.message).toMatch(/^Уучлаарай/);
  });

  it("нягтлалт унавал төлөгдсөн шинжилгээг дахин хийлгэхгүй, хянаагүй хувилбарыг хэрэглэгчид харуулахгүй", async () => {
    let down = true;
    const s = await setup({ ai: { review: async (i) => (down ? Promise.reject(Object.assign(new Error("x"), { status: 500 })) : fakeAi().review(i)) } });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "ANALYZING", report: null });
    down = false;
    s.advance(61_000);
    await runJob(s.d, "chk1");
    expect(s.calls).toEqual({ transcribe: 1, analyze: 1, review: 2 });
    const v = (await viewByToken(s.d, token))!;
    expect(v.status).toBe("DONE");
    expect(v.report!.findings.length).toBeGreaterThan(0);
    expect(JSON.stringify(v.report)).not.toMatch(/needsReview|basis":(null|"sale"|"work")/);
  });

  it("нягтлагчийн хариу хоёр удаа ашиглах боломжгүй бол эргэлзээтэй зүйлийг хасаад тайланг өгнө", async () => {
    const s = await setup({
      ai: {
        review: async () => Promise.reject(new AiOutputError("bad", { inputTokens: 1, outputTokens: 1 })),
        analyze: async (i) => {
          const r = await fakeAi().analyze(i);
          r.report.findings[1]!.explanation = "Энэ заалт хууль зөрчсөн.";
          return r;
        },
      },
    });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    s.advance(61_000);
    await runJob(s.d, "chk1");
    const v = (await viewByToken(s.d, token))!;
    expect(v.status).toBe("DONE");
    expect(v.report!.findings.map((f) => f.id)).toEqual(["F1"]);
    expect(s.calls.analyze).toBe(1);
  });

  it("сервер дундуур нь дахин ассан: 3 минутын дараа үлдсэн ажлыг хэн ч хуудас нээлгүй үргэлжлүүлнэ", async () => {
    const s = await setup();
    const token = await paidCheck(s);
    // Унасан процесс: түрээслээд дуусгалгүй алга болсон
    await s.store.claim("chk1", ["PAID"], "READING", 3 * 60_000, s.d.now());
    await sweep(s.d);
    await jobsIdle();
    expect((await s.store.getById("chk1"))!.status).toBe("READING");
    s.advance(3 * 60_000 + 1);
    await sweep(s.d);
    await jobsIdle();
    expect((await viewByToken(s.d, token))!.status).toBe("DONE");
  });

  it("хууль дурдсан ч үндэслэлгүй (needsReview) зүйл нягтлалтаар засагдаагүй бол хасагдана", async () => {
    const s = await setup({
      ai: {
        review: async (i) => ({
          decisions: i.findings.map((f) => (f.needsReview ? { findingId: f.id, action: "fix" as const, explanation: "Энэ нь хууль бус." } : { findingId: f.id, action: "keep" as const })),
          usage: { inputTokens: 0, outputTokens: 0 },
        }),
        analyze: async (i) => {
          const r = await fakeAi().analyze(i);
          r.report.findings[1]!.explanation = "Энэ заалт хууль зөрчсөн.";
          return r;
        },
      },
    });
    await paidCheck(s);
    await runJob(s.d, "chk1");
    const rep = (await s.store.getById("chk1"))!.report!;
    expect(rep.findings.map((f) => f.id)).toEqual(["F1"]);
    expect(JSON.stringify(rep)).not.toContain("needsReview");
  });
});

describe("цэвэрлэгээ, устгах", () => {
  it("cleanup keeps paid-but-unconfirmed; төлөгдөөгүйг EXPIRED; 30 хоногоос хуучин тайланг устгана", async () => {
    const s = await setup();
    const paid = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, paid.token);
    s.fw.pay((await s.store.getById(paid.id))!.wirePaymentId!);
    const unpaid = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, unpaid.token);
    const noPi = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    s.advance(25 * HOUR);
    const r1 = await cleanup(s.d);
    expect(r1.expired).toBe(2);
    expect((await s.store.getById(paid.id))!.status).not.toBe("EXPIRED");
    expect((await s.store.getById(unpaid.id))!.status).toBe("EXPIRED");
    expect((await s.store.getById(noPi.id))!.status).toBe("EXPIRED");
    expect(await s.store.files(unpaid.id)).toEqual([]);
    await jobsIdle();
    expect((await s.store.getById(paid.id))!.status).toBe("DONE");
    s.advance(31 * DAY);
    const r2 = await cleanup(s.d);
    expect(r2.purged).toBe(1);
    expect((await s.store.getById(paid.id))!).toMatchObject({ status: "DELETED", report: null, transcript: null });
  });

  it("deleteCheck → DELETED, файл, тайлан алга; view зөвхөн төлөв", async () => {
    const s = await setup();
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect(await deleteCheck(s.d, token)).toBe(true);
    const c = (await s.store.getById("chk1"))!;
    expect(c).toMatchObject({ status: "DELETED", report: null, transcript: null });
    expect(await s.store.files("chk1")).toEqual([]);
    const v = (await viewByToken(s.d, token))!;
    expect(v).toMatchObject({ status: "DELETED", report: null, transcript: null });
    expect(await viewByToken(s.d, "x".repeat(43))).toBeNull();
    expect(await viewByToken(s.d, "bad token")).toBeNull();
  });
});

describe("админ", () => {
  const broken = () => {
    const st = { fail: true };
    return { st, ai: { analyze: async (i: Parameters<GereeAi["analyze"]>[0]) => (st.fail ? Promise.reject(new AiOutputError("x", { inputTokens: 1, outputTokens: 1 })) : fakeAi().analyze(i)) } };
  };
  const exhaust = async (s: Awaited<ReturnType<typeof setup>>) => {
    for (let i = 0; i < 5; i++) {
      await runJob(s.d, "chk1");
      s.advance(31 * 60_000);
    }
    expect((await s.store.getById("chk1"))!.status).toBe("FAILED");
  };

  it("adminRetry: FAILED → дахин ажиллаж DONE; бусад төлөвт false", async () => {
    const b = broken();
    const s = await setup({ ai: b.ai });
    await paidCheck(s);
    await exhaust(s);
    b.st.fail = false;
    expect(await adminRetry(s.d, "chk1")).toBe(true);
    await jobsIdle();
    expect((await s.store.getById("chk1"))!).toMatchObject({ status: "DONE", attempts: 1, aiFailures: 0 });
    expect(await adminRetry(s.d, "chk1")).toBe(false);
  });

  it("буцаасан гэж тэмдэглэнэ: зөвхөн бичиг гараагүйд; дараа нь ажиллахгүй, хэрэглэгчид хэлнэ; болиулж болно", async () => {
    const b = broken();
    const s = await setup({ ai: b.ai });
    const token = await paidCheck(s);
    await s.store.update("chk1", { paidAt: s.d.now() });
    await exhaust(s);
    expect(await markRefunded(s.d, "chk1")).toBe(true);
    expect(await markRefunded(s.d, "chk1")).toBe(false);
    b.st.fail = false;
    expect(await adminRetry(s.d, "chk1")).toBe(false);
    await sweep(s.d);
    await jobsIdle();
    const v = (await viewByToken(s.d, token))!;
    expect(v).toMatchObject({ status: "FAILED", refunded: true });
    expect(await undoRefund(s.d, "chk1")).toBe(true);
    expect(await adminRetry(s.d, "chk1")).toBe(true);
    await jobsIdle();
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "DONE", refunded: false });
    // Тайлан гарсны дараа буцаахгүй
    expect(await markRefunded(s.d, "chk1")).toBe(false);
    expect((await s.store.getById("chk1"))!.refundedAt).toBeNull();
  });

  it("ажиллаж байхад нь буцаавал дараа нь тайлан гарч ирэхгүй", async () => {
    let release = () => undefined as void;
    const gate = new Promise<void>((r) => (release = r));
    const s = await setup({ ai: { analyze: async (i) => (await gate, fakeAi().analyze(i)) } });
    await paidCheck(s);
    await s.store.update("chk1", { paidAt: s.d.now() });
    const job = runJob(s.d, "chk1");
    await new Promise((r) => setTimeout(r, 10));
    expect(await markRefunded(s.d, "chk1")).toBe(true);
    release();
    await job;
    expect((await s.store.getById("chk1"))!).toMatchObject({ status: "FAILED", deliveredAt: null });
  });

  it("туршилтын шалгалт (test) төлбөргүйгээр шууд ажиллана, Telegram төлбөрийн мэдэгдэлгүй", async () => {
    const s = await setup();
    const { id } = await createCheck(s.d, { type: "employment", files: [jpeg(0)], test: true });
    await jobsIdle();
    expect((await s.store.getById(id))!).toMatchObject({ status: "DONE", test: true });
    expect(s.notes).toEqual([]);
  });
});

describe("нээлттэй эсэх", () => {
  it("хуулийн сан хоосон бол хаалттай, автомат татахыг өөрөө эхлүүлнэ (fetchHtml байвал)", async () => {
    const s = await setup();
    const fetched: string[] = [];
    const empty: GereeDeps = { ...s.d, store: memoryStore(s.d.now), fetchHtml: async (u) => (fetched.push(u), "") };
    expect(await gereeOpen(empty)).toEqual({ open: false, reason: "library" });
    await new Promise((r) => setTimeout(r, 20));
    expect(fetched.length).toBeGreaterThan(0);
    expect(await gereeOpen(s.d)).toEqual({ open: true, reason: null });
  });
});

describe("үнэ хуудасны тоогоор (1–10 → 15 000₮, 11–20 → 20 000₮)", () => {
  it("10 зураг — 15 000₮, 11 зураг — 20 000₮; Wire-д тэр дүнгээр", async () => {
    const s = await setup();
    const pages = (n: number) => Array.from({ length: n }, (_, i) => jpeg(i));
    expect(await createCheck(s.d, { type: "rental", files: pages(10) })).toMatchObject({ priceMnt: 15000, pageCount: 10 });
    const big = await createCheck(s.d, { type: "rental", files: pages(11) });
    expect(big).toMatchObject({ priceMnt: 20000, pageCount: 11 });
    expect((await viewByToken(s.d, big.token))!.priceMnt).toBe(20000);
    await startPayment(s.d, big.token);
    const pi = await s.fw.retrievePaymentIntent((await s.store.getById(big.id))!.wirePaymentId!);
    expect(pi.amount).toBe(20000);
  });
});

describe("устгасан шалгалтын AI дуудлага", () => {
  it("энэ процесст ажиллаж буй шинжилгээг тасалж, review дуудахгүй", async () => {
    let aborted = false;
    let started!: () => void;
    const startedP = new Promise<void>((r) => (started = r));
    const s = await setup({
      ai: {
        analyze: (i) =>
          new Promise((_, reject) => {
            started();
            i.signal?.addEventListener("abort", () => {
              aborted = true;
              reject(new Error("aborted"));
            });
          }),
      },
    });
    const token = await paidCheck(s);
    const job = runJob(s.d, "chk1");
    await startedP;
    expect(await deleteCheck(s.d, token)).toBe(true);
    await job;
    expect(aborted).toBe(true);
    expect(s.calls.review).toBe(0);
    expect((await s.store.getById("chk1"))!.status).toBe("DELETED");
  });

  it("өөр процесс устгасан бол (lease сунгаж чадахгүй) review дуудахгүй", async () => {
    const s: Awaited<ReturnType<typeof setup>> = await setup({
      ai: {
        analyze: async (i) => {
          await s.store.update("chk1", { status: "DELETED", lockedUntil: null });
          return fakeAi().analyze(i);
        },
      },
    });
    await paidCheck(s);
    await runJob(s.d, "chk1");
    expect(s.calls.analyze).toBe(1);
    expect(s.calls.review).toBe(0);
  });
});

describe("орон сууц захиалга — нэг бүлгийн хууль", () => {
  async function reviewedIds(basis: "work" | "sale") {
    let ids: string[] = [];
    const s = await setup({
      ai: {
        analyze: async (i) => {
          const r = await fakeAi().analyze(i);
          return { ...r, report: { ...r.report, apartmentBasis: basis } };
        },
        review: async (i) => {
          ids = i.articles.map((a) => a.id);
          return fakeAi().review(i);
        },
      },
    });
    await paidCheck(s, "chk1", "apartment");
    await runJob(s.d, "chk1");
    expect(s.calls.review).toBe(1);
    return ids;
  }

  it("work — худалдах гэрээний зүйлсгүй (ИХ 343–353 үлдэнэ)", async () => {
    const ids = await reviewedIds("work");
    expect(ids).toContain("IH-350");
    expect(ids).not.toContain("IH-251");
  });

  it("sale — ажил гүйцэтгэх гэрээний зүйлсгүй (ИХ 243–261 үлдэнэ)", async () => {
    const ids = await reviewedIds("sale");
    expect(ids).toContain("IH-251");
    expect(ids).not.toContain("IH-350");
  });
});

// legalinfo.mn: ИХ 283.3 «… зээлдүүлэгч зөвшөөрсөн тохиолдолд л хугацаанаас өмнө …» 2022 онд хүчингүй болсон
// боловч текст нь тэмдэглэлтэйгээр үлддэг — AI-д хуулийн заалт гэж очвол буруу дүгнэнэ
describe("хүчингүй болсон хэсэг шинжилгээнд орохгүй", () => {
  it("зээлийн гэрээнд ИХ 283.3-ыг AI-д өгөхгүй", async () => {
    let seen: LawArticleData | undefined;
    const s = await setup({ ai: { analyze: async (i) => ((seen = i.articles.find((a) => a.id === "IH-283")), fakeAi().analyze(i)) } });
    const repealed = { num: "283.3", text: "Зээлдүүлэгч зөвшөөрсөн тохиолдолд л хугацаанаас өмнө буцаан өгч болно.", notes: ["/Энэ хэсгийг 2022 оны 11 дүгээр сарын 04-ний өдрийн хуулиар хүчингүй болсонд тооцсон./"] };
    const ih = libraryArticles().get("IH")!.map((a) => (a.id === "IH-283" ? { ...a, paragraphs: [...a.paragraphs, repealed] } : a));
    await s.store.replaceLaw("IH", { title: "IH", url: "u", syncedAt: new Date("2026-12-14T03:00:00Z") }, ih);
    await paidCheck(s, "chk1", "loan");
    await runJob(s.d, "chk1");
    expect(seen!.paragraphs.map((p) => p.num)).toEqual(["283.1"]);
  });
});

describe("төлсөн хүн бүр тайлангаа авна", () => {
  it("төлөөд хуудсандаа буцаж ирээгүй ч минутын дотор өөрөө мэдэж ажиллана", async () => {
    const s = await setup();
    const c = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, c.token);
    await sweep(s.d);
    expect((await s.store.getById(c.id))!.status).toBe("AWAITING_PAYMENT");
    s.fw.pay((await s.store.getById(c.id))!.wirePaymentId!);
    s.advance(61_000);
    await sweep(s.d);
    await jobsIdle();
    expect((await s.store.getById(c.id))!).toMatchObject({ status: "DONE" });
    expect((await s.store.getById(c.id))!.deliveredAt).not.toBeNull();
  });

  it("24 цаг өнгөрч файл устсаны дараа төлсөн ч алга болохгүй: дахин оруулаад тайлангаа авна", async () => {
    const s = await setup();
    const c = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, c.token);
    s.advance(25 * HOUR);
    await cleanup(s.d);
    expect((await s.store.getById(c.id))!.status).toBe("EXPIRED");
    s.fw.pay((await s.store.getById(c.id))!.wirePaymentId!);
    s.advance(HOUR + 1);
    await sweep(s.d);
    await jobsIdle();
    expect((await viewByToken(s.d, c.token))!).toMatchObject({ status: "NEEDS_REUPLOAD", reuploadAvailable: true });
    await reupload(s.d, c.token, [jpeg(1)]);
    await jobsIdle();
    expect((await viewByToken(s.d, c.token))!.status).toBe("DONE");
  });

  it("«Одоо устгах» дарсны дараа банкны аппаас төлөгдсөн ч сэргэнэ", async () => {
    const s = await setup();
    const c = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, c.token);
    const pi = (await s.store.getById(c.id))!.wirePaymentId!;
    await deleteCheck(s.d, c.token);
    s.fw.pay(pi);
    s.advance(61_000);
    await sweep(s.d);
    await jobsIdle();
    expect((await viewByToken(s.d, c.token))!.status).toBe("NEEDS_REUPLOAD");
  });

  it("тайлан авсны дараа устгасан захиалгыг дахин сэргээхгүй", async () => {
    const s = await setup();
    const c = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, c.token);
    s.fw.pay((await s.store.getById(c.id))!.wirePaymentId!);
    await viewByToken(s.d, c.token);
    await jobsIdle();
    await deleteCheck(s.d, c.token);
    s.advance(2 * HOUR);
    await sweep(s.d);
    await jobsIdle();
    expect((await s.store.getById(c.id))!.status).toBe("DELETED");
  });

  it("мөнгө орсон ч захиалгатай таарахгүй бол устгахгүй, эзэнд нэг удаа мэдэгдэнэ", async () => {
    const s = await setup();
    const c = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, c.token);
    s.fw.pay((await s.store.getById(c.id))!.wirePaymentId!);
    await s.store.update(c.id, { priceMnt: 999 });
    for (let i = 0; i < 3; i++) {
      s.advance(9 * HOUR);
      await sweep(s.d);
      await cleanup(s.d);
    }
    expect((await s.store.getById(c.id))!).toMatchObject({ status: "AWAITING_PAYMENT", error: "PaymentMismatch" });
    expect(s.notes.filter((n) => n.includes(orderNo(c.id)))).toHaveLength(1);
    // Эзэн Wire дээр шалгаад зөвшөөрвөл тайлан гарна
    expect(await acceptPayment(s.d, c.id)).toBe(true);
    await jobsIdle();
    expect((await viewByToken(s.d, c.token))!.status).toBe("DONE");
    expect(await acceptPayment(s.d, c.id)).toBe(false);
  });

  it("төлсөн ч бичиг гараагүй захиалга 30 хоногийн дараа алга болохгүй: агуулга устна, дахин оруулж болно", async () => {
    const s = await setup({ ai: { analyze: async () => Promise.reject(new AiOutputError("x", { inputTokens: 1, outputTokens: 1 })) } });
    const token = await paidCheck(s);
    await s.store.update("chk1", { paidAt: s.d.now() });
    for (let i = 0; i < 5; i++) {
      await runJob(s.d, "chk1");
      s.advance(31 * 60_000);
    }
    s.advance(31 * DAY);
    await cleanup(s.d);
    expect((await s.store.getById("chk1"))!).toMatchObject({ status: "NEEDS_REUPLOAD", transcript: null, context: null });
    expect((await viewByToken(s.d, token))!.reuploadAvailable).toBe(true);
  });

  it("зэрэг олон захиалга хүлээсэн ч нэг дор хэдхэнийг л эхлүүлнэ, эцэст нь бүгд гарна", async () => {
    const s = await setup();
    for (let i = 0; i < 12; i++) await paidCheck(s, `chk-${i}`);
    await sweep(s.d);
    await jobsIdle();
    const done = async () => (await s.store.listRecent(100)).filter((c) => c.status === "DONE").length;
    expect(await done()).toBeLessThanOrEqual(4);
    for (let i = 0; i < 5; i++) {
      await sweep(s.d);
      await jobsIdle();
    }
    expect(await done()).toBe(12);
  });
});

describe("багцаас эхлүүлэх", () => {
  it("төлбөргүй шууд эхэлж, хүний бүртгэлд орно; тоо нь дуусвал эхлэхгүй", async () => {
    const s = await setup();
    const p = await onePass(s.d.now);
    s.d.pass = p.pass;
    const { id, token } = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    expect(await payWithPass(s.d, "x".repeat(20), "a")).toBe("not_found");
    expect(await payWithPass(s.d, token, "b")).toBe("none");
    expect(await payWithPass(s.d, token, "a")).toBe("ok");
    expect(await payWithPass(s.d, token, "a")).toBe("ok"); // хоёр дахь даралт дахин тооцохгүй
    await jobsIdle();
    expect(await p.used()).toBe(1);
    expect(await s.store.getById(id)).toMatchObject({ status: "DONE", priceMnt: 0, passId: "p", accountId: "a" });
    expect(await viewByToken(s.d, token)).toMatchObject({ inAccount: true });
    const second = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    expect(await payWithPass(s.d, second.token, "a")).toBe("none");
    expect((await s.store.getById(second.id))!.status).toBe("AWAITING_PAYMENT");
  });
  it("аль хэдийн төлсөн бол багцаас хасахгүй", async () => {
    const s = await setup();
    const p = await onePass(s.d.now);
    s.d.pass = p.pass;
    const { id, token } = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, token);
    s.fw.pay((await s.store.getById(id))!.wirePaymentId!);
    expect(await payWithPass(s.d, token, "a")).toBe("ok");
    expect(await p.used()).toBe(0);
    expect(await s.store.getById(id)).toMatchObject({ passId: null, priceMnt: 15000 });
  });
  it("дараа нь нээлттэй хуудсаараа давхар төлбөл эзэнд нэг удаа хэлнэ", async () => {
    const s = await setup();
    s.d.pass = (await onePass(s.d.now)).pass;
    const { id, token } = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await startPayment(s.d, token);
    const pi = (await s.store.getById(id))!.wirePaymentId!;
    await payWithPass(s.d, token, "a");
    await jobsIdle();
    s.fw.pay(pi);
    for (let i = 0; i < 3; i++) {
      s.advance(2 * 60_000);
      await sweep(s.d);
    }
    expect(s.notes.filter((x) => x.includes("давхар"))).toHaveLength(1);
    expect(s.notes.join()).toContain(orderNo(id));
    expect((await s.store.getById(id))!.priceMnt).toBe(0);
  });
  it("бичиг гараагүй бол багцад буцна; төлбөр буцаасан гэж хэлэхгүй", async () => {
    const s = await setup({ ai: { analyze: async () => Promise.reject(new AiOutputError("bad", { inputTokens: 1, outputTokens: 1 })) } });
    const p = await onePass(s.d.now);
    s.d.pass = p.pass;
    const { id, token } = await createCheck(s.d, { type: "rental", files: [jpeg(0)] });
    await payWithPass(s.d, token, "a");
    for (let i = 0; i < 12; i++) {
      await jobsIdle();
      s.advance(HOUR);
      await sweep(s.d);
    }
    const failed = (await viewByToken(s.d, token))!;
    expect(failed.status).toBe("FAILED");
    expect(failed.message).toContain("багцад тань буцааж нэмнэ");
    expect(failed.message).not.toContain("төлбөр");
    expect(await markRefunded(s.d, id)).toBe(true);
    expect(await markRefunded(s.d, id)).toBe(false);
    expect(await p.used()).toBe(0);
    expect((await viewByToken(s.d, token))!.message).toContain("Багцад тань нэг бичгийг буцааж нэмсэн");
    expect(await undoRefund(s.d, id)).toBe(true);
    expect(await p.used()).toBe(1);
  });
});
