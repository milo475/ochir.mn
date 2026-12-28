import { describe, expect, it } from "vitest";
import { advice } from "@/lib/stats/advice";
import { dashboard, exitPages, formSteps, funnelStages, periods, type StatRange } from "@/lib/stats/dashboard";
import type { StatKey, StatRow, StatsSince } from "@/lib/stats/stats";

const TODAY = "2026-12-28"; // Даваа
const row = (day: string, key: StatKey, count = 1): StatRow => ({ day, key, count });
const OLD: StatsSince = { view: "2026-01-01", entry: "2026-01-01" };
const make = (rows: StatRow[], since = OLD, range: StatRange = "7") => dashboard({ rows, since, range, today: TODAY });

describe("periods", () => {
  it("тэнцүү урт, давхцахгүй, зөрөөгүй залгаа", () => {
    const p = periods("7", TODAY);
    expect([p.now[0], p.now[6], p.before[0], p.before[6]]).toEqual(["2026-12-28", "2026-12-22", "2026-12-21", "2026-12-15"]);
    expect(periods("12w", TODAY).now).toHaveLength(84);
  });
});

describe("exitPages", () => {
  const m = new Map<string, number>([
    ["entry:/", 10],
    ["entry:/faq", 2],
    ["go:/>/geree", 6],
    ["go:/geree>/geree/*", 2],
    ["go:/geree>/", 1],
    ["go:/geree>/geree", 5], // дахин ачаалсан
  ]);
  it("орсон − цааш явсан; дахин ачаалсан нь нөлөөлөхгүй", () => {
    const e = Object.fromEntries(exitPages(m).map((x) => [x.page, [x.seen, x.left]]));
    expect(e).toEqual({ "/": [11, 5], "/geree": [6, 3], "/geree/*": [2, 2], "/faq": [2, 2] });
  });
  it("гарсан тооны нийлбэр = зочлолтын тоо", () => {
    expect(exitPages(m).reduce((a, x) => a + x.left, 0)).toBe(12);
  });
  it("хэзээ ч сөрөг болохгүй", () => {
    expect(exitPages(new Map([["entry:/", 1], ["go:/>/faq", 3]])).find((x) => x.page === "/")!.left).toBe(0);
  });
});

describe("formSteps", () => {
  it("хүрсэн − давсан, маягтын дарааллаар, өөр үйлчилгээ холилдохгүй", () => {
    const m = new Map([["reach:gomdol:review", 3], ["reach:gomdol:party", 9], ["pass:gomdol:party", 4], ["block:gomdol:party", 2], ["reach:margaan:party", 50]]);
    expect(formSteps(m, "gomdol")).toEqual([
      { id: "party", label: "Хэнтэй маргаантай байна вэ?", reached: 9, left: 5, blocked: 2 },
      { id: "review", label: "Шалгаад илгээх", reached: 3, left: 3, blocked: 0 },
    ]);
  });
});

