import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { fakeDraftAi, type DraftAi } from "@/lib/bichuuleh/ai";
import { buildContract, contractText } from "@/lib/bichuuleh/build";
import { FREE_KINDS } from "@/lib/bichuuleh/free/kinds";
import { freeItems, type RawFree } from "@/lib/bichuuleh/free/prompts";
import { applyFreeReview, verifyFree } from "@/lib/bichuuleh/free/verify";
import { createDraft, freeOpen, jobsIdle, reviseDraft, startPayment, viewDraft, type DraftDeps } from "@/lib/bichuuleh/service";
import { memoryDraftStore } from "@/lib/bichuuleh/store-memory";
import type { LawArticleData } from "@/lib/geree/types";
import { fakeWire } from "@/lib/geree/wire";
import { contractPdf } from "@/lib/pdf/document";
import { make, parse } from "./fixtures";

const LAW: LawArticleData = {
  id: "L294-16",
  lawCode: "L294",
  lawTitle: "Иргэдээс гаргасан өргөдөл, гомдлыг шийдвэрлэх тухай хууль",
  number: "16",
  title: "Хугацаа",
  paragraphs: [{ num: "16.1", text: "Өргөдөл, гомдлыг хүлээн авснаас хойш гуч хоногийн дотор шийдвэрлэж хариу өгнө.", notes: [] }],
  text: "16.1.Өргөдөл, гомдлыг хүлээн авснаас хойш гуч хоногийн дотор шийдвэрлэж хариу өгнө.",
  sourceUrl: "https://legalinfo.mn/mn/detail?lawId=294",
};
const STORY = "Дүүргийн байгууллагад 2026 оны 10 дугаар сарын 5-нд өргөдөл өгсөн. Одоо хүртэл хариу ирээгүй байна. Хариу өгөхийг хүсэж байна.";
const input = make({ doc: "Гомдол" }, STORY, "free");
const ref = { articleId: "L294-16", paragraph: "16.1", quote: "хүлээн авснаас хойш гуч хоногийн дотор шийдвэрлэж" };
const p = (text: string, basis = "", lawRefs: RawFree["cautions"][number]["lawRefs"] = []) => ({ text, basis, lawRefs });
const raw = (paragraphs: ReturnType<typeof p>[], o: Partial<RawFree> = {}): RawFree => ({
  ok: true,
  reason: "",
  title: "ГОМДОЛ",
  subject: "Өргөдөлд хариу өгөөгүй тухай",
  addressee: "",
  roles: { a: "Гомдол гаргагч", b: "" },
  signers: [],
  sections: [{ heading: "", paragraphs }],
  attachments: ["Өргөдлийн хуулбар"],
  unused: [],
  questions: [],
  cautions: [],
  explanation: ["Хариу өгөхийг шаардсан бичиг."],
  ...o,
});
const FACT = p("Гомдол гаргагч би 2026 оны 10 дугаар сарын 5-нд өргөдөл өгсөн боловч хариу аваагүй.", "Одоо хүртэл хариу ирээгүй байна.");
const RIGHT = p("Миний өргөдөлд энэ хугацаанд хариу өгөөгүй байна.", "", [ref]);
const texts = (r: { result: ReturnType<typeof verifyFree>["result"] }) => r.result.doc!.sections.flatMap((s) => s.items.map((x) => x.text));

describe("дурын бичгийн маягт", () => {
  it("бичгийн төрөл, дэлгэрэнгүй тайлбар заавал", () => {
    expect(parse({ doc: "Гомдол" }, STORY, "free").success).toBe(true);
    expect(parse({ doc: "Гомдол" }, "Богино.", "free").success).toBe(false);
    expect(parse({}, STORY, "free").success).toBe(false);
    expect(parse({ doc: "Гомдол" }, `${STORY} ${"а".repeat(3000)}`, "free").success).toBe(true);
    expect(parse({ doc: "Гомдол" }, "а".repeat(6001), "free").success).toBe(false);
  });
});

