import { describe, expect, it, vi } from "vitest";
import { compose, contractText } from "@/lib/bichuuleh/compose";
import { fakeAi, type GereeAi } from "@/lib/geree/ai";
import { isRuleReport, type CheckReport } from "@/lib/geree/check/types";
import type { StoredFile } from "@/lib/geree/store";
import { fakeWire } from "@/lib/geree/wire";
import { GomdolError, cleanup, createComplaint, deleteComplaint, fixContract, gomdolOpen, jobsIdle, reuploadComplaint, revise, runJob, startPayment, viewByToken, type GomdolDeps } from "@/lib/gomdol/service";
import { memoryGomdolStore } from "@/lib/gomdol/store-memory";
import type { ComplaintInputAny, ComplaintResultAny } from "@/lib/gomdol/types";
import { letterOf } from "@/lib/gomdol/v3/flow";
import { pickedTerms, termChoices } from "@/lib/gomdol/v3/terms";
import type { ComplaintInputV3, ComplaintResultV3 } from "@/lib/gomdol/v3/types";
import type { Library } from "@/lib/laws/library";
import { memoryStats, type StatsStore } from "@/lib/stats/stats";
import { changedLaw, citedLibrary } from "../../bichuuleh/library";
import { SAMPLE_V2_RESULT } from "../v2/sample-v2";
import { flow } from "./sample";

/**
 * «Гэрээ хийсэн» маргаан: гэрээг AI уншина (гэрээ шалгагчийн хоёр уншилт), тогтсон дүрмээр шалгана, бичгүүдийг код бэлэн
 * заалтаас угсарна. AI бичиг бичихгүй, хүний байдлыг дүгнэхгүй.
 */
const jpg = (i: number): StoredFile => ({ index: i, mime: "image/jpeg", bytes: new Uint8Array([0xff, 0xd8, 0xff, i]) });
const signed: ComplaintInputV3 = { ...flow(), door: "signed" };
const usageOf = (costUsd: number) => ({ inputTokens: 1000, outputTokens: 100, costUsd });

function setup(o: { ai?: Partial<GereeAi>; stats?: StatsStore; library?: Library } = {}) {
  let now = new Date("2026-12-16T02:00:00Z");
  const calls = { transcribe: 0, kind: 0, read: 0, settle: 0 };
  const base = fakeAi(o.ai);
  const d: GomdolDeps = {
    store: memoryGomdolStore(() => now),
    library: o.library ?? citedLibrary(),
    wire: fakeWire(),
    now: () => now,
    notify: vi.fn(async () => undefined),
    siteUrl: "https://ochirservice.com",
    priceMnt: 15000,
    configured: true,
    aiReady: true,
    enabled: true,
    contractAi: {
      transcribe: async (f, x) => (calls.transcribe++, base.transcribe(f, x)),
      kind: async (i) => (calls.kind++, base.kind(i)),
      read: async (i) => (calls.read++, base.read(i)),
      settle: async (i) => (calls.settle++, base.settle(i)),
    },
    signedPriceMnt: 25000,
    margaanEnabled: true,
    stats: o.stats,
  };
  return { d, calls, advance: (ms: number) => void (now = new Date(now.getTime() + ms)) };
}
type S = ReturnType<typeof setup>;
const view = async (s: S, token: string) => (await viewByToken(s.d, token))!;
async function made(s: S, input = signed, pages = 2) {
  const c = await createComplaint(s.d, { input, files: Array.from({ length: pages }, (_, i) => jpg(i)), pageCount: pages, test: true });
  await jobsIdle();
  return c;
}
const contractOf = (r: ComplaintResultAny | null): CheckReport => {
  const c = (r as ComplaintResultV3 | null)?.contract;
  if (!c || !isRuleReport(c)) throw new Error("гэрээний тайлан алга");
  return c;
};
const unreadable: Partial<GereeAi> = {
  transcribe: async () => ({ pages: [{ page: 1, text: "[уншигдахгүй] [уншигдахгүй]", unreadable: 2 }], language: "mn", isContract: true, usage: { inputTokens: 1, outputTokens: 1 } }),
};
/** Хуучин (AI бичдэг байсан) маягтын хариулт */
const v2Input = { v: 2, type: "rental", door: "signed", party: { name: "Б.Болд", kind: "person", district: "Баянгол" }, answers: { problem: "Барьцааг буцааж өгөхгүй байна" }, evidence: [], demands: [{ id: "refund", amount: 800000 }] } as unknown as ComplaintInputAny;

