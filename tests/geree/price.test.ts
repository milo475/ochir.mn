import { describe, expect, it } from "vitest";
import { DEFAULT_PRICING, priceForPages, tierLabels } from "@/lib/geree/price";

describe("tierLabels — сайт, нөхцөл, админы текст", () => {
  it("«1–10 хуудас», «11–20 хуудас»", () => {
    expect(tierLabels(DEFAULT_PRICING)).toEqual({ base: "1–10 хуудас", large: "11–20 хуудас" });
  });
});

// Хэрэглэгчийн шийдвэр (2026-12-14): 1–10 хуудас 15 000₮, 11–20 хуудас 20 000₮; PDF, зураг адил
describe("priceForPages", () => {
  it("1–10 хуудас — 15 000₮", () => {
    expect(priceForPages(1, DEFAULT_PRICING)).toBe(15000);
    expect(priceForPages(10, DEFAULT_PRICING)).toBe(15000);
  });

  it("11–20 хуудас — 20 000₮", () => {
    expect(priceForPages(11, DEFAULT_PRICING)).toBe(20000);
    expect(priceForPages(20, DEFAULT_PRICING)).toBe(20000);
  });
});
