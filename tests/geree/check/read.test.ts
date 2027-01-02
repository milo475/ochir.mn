import { describe, expect, it } from "vitest";
import { checkDef } from "@/lib/geree/check";
import { READ_SYSTEM, compare, correct, finish, readSchema, readTask, readZ, settleTask, settleZ, type RawReading } from "@/lib/geree/check/read";
import { buildReport, topicsOf } from "@/lib/geree/check/report";
import type { Reading, Side } from "@/lib/geree/check/types";
import { segmentTranscript } from "@/lib/geree/verify";
import { pagesOf, rawOf } from "./samples/kit";
import { rental } from "./samples/rental";

const PAGES = pagesOf(rental);
const SEGMENTS = segmentTranscript(PAGES);
const FIRST: RawReading = { ...rawOf(rental), worry: ["deposit"] };
const clone = (r: RawReading): RawReading => structuredClone(r);

const def = checkDef("rental");
const topics = topicsOf(def);
const input = { def, topics, segments: SEGMENTS };
const both = (second = clone(FIRST), settled: Parameters<typeof finish>[2] = null) => {
  const d = compare(input, FIRST, second);
  return { d, reading: finish(input, d, settled) };
};
const report = (reading: Reading, side: Side = "a", closed: string[] = []) => buildReport({ def, type: "rental", reading, pages: PAGES, segments: SEGMENTS, side, askSide: false, guessed: false, like: null, org: null, worry: "", closed: new Set(closed) });
const values = (r: Reading, topic: string) => r.clauses.find((c) => c.topic === topic)?.values;

describe("хоёр уншилтыг тулгах", () => {
  it("хоёулаа адилхан уншсан бол бүх утга баттай, асуулт алга", () => {
    const { d, reading } = both();
    expect(d.questions).toEqual([]);
    expect(reading.clauses).toHaveLength(FIRST.clauses.length);
    expect(reading.clauses.every((c) => c.sure && Object.values(c.values).every((x) => x.sure))).toBe(true);
    expect(reading.roles).toEqual({ a: "Түрээслэгч", b: "Түрээслүүлэгч" });
    expect(values(reading, "penalty")).toMatchObject({ who: { v: "a", sure: true }, rate: { v: "1", sure: true }, cap: { v: "", sure: true } });
    expect(reading.clauses.find((c) => c.topic === "penalty")).toMatchObject({ no: "2.2", page: 1 });
    expect(reading.duties).toHaveLength(4);
  });

  it("зөрсөн тоог гурав дахь уншилт шийднэ: гурвын хоёр нь таарвал баттай", () => {
    const second = clone(FIRST);
    second.clauses.find((c) => c.topic === "end")!.values.find((v) => v.field === "ground")!.value = "other";
    const { d } = both(second);
    expect(d.questions).toHaveLength(1);
    expect(d.questions[0]).toMatchObject({ topic: "end" });
    const answer = (ground: string) => ({ answers: [{ id: d.questions[0]!.id, fits: true, values: [{ field: "who", value: "b" }, { field: "ground", value: ground }, { field: "notice", value: "7" }] }] });
    expect(values(finish(input, d, answer("free")), "end")!.ground).toEqual({ v: "free", sure: true });
    expect(values(finish(input, d, answer("breach")), "end")!.ground).toMatchObject({ sure: false });
    expect(values(finish(input, d, null), "end")!.ground).toMatchObject({ sure: false });
    expect(values(finish(input, d, null), "end")!.who).toEqual({ v: "b", sure: true });
  });

  it("гэрээнд байхгүй тоо, ишлэлийг хүлээж авахгүй", () => {
    const wrong = clone(FIRST);
    wrong.clauses.find((c) => c.topic === "penalty")!.values.find((v) => v.field === "rate")!.value = "0.1";
    wrong.clauses.push({ topic: "setoff", segmentId: "S1", quote: "Түрээслэгч зардлаа түрээсээс хасуулах эрхгүй байна", values: [] });
    const d = compare(input, wrong, clone(wrong));
    const reading = finish(input, d, null);
    expect(values(reading, "penalty")!.rate).toEqual({ v: "", sure: false });
    expect(reading.clauses.some((c) => c.topic === "setoff")).toBe(false);
    expect(report(reading).items.map((x) => x.id)).not.toContain("penalty.daily");
  });

  it("нэг нь л олсон заалтыг гурав дахь нь «биш» гэвэл хасна, «мөн» гэвэл үлдээнэ, хариугүй бол хүнээс асууна", () => {
    const second = clone(FIRST);
    second.clauses = second.clauses.filter((c) => c.topic !== "sublet");
    const { d } = both(second);
    const id = d.questions.find((q) => q.topic === "sublet")!.id;
    const has = (r: Reading) => r.clauses.find((c) => c.topic === "sublet");
    expect(has(finish(input, d, { answers: [{ id, fits: false, values: [] }] }))).toBeUndefined();
    expect(has(finish(input, d, { answers: [{ id, fits: true, values: [{ field: "how", value: "ban" }] }] }))).toMatchObject({ sure: true, values: { how: { v: "ban", sure: true } } });
    expect(has(finish(input, d, null))).toMatchObject({ sure: false });
  });

  it("«бусад» гэрээнд талуудыг эсрэгээр нь нэрлэсэн уншилтыг эргүүлж тулгана", () => {
    const other = checkDef("other");
    const i = { def: other, topics: topicsOf(other), segments: SEGMENTS };
    const pick = (r: typeof FIRST) => ({ ...r, clauses: r.clauses.filter((c) => c.topic === "penalty"), duties: r.duties.slice(0, 1), worry: [] });
    const flipped = pick(clone(FIRST));
    flipped.roles = { a: "Түрээслүүлэгч", b: "Түрээслэгч" };
    flipped.clauses[0]!.values.find((v) => v.field === "who")!.value = "b";
    flipped.duties[0]!.who = "b";
    const reading = finish(i, compare(i, pick(FIRST), flipped), null);
    expect(reading.roles).toEqual({ a: "Түрээслэгч", b: "Түрээслүүлэгч" });
    expect(values(reading, "penalty")!.who).toEqual({ v: "a", sure: true });
    expect(reading.duties).toHaveLength(1);
  });

  it("үүргийг зөвхөн хоёр уншилт адилхан хэлсэн үед харуулна", () => {
    const second = clone(FIRST);
    second.duties[0]!.who = "b";
    expect(both(second).reading.duties.map((d) => d.quote)).not.toContain(FIRST.duties[0]!.quote);
  });
});

