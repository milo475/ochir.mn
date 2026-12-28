import { describe, expect, it } from "vitest";
import { faqCategories } from "@/data/faq";
import { formSteps } from "@/lib/stats/dashboard";
import { eventKeys, type StatEvent } from "@/lib/stats/events";
import { createStepTracker } from "@/lib/stats/step-tracker";

const keys = (e: StatEvent) => eventKeys(e, { ua: "", now: new Date("2026-12-28T05:10:00Z"), faq: faqCategories(true) }) ?? [];

/** Хуудас нээлт бүр шинэ тоологчтой; бүх үйлдлийг жинхэнэ түлхүүрүүдээр нь нэмнэ */
function board() {
  const events: StatEvent[] = [];
  return {
    events,
    open: () => createStepTracker("gomdol", (e) => events.push(e)),
    row: (id: string) => {
      const m = new Map<string, number>();
      for (const k of events.flatMap((e) => keys(e))) m.set(k, (m.get(k) ?? 0) + 1);
      return formSteps(m, "gomdol").find((s) => s.id === id);
    },
  };
}

describe("маягтын алхмын тоологч", () => {
  it("цааш явсан алхамд зогссон гэж тоолохгүй, сүүлд зогссон алхмыг тоолно", () => {
    const b = board();
    const t = b.open();
    t.move("type", 0, false);
    t.move("party", 1, false);
    expect(b.row("type")).toMatchObject({ reached: 1, left: 0 });
    expect(b.row("party")).toMatchObject({ reached: 1, left: 1 });
  });

  it("буцаж засаад дахин явахад давхар тоолохгүй", () => {
    const b = board();
    const t = b.open();
    t.move("type", 0, false);
    t.move("party", 1, false);
    t.move("type", 0, false);
    t.move("party", 1, false);
    expect(b.row("type")).toMatchObject({ reached: 1, left: 0 });
    expect(b.row("party")).toMatchObject({ reached: 1, left: 1 });
  });

  it("ноорогоо дахин ачаалсан хүн нэг л удаа хүрсэн, нэг л удаа зогссон", () => {
    const b = board();
    const t = b.open();
    t.move("type", 0, false);
    t.move("party", 1, false);
    b.open().move("party", 1, true);
    expect(b.row("party")).toMatchObject({ reached: 1, left: 1 });
  });

  it("ноорогоос үргэлжлүүлээд цааш явбал зогссон нь арилна", () => {
    const b = board();
    b.open().move("party", 1, false);
    const t = b.open();
    t.move("party", 1, true);
    t.move("review", 9, true);
    expect(b.row("party")).toMatchObject({ reached: 1, left: 0 });
    expect(b.row("review")).toMatchObject({ reached: 1, left: 1 });
    t.finish("review");
    t.finish("review");
    expect(b.row("review")).toMatchObject({ reached: 1, left: 0 });
  });

  it("нэг алхмын алдааг нэг хуудас нээлтэд нэг удаа", () => {
    const b = board();
    const t = b.open();
    t.move("party", 1, false);
    t.block("party");
    t.block("party");
    expect(b.row("party")).toMatchObject({ blocked: 1 });
  });
});
