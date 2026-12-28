import { describe, expect, it } from "vitest";
import { FIND_DAYS, matchPaid, parseFind } from "@/lib/admin/find-paid";
import { orderNo } from "@/lib/order-no";

const now = new Date("2026-12-25T04:00:00Z"); // УБ 12:00
const row = (id: string, paidAt: string, priceMnt = 15000, svc: "geree" | "gomdol" | "margaan" = "geree") => ({ id, svc, status: "DONE", paidAt: new Date(paidAt), priceMnt, refundedAt: null, test: false });
const rows = [
  row("a", "2026-12-24T15:30:00Z"), // УБ 12/24 23:30
  row("b", "2026-12-24T16:30:00Z", 25000, "margaan"), // УБ 12/25 00:30
  row("c", "2026-12-25T02:10:00Z", 15000, "gomdol"), // УБ 12/25 10:10
  row("d", "2026-08-01T02:00:00Z"),
];
const find = (q: Parameters<typeof parseFind>[0]) => matchPaid(rows, parseFind(q, now)!).map((r) => r.id);

describe("төлсөн захиалга хайх", () => {
  it("юу ч бөглөөгүй, эсвэл буруу бол хайхгүй", () => {
    expect(parseFind({}, now)).toBeNull();
    expect(parseFind({ no: " ", day: "2026-13-45", time: "99:99", amount: "abc" }, now)).toBeNull();
  });

  it("өдрийг Улаанбаатарын цагаар зааглана, шинээс нь эхэлнэ", () => {
    expect(find({ day: "2026-12-25" })).toEqual(["c", "b"]);
    expect(find({ day: "2026-12-24" })).toEqual(["a"]);
  });

  it("цаг: өмнөх 1, дараах 2 цаг; өдөргүй бол өнөөдөр", () => {
    expect(find({ day: "2026-12-25", time: "10:00" })).toEqual(["c"]);
    expect(find({ time: "11:00" })).toEqual(["c"]);
    expect(find({ time: "11:30" })).toEqual([]);
    // Шөнө дундыг давна
    expect(find({ day: "2026-12-24", time: "23:00" })).toEqual(["b", "a"]);
  });

  it("дүнг яаж ч бичсэн таньж, өдөртэй хамт шүүнэ; өдөргүй бол сүүлийн хугацаанаас", () => {
    expect(find({ amount: "15 000₮" })).toEqual(["c", "a"]);
    expect(find({ amount: "15,000", day: "2026-12-24" })).toEqual(["a"]);
    expect(FIND_DAYS).toBe(90);
  });

  it("захиалгын дугаараар: жижиг үсэг, OS-гүй ч олно", () => {
    const no = orderNo("b");
    expect(find({ no })).toEqual(["b"]);
    expect(find({ no: ` ${no.slice(3).toLowerCase()} ` })).toEqual(["b"]);
    expect(find({ no: "OS-222222" })).toEqual([]);
  });
});