describe("гэрээ хийсэн маргаан: гэрээг уншаад бичгээ гаргана", () => {
  it("25 000₮; гэрээг нэг уншина, дүрмээр шалгана, файл устна, бичвэр үлдэнэ; бичгүүд хуулийн албан бичвэртэй", async () => {
    const s = setup();
    const c = await made(s);
    expect(c.priceMnt).toBe(25000);
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "DONE", door: "signed", revisionAvailable: true, result: { version: 3 } });
    expect(s.calls).toEqual({ transcribe: 1, kind: 1, read: 2, settle: 0 });
    const rep = contractOf(v.result);
    // Төрлийг нь гэрээнээс нь таньсан; аль тал гэдгийг хүнээс асууна
    expect(rep).toMatchObject({ key: "rental", guessed: true, askSide: true });
    expect(rep.items.length).toBeGreaterThan(0);
    for (const i of rep.items) for (const ref of i.law) expect(rep.laws[ref], `${i.id} ${ref}`).toBeTruthy();
    expect(Object.keys((v.result as ComplaintResultV3).laws).length).toBeGreaterThan(3);
    expect(await s.d.store.files(c.id)).toEqual([]);
    expect(v.transcript).toHaveLength(2);
    expect((await s.d.store.getById(c.id))!.transcript).toHaveLength(2);
  });

  it("гэрээний заалтаа бичигтээ өөрөө сонгож оруулна: гэрээний үгээр, хуультай зөрсөн гэдгийг хүсвэл хамт", async () => {
    const s = setup();
    const v = await view(s, (await made(s)).token);
    const rep = contractOf(v.result);
    const choices = termChoices(rep, v.transcript!);
    expect(choices.length).toBeGreaterThan(2);
    const over = choices.find((x) => x.limit)!;
    expect(over.near).toBe(true);
    // Сонгоогүй бол бичигт юу ч орохгүй
    expect(pickedTerms(rep, v.transcript!, { cite: [], limit: [] })).toEqual([]);
    const terms = pickedTerms(rep, v.transcript!, { cite: [over.id], limit: [over.id] });
    expect(terms).toEqual([{ id: over.id, no: over.no, quote: over.quote, law: over.limit!.law }]);
    const paper = (t: typeof terms) => {
      const p = letterOf({ ...(v.input as ComplaintInputV3), terms: t });
      return contractText(compose(p.def, p.input, { version: 2, clauses: [], laws: { ...(v.result as ComplaintResultV3).laws, ...rep.laws } }));
    };
    const said = over.quote.replace(/[.;,\s]+$/u, "");
    expect(paper(terms)).toContain(`«${said}» гэж заасан.`);
    expect(paper(terms)).toContain("үүнд нийцэхгүй байна.");
    expect(paper([])).not.toContain(said);
  });

  it("AI зардал: унших + төрөл таних + хоёр уншилтын нийлбэр хадгалагдана, хүнд харагдахгүй", async () => {
    const f = fakeAi();
    const s = setup({
      ai: {
        transcribe: async (x, o) => ({ ...(await f.transcribe(x, o)), usage: usageOf(0.25) }),
        kind: async (i) => ({ ...(await f.kind(i)), usage: usageOf(0.125) }),
        read: async (i) => ({ ...(await f.read(i)), usage: usageOf(0.25) }),
      },
    });
    const c = await made(s, signed, 1);
    expect((await s.d.store.getById(c.id))!.usage).toEqual({ inputTokens: 4000, outputTokens: 400, costUsd: 0.875 });
    expect(JSON.stringify(await view(s, c.token))).not.toMatch(/costUsd|inputTokens/);
  });

  it("уншигдаагүй бол дахин оруулуулна (файл устна, төлбөр дахин авахгүй); 10 удаагийн дараа холбогдож шийднэ", async () => {
    const s = setup({ ai: unreadable });
    const c = await made(s, signed, 1);
    let v = await view(s, c.token);
    expect(v).toMatchObject({ status: "NEEDS_REUPLOAD", reuploadAvailable: true, result: null });
    expect(v.message).toMatch(/тод/);
    expect(await s.d.store.files(c.id)).toEqual([]);
    for (let i = 0; i < 10; i += 1) {
      await reuploadComplaint(s.d, c.token, [jpg(i)], 1);
      await jobsIdle();
    }
    v = await view(s, c.token);
    expect(v).toMatchObject({ status: "NEEDS_REUPLOAD", reuploadAvailable: false });
    await expect(reuploadComplaint(s.d, c.token, [jpg(1)], 1)).rejects.toBeInstanceOf(GomdolError);
  });

  it("дахин оруулсан нь уншигдвал бичиг гарна; гэрээ биш зураг бол мөн дахин оруулуулна", async () => {
    const s = setup({ ai: unreadable });
    const c = await made(s, signed, 1);
    s.d.contractAi = fakeAi();
    await reuploadComplaint(s.d, c.token, [jpg(1), jpg(2)], 2);
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", pageCount: 2, result: { version: 3 } });
    await expect(reuploadComplaint(s.d, c.token, [jpg(4)], 1)).rejects.toBeInstanceOf(GomdolError);

    const f = fakeAi();
    const not = setup({ ai: { transcribe: async (x, o) => ({ ...(await f.transcribe(x, o)), isContract: false }) } });
    expect(await view(not, (await made(not)).token)).toMatchObject({ status: "NEEDS_REUPLOAD", result: null });
  });

  it("уншигч түр унасан бол дахин оролдоно: уншсан бичвэрээ дахин уншихгүй", async () => {
    let fail = 2;
    const f = fakeAi();
    const s = setup({ ai: { read: async (i) => (fail-- > 0 ? Promise.reject(Object.assign(new Error("x"), { status: 529 })) : f.read(i)) } });
    const c = await made(s);
    expect(await view(s, c.token)).toMatchObject({ status: "WRITING", result: null });
    for (let i = 0; i < 3 && (await view(s, c.token)).status !== "DONE"; i += 1) {
      s.advance(31 * 60_000);
      await runJob(s.d, c.id);
    }
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", result: { version: 3 } });
    expect(s.calls.transcribe).toBe(1);
  });
});

