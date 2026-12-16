import { describe, expect, it, vi } from "vitest";
import { memoryStore } from "@/lib/geree/store-memory";
import type { LawArticleData, LawCode } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";
import { fakeGomdolAi, type GomdolAi } from "@/lib/gomdol/ai";
import { gomdolRequiredIds } from "@/lib/gomdol/selection";
import {
  adminRetry,
  cleanup,
  createComplaint,
  deleteComplaint,
  gomdolOpen,
  jobsIdle,
  revise,
  runJob,
  startPayment,
  viewByToken,
  type GomdolDeps,
} from "@/lib/gomdol/service";
import { memoryGomdolStore } from "@/lib/gomdol/store-memory";
import type { ComplaintInput } from "@/lib/gomdol/types";

const HOUR = 3_600_000;

function lawArticle(id: string): LawArticleData {
  const [code, number] = id.split("-") as [LawCode, string];
  return {
    id,
    lawCode: code,
    number,
    title: "Туршилт",
    paragraphs: [{ num: `${number}.1`, text: "Туршилтын хуулийн заалтын текст энд байна гэж үзье.", notes: [] }],
    text: `${number}.1.Туршилтын хуулийн заалтын текст энд байна гэж үзье.`,
    sourceUrl: `https://legalinfo.mn/t/${id}`,
  };
}

async function setup(o: { ai?: GomdolAi; enabled?: boolean; configured?: boolean; skip?: string; article?: LawArticleData } = {}) {
  let now = new Date("2026-12-15T02:00:00Z");
  const clock = () => now;
  const laws = memoryStore(clock);
  const byLaw = new Map<LawCode, LawArticleData[]>();
  for (const id of gomdolRequiredIds()) {
    if (id === o.skip) continue;
    const a = o.article?.id === id ? o.article : lawArticle(id);
    byLaw.set(a.lawCode, [...(byLaw.get(a.lawCode) ?? []), a]);
  }
  for (const [code, list] of byLaw) await laws.replaceLaw(code, { title: code, url: "u", syncedAt: now }, list);
  const wire = fakeWire();
  const notify = vi.fn(async () => undefined);
  const d: GomdolDeps = {
    store: memoryGomdolStore(clock),
    laws,
    ai: o.ai ?? fakeGomdolAi(),
    wire,
    now: clock,
    notify,
    siteUrl: "https://ochirservice.com",
    priceMnt: 10000,
    configured: o.configured ?? true,
    enabled: o.enabled ?? true,
  };
  return { d, wire, notify, advance: (ms: number) => (now = new Date(now.getTime() + ms)) };
}

const input: ComplaintInput = {
  type: "shop",
  recipient: "Гэрэл дэлгүүр",
  facts: "12 сарын 1-нд 450 000 төгрөгөөр утас авсан. 3 хоногийн дараа дэлгэц нь асахаа больсон, солиулахаар очиход татгалзсан.",
  demands: ["replace"],
  demandOther: "",
  evidence: "Төлбөрийн баримт",
};

async function paid(s: Awaited<ReturnType<typeof setup>>, i = input) {
  const c = await createComplaint(s.d, { input: i });
  await startPayment(s.d, c.token);
  const rec = await s.d.store.getById(c.id);
  s.wire.pay(rec!.wirePaymentId!);
  await viewByToken(s.d, c.token);
  await jobsIdle();
  return c;
}

