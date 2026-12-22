import { describe, expect, it } from "vitest";
import { fakeAi, type FakeAiScript, type GereeAi } from "@/lib/geree/ai";
import { CHECKLISTS, RELEVANT_ARTICLES, requiredArticleIds } from "@/lib/geree/laws/selection";
import { adminRetry, cleanup, confirmById, createCheck, deleteCheck, gereeOpen, jobsIdle, reupload, runJob, startPayment, viewByToken, type GereeDeps } from "@/lib/geree/service";
import { memoryStore } from "@/lib/geree/store-memory";
import type { StoredFile } from "@/lib/geree/store";
import { hashToken, newToken } from "@/lib/geree/token";
import type { ContractType, LawArticleData, LawCode } from "@/lib/geree/types";
import { fakeWire, type WirePort } from "@/lib/geree/wire";
import { DEFAULT_PRICING } from "@/lib/geree/price";
import { memoryStats, type StatsStore } from "@/lib/stats/stats";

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
    expect(s.notes).toEqual(["💳 Гэрээ шалгалт: 15 000₮ орлоо — Байр түрээс, 2 хуудас"]);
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

  it("дахин оруулсан ч уншигдахгүй бол FAILED + мэдэгдэл", async () => {
    const s = await setup({ ai: { transcribe: async (f) => ({ ...(await fakeAi().transcribe(f)), isContract: false }) } });
    const token = await paidCheck(s);
    await runJob(s.d, "chk1");
    await reupload(s.d, token, [jpeg(0)]);
    await jobsIdle();
    expect((await viewByToken(s.d, token))!.status).toBe("FAILED");
    expect(s.notes).toEqual(["⚠️ Гэрээ шалгалт амжилтгүй: chk1"]);
  });

  it("хэт олон «[уншигдахгүй]» → NEEDS_REUPLOAD", async () => {
    const bad = Array.from({ length: 30 }, (_, i) => (i % 3 ? "үг" : "[уншигдахгүй]")).join(" ");
    const s = await setup({ ai: { transcribe: async () => ({ pages: [{ page: 1, text: bad, unreadable: 10 }], language: "mn", isContract: true, usage: { inputTokens: 1, outputTokens: 1 } }) } });
    await paidCheck(s);
    await runJob(s.d, "chk1");
    expect((await s.store.getById("chk1"))!.status).toBe("NEEDS_REUPLOAD");
  });

  it("AI 3 удаа алдаа → FAILED, мэдэгдэлд гэрээний текст орохгүй", async () => {
    const s = await setup({ ai: { analyze: async () => Promise.reject(new Error("overloaded")) } });
    await paidCheck(s);
    await runJob(s.d, "chk1");
    let c = (await s.store.getById("chk1"))!;
    expect(c).toMatchObject({ status: "ANALYZING", attempts: 1 });
    expect(c.transcript).not.toBeNull();
    await runJob(s.d, "chk1"); // lease/backoff дуусаагүй — юу ч хийхгүй
    expect(s.calls.analyze).toBe(1);
    s.advance(61_000);
    await runJob(s.d, "chk1");
    s.advance(121_000);
    await runJob(s.d, "chk1");
    c = (await s.store.getById("chk1"))!;
    expect(c.status).toBe("FAILED");
    expect(c.error).toContain("Error");
    expect(s.calls.transcribe).toBe(1);
    expect(s.notes).toEqual(["⚠️ Гэрээ шалгалт амжилтгүй: chk1"]);
    expect(s.notes.join(" ")).not.toMatch(/Түрээс|алданги/);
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
  it("adminRetry: FAILED → дахин ажиллаж DONE; бусад төлөвт false", async () => {
    let fail = true;
    const s = await setup({ ai: { analyze: async (i) => (fail ? Promise.reject(new Error("x")) : fakeAi().analyze(i)) } });
    await paidCheck(s);
    for (let i = 0; i < 3; i++) {
      await runJob(s.d, "chk1");
      s.advance(5 * 60_000);
    }
    expect((await s.store.getById("chk1"))!.status).toBe("FAILED");
    fail = false;
    expect(await adminRetry(s.d, "chk1")).toBe(true);
    await jobsIdle();
    expect((await s.store.getById("chk1"))!).toMatchObject({ status: "DONE", attempts: 1 });
    expect(await adminRetry(s.d, "chk1")).toBe(false);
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
    let s!: Awaited<ReturnType<typeof setup>>;
    s = await setup({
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
