import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { MAINTENANCE_EVERY_MS, MAINTENANCE_FIRST_MS, SWEEP, startMaintenance } from "@/lib/maintenance";

describe("Цагийн хуваарьт цэвэрлэгээ (хүн хуудас нээхээс үл хамаарна)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("сервер асмагц нэг удаа, дараа нь хугацаа тутам бүх ажлыг ажиллуулна", async () => {
    const a = vi.fn(async () => undefined);
    const b = vi.fn(async () => undefined);
    const stop = startMaintenance([{ name: "a", run: a }, { name: "b", run: b }]);
    expect(a).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(MAINTENANCE_FIRST_MS);
    expect([a.mock.calls.length, b.mock.calls.length]).toEqual([1, 1]);
    await vi.advanceTimersByTimeAsync(MAINTENANCE_EVERY_MS * 2);
    expect([a.mock.calls.length, b.mock.calls.length]).toEqual([3, 3]);
    stop();
    await vi.advanceTimersByTimeAsync(MAINTENANCE_EVERY_MS * 3);
    expect(a).toHaveBeenCalledTimes(3);
  });

  it("нэг ажил алдаа өгөхөд нөгөө нь ажиллаж, дараагийн удаа үргэлжилнэ; агуулгыг логлохгүй", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const bad = vi.fn(async () => {
      throw new Error("Б.Болд 99112233");
    });
    const ok = vi.fn(async () => undefined);
    const stop = startMaintenance([{ name: "bad", run: bad }, { name: "ok", run: ok }]);
    await vi.advanceTimersByTimeAsync(MAINTENANCE_FIRST_MS + MAINTENANCE_EVERY_MS);
    stop();
    expect(bad).toHaveBeenCalledTimes(2);
    expect(ok).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls.flat().join(" ")).toContain("[maintenance] bad: Error");
    expect(warn.mock.calls.flat().join(" ")).not.toContain("99112233");
  });

  it("өмнөх нь дуусаагүй бол давхар эхлүүлэхгүй", async () => {
    let finish = () => {};
    const slow = vi.fn(() => new Promise<void>((r) => (finish = r)));
    const stop = startMaintenance([{ name: "slow", run: slow }]);
    await vi.advanceTimersByTimeAsync(MAINTENANCE_FIRST_MS + MAINTENANCE_EVERY_MS * 2);
    expect(slow).toHaveBeenCalledTimes(1);
    finish();
    await vi.advanceTimersByTimeAsync(MAINTENANCE_EVERY_MS);
    expect(slow).toHaveBeenCalledTimes(2);
    stop();
  });

  it("төлбөр, гацсан ажлын шалгалт минут тутам, асмагц хэдхэн секундийн дараа", async () => {
    expect(SWEEP.everyMs).toBeLessThanOrEqual(60_000);
    expect(SWEEP.firstMs).toBeLessThanOrEqual(10_000);
    const run = vi.fn(async () => undefined);
    const stop = startMaintenance([{ name: "sweep", run }], SWEEP);
    await vi.advanceTimersByTimeAsync(SWEEP.firstMs);
    expect(run).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(SWEEP.everyMs * 5);
    expect(run).toHaveBeenCalledTimes(6);
    stop();
    // Сервер асахад хоёр үйлчилгээ хоёулаа энэ хуваарьтай
    const src = readFileSync(new URL("../../instrumentation.ts", import.meta.url), "utf8");
    expect(src).toMatch(/gomdol\.sweep\(/);
    expect(src).toMatch(/geree\.sweep\(/);
  });
});