describe("дурын бичгийн шалгалт", () => {
  it("хүний үг, эсвэл хуулийн ишлэлтэй догол мөр л үлдэнэ", () => {
    const r = verifyFree(raw([FACT, RIGHT, p("Байгууллага надад их хэмжээний хохирол учруулсан.", "надад хохирол учирсан"), p("Хуульд зааснаар би нөхөн төлбөр авна.", "Хариу өгөхийг хүсэж байна.")]), input, [LAW]);
    expect(texts(r)).toEqual([FACT.text, RIGHT.text]);
    expect(r.problems).toHaveLength(2);
    expect(r.result.unused.map((u) => u.quote)).toEqual(["Хариу өгөхийг хүсэж байна."]);
  });
  it("хасагдсан догол мөрийн агуулга өөр газар нь үлдсэн бол «ороогүй» гэж хэлэхгүй", () => {
    const bad = (basis: string) => p("Хуульд зааснаар би нөхөн төлбөр авна.", basis);
    expect(verifyFree(raw([FACT, bad(FACT.basis)]), input, [LAW]).result.unused).toEqual([]);
    const told = { quote: "Хариу өгөхийг хүсэж байна.", reason: "Энэ хүсэлтийг тусад нь бичиж өгөөрэй." };
    expect(verifyFree(raw([FACT, bad("Хариу өгөхийг хүсэж")], { unused: [told] }), input, [LAW]).result.unused).toEqual([told]);
  });
  it("хэлээгүй тоо, зүйлийн дугаар, дөрвөлжин хаалт, хэтэрсэн алданги орохгүй", () => {
    const bad = ["Надад 500 000 төгрөг төлнө үү.", "Хуулийн 16 дугаар зүйлийн 16.1-д заасныг биелүүлнэ үү.", "Гомдол гаргагч [нэр] би хариу хүсэж байна."];
    const r = verifyFree(raw(bad.map((t) => p(t, "Хариу өгөхийг хүсэж байна."))), input, [LAW]);
    expect(texts(r)).toEqual([]);
    const c = make({ doc: "Гэрээ" }, `${STORY} Хоцорвол хоног тутам 1 хувийн алданги төлнө.`, "free");
    expect(verifyFree(raw([p("Хугацаа хоцорвол хоног тутам 1 хувийн алданги төлнө.", "Хоцорвол хоног тутам 1 хувийн алданги төлнө.")]), c, [LAW]).problems[0]).toContain("0.5");
  });
  it("ишилсэн заалтад үсгээр бичсэн тоог хэрэглэж болно, өөр заалтын ишлэл хасагдана", () => {
    expect(texts(verifyFree(raw([p("Байгууллага 30 хоногийн дотор хариу өгнө.", "", [ref])]), input, [LAW]))).toHaveLength(1);
    expect(texts(verifyFree(raw([p("Байгууллага хариу өгнө гэж үзэж байна.", "", [{ ...ref, quote: "арван хоногийн дотор заавал хариу өгөх үүрэгтэй" }])]), input, [LAW]))).toHaveLength(0);
  });
  it("хуульд нөхцөлтэй бичсэн тоог бичигт хэрэглэж болно: «сард хоёроос доошгүй удаа»", () => {
    const text = "Цалин хөлсийг сард хоёроос доошгүй удаа тогтсон өдөр олгоно.";
    const law = { ...LAW, id: "HT-104", number: "104", paragraphs: [{ num: "104.1", text, notes: [] }], text };
    const r = verifyFree(raw([p("Ажил олгогч цалинг сард хоёр удаа олгоно.", "", [{ articleId: "HT-104", paragraph: "104.1", quote: "сард хоёроос доошгүй удаа" }])]), input, [law]);
    expect(texts(r)).toHaveLength(1);
  });
  it("удахгүй солигдох хуулийг хэлнэ", () => {
    const r = verifyFree(raw([RIGHT]), input, [{ ...LAW, lawNextAt: "2027-01-01" }]);
    expect(r.result.cautions[0]!.text).toContain("2027-01-01");
  });
  it("нягтлагч зөвшөөрөөгүй бүхэн хасагдаж, хүнд хэлэгдэнэ", () => {
    const v = verifyFree(raw([FACT, RIGHT], { addressee: "Дүүргийн Засаг даргад" }), input, [LAW]).result;
    const all = freeItems(v).map((x) => x.id);
    expect(all).toEqual(["T", "P1", "P2", "A1", "E1"]);
    const r = applyFreeReview(v, { decisions: all.filter((i) => i !== "T" && i !== "P1").map((id) => ({ id, keep: true, reason: "", note: "" })), missing: [] }, input);
    expect(texts(r)).toEqual([RIGHT.text]);
    expect(r.result.doc).toMatchObject({ addressee: "", title: "ГОМДОЛ" });
    expect(r.result.unused[0]!.quote).toBe(FACT.basis);
    expect(r.problems).toHaveLength(2);
  });
});