describe("dashboard", () => {
  it("энэ ба өмнөх хугацааг тусад нь; гадуурх өдөр орохгүй", () => {
    const d = make([row("2026-12-28", "entry:/", 4), row("2026-12-22", "entry:/faq", 1), row("2026-12-21", "entry:/", 3), row("2026-12-14", "entry:/", 99)]);
    expect(d.visits).toEqual({ now: 5, before: 3 });
  });

  it("өмнөх хугацааг бүтэн хэмжээгүй бол харьцуулахгүй; огт хэмжээгүй бол 0 биш null", () => {
    const rows = [row("2026-12-27", "entry:/", 4), row("2026-12-27", "geree:start", 2)];
    const d = make(rows, { view: "2026-12-14", entry: "2026-12-26" });
    expect(d.visits).toEqual({ now: 4, before: null });
    expect(d.started).toEqual({ now: 2, before: 0 });
    expect(d.full).toBe(false);
    expect(d.trend.map((p) => p.visits)).toEqual([null, null, null, null, 0, 4, 0]);
    expect(d.trend.map((p) => p.started)).toEqual([0, 0, 0, 0, 0, 2, 0]);
    expect(make([], { view: null, entry: null }).visits).toEqual({ now: null, before: null });
  });

  it("12 долоо хоног: 12 багана, нийлбэр нь дүнтэй тэнцэнэ", () => {
    const { now } = periods("12w", TODAY);
    const d = make(now.map((x) => row(x, "entry:/", 2)), OLD, "12w");
    expect(d.trend).toHaveLength(12);
    expect(d.trend.reduce((a, p) => a + p.visits!, 0)).toBe(168);
    expect(d.visits.now).toBe(168);
  });

  it("цаг: гараг × 2 цаг", () => {
    const d = make([row("2026-12-28", "hour:21", 3), row("2026-12-28", "hour:20", 1), row("2026-12-27", "hour:00", 2)]);
    expect(d.hours[0]![10]).toBe(4);
    expect(d.hours[6]![0]).toBe(2);
    expect(d.hours.flat().reduce((a, b) => a + b, 0)).toBe(6);
  });

  it("хайлт, төрөл, эх сурвалж ихээс нь; гүн нээснээс хэтрэхгүй", () => {
    const d = make([
      row(TODAY, "miss:виз", 2),
      row(TODAY, "miss:гэр бүл салах", 5),
      row(TODAY, "pick:gomdol:rental", 3),
      row(TODAY, "pick:geree:rental", 7),
      row(TODAY, "src:google", 1),
      row(TODAY, "src:facebook", 8),
      row(TODAY, "srcstart:facebook", 2),
      row(TODAY, "entry:/", 4),
      row(TODAY, "depth:/:25", 6),
      row(TODAY, "depth:/:50", 2),
    ]);
    expect(d.misses).toEqual([{ label: "гэр бүл салах", count: 5 }, { label: "виз", count: 2 }]);
    expect(d.picks.map((p) => [p.svc, p.count])).toEqual([["geree", 7], ["gomdol", 3]]);
    expect(d.sources).toEqual([{ source: "facebook", visits: 8, started: 2 }, { source: "google", visits: 1, started: 0 }]);
    expect(d.depth).toEqual([{ page: "/", seen: 4, reached: [4, 2, 0, 0] }]);
  });
});

describe("funnelStages", () => {
  it("сонгосон үйлчилгээнүүдийн нийлбэр", () => {
    const rows = [row(TODAY, "view:/geree", 5), row(TODAY, "view:/gomdol", 3), row(TODAY, "geree:start", 2), row(TODAY, "gomdol:paid", 1)];
    expect(funnelStages(rows, [TODAY], ["geree", "gomdol"]).map((s) => s.count)).toEqual([8, 2, 0, 1, 0]);
    expect(funnelStages(rows, [TODAY], ["geree"]).map((s) => s.count)).toEqual([5, 2, 0, 0, 0]);
  });
});

describe("advice — цөөн тооноос дүгнэлт гаргахгүй", () => {
  const say = (rows: StatRow[], since = OLD) => advice(make(rows, since), funnelStages(rows, periods("7", TODAY).now, ["geree", "margaan", "gomdol", "bichuuleh"]));
  it("хоосон, цөөн тоо → юу ч хэлэхгүй", () => {
    expect(say([])).toEqual([]);
    expect(say([row(TODAY, "entry:/", 5), row(TODAY, "reach:gomdol:party", 5), row(TODAY, "miss:виз", 1), row(TODAY, "gomdol:created", 3)])).toEqual([]);
  });
  it("өсөлт, бууралт; бүтэн хэмжээгүй бол харьцуулахгүй", () => {
    const rows = [row(TODAY, "entry:/", 30), row("2026-12-20", "entry:/", 20), row(TODAY, "go:/>/geree", 25)];
    expect(say(rows)[0]!.text).toBe("Зочлолт 50% өссөн: 20 байсан, одоо 30.");
    expect(say(rows, { view: "2026-12-20", entry: "2026-12-20" }).some((a) => a.text.includes("өссөн"))).toBe(false);
  });
  it("зогссон алхам: алдаа их гарсан бол өөр зөвлөгөө", () => {
    const base = [row(TODAY, "reach:gomdol:party", 40), row(TODAY, "pass:gomdol:party", 18)];
    expect(say(base)[0]).toMatchObject({ text: expect.stringContaining("40 удаа хүрснээс 22 нь цааш яваагүй (55%)"), todo: expect.stringContaining("тайлбар") });
    expect(say([...base, row(TODAY, "block:gomdol:party", 15)])[0]!.todo).toContain("15 удаа алдааны мэдэгдэл");
  });
  it("төлбөрийн алхам, хариугүй хайлт", () => {
    const text = say([row(TODAY, "gomdol:created", 25), row(TODAY, "gomdol:paid", 5), row(TODAY, "miss:виз", 4)]).map((a) => a.text).join(" ");
    expect(text).toContain("25 удаа хүрснээс 5 нь төлсөн");
    expect(text).toContain("«виз» (4)");
  });
});
