import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AiOutputError } from "@/lib/geree/ai";
import { errLabel, isAccountProblem, isRefundable, jobError, missingKeyError, onFailure, payCheckDue, retryDelayMs } from "@/lib/geree/delivery";
import { orderNo } from "@/lib/order-no";

const MIN = 60_000;
const t0 = new Date("2026-12-23T00:00:00Z");
const ago = (ms: number) => new Date(t0.getTime() - ms);
const apiError = (status: number, message = "x") => Object.assign(new Error(message), { name: "APIError", status });

describe("дахин оролдох хуваарь", () => {
  it("эхлээд ойрхон, дараа нь сийрэг, 30 минутаас хэзээ ч холгүй", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 500].map((n) => retryDelayMs(n) / MIN)).toEqual([1, 2, 5, 10, 20, 30, 30, 30]);
  });

  it("түлхүүр алга, үлдэгдэл дууссан үед захиалга зогсохгүй — засмагц үргэлжилнэ, эзэнд хэлнэ", () => {
    for (const e of [missingKeyError(), apiError(400, "Your credit balance is too low")]) {
      const f = onFailure({ id: "a", attempts: 50, aiFailures: 4 }, "Гэрээ шалгах", e, t0);
      expect(f).toMatchObject({ stop: false, aiFailures: 4 });
      expect(f.error).toMatch(/^AnthropicAccount 4\d\d$/);
      expect(onFailure({ id: "a", attempts: 1, aiFailures: 0 }, "Гэрээ шалгах", e, t0).notice).toMatch(/үлдэгдл/);
    }
    // Түлхүүргүй ажиллах adapter хоёул энэ алдааг хэрэглэнэ
    for (const p of ["lib/geree/deps.ts", "lib/gomdol/deps.ts"]) {
      const src = readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
      expect(src).toContain("missingKeyError()");
      expect(src).not.toContain("ANTHROPIC_API_KEY missing");
    }
  });

  it("түлхүүр, үлдэгдлийн алдааг таньна — эзэн өөрөө шийдэх ёстой", () => {
    for (const s of [401, 402, 403]) expect(isAccountProblem(apiError(s))).toBe(true);
    expect(isAccountProblem(apiError(400, "Your credit balance is too low to access the Anthropic API."))).toBe(true);
    expect(isAccountProblem(apiError(400, "usage limits"))).toBe(true);
    for (const s of [400, 429, 500, 529]) expect(isAccountProblem(apiError(s))).toBe(false);
    expect(isAccountProblem(new AiOutputError("refusal", { inputTokens: 0, outputTokens: 0 }))).toBe(false);
  });

  it("алдааны нэрэнд агуулга орохгүй, шалтгаан нь танигдана", () => {
    expect(errLabel(apiError(529, "Б.Болд 99112233"))).toBe("APIError 529");
    expect(errLabel(jobError("LawLibraryIncomplete"))).toBe("LawLibraryIncomplete");
    expect(errLabel(new AiOutputError("AI output rejected: bad_json", { inputTokens: 0, outputTokens: 0 }))).toBe("AiOutputError: AI output rejected: bad_json");
  });

  it("төлбөр шалгах давтамж: эхний цагт минут тутам, өдөртөө 10 минут, дараа нь цаг тутам", () => {
    const c = (age: number, checked: number | null) => ({ createdAt: ago(age), wireCheckedAt: checked === null ? null : ago(checked) });
    expect(payCheckDue(c(5 * MIN, null), t0)).toBe(true);
    expect(payCheckDue(c(5 * MIN, 30_000), t0)).toBe(false);
    expect(payCheckDue(c(5 * MIN, MIN), t0)).toBe(true);
    expect(payCheckDue(c(3 * 60 * MIN, 5 * MIN), t0)).toBe(false);
    expect(payCheckDue(c(3 * 60 * MIN, 10 * MIN), t0)).toBe(true);
    expect(payCheckDue(c(48 * 60 * MIN, 30 * MIN), t0)).toBe(false);
    expect(payCheckDue(c(48 * 60 * MIN, 60 * MIN), t0)).toBe(true);
  });
});

describe("буцаалт — зөвхөн бичиг гараагүй захиалгад", () => {
  const base = { status: "FAILED", paidAt: t0, deliveredAt: null, refundedAt: null, test: false };
  it("төлсөн, бичиг гараагүй, буцаагаагүй бол л", () => {
    expect(isRefundable(base)).toBe(true);
    expect(isRefundable({ ...base, status: "NEEDS_REUPLOAD" })).toBe(true);
    expect(isRefundable({ ...base, deliveredAt: t0 })).toBe(false);
    expect(isRefundable({ ...base, status: "DONE" })).toBe(false);
    expect(isRefundable({ ...base, refundedAt: t0 })).toBe(false);
    expect(isRefundable({ ...base, paidAt: null })).toBe(false);
    expect(isRefundable({ ...base, test: true })).toBe(false);
  });
});

describe("захиалгын дугаар", () => {
  it("богино, утсаар хэлэхэд андуурагдах тэмдэгтгүй, id-аас үргэлж ижил гарна", () => {
    const n = orderNo("AbCdEf0123456789_-xyzQ");
    expect(n).toMatch(/^OS-[2-9A-HJKMNP-TV-Z]{6}$/);
    expect(orderNo("AbCdEf0123456789_-xyzQ")).toBe(n);
    const many = new Set(Array.from({ length: 3000 }, (_, i) => orderNo(`id-${i}`)));
    expect(many.size).toBeGreaterThan(2990);
  });
  it("дугаараас id-г гаргах боломжгүй (id нь төлбөрийн буцах хаягт байдаг)", () => {
    expect(orderNo("abcdef")).not.toContain("abcdef".toUpperCase());
  });
});