describe("ороогүй хүслийн тайлбар", () => {
  const quote = "Хариу өгөхийг хүсэж байна.";
  const why = (reason: string) => verifyFree(raw([FACT], { unused: [{ quote, reason }] }), input, [LAW]);
  it("батлагдаагүй тоо, дугаартай өгүүлбэрийг л хасаж, үлдсэнийг нь хэлнэ", () => {
    const r = why("Талууд хүү тохироогүй тул үүнийг шаардах үндэсгүй. Хуулийн 16 дугаар зүйлийн 16.1-д ингэж заасан. Шүүх 777 хувийг ч зөвшөөрөхгүй.");
    expect(r.result.unused).toEqual([{ quote, reason: "Талууд хүү тохироогүй тул үүнийг шаардах үндэсгүй." }]);
    expect(r.problems).toEqual([]);
  });
  it("хэлэх өгүүлбэр үлдээгүй бол AI-аар дахин бичүүлнэ", () => {
    const r = why("Хуулийн 16 дугаар зүйлийн 16.1-д ингэж заасан.");
    expect(r.result.unused[0]!.reason).toContain("найдвартай найруулж чадаагүй");
    expect(r.problems).toHaveLength(1);
    expect(r.problems[0]).toContain("unused");
  });
});

describe("дурын бичгийн харагдац", () => {
  it("нэг заалтыг захидалд нэг л удаа иш татна", () => {
    const again = p("Иймд хариу өгөхийг шаардаж байна.", "Хариу өгөхийг хүсэж байна.", [ref]);
    const t = contractText(buildContract(input, [], undefined, verifyFree(raw([FACT, RIGHT, again]), input, [LAW]).result.doc!));
    expect(t.split("гэж заасан.")).toHaveLength(2);
    expect(t).toContain("\nИймд хариу өгөхийг шаардаж байна.");
  });
  const doc = verifyFree(raw([FACT, RIGHT]), input, [LAW]).result.doc!;
  it("захидалд хуулийн нэр, дугаар, ишлэлийг код бичнэ; нэг гарын үсэгтэй", () => {
    const m = buildContract(input, [], undefined, doc);
    const t = contractText(m);
    expect(t).toContain("Иргэдээс гаргасан өргөдөл, гомдлыг шийдвэрлэх тухай хуулийн 16 дугаар зүйлийн 16.1-д «");
    expect(t).toContain("гуч хоногийн дотор шийдвэрлэж хариу өгнө» гэж заасан. Миний өргөдөлд");
    expect(m.signatures).toHaveLength(1);
    expect(m.head!.to).toMatch(/^_+$/);
    expect(renderToStaticMarkup(createElement(ContractDocument, { m }))).toContain("Өргөдлийн хуулбар");
    expect(contractPdf(m, "2026.12.29").fileName).toBe("Gomdol-2026-12-29.pdf");
  });
  it("гэрээнд дугаартай заалт, хаалтын бүлэг, бүх талын гарын үсэг", () => {
    const c = make({ doc: "Гэрээ" }, STORY, "free");
    const d = verifyFree(raw([FACT], { title: "Батлан даалтын гэрээ", roles: { a: "Батлан даагч", b: "Үүрэг гүйцэтгүүлэгч" }, signers: ["Үүрэг гүйцэтгэгч"] }), c, [LAW]).result.doc!;
    const m = buildContract(c, [], undefined, d);
    expect(m.title).toBe("БАТЛАН ДААЛТЫН ГЭРЭЭ");
    expect(m.sections.map((s) => s.no)).toEqual(["НЭГ", "ХОЁР"]);
    expect(m.sections[1]!.heading).toBe("Бусад зүйл");
    expect(m.signatures.map((s) => s.role)).toEqual(["Батлан даагч", "Үүрэг гүйцэтгүүлэгч", "Үүрэг гүйцэтгэгч"]);
    expect(contractText(m)).toContain("талуудын тоогоор");
    expect(m.head).toBeUndefined();
  });
});