describe("тогтсон дүрмээр гарсан тайлан", () => {
  const { reading } = both();
  it("түрээслэгчийн талаас: хуулийн хэмжээнээс гарсан нь эхэндээ", () => {
    const r = report(reading);
    expect(r.items.filter((x) => x.level === "limit").map((x) => x.id)).toEqual(["penalty.daily", "damage.more", "locked.home"]);
    expect(r.items.filter((x) => x.level === "care").map((x) => x.id)).toEqual(["deposit.early", "deposit.noTerm", "penalty.oneSided", "repair.all", "end.evict", "end.oneSided", "change.alone"]);
    expect(r.items[0]).toMatchObject({ law: ["232.6"], text: "Түрээслэгч үүргээ хугацаанд нь гүйцэтгээгүй бол хоцорсон хоног тутамд гүйцэтгээгүй үүргийнхээ үнийн дүнгийн 0,5 хувийн алданги төлнө. Алдангийн нийт дүн мөн үнийн дүнгийн 50 хувиас хэтрэхгүй." });
    expect(r.items[0]!.explain).toContain("10 000 төгрөг");
    expect(r.lacks.map((x) => x.topic)).toEqual(["bills", "act", "parties"]);
    expect(r.pairs.map((x) => x.topic)).toEqual(["sublet"]);
    expect(r.blanks).toEqual([2]);
    expect(r.rest).toEqual([]);
  });
  it("түрээслүүлэгчийн талаас: түрээслэгчид хэлэх үгийг хэлэхгүй", () => {
    const ids = report(reading, "b").items.map((x) => x.id);
    expect(ids).toContain("penalty.daily");
    expect(ids).toContain("locked.home");
    for (const no of ["repair.all", "end.evict", "change.alone", "deposit.early", "penalty.oneSided"]) expect(ids).not.toContain(no);
  });
  it("хууль нь өөрчлөгдсөн дүрэм ажиллахгүй, шалгаагүй гэж хэлнэ", () => {
    const r = report(reading, "a", ["232.6"]);
    expect(r.items.map((x) => x.id)).not.toContain("penalty.daily");
    expect(r.off).toContain("Алданги, торгууль");
  });
  it("хүн уншилтыг засахад тайлан дагаж өөрчлөгдөнө", () => {
    const id = reading.clauses.find((c) => c.topic === "penalty")!.id;
    const fixed = correct(reading, topics, id, { rate: "0,5" })!;
    expect(values(fixed, "penalty")!.rate).toEqual({ v: "0.5", sure: true });
    expect(report(fixed).items.map((x) => x.id)).not.toContain("penalty.daily");
    expect(correct(reading, topics, id, { rate: "олон" })).toBeNull();
    expect(correct(reading, topics, id, { who: "c" })).toBeNull();
    expect(correct(reading, topics, "c99", {})).toBeNull();
  });
  it("«гэрээнд минь байгаа» гэсэн сэдвийг дутуу гэж хэлэхгүй", () => {
    expect(report({ ...reading, here: ["bills"] }).lacks.map((x) => x.topic)).not.toContain("bills");
  });
});

describe("AI-д өгөх заавар", () => {
  it("хууль, дүгнэлт асуухгүй; сэдэв, сонголт бүр орсон", () => {
    const task = readTask({ ...input, worry: "Барьцаагаа <b>авч чадахгүй</b> болов уу" });
    for (const t of topics) {
      expect(task).toContain(`<topic id="${t.id}">`);
      for (const f of t.fields ?? []) if (f.kind === "choice") for (const o of f.options) expect(task).toContain(`"${o.id}" = ${o.ask}`);
    }
    expect(task).toContain("‹b›");
    expect(task).not.toMatch(/хуульд заасан|legalinfo/);
    expect(READ_SYSTEM).toContain("You do not judge, explain, advise or mention any law");
    expect(readTask(input).indexOf('id="object"')).toBeLessThan(readTask(input).indexOf('id="dispute"'));
    expect(readTask(input, true).indexOf('id="object"')).toBeGreaterThan(readTask(input, true).indexOf('id="dispute"'));
  });
  it("гаралтын хэлбэр", () => {
    expect(readZ.parse(FIRST)).toEqual(FIRST);
    expect(() => readZ.parse({ ...FIRST, roles: null })).toThrow();
    expect(JSON.stringify(readSchema(topics))).toContain('"enum":["object","owner"');
    const second = clone(FIRST);
    second.clauses = second.clauses.filter((c) => c.topic !== "sublet");
    const d = compare(input, FIRST, second);
    const t = settleTask(input, d.questions);
    expect(t).toContain('topic="sublet"');
    expect(t).not.toContain('<topic id="penalty">');
    expect(settleZ.parse({ answers: [] })).toEqual({ answers: [] });
  });
});
