import { describe, expect, it } from "vitest";
import { compose, contractText } from "@/lib/bichuuleh/compose";
import { KINDS } from "@/lib/bichuuleh/papers/kinds";
import { NOT_GONE } from "@/lib/bichuuleh/papers/kinds/labour";
import { WAITING } from "@/lib/bichuuleh/papers/kinds/labour-topic";
import { visibleIn } from "@/lib/bichuuleh/questions";
import { mnt } from "@/lib/bichuuleh/text";
import { EMPTY_DETAILS, stopsOf } from "@/lib/bichuuleh/types";
import { FLOW_KEYS, NO_PROGRESS, allPapers, claimOf, flowOf, flowSummary, letterOf, officeOf, outlook, stagesOf, waitUntil } from "@/lib/gomdol/v3/flow";
import { lint, uncited } from "../../bichuuleh/lint";
import { cover, samples } from "../../bichuuleh/walk";
import { flowDef } from "./walk";

/** Нэг удаа хариулахад гарах бүх бичиг: хариулт бүрийн хослолоор. Нэг төрлийг: `-t "lent:"` */
describe.each(FLOW_KEYS.map((k) => [k] as const))("%s:", (key) => {
  const flow = flowOf(key)!;
  const def = flowDef(key);
  const list = [...samples(def, 120), ...cover(def, 3)].map((x) => ({ kind: key, answers: x.answers, situation: x.situation }));

  it("бичиг бүр зөв угсарна, эшлэл бүр тулгагдсан", () => {
    const bad = new Map<string, number>();
    for (const x of list)
      for (const p of allPapers(x))
        for (const e of [...lint(p.def, p.input), ...uncited(p.def, p.input, ["draft:claim", "draft:demand", `kind:${key}`]).map((r) => `cited.json-д алга: ${r}`)]) bad.set(`${p.key}: ${e}`, (bad.get(`${p.key}: ${e}`) ?? 0) + 1);
    expect([...bad].slice(0, 25).map(([x, n]) => `${n}× ${x}`)).toEqual([]);
  });

  it("асуулт бүр нэг удаа, дараалал зөв, сонголт бүр туршигдсан", () => {
    expect(new Set(flow.questions.map((q) => q.id)).size).toBe(flow.questions.length);
    const seen = new Set(list.flatMap((x) => Object.entries(x.answers).flatMap(([id, v]) => v.split(" | ").map((o) => `${id}=${o}`))));
    for (const [n, q] of flow.questions.entries()) {
      for (const s of q.showIf ?? []) expect(flow.questions.slice(0, n).map((x) => x.id), `${q.id} ← ${s.id}`).toContain(s.id);
      for (const o of q.options ?? []) if (!stopsOf(q).some((s) => s.is === o)) expect(seen.has(`${q.id}=${o}`), `${q.id}: «${o}»`).toBe(true);
    }
    for (const x of list) for (const q of visibleIn(flow.questions, x.answers)) expect(q.label, q.id).toMatch(/[?:.»]$/);
  });

  it("шаардах бичиг үргэлж гарна; нэхэмжлэл гарахгүй бол шалтгаан нь ойлгомжтой", () => {
    let [direct, after] = [0, 0];
    for (const x of list) {
      expect(letterOf(x).input.answers.about).toBe(flow.kind.option);
      const now = claimOf(x);
      if ("why" in now) expect(now.why.length).toBeGreaterThan(40);
      else direct += 1;
      const stage = stagesOf(x)[0]?.value ?? "";
      const later = claimOf(x, { given: true, givenOn: "2026-12-01", stage });
      if ("why" in later) expect(later.why.length).toBeGreaterThan(40);
      else {
        after += 1;
        const t = contractText(compose(later.def, later.input, null, { ...EMPTY_DETAILS, extra: { givenOn: "2026-12-01" } }));
        expect(t).toContain("шаардах бичгийг Хариуцагч");
        expect(t).toContain("2026 оны 12 дугаар сарын 1-ний өдөр хүргүүлсэн");
      }
      // Хариултаас гараагүй баримтыг өөрөө нэмэхгүй
      if (!("why" in now)) expect(contractText(compose(now.def, now.input))).not.toContain("шаардах бичгийг Хариуцагч");
    }
    // Шаардах бичгээ өгсний дараа нэхэмжлэл эрт гэсэн саад арилна
    expect(after).toBeGreaterThanOrEqual(direct);
    expect(after / list.length).toBeGreaterThan(0.5);
  });

  it("байгууллагад өгөх гомдол зөв үед гарна; тэндээс хариу аваагүй байхад нэхэмжлэл гаргуулахгүй", () => {
    const s = flow.kind.stage;
    if (flow.kind.office) expect(list.some((x) => officeOf(x)), "нэг ч хариултад гомдол гарахгүй байна").toBe(true);
    for (const x of list) {
      const p = officeOf(x);
      if (p) {
        const m = compose(p.def, p.input);
        expect(m.head!.to).toMatch(/[дт]$/);
        expect(m.sections.some((i) => i.clauses.some((k) => k.key.startsWith("ask_")))).toBe(true);
      }
      const at = s && x.answers[s.id];
      if (!s || at === undefined) continue;
      const must = at === s.none ? s.must((id) => x.answers[id] ?? "") : null;
      if (at !== s.none) expect(p).toBeNull();
      if (!must) continue;
      expect(p, "эхлээд байгууллагад хандах ёстой бол гомдол нь гарна").not.toBeNull();
      expect(must.length).toBeGreaterThan(40);
      for (const given of [null, true]) expect(claimOf(x, { ...NO_PROGRESS, given })).toEqual({ why: must });
      for (const t of stagesOf(x)) expect(claimOf(x, { given: true, givenOn: "2026-12-01", stage: t.value })).toHaveProperty("input");
    }
  });

  it("хариултын хураангуй бүх харагдах асуулттай", () => {
    for (const x of list.slice(0, 20)) expect(flowSummary(x).every((r) => r.label && r.value)).toBe(true);
  });

  it("шүүхийн товч нэхэмжлэлтэйгээ таарна", () => {
    for (const x of list) {
      const [o, p] = [outlook(x), claimOf(x, { given: true, givenOn: "2026-12-01", stage: stagesOf(x).find((s) => s.value !== flow.kind.stage?.none)?.value ?? "" })];
      if ("why" in p) continue;
      const m = compose(p.def, p.input);
      expect(m.head!.to).toBe(o?.court ? `${o.court.name}эд` : m.head!.to);
      expect(o!.asks.length).toBeGreaterThan(0);
      const text = contractText(m);
      for (const a of o!.asks) if (a.sum !== null) expect(text).toContain(mnt(a.sum).replace(" төгрөг", ""));
    }
  });
});