function setup(ai: DraftAi = fakeDraftAi(), laws = 370) {
  const wire = fakeWire();
  const now = () => new Date("2026-12-29T02:00:00Z");
  const d: DraftDeps = {
    store: memoryDraftStore(now),
    laws: { articles: async () => [] },
    library: { laws: async () => Array.from({ length: laws }, (_, i) => ({ code: `L${i + 1}` as const, title: "Х" })), titles: async () => [{ id: "L294-16", lawCode: "L294", title: "Хугацаа" }], articles: async () => [LAW] },
    ai,
    wire,
    now,
    notify: vi.fn(async () => undefined),
    siteUrl: "https://ochirservice.com",
    priceMnt: 15000,
    configured: true,
    enabled: true,
  };
  return { d, wire };
}
async function run(s: ReturnType<typeof setup>, i = input) {
  const c = await createDraft(s.d, { input: i });
  await startPayment(s.d, c.token);
  s.wire.pay((await s.d.store.getById(c.id))!.wirePaymentId!);
  await viewDraft(s.d, c.token);
  await jobsIdle();
  return { token: c.token, v: (await viewDraft(s.d, c.token))! };
}
const usage = { inputTokens: 1, outputTokens: 1 };

describe("дурын бичгийн захиалга", () => {
  it("хуулийн сан дутуу үед хаалттай", async () => {
    expect(await freeOpen(setup(undefined, 299).d)).toBe(false);
    expect(await freeOpen(setup().d)).toBe(true);
  });
  it("төлмөгц бичиг гарна; бүх төрлийн бичиг ажиллана", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    for (const k of FREE_KINDS) {
      const { v } = await run(setup(), make({ doc: k.label }, STORY, "free"));
      expect(v, k.label).toMatchObject({ status: "DONE", redraftAvailable: true });
      expect(v.result!.doc!.form).toBe(k.form);
    }
  });
  it("алдаатай бичвэрийг алдаагаар нь дахин бичүүлж, зассаныг нь авна", async () => {
    const writeFree = vi.fn<DraftAi["writeFree"]>(async ({ fix }) => ({ raw: raw(fix ? [FACT, RIGHT] : [FACT, p("Надад 500 000 төгрөг төлнө үү.", "Хариу өгөхийг хүсэж байна.")]), usage }));
    const { v } = await run(setup(fakeDraftAi({ writeFree })));
    expect(writeFree).toHaveBeenCalledTimes(2);
    expect(writeFree.mock.calls[1]![0].fix!.problems[0]).toContain("500 000");
    expect(v.result!.doc!.sections[0]!.items).toHaveLength(2);
  });
  it("засаж чадаагүй хэсэг бичигт орохгүй, хүнд хэлнэ", async () => {
    const writeFree = vi.fn<DraftAi["writeFree"]>(async () => ({ raw: raw([FACT, p("Надад 500 000 төгрөг төлнө үү.", "Хариу өгөхийг хүсэж байна.")]), usage }));
    const { v } = await run(setup(fakeDraftAi({ writeFree })));
    expect(writeFree).toHaveBeenCalledTimes(3);
    expect(v.status).toBe("DONE");
    expect(v.result!.doc!.sections[0]!.items).toHaveLength(1);
    expect(v.result!.unused[0]!.quote).toBe("Хариу өгөхийг хүсэж байна.");
  });
  it("юу хэрэгтэй нь тодорхойгүй бол төлбөр авахгүйгээр дахин бичүүлнэ", async () => {
    const s = setup();
    const { v, token } = await run(s, make({ doc: "Гомдол" }, `${STORY} ТЕСТ_БОЛОХГҮЙ`, "free"));
    expect(v).toMatchObject({ status: "NEEDS_REVISION" });
    expect(v.message).toContain("дэлгэрэнгүй");
    await reviseDraft(s.d, token, input, true);
    await jobsIdle();
    expect((await viewDraft(s.d, token))!.status).toBe("DONE");
  });
});
