import { afterEach, describe, expect, it, vi } from "vitest";
import { loadSaved } from "@/components/geree/storage";

const saved = (list: unknown) => vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(list), setItem: () => undefined });

describe("Миний шалгалтууд", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("төрлийг монголоор харуулна — өмнө нь түлхүүрээр («rental») хадгалагдсаныг ч", () => {
    const x = { id: "1", token: "t", createdAt: "2026-12-14T06:14:00Z" };
    saved([{ ...x, type: "rental" }, { ...x, type: "vehicle" }, { ...x, type: "Зээл" }]);
    expect(loadSaved().map((c) => c.type)).toEqual(["Байр түрээс", "Машин худалдах", "Зээл"]);
  });

  it("эвдэрсэн бичлэгийг алгасна", () => {
    saved([null, { id: 1 }, "x"]);
    expect(loadSaved()).toEqual([]);
  });
});
