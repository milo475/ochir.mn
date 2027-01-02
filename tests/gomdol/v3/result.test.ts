import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Result } from "@/components/gomdol/v3/Result";
import { mnt } from "@/lib/bichuuleh/text";
import { PAPER_TITLE, briefOf } from "@/lib/gomdol/v3/brief";
import { FLOW_KEYS, allPapers, claimOf, flowRefs, officeOf, outlook } from "@/lib/gomdol/v3/flow";
import { guideOf, guideRefs } from "@/lib/gomdol/v3/guide";
import { complaintInputV3Z, oldStory, typeOf } from "@/lib/gomdol/v3/input";
import { makeFlow } from "@/lib/gomdol/v3/make";
import { searchOf } from "@/lib/gomdol/v3/search";
import type { FlowInput, PaperKey } from "@/lib/gomdol/v3/flow";
import type { ComplaintInputV3 } from "@/lib/gomdol/v3/types";
import { GUIDE_LAWS } from "@/lib/guide/steps";
import { refsOf } from "@/lib/laws/cited";
import { changedLaw, citedLibrary } from "../../bichuuleh/library";
import { samples } from "../../bichuuleh/walk";
import { flow } from "./sample";
import { flowDef } from "./walk";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
const NOW = new Date("2026-12-28T02:00:00Z");
/** Маргаан бүрээс цөөн хэдэн жишээ */
const some = FLOW_KEYS.flatMap((kind) => samples(flowDef(kind), 12, 23).map((x): FlowInput => ({ kind, answers: x.answers, situation: x.situation })));

describe("маягтын хариулт", () => {
  it("зөв хариулт хэвээр дамжина; дутуу, буруу, утастай нэрийг ойлгомжтой тайлбартай буцаана", () => {
    expect(complaintInputV3Z.parse(flow())).toEqual(flow());
    const fail = (over: object) => complaintInputV3Z.safeParse({ ...flow(), ...over }).error?.issues[0];
    expect(fail({ kind: "xxx" })).toMatchObject({ path: ["kind"], message: "Асуудлаа сонгоно уу." });
    expect(fail({ name: "Болд 99112233" })?.path).toEqual(["name"]);
    expect(fail({ answers: {} })?.path).toEqual([flowDef("lent").questions[0]!.id]);
    expect(fail({ situation: "Богино" })?.path).toEqual(["situation"]);
    // Нуугдсан, байхгүй асуултын хариу бичигт орохгүй
    expect(complaintInputV3Z.parse({ ...flow(), answers: { ...flow().answers, hacked: "1" } }).answers).not.toHaveProperty("hacked");
  });
  it("захиалгын төрөл нь маргаан, хариултаас нь", () => {
    expect(typeOf("lent", {})).toBe("loan");
    expect(typeOf("job", {})).toBe("employment");
    expect(typeOf("ref", { refFor: "Байр, машины барьцаа мөнгө" })).toBe("rental");
    expect(typeOf("hurt", {})).toBe("other");
  });
  it("хуучин маягтад бичсэн түүх нь шинэ маягтад шилжинэ", () => {
    expect(oldStory(null)).toBe("");
    expect(oldStory(flow())).toBe("");
    expect(oldStory({ type: "shop", recipient: "x", facts: "Миний бичсэн түүх", demands: [], demandOther: "", evidence: "" })).toBe("Миний бичсэн түүх");
  });
});

describe("хэргийн товч: төлөхөөс өмнө, дараа нь ижил", () => {
  it("маргаан бүрт юу шаардах, ямар бичгүүд, хураамж", () => {
    for (const x of some) {
      const b = briefOf(x);
      expect(b.papers.map((p) => p.key), x.kind).toEqual(officeOf(x) ? ["letter", "office", "claim"] : ["letter", "claim"]);
      const o = outlook(x);
      if (!o) continue;
      expect(b.asks.length, x.kind).toBeGreaterThan(0);
      expect(b.fee.length, x.kind).toBeGreaterThan(0);
      for (const t of [...b.asks, ...b.fee, ...b.papers.map((p) => p.text), b.court?.name ?? "", b.court?.why ?? ""]) expect(t).not.toMatch(/undefined|null|NaN| {2}|\{|\}/);
      // «Нийт» нь дээрх мөрүүдийн нийлбэр; эд зүйлийн үнэ нэхэмжлэлийн үнэд л орно
      const sums = b.asks.flatMap((a) => /: ([\d\s]+) төгрөг$/.exec(a)?.[1]!.replace(/\s/g, "") ?? []).map(Number);
      expect(b.total, x.kind).toBe(sums.length > 1 ? mnt(sums.reduce((n, s) => n + s, 0)) : null);
      if (o.value !== null && o.fee !== null && !o.free) expect(b.fee[0]).toContain(mnt(o.value));
    }
  });
  it("ажлын маргаан: шүүхээс өмнө комисст ханддагийг хэлнэ", () => {
    const x = samples(flowDef("job"), 60, 5).map((s): FlowInput => ({ kind: "job", answers: s.answers, situation: s.situation })).find((s) => "why" in claimOf(s, { given: true, givenOn: "", stage: "" }))!;
    expect(briefOf(x).papers.find((p) => p.key === "office")!.text).toContain("Хуулиар шүүхээс өмнө эхлээд энд ханддаг.");
  });
});