describe("гомдол бичих — үйлчилгээ", () => {
  it("үүсгэх → төлөх → бичих → DONE (ишлэл, хандах байгууллага шалгагдсан)", async () => {
    const s = await setup();
    const c = await createComplaint(s.d, { input });
    expect(c.priceMnt).toBe(10000);
    expect((await viewByToken(s.d, c.token))!.status).toBe("AWAITING_PAYMENT");
    const { url } = await startPayment(s.d, c.token);
    expect(url).toContain("dev-pay");
    const rec = await s.d.store.getById(c.id);
    expect(rec!.wirePaymentId).toBeTruthy();
    s.wire.pay(rec!.wirePaymentId!);
    await viewByToken(s.d, c.token);
    await jobsIdle();
    const v = (await viewByToken(s.d, c.token))!;
    expect(v.status).toBe("DONE");
    expect(v.result!.facts.length).toBeGreaterThan(0);
    expect(v.result!.legal).toHaveLength(1);
    expect(v.result!.escalation).toHaveLength(1);
    expect(v.revisionAvailable).toBe(true);
    expect((v.input as ComplaintInput).recipient).toBe("Гэрэл дэлгүүр");
    expect(s.notify).toHaveBeenCalledWith(expect.stringMatching(/10[\s\u00a0]000₮/));
    expect(s.notify.mock.calls.flat().join(" ")).not.toContain("450");
  });

  it("хүчингүй болсон хэсгийг AI-д өгөхгүй, ишилсэн ч гомдолд оруулахгүй", async () => {
    const article: LawArticleData = {
      ...lawArticle("IH-243"),
      paragraphs: [
        { num: "243.1", text: "Хүчинтэй заалтын текст энд байна гэж үзье.", notes: [] },
        {
          num: "243.2",
          text: "Хүчингүй болсон заалтын текст энд байна гэж үзье.",
          notes: ["/Энэ хэсгийг 2022 оны 11 дүгээр сарын 04-ний өдрийн хуулиар хүчингүй болсонд тооцсон./"],
        },
      ],
    };
    let given: LawArticleData | undefined;
    const ai = fakeGomdolAi({
      async write({ articles }) {
        given = articles.find((x) => x.id === "IH-243");
        const cite = (paragraph: string, quote: string) => ({ claim: "Энэ миний хэрэгт хамаарна.", lawRef: { articleId: "IH-243", paragraph, quote } });
        return {
          draft: {
            ok: true,
            reason: "",
            docTitle: "ШААРДЛАГА",
            addressee: "Гэрэл дэлгүүрийн удирдлагад",
            subject: "Утас солиулах тухай",
            facts: ["Би утас авсан, дэлгэц нь асахаа больсон."],
            legal: [cite("243.2", "Хүчингүй болсон заалтын текст энд"), cite("243.1", "Хүчинтэй заалтын текст энд")],
            demands: ["Утсыг солихыг хүсье."],
            deadlineDays: 10,
            escalation: [],
            missingInfo: [],
          },
          usage: { inputTokens: 0, outputTokens: 0 },
        };
      },
    });
    const s = await setup({ ai, article });
    const c = await paid(s);
    expect(given!.paragraphs.map((p) => p.num)).toEqual(["243.1"]);
    const v = (await viewByToken(s.d, c.token))!;
    expect(v.status).toBe("DONE");
    expect(v.result!.legal.map((l) => l.paragraph)).toEqual(["243.1"]);
  });

  it("AI бичих боломжгүй гэвэл засуулна; нэг л удаа", async () => {
    const s = await setup();
    const c = await paid(s, { ...input, facts: `${input.facts} ТЕСТ_БОЛОХГҮЙ` });
    let v = (await viewByToken(s.d, c.token))!;
    expect(v.status).toBe("NEEDS_REVISION");
    expect(v.message).toMatch(/тодорхой/);
    expect(v.revisionAvailable).toBe(true);
    await revise(s.d, c.token, input);
    await jobsIdle();
    v = (await viewByToken(s.d, c.token))!;
    expect(v.status).toBe("DONE");
    expect(v.revisionAvailable).toBe(false);
    await expect(revise(s.d, c.token, input)).rejects.toMatchObject({ code: "bad_state" });
  });

  it("засвар дахин бичих боломжгүй гэвэл FAILED (төлбөр буцаах)", async () => {
    const s = await setup();
    const bad = { ...input, facts: `${input.facts} ТЕСТ_БОЛОХГҮЙ` };
    const c = await paid(s, bad);
    await revise(s.d, c.token, bad);
    await jobsIdle();
    const v = (await viewByToken(s.d, c.token))!;
    expect(v.status).toBe("FAILED");
    expect(v.message).toMatch(/буцаа/);
  });

  it("төлөөгүй гомдлыг засуулах, төрөл солих боломжгүй", async () => {
    const s = await setup();
    const c = await createComplaint(s.d, { input });
    await expect(revise(s.d, c.token, input)).rejects.toMatchObject({ code: "bad_state" });
    const done = await paid(s);
    await revise(s.d, done.token, { ...input, type: "employment", demands: ["pay"] });
    expect((await s.d.store.getById(done.id))!.type).toBe("shop");
  });

  it("хаалттай: GOMDOL_ENABLED биш, түлхүүргүй, сан дутуу", async () => {
    expect(await gomdolOpen((await setup()).d)).toEqual({ open: true, reason: null });
    expect((await gomdolOpen((await setup({ enabled: false })).d)).reason).toBe("disabled");
    expect((await gomdolOpen((await setup({ configured: false })).d)).reason).toBe("config");
    expect((await gomdolOpen((await setup({ skip: "HT-154" })).d)).reason).toBe("library");
  });

  it("24 цаг төлөөгүй бол EXPIRED, бичсэн мэдээлэл устна; 30 хоногийн дараа гомдол устна", async () => {
    const s = await setup();
    const c = await createComplaint(s.d, { input });
    s.advance(25 * HOUR);
    await cleanup(s.d);
    const rec = (await s.d.store.getById(c.id))!;
    expect(rec.status).toBe("EXPIRED");
    expect(rec.input).toBeNull();

    const done = await paid(s);
    s.advance(31 * 24 * HOUR);
    await cleanup(s.d);
    const gone = (await s.d.store.getById(done.id))!;
    expect(gone.status).toBe("DELETED");
    expect(gone.result).toBeNull();
    expect(gone.input).toBeNull();
  });

  it("AI алдаа 3 удаа → FAILED, мэдэгдэнэ; админ дахин ажиллуулна", async () => {
    let calls = 0;
    const flaky: GomdolAi = {
      ...fakeGomdolAi(),
      write: async (i) => {
        calls += 1;
        if (calls <= 3) throw new Error("boom");
        return fakeGomdolAi().write(i);
      },
    };
    const s = await setup({ ai: flaky });
    const c = await paid(s);
    for (let i = 0; i < 3; i++) {
      s.advance(5 * 60_000);
      await runJob(s.d, c.id);
    }
    let rec = (await s.d.store.getById(c.id))!;
    expect(rec.status).toBe("FAILED");
    expect(s.notify).toHaveBeenCalledWith(expect.stringContaining(c.id));
    expect(await adminRetry(s.d, c.id)).toBe(true);
    await jobsIdle();
    rec = (await s.d.store.getById(c.id))!;
    expect(rec.status).toBe("DONE");
  });

  it("устгавал агуулга тэр дор устна", async () => {
    const s = await setup();
    const c = await paid(s);
    expect(await deleteComplaint(s.d, c.token)).toBe(true);
    const v = (await viewByToken(s.d, c.token))!;
    expect(v.status).toBe("DELETED");
    expect(v.result).toBeNull();
    expect(v.input).toBeNull();
  });
});
