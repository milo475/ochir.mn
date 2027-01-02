import { describe, expect, it } from "vitest";
import { AiOutputError, fakeAi, type GereeAi } from "@/lib/geree/ai";
import { isRuleReport, isWork, type CheckReport } from "@/lib/geree/check/types";
import { requiredArticleIds } from "@/lib/geree/laws/sync";
import { ServiceError, acceptPayment, adminRetry, cleanup, confirmById, createCheck, deleteCheck, fixCheck, gereeOpen, jobsIdle, markRefunded, payWithPass, reupload, runJob, startPayment, sweep, switchRules, undoRefund, viewByToken, type GereeDeps } from "@/lib/geree/service";
import { memoryStore } from "@/lib/geree/store-memory";
import type { StoredFile } from "@/lib/geree/store";
import { hashToken, newToken } from "@/lib/geree/token";
import type { ContractType, LawArticleData, LawCode } from "@/lib/geree/types";
import { fakeWire, type WirePort } from "@/lib/geree/wire";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import { memoryStats, type StatsStore } from "@/lib/stats/stats";
import { orderNo } from "@/lib/order-no";
import { citedLibrary } from "../bichuuleh/library";
import { onePass } from "../pass/one";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const jpeg = (i: number): StoredFile => ({ index: i, mime: "image/jpeg", bytes: new Uint8Array([0xff, 0xd8, 0xff, i]) });

/** Сан бэлэн эсэхийг шалгахад л хэрэгтэй; дүрмийн эшлэлүүд citedLibrary-аас */
function libraryArticles(): Map<LawCode, LawArticleData[]> {
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of requiredArticleIds()) {
    const [code, number] = id.split("-") as [LawCode, string];
    const text = `${number}.1 дэх хэсгийн жишээ текст энд бичигдсэн байна.`;
    byLaw.set(code, [...(byLaw.get(code) ?? []), { id, lawCode: code, number, title: `Зүйл ${number}`, paragraphs: [{ num: `${number}.1`, text, notes: [] }], text, sourceUrl: "u" }]);
  }
  return byLaw;
}
const LIBRARY = citedLibrary();
const rules = (r: unknown): CheckReport => {
  if (!r || isWork(r as never) || !isRuleReport(r as never)) throw new Error("тайлан алга");
  return r as CheckReport;
};