describe("гэрээ хийсэн маргаан: засвар", () => {
  it("хариултаа хэдэн ч удаа засна: шууд гарна, гэрээг дахин уншихгүй, хаалга үнэ хэвээр", async () => {
    const s = setup();
    const c = await made(s);
    const before = contractOf((await view(s, c.token)).result);
    for (const lent of ["6000000", "7000000"]) await revise(s.d, c.token, { ...flow("lent", { lent }), door: "none" });
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "DONE", door: "signed", priceMnt: 25000, revisionAvailable: true, input: { door: "signed", answers: { lent: "7000000" } } });
    expect(contractOf(v.result)).toEqual(before);
    expect(s.calls).toEqual({ transcribe: 1, kind: 1, read: 2, settle: 0 });
  });

  it("гэрээний уншилтаа засна: аль тал гэдгээ хэлэх, буруу уншсан заалтыг хасах. AI дуудахгүй, дүрэм тэр дороо дахин ажиллана", async () => {
    const s = setup();
    const c = await made(s);
    const rep = contractOf((await view(s, c.token)).result);
    const sided = contractOf((await fixContract(s.d, c.token, { act: "side", side: "b" })).result);
    expect(sided).toMatchObject({ side: "b", askSide: false });
    const found = rep.reading.clauses.find((x) => x.topic === "penalty")!;
    const aside = contractOf((await fixContract(s.d, c.token, { act: "aside", id: found.id, on: true })).result);
    expect(aside.items.some((i) => i.topic === "penalty" && i.level === "limit")).toBe(false);
    expect(rep.items.some((i) => i.topic === "penalty" && i.level === "limit")).toBe(true);
    // Тоо биш утгыг авахгүй
    await expect(fixContract(s.d, c.token, { act: "clause", id: found.id, values: { rate: "зуун хувь" } })).rejects.toMatchObject({ code: "bad_value" });
    await expect(fixContract(s.d, "x".repeat(43), { act: "side", side: "a" })).rejects.toMatchObject({ code: "not_found" });
    expect(s.calls).toEqual({ transcribe: 1, kind: 1, read: 2, settle: 0 });
  });

  it("гэрээгүй маргаанд, бичиг гараагүй үед уншилт засах боломжгүй; хууль нь зөрсөн бол өмнөх нь хэвээр", async () => {
    const s = setup({ ai: unreadable });
    const c = await made(s, signed, 1);
    await expect(fixContract(s.d, c.token, { act: "side", side: "a" })).rejects.toMatchObject({ code: "bad_state" });
    const ok = setup();
    const d = await made(ok);
    ok.d.library = citedLibrary(changedLaw("IH-282", "282.3"));
    await expect(revise(ok.d, d.token, { ...flow("lent", { lent: "9000000" }), door: "signed" })).rejects.toMatchObject({ code: "paused" });
    expect(await view(ok, d.token)).toMatchObject({ status: "DONE", input: { answers: { lent: signed.answers.lent } } });
  });
});