describe("«Дараа нь юу хийх вэ»", () => {
  const steps = some.flatMap((x) => briefOf(x).papers.map((p) => ({ x, key: p.key, list: guideOf(x, p.key) })));
  it("бичиг бүрийн ард алхам бий; дурдсан хэсгийн нэр нь тэр хуудсан дээр байгаа", () => {
    const titles = Object.values(PAPER_TITLE);
    for (const { x, key, list } of steps) {
      expect(list.length).toBeGreaterThan(1);
      for (const s of list) for (const [, name] of s.text.join(" ").matchAll(/«([^»]+)» хэсг/g)) {
        expect(titles).toContain(name);
        expect(briefOf(x).papers.map((p) => PAPER_TITLE[p.key]), `${x.kind} ${key}`).toContain(name);
      }
    }
  });
  it("алхмын эшлэл бүр хуультай тулгагдсан, өөрчлөлт нь хянагддаг", () => {
    expect([...refsOf("guide:gomdol")!].sort()).toEqual([...GUIDE_LAWS.gomdol!].sort());
    for (const x of some) for (const r of guideRefs(x)) expect(GUIDE_LAWS.gomdol).toContain(r);
  });
});

describe("бичиг гаргах", () => {
  it("бичгийн бүх эшлэл өнөөдрийн албан бичвэртэй; хууль нь өөрчлөгдвөл гаргахгүй", async () => {
    const made = await makeFlow(citedLibrary(), flow(), NOW);
    for (const r of flowRefs(flow())) expect(made!.laws[r], r).toBeDefined();
    expect(await makeFlow(citedLibrary(changedLaw("IH-282", "282.3")), flow(), NOW)).toBeNull();
  });
  it("зөвхөн зааврын хууль өөрчлөгдвөл бичиг гарна, тэр алхам нь харагдахгүй", async () => {
    const made = await makeFlow(citedLibrary(changedLaw("IHSH-119", "119.4")), flow(), NOW);
    expect(made).not.toBeNull();
    expect(made!.laws).not.toHaveProperty(["IHSH-119.4"]);
    expect(made!.laws).toHaveProperty(["IHSH-72.1"]);
  });
});

describe("төстэй шийдвэр хайх", () => {
  it("үндэслэл хэсгийн материаллаг хуулиар, шийдвэрийн сангийн хэлбэрээр", () => {
    const s = searchOf(flow());
    expect(s.laws).toContain("IH-281.1");
    expect(s.laws.some((r) => r.startsWith("IHSH"))).toBe(false);
    expect(s.text).toContain(flow().name);
    // «Өөр асуудал»-д хуулийг нь хүн өөрөө бичнэ
    for (const x of some) if (x.kind !== "else") expect(searchOf({ v: 3, door: "none", name: "", ...x }).laws.length, x.kind).toBeGreaterThan(0);
  });
});

describe("үр дүнгийн хуудас", () => {
  it("тайлан нээлттэй: бичгүүд, дараалал, хариулт, анхаарах зүйл; «AI бичсэн» гэхгүй", async () => {
    const input: ComplaintInputV3 = { ...flow("job"), ...some.find((x) => x.kind === "job" && officeOf(x)) };
    const { laws } = (await makeFlow(citedLibrary(), input, NOW))!;
    const html = renderToStaticMarkup(createElement(Result, { id: "a", token: "t", input, laws, date: "2026-12-28T02:00:00Z", onEdit: () => undefined }));
    for (const t of ["Тайлан", ...Object.values(PAPER_TITLE), "Таны хэргийн товч", "Анхаарах зүйл", "Таны хариулт", "Хариултаа засах", "Тохирох эсэхийг нь та өөрөө шийднэ"]) expect(html, t).toContain(t);
    expect(html).not.toMatch(/undefined|\[object|NaN/);
    expect(html).not.toMatch(/AI/);
    expect(allPapers(input).map((p): PaperKey => p.key)).toContain("letter");
  });
});