async function setup(o: { ai?: Partial<GereeAi>; wire?: (w: WirePort) => WirePort; stats?: StatsStore } = {}) {
  let now = new Date("2026-12-14T03:00:00Z");
  const clock = () => now;
  const store = memoryStore(clock);
  for (const [code, arts] of libraryArticles()) await store.replaceLaw(code, { title: code, url: "u", syncedAt: now }, arts);
  const fw = fakeWire();
  const wire = o.wire ? o.wire(fw) : fw;
  const notes: string[] = [];
  const calls = { transcribe: 0, kind: 0, read: 0, settle: 0 };
  const base = fakeAi(o.ai);
  const ai: GereeAi = {
    transcribe: async (f, x) => (calls.transcribe++, base.transcribe(f, x)),
    kind: async (i) => (calls.kind++, base.kind(i)),
    read: async (i) => (calls.read++, base.read(i)),
    settle: async (i) => (calls.settle++, base.settle(i)),
  };
  const d: GereeDeps = {
    store,
    ai,
    wire,
    now: clock,
    notify: async (t) => void notes.push(t),
    siteUrl: "https://ochirservice.com",
    pricing: DEFAULT_PRICING,
    library: LIBRARY,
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
    const rep = rules(v.report);
    expect(rep).toMatchObject({ key: "rental", guessed: false, side: "a", askSide: true, kept: [] });
    expect(rep.items.length).toBeGreaterThan(0);
    // Дүрмийн эшилсэн хууль бүрийн албан бичвэр тайландаа хамт
    for (const i of rep.items) for (const ref of i.law) expect(rep.laws[ref], `${i.id} ${ref}`).toBeTruthy();
    expect(rep.items.some((i) => i.law.length > 0)).toBe(true);
    expect(v.transcript).toHaveLength(2);
    expect(v.deleteAt).toBe(new Date(s.d.now().getTime() + 30 * DAY).toISOString());
    expect(await s.store.files(id)).toEqual([]);
    expect(s.notes).toEqual([`💳 Гэрээ шалгалт ${orderNo(id)}: 15 000₮ орлоо — Байр түрээс, 2 хуудас`]);
    const rec = (await s.store.getById(id))!;
    expect(rec.tokenHash).toBe(hashToken(token));
    expect(rec.tokenHash).not.toContain(token);
  });

  it("AI зардал: бичвэр болгох + төрөл таних + хоёр уншилтын нийлбэр хадгалагдана, хэрэглэгчид харагдахгүй", async () => {
    const f = fakeAi();
    const usage = (costUsd: number) => ({ inputTokens: 1000, outputTokens: 100, costUsd });
    const s = await setup({
      ai: {
        transcribe: async (x, o) => ({ ...(await f.transcribe(x, o)), usage: usage(0.25) }),
        kind: async (i) => ({ ...(await f.kind(i)), usage: usage(0.125) }),
        read: async (i) => ({ ...(await f.read(i)), usage: usage(0.25) }),
      },
    });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect(s.calls).toEqual({ transcribe: 1, kind: 1, read: 2, settle: 0 });
    expect((await s.store.getById("chk1"))!.usage).toEqual({ inputTokens: 4000, outputTokens: 400, costUsd: 0.875 });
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
    const s = await setup({ ai: { read: async (i) => (down ? Promise.reject(Object.assign(new Error("Түрээс алданги"), { name: "APIError", status: 529 })) : fakeAi().read(i)) } });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect((await s.store.getById("chk1"))!).toMatchObject({ status: "ANALYZING", attempts: 1, error: "APIError 529" });
    await runJob(s.d, "chk1"); // хүлээх хугацаа дуусаагүй — юу ч хийхгүй
    expect(s.calls.read).toBe(2);
    for (let i = 0; i < 60; i++) {
      s.advance(30 * 60_000 + 1);
      await sweep(s.d);
      await jobsIdle();
    }
    expect(s.calls.read).toBe(2 * 61);
    expect(s.calls.kind).toBe(1);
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
    const s = await setup({ ai: { read: async () => Promise.reject(new AiOutputError("bad", { inputTokens: 10, outputTokens: 10, costUsd: 0.1 })) } });
    const token = await paidCheck(s);
    for (let i = 0; i < 8; i++) {
      await sweep(s.d);
      await jobsIdle();
      s.advance(31 * 60_000);
    }
    expect(s.calls.read).toBe(10);
    const c = (await s.store.getById("chk1"))!;
    expect(c).toMatchObject({ status: "FAILED", aiFailures: 5, deliveredAt: null });
    expect(c.usage!.costUsd).toBeCloseTo(1);
    expect(s.notes.at(-1)).toContain(orderNo("chk1"));
    expect((await viewByToken(s.d, token))!.message).toMatch(/^Уучлаарай/);
  });

  it("хоёр уншилтын нэг нь тасарвал бэлэн болсныг нь дахин уншуулахгүй, дутуу тайланг хэрэглэгчид харуулахгүй", async () => {
    let down = true;
    const s = await setup({ ai: { read: async (i) => (i.second && down ? Promise.reject(Object.assign(new Error("x"), { status: 500 })) : fakeAi().read(i)) } });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "ANALYZING", report: null });
    const half = (await s.store.getById("chk1"))!.report;
    expect(half && isWork(half) && half.one && !half.two).toBe(true);
    down = false;
    s.advance(61_000);
    await runJob(s.d, "chk1");
    expect(s.calls).toMatchObject({ transcribe: 1, kind: 1, read: 3 });
    expect(rules((await viewByToken(s.d, token))!.report).items.length).toBeGreaterThan(0);
  });

  /** Хоёр дахь уншилт алдангийн хувийг өөрөөр уншсан */
  const differs: GereeAi["read"] = async (i) => {
    const r = await fakeAi().read(i);
    if (!i.second) return r;
    return { ...r, reading: { ...r.reading, clauses: r.reading.clauses.map((c) => (c.topic === "penalty" ? { ...c, values: c.values.map((v) => (v.field === "rate" ? { ...v, value: "" } : v)) } : c)) } };
  };
  it("хоёр уншилт зөрвөл гурав дахь удаа асууна", async () => {
    const s = await setup({ ai: { read: differs } });
    await paidCheck(s);
    await runJob(s.d, "chk1");
    expect(s.calls.settle).toBe(1);
    expect((await s.store.getById("chk1"))!.status).toBe("DONE");
  });
  it("гурав дахь уншилт хоёр удаа болохгүй бол тайланг барихгүй: зөрсөн утгыг эргэлзээтэй гэж харуулна", async () => {
    const s = await setup({ ai: { read: differs, settle: async () => Promise.reject(new AiOutputError("bad", { inputTokens: 1, outputTokens: 1 })) } });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    expect((await viewByToken(s.d, token))!).toMatchObject({ status: "ANALYZING", report: null });
    s.advance(61_000);
    await runJob(s.d, "chk1");
    const rep = rules((await viewByToken(s.d, token))!.report);
    expect(rep.reading.clauses.find((c) => c.topic === "penalty")!.values.rate?.sure ?? false).toBe(false);
    expect(s.calls.read).toBe(2);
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
    return { st, ai: { read: async (i: Parameters<GereeAi["read"]>[0]) => (st.fail ? Promise.reject(new AiOutputError("x", { inputTokens: 1, outputTokens: 1 })) : fakeAi().read(i)) } };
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
    const s = await setup({ ai: { read: async (i) => (await gate, fakeAi().read(i)) } });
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
  it("энэ процесст ажиллаж буй шинжилгээг тасалж, цааш дуудахгүй", async () => {
    let aborted = false;
    let started!: () => void;
    const startedP = new Promise<void>((r) => (started = r));
    const s = await setup({
      ai: {
        kind: (i) =>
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
    expect(s.calls.read).toBe(0);
    expect((await s.store.getById("chk1"))!.status).toBe("DELETED");
  });

  it("өөр процесс устгасан бол (lease сунгаж чадахгүй) цааш дуудахгүй", async () => {
    const s: Awaited<ReturnType<typeof setup>> = await setup({
      ai: {
        kind: async (i) => {
          await s.store.update("chk1", { status: "DELETED", lockedUntil: null });
          return fakeAi().kind(i);
        },
      },
    });
    await paidCheck(s);
    await runJob(s.d, "chk1");
    expect(s.calls.kind).toBe(1);
    expect(s.calls.read).toBe(0);
  });
});

describe("төлсний дараах засвар", () => {
  async function done(o: Parameters<typeof setup>[0] = {}) {
    const s = await setup(o);
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    return { s, token, view: async () => (await viewByToken(s.d, token))! };
  }
  const code = (p: Promise<unknown>) => p.then(() => "ok", (e: unknown) => (e instanceof ServiceError ? e.code : String(e)));

  it("талаа солиход дүрэм тэр талаас шууд ажиллана, AI дахин уншихгүй", async () => {
    const { s, token, view } = await done();
    const before = rules((await view()).report);
    const calls = { ...s.calls };
    const after = rules((await fixCheck(s.d, token, { act: "side", side: "b" })).report);
    expect(after).toMatchObject({ side: "b", askSide: false });
    expect(after.items.map((i) => i.id)).not.toEqual(before.items.map((i) => i.id));
    expect(rules((await fixCheck(s.d, token, { act: "org", org: true })).report)).toMatchObject({ side: "b", org: true });
    expect(s.calls).toEqual(calls);
    expect(rules((await view()).report)).toMatchObject({ side: "b", org: true });
  });

  it("буруу уншсан тоог засахад дүгнэлт нь дагаж өөрчлөгдөнө; гэрээнд байхгүй утгыг авахгүй", async () => {
    const { s, token, view } = await done();
    const rep = rules((await view()).report);
    const penalty = rep.reading.clauses.find((c) => c.topic === "penalty")!;
    expect(rep.items.some((i) => i.clauses.includes(penalty.id) && i.level === "limit")).toBe(true);
    expect(await code(fixCheck(s.d, token, { act: "clause", id: penalty.id, values: { rate: "зуун хувь" } }))).toBe("bad_value");
    // Гэрээнд 0.3 гэж бичсэн байсан бол хуулийн хязгаарт багтана
    const low = rules((await fixCheck(s.d, token, { act: "clause", id: penalty.id, values: { rate: "0.3" } })).report);
    expect(low.items.some((i) => i.clauses.includes(penalty.id) && i.level === "limit")).toBe(false);
    const off = rules((await fixCheck(s.d, token, { act: "aside", id: penalty.id, on: true })).report);
    expect(off.items.some((i) => i.clauses.includes(penalty.id))).toBe(false);
  });

  it("бэлэн болоогүй, устсан, танихгүй бол засахгүй", async () => {
    const s = await setup();
    const token = await paidCheck(s);
    expect(await code(fixCheck(s.d, token, { act: "side", side: "b" }))).toBe("bad_state");
    expect(await code(fixCheck(s.d, newToken(), { act: "side", side: "b" }))).toBe("not_found");
    expect(await code(switchRules(s.d, token, "loan"))).toBe("bad_state");
  });

  it("өөр төрлийн дүрмээр үнэгүй дахин шалгана: 3 удаа, хэмжилтэд давхар тоологдохгүй", async () => {
    const stats = memoryStats();
    const { s, token, view } = await done({ stats });
    expect((await view()).switches).toBe(3);
    const going = await switchRules(s.d, token, "other");
    expect(going).toMatchObject({ status: "PAID", report: null });
    await jobsIdle();
    const v = await view();
    expect(v).toMatchObject({ status: "DONE", switches: 2, message: null });
    expect(rules(v.report).key).toBe("other");
    expect(s.calls).toMatchObject({ transcribe: 1, kind: 1, read: 4 });
    expect(await code(switchRules(s.d, token, "other"))).toBe("bad_state");
    for (const k of ["rental", "other"] as const) {
      await switchRules(s.d, token, k);
      await jobsIdle();
    }
    expect((await view()).switches).toBe(0);
    expect(await code(switchRules(s.d, token, "rental"))).toBe("bad_state");
    expect((await stats.range("2000-01-01", "2100-01-01")).filter((r) => r.key === "geree:done").map((r) => r.count)).toEqual([1]);
  });

  it("дахин шалгаж чадахгүй бол өмнөх тайлан нь төрөлтэйгээ буцаж ирнэ", async () => {
    let bad = false;
    const { s, token, view } = await done({ ai: { read: async (i) => (bad ? Promise.reject(new AiOutputError("bad", { inputTokens: 1, outputTokens: 1 })) : fakeAi().read(i)) } });
    const before = (await view()).report;
    bad = true;
    await switchRules(s.d, token, "other");
    for (let i = 0; i < 6; i++) {
      await jobsIdle();
      s.advance(31 * 60_000);
      await sweep(s.d);
    }
    await jobsIdle();
    const v = await view();
    expect(v.status).toBe("DONE");
    expect(v.report).toEqual(before);
    expect(v.message).toContain("Өмнөх тайлан тань хэвээрээ");
    expect((await s.store.getById("chk1"))!.type).toBe("rental");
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
    const s = await setup({ ai: { read: async () => Promise.reject(new AiOutputError("x", { inputTokens: 1, outputTokens: 1 })) } });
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
    const s = await setup({ ai: { read: async () => Promise.reject(new AiOutputError("bad", { inputTokens: 1, outputTokens: 1 })) } });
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