describe("хуучин маягтаар (AI бичдэг байхад) эхэлсэн гэрээтэй захиалга", () => {
  async function old(s: S, done: boolean) {
    const c = await createComplaint(s.d, { input: signed, files: [jpg(0)], pageCount: 1 });
    const at = s.d.now();
    await s.d.store.update(c.id, { input: v2Input, status: done ? "DONE" : "PAID", paidAt: at, ...(done ? { result: structuredClone(SAMPLE_V2_RESULT) as unknown as ComplaintResultAny, doneAt: at, deliveredAt: at, transcript: [{ page: 1, text: "1.1 Барьцаа 800 000 төгрөг.", unreadable: 0 }] } : {}) });
    if (done) await s.d.store.deleteFiles(c.id);
    await view(s, c.token);
    await jobsIdle();
    return c;
  }
  it("төлсөн ч бичиг нь гараагүй: шинэ асуултад хариулмагц гэрээг нь уншиж, бичгээ үнэгүй гаргана", async () => {
    const s = setup();
    const c = await old(s, false);
    const v = await view(s, c.token);
    expect(v).toMatchObject({ status: "NEEDS_REVISION", revisionAvailable: true, reviseInput: v2Input });
    expect(v.message).toContain("Дахин төлбөр авахгүй");
    expect(s.calls.transcribe).toBe(0);
    await revise(s.d, c.token, signed);
    await jobsIdle();
    const after = await view(s, c.token);
    expect(after).toMatchObject({ status: "DONE", door: "signed", input: { v: 3 }, result: { version: 3 } });
    expect(contractOf(after.result).key).toBe("rental");
    expect(s.calls.transcribe).toBe(1);
  });
  it("AI-аар бичигдсэн бэлэн бичиг хэвээр харагдана; шинэчлэхийг хүсвэл хадгалсан бичвэрээс нь уншина, болохгүй бол өмнөх нь үлдэнэ", async () => {
    const f = fakeAi();
    let down = true;
    const s = setup({ ai: { read: async (i) => (down ? Promise.reject(Object.assign(new Error("x"), { status: 500 })) : f.read(i)) } });
    const c = await old(s, true);
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", result: { version: 2 }, revisionAvailable: true });
    await revise(s.d, c.token, signed);
    await jobsIdle();
    for (let i = 0; i < 8 && (await view(s, c.token)).status !== "DONE"; i += 1) {
      s.advance(31 * 60_000);
      await runJob(s.d, c.id);
    }
    const kept = await view(s, c.token);
    expect(kept).toMatchObject({ status: "DONE", result: { version: 2 } });
    expect(kept.message).toContain("Өмнөх бичиг тань хэвээр");
    down = false;
    await revise(s.d, c.token, signed);
    await jobsIdle();
    expect(await view(s, c.token)).toMatchObject({ status: "DONE", input: { v: 3 }, result: { version: 3 }, message: null });
    // Файл нь аль хэдийн устсан: хадгалсан бичвэрээс
    expect(s.calls.transcribe).toBe(0);
  });
});