describe("ажлын маргаан", () => {
  const def = flowDef("job");
  const pick = (n: number, seed: number, start = {}) => samples(def, n, seed, start).map((x) => ({ kind: "job", answers: x.answers, situation: x.situation }));
  const list = pick(150, 3);

  it("хороонд хандаагүй бол гомдол гарна, хандсан бол гарахгүй", () => {
    for (const x of list) {
      const p = officeOf(x);
      expect(!!p).toBe(x.answers.jobStage === NOT_GONE);
      expect(stagesOf(x).length > 0).toBe(!!p);
      if (!p) continue;
      const m = compose(p.def, p.input);
      expect(m.head!.to).toMatch(["Тийм, комисстой", "Мэдэхгүй"].includes(x.answers.jobBody!) ? /маргаан таслах комисст$/ : /гурван талт хороонд$/);
    }
  });
  it("цалингийн маргаанд хорооны шийдвэргүйгээр нэхэмжлэл гаргуулахгүй", () => {
    for (const x of pick(20, 3, { jobWants: "Аваагүй цалин", jobStage: NOT_GONE })) {
      expect(claimOf(x)).toHaveProperty("why");
      expect(claimOf(x, { ...NO_PROGRESS, given: true })).toHaveProperty("why");
      expect(stagesOf(x).map((s) => s.value)).not.toContain(NOT_GONE);
      for (const s of stagesOf(x)) expect(claimOf(x, { ...NO_PROGRESS, stage: s.value })).toHaveProperty("input");
    }
  });
  /** Шаардлага бүр дангаараа: хуулиар шүүхэд шууд гаргаж болох эсэх (HT-158.1.5, 158.2). Болохгүй бол эхлээд комисс, хороонд гомдол гарна */
  const LOSS = "Хохирол, дутагдал гэж";
  const STRAIGHT: [want: string, straight: boolean | ((a: Record<string, string>) => boolean)][] = [
    ["Аваагүй цалин", false],
    ["Илүү цаг, шөнө, амралтын өдрийн нэмэгдэл", false],
    ["Ээлжийн амралтын мөнгө", false],
    ["Халагдсаны тэтгэмж", false],
    ["Ажилдаа эргэж орох", true],
    ["Ажил дээр гэмтсэний нөхөн төлбөр", true],
    ["Цалингаас суутгасан мөнгө", (a) => a.jobCutWhy === LOSS],
    ["Сахилгын шийтгэлээ хүчингүй болгуулах", false],
    ["Гэрээ хийлгэх, ажилласнаа тогтоолгох", false],
    ["Нийгмийн даатгалын шимтгэл төлүүлэх", false],
    ["Амралт, чөлөө, богино цаг авах", false],
    ["Дарамт, ялгаварлалыг зогсоолгох", true],
  ];
  it("шаардлагын жагсаалт бүрэн туршигдана", () => {
    expect(STRAIGHT.map(([want]) => want)).toEqual(flowOf("job")!.questions.find((q) => q.id === "jobWants")!.options);
  });
  it.each([...STRAIGHT, ["Аваагүй цалин | Ажилдаа эргэж орох", false], ["Ажилдаа эргэж орох | Дарамт, ялгаварлалыг зогсоолгох", true]] as typeof STRAIGHT)("«%s»: шүүхэд шууд, эсвэл хорооны дараа зөв гарна", (want, straight) => {
    for (const x of pick(20, 5, { jobWants: want, jobStage: NOT_GONE })) {
      const direct = typeof straight === "function" ? straight(x.answers) : straight;
      expect("input" in claimOf(x)).toBe(direct);
      expect(stagesOf(x).some((s) => s.value === NOT_GONE)).toBe(direct);
      expect(officeOf(x)).not.toBeNull();
      for (const s of stagesOf(x)) expect(claimOf(x, { ...NO_PROGRESS, stage: s.value }), s.label).toHaveProperty("input");
    }
  });
  /** Нэхэмжлэлийн шаардлагууд: түлхүүр → бичвэр. Хосолсон сонголтод давхцах, утгагүй болох шаардлага үлдэх ёсгүй */
  const RETURN = "Ажилдаа эргэж орох";
  const demands = (start: Record<string, string>): { answers: Record<string, string>; keys: string[]; text: string }[] =>
    pick(15, 7, { ...start, jobStage: NOT_GONE }).map((x) => {
      const p = claimOf(x, { ...NO_PROGRESS, stage: stagesOf(x)[0]!.value });
      if ("why" in p) throw new Error(p.why);
      const asks = compose(p.def, p.input).sections.find((i) => i.heading === "Нэхэмжлэлийн шаардлага")!.clauses;
      return { answers: x.answers, keys: asks.map((k) => k.key), text: asks.map((k) => k.text).join("\n") };
    });
  it("ажилдаа эргэж орох бол ажлаас гарахад өгдөг мөнгийг асуухгүй, шаардахгүй", () => {
    for (const x of demands({ jobWants: `Ээлжийн амралтын мөнгө | Халагдсаны тэтгэмж | ${RETURN}`, jobLeaveWhy: "Ажлаас гарахад тооцож өгөөгүй" })) {
      expect(x.keys).toContain("return");
      expect(x.keys).not.toContain("severance");
      expect(x.keys).not.toContain("leave");
      for (const id of ["jobLeave", "jobOver", "jobYears", "jobBase"]) expect(x.answers[id], id).toBeUndefined();
    }
  });
  it("дарамтыг зогсоохыг тэнд ажиллаж байгаа хүн, хор уршгийн мөнгийг гарсан хүн шаардана", () => {
    const start = { jobWants: "Дарамт, ялгаварлалыг зогсоолгох", jobHarmBy: "Ажил олгогч өөрөө" };
    for (const x of demands({ ...start, jobStill: "Тийм" })) {
      expect(x.keys).toContain("harmStop");
      expect(x.text).not.toMatch(/дээрх/i);
    }
    for (const x of demands({ ...start, jobStill: "Үгүй" })) {
      expect(x.keys).toContain("harmPay");
      expect(x.keys).not.toContain("harmStop");
    }
  });
  it("чөлөөтэй байх үеийн шимтгэлийг цалингаас тооцдоггүй тул цалинг асуухгүй", () => {
    for (const x of demands({ jobWants: "Нийгмийн даатгалын шимтгэл төлүүлэх", jobIns: "Жирэмсний амралт, хүүхэд асрах чөлөөний үед төлөөгүй", jobInsOff: "Хүүхэд асрах чөлөө" })) {
      expect(x.answers.jobInsWage).toBeUndefined();
      expect(x.text).toContain("хүүхдээ асрах чөлөөтэй байх үеийн");
    }
  });
  it("өөр ажилд шилжүүлж, албан тушаалыг бас бууруулсан бол цалингийн зөрүүг нэг л удаа шаардана", () => {
    const start = { jobWants: `${RETURN} | Сахилгын шийтгэлээ хүчингүй болгуулах`, jobFlaw: "Өөр ажилд үндэслэлгүй шилжүүлсэн", jobPenalty: "Албан тушаал бууруулсан" };
    for (const x of demands({ ...start, jobMovedPay: "Тийм" })) expect(x.text.match(/зөрүү/g)).toHaveLength(1);
    // Цалин нь буураагүй бол зөрүү гэж байхгүй (HT-127.2)
    for (const x of demands({ ...start, jobMovedPay: "Үгүй" })) expect(x.text).not.toMatch(/зөрүү/);
  });
  it("түр шилжүүлсэн хугацаа дууссан бол зөрүүг буцаах ёстой байсан өдрөөс л шаардана", () => {
    for (const x of demands({ jobWants: RETURN, jobFlaw: "Өөр ажилд үндэслэлгүй шилжүүлсэн", jobMovedHow: "Түр шилжүүлсэн, хугацаа дууссан ч буцаагаагүй", jobMovedPay: "Тийм" })) expect(x.text).toContain("Түр шилжүүлсэн хугацаа дууссанаас хойших");
  });
  it("комисс, хорооны шийдвэр гараагүй байхад бичиг бөглүүлэхгүй, хүлээх хугацааг хэлнэ", () => {
    const q = flowOf("job")!.questions.find((x) => x.id === "jobStage")!;
    const stop = stopsOf(q).find((s) => s.is === WAITING);
    expect(stop?.message).toContain("ажлын 10 өдөр");
  });
  it("комисс, хорооны дараах нэхэмжлэлд шийдвэрийнх нь хуулбар өөрөө хавсаргагдана", () => {
    for (const x of pick(10, 9, { jobWants: "Аваагүй цалин", jobStage: NOT_GONE, jobDocs: "Хөдөлмөрийн гэрээ" }))
      for (const s of stagesOf(x)) {
        const p = claimOf(x, { ...NO_PROGRESS, stage: s.value });
        if ("why" in p) throw new Error(p.why);
        expect(contractText(compose(p.def, p.input)), s.label).toContain("Маргаан таслах комисс, гурван талт хорооны шийдвэр, тэмдэглэлийн хуулбар");
      }
  });
});

describe("нийтлэг", () => {
  it("зөвхөн шүүх шийддэг төрөлд багц байхгүй", () => {
    expect(KINDS.filter((k) => k.courtOnly).map((k) => flowOf(k.key))).toEqual(KINDS.filter((k) => k.courtOnly).map(() => null));
    expect(flowOf("байхгүй")).toBeNull();
  });
  it("шаардах бичгийн хугацаа өгсөн өдрөөс тоологдоно", () => {
    const x = (within: string) => ({ kind: "lent", answers: { within }, situation: "" });
    expect(waitUntil(x("7 хоног"), "2026-12-28")).toBe("2027-01-04");
    expect(waitUntil(x("14 хоног"), "2026-12-28")).toBe("2027-01-11");
    expect(waitUntil(x("1 сар"), "2027-01-31")).toBe("2027-02-28");
  });
});
