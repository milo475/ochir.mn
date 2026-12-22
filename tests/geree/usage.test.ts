import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { AiCostCell } from "@/app/admin/AiCost";
import { DEFAULT_MODEL } from "@/lib/geree/config";
import { addUsage, aiCost, callCostUsd, DEFAULT_USD_MNT, usdMntRate, ZERO_USAGE } from "@/lib/geree/usage";

/** Зай (энгийн, таслагдахгүй)-г нэг болгоно */
const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el).replace(/\u00a0/g, " ");

describe("callCostUsd — нэг дуудлагын өртөг", () => {
  it("Opus 5.5: оролт $4, гаралт $20, кэш бичих $5, кэш унших $0.20 (сая токен)", () => {
    expect(callCostUsd("claude-opus-5-5", { input: 1_000_000, output: 0, cacheWrite: 0, cacheRead: 0 })).toBeCloseTo(4, 10);
    expect(callCostUsd("claude-opus-5-5", { input: 0, output: 1_000_000, cacheWrite: 0, cacheRead: 0 })).toBeCloseTo(20, 10);
    expect(callCostUsd("claude-opus-5-5", { input: 0, output: 0, cacheWrite: 1_000_000, cacheRead: 0 })).toBeCloseTo(5, 10);
    expect(callCostUsd("claude-opus-5-5", { input: 0, output: 0, cacheWrite: 0, cacheRead: 1_000_000 })).toBeCloseTo(0.2, 10);
  });
  it("анхдагч загварын үнэ заавал байна; үнэ нь мэдэгдэхгүй загварт тоо зохиохгүй", () => {
    expect(callCostUsd(DEFAULT_MODEL, { input: 1, output: 1, cacheWrite: 0, cacheRead: 0 })).toBeGreaterThan(0);
    expect(callCostUsd("claude-unknown-9", { input: 1, output: 1, cacheWrite: 0, cacheRead: 0 })).toBeUndefined();
  });
});

describe("addUsage — дуудлагуудын нийлбэр", () => {
  const known = { inputTokens: 100, outputTokens: 10, costUsd: 0.25 };
  it("токен, өртөг хоёуланг нэмнэ; хоосонтой нэмэхэд өртөг алдагдахгүй", () => {
    expect(addUsage(known, { inputTokens: 1, outputTokens: 2, costUsd: 0.5 })).toEqual({ inputTokens: 101, outputTokens: 12, costUsd: 0.75 });
    expect(addUsage(ZERO_USAGE, known)).toEqual(known);
    expect(addUsage(known, ZERO_USAGE)).toEqual(known);
  });
  it("нэг тал нь өртөггүй (хуучин бүртгэл) бол дутуу дүнг бүтэн мэт хадгалахгүй", () => {
    const sum = addUsage({ inputTokens: 50, outputTokens: 5 }, known);
    expect(sum).toEqual({ inputTokens: 150, outputTokens: 15 });
    expect("costUsd" in sum).toBe(false);
  });
});

describe("aiCost — админд харуулах дүн", () => {
  it("хадгалсан өртгийг яг хэвээр", () => {
    expect(aiCost({ inputTokens: 47_000, outputTokens: 16_000, costUsd: 0.53 }, "claude-opus-5-5")).toEqual({ usd: 0.53, exact: true });
  });
  it("хуучин бүртгэл: токеноос ойролцоогоор (2026-12-14-ний туршилт: 47 000 / 16 000 ≈ $0.51)", () => {
    const c = aiCost({ inputTokens: 47_000, outputTokens: 16_000 }, "claude-opus-5-5")!;
    expect(c.exact).toBe(false);
    expect(c.usd).toBeCloseTo(0.508, 6);
  });
  it("AI ажиллаагүй, эсвэл үнэ нь мэдэгдэхгүй загвар → null", () => {
    expect(aiCost(null, "claude-opus-5-5")).toBeNull();
    expect(aiCost(ZERO_USAGE, "claude-opus-5-5")).toBeNull();
    expect(aiCost({ inputTokens: 1000, outputTokens: 100 }, "claude-unknown-9")).toBeNull();
  });
});

describe("usdMntRate", () => {
  it("USD_MNT_RATE, буруу/хоосон бол анхдагч", () => {
    expect(usdMntRate({ USD_MNT_RATE: "3700.5" })).toBe(3700.5);
    for (const v of [undefined, "", "abc", "0", "-5", "3,700"]) expect(usdMntRate({ USD_MNT_RATE: v })).toBe(DEFAULT_USD_MNT);
  });
});

describe("AiCostCell", () => {
  const cell = (usage: Parameters<typeof AiCostCell>[0]["usage"]) => html(createElement(AiCostCell, { usage, model: "claude-opus-5-5", rate: 3600 }));
  it("$ ба ₮; ойролцоо дүн ≈ тэмдэгтэй", () => {
    expect(cell({ inputTokens: 1, outputTokens: 1, costUsd: 0.5 })).toContain("$0.50 · 1 800₮");
    expect(cell({ inputTokens: 1, outputTokens: 1, costUsd: 0.5 })).not.toContain("≈");
    expect(cell({ inputTokens: 47_000, outputTokens: 16_000 })).toContain("≈ $0.51 · 1 829₮");
  });
  it("1 центээс бага → «$0.01-ээс бага», AI ажиллаагүй → «—»", () => {
    expect(cell({ inputTokens: 1, outputTokens: 1, costUsd: 0.002 })).toContain("&lt;$0.01 · 7₮");
    expect(cell(null)).toBe("—");
  });
});
