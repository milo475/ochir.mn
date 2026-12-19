import { describe, expect, it } from "vitest";
import { funnel, lastDays, pages } from "@/lib/stats/report";
import { STAT_PAGES, type StatRow } from "@/lib/stats/stats";

describe("lastDays", () => {
  it("шинэ нь эхэндээ, сар дамжина", () => {
    expect(lastDays("2026-12-01", 3)).toEqual(["2026-12-01", "2026-11-30", "2026-11-29"]);
  });
});

const days = lastDays("2026-12-20", 14);
const rows: StatRow[] = [
  { day: "2026-12-20", key: "view:/gomdol", count: 37 },
  { day: "2026-12-20", key: "gomdol:start", count: 9 },
  { day: "2026-12-20", key: "gomdol:created", count: 3 },
  { day: "2026-12-20", key: "gomdol:paid", count: 1 },
  { day: "2026-12-20", key: "gomdol:done", count: 1 },
  { day: "2026-12-19", key: "view:/gomdol", count: 5 },
  { day: "2026-12-20", key: "margaan:start", count: 4 },
  { day: "2026-12-20", key: "view:/", count: 50 },
  { day: "2026-11-30", key: "view:/gomdol", count: 999 },
];

describe("funnel", () => {
  it("үйлчилгээний 5 алхам өдөр бүрээр, 14 хоногоос гадуурх, өөр үйлчилгээний мөр орохгүй", () => {
    const f = funnel(rows, days, "gomdol");
    expect(f.rows).toHaveLength(14);
    expect(f.rows[0]).toEqual({ day: "2026-12-20", opened: 37, started: 9, created: 3, paid: 1, done: 1 });
    expect(f.rows[1]).toEqual({ day: "2026-12-19", opened: 5, started: 0, created: 0, paid: 0, done: 0 });
    expect(f.rows[13]).toEqual({ day: "2026-12-07", opened: 0, started: 0, created: 0, paid: 0, done: 0 });
    expect(f.total).toEqual({ opened: 42, started: 9, created: 3, paid: 1, done: 1 });
  });
  it("Гэрээ шалгахын «нээсэн» = /geree", () => {
    const f = funnel([{ day: "2026-12-20", key: "view:/geree", count: 7 }, { day: "2026-12-20", key: "view:/services/geree", count: 3 }], days, "geree");
    expect(f.total.opened).toBe(7);
  });
});

describe("pages", () => {
  it("7 хуудас дарааллаар, 14 хоногийн нийт, өнөөдөр", () => {
    const p = pages(rows, days);
    expect(p.map((x) => x.page)).toEqual([...STAT_PAGES]);
    expect(p.find((x) => x.page === "/gomdol")).toEqual({ page: "/gomdol", total: 42, today: 37 });
    expect(p.find((x) => x.page === "/")).toEqual({ page: "/", total: 50, today: 50 });
    expect(p.find((x) => x.page === "/margaan")).toEqual({ page: "/margaan", total: 0, today: 0 });
  });
});