describe("гэрээ хийсэн маргаан: төлбөр, хадгалалт, хэмжилт", () => {
  it("төлбөр 25 000₮; устгах, хугацаа дуусахад файл, бичвэр устна", async () => {
    const s = setup();
    const a = await createComplaint(s.d, { input: signed, files: [jpg(0)], pageCount: 1 });
    expect((await startPayment(s.d, a.token)).url).toContain("dev-pay");
    expect((await s.d.wire.retrievePaymentIntent((await s.d.store.getById(a.id))!.wirePaymentId!)).amount).toBe(25000);
    expect(await deleteComplaint(s.d, a.token)).toBe(true);
    expect(await s.d.store.files(a.id)).toEqual([]);
    const b = await createComplaint(s.d, { input: signed, files: [jpg(0)], pageCount: 1 });
    s.advance(25 * 3600_000);
    await cleanup(s.d);
    expect(await s.d.store.getById(b.id)).toMatchObject({ status: "EXPIRED", input: null });
    expect(await s.d.store.files(b.id)).toEqual([]);
    const done = await made(s);
    expect(await deleteComplaint(s.d, done.token)).toBe(true);
    expect(await s.d.store.getById(done.id)).toMatchObject({ status: "DELETED", transcript: null, result: null, input: null });
  });

  it("гэрээгүйгээр үүсгэхгүй; хууль нь зөрсөн бол төлбөр авахгүй", async () => {
    const s = setup();
    await expect(createComplaint(s.d, { input: signed })).rejects.toMatchObject({ code: "bad_state" });
    const c = await createComplaint(s.d, { input: signed, files: [jpg(0)], pageCount: 1 });
    s.d.library = citedLibrary(changedLaw("IH-282", "282.3"));
    await expect(startPayment(s.d, c.token)).rejects.toMatchObject({ code: "paused" });
  });

  it("хэмжилт: үүссэн, төлсөн, бичиг гарсан нь «margaan»; үнэгүй засвар, туршилт тоологдохгүй", async () => {
    const stats = memoryStats();
    const s = setup({ stats });
    const real = await createComplaint(s.d, { input: signed, files: [jpg(0)], pageCount: 1 });
    await startPayment(s.d, real.token);
    (s.d.wire as ReturnType<typeof fakeWire>).pay((await s.d.store.getById(real.id))!.wirePaymentId!);
    await view(s, real.token);
    await jobsIdle();
    expect((await view(s, real.token)).status).toBe("DONE");
    await revise(s.d, real.token, signed);
    await createComplaint(s.d, { input: flow() });
    await made(s);
    const counts = Object.fromEntries((await stats.range("2000-01-01", "2100-01-01")).map((r) => [r.key, r.count]));
    expect(counts).toEqual({ "margaan:created": 1, "margaan:paid": 1, "margaan:done": 1, "gomdol:created": 1 });
  });

  it("нээлттэй эсэх: MARGAAN_ENABLED, гэрээ уншигч хоёул хэрэгтэй; гэрээгүй хаалганд нөлөөлөхгүй", async () => {
    const { d } = setup();
    expect((await gomdolOpen(d, "signed")).open).toBe(true);
    d.margaanEnabled = false;
    expect(await gomdolOpen(d, "signed")).toEqual({ open: false, reason: "disabled" });
    d.margaanEnabled = true;
    d.aiReady = false;
    expect(await gomdolOpen(d, "signed")).toEqual({ open: false, reason: "config" });
    expect((await gomdolOpen(d)).open).toBe(true);
  });
});
