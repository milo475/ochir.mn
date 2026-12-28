import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { attention, explainError, type OwedOrder } from "@/lib/admin/attention";
import { usesNonce } from "@/lib/csp";
import { orderNo } from "@/lib/order-no";

const now = new Date("2026-12-23T04:00:00Z");
const ago = (min: number) => new Date(now.getTime() - min * 60_000);
const o = (x: Partial<OwedOrder>): OwedOrder => ({ id: "a", svc: "geree", status: "READING", paidAt: ago(60), createdAt: ago(70), attempts: 1, resubmits: 0, error: null, priceMnt: 15000, ...x });

describe("«Анхаарах»", () => {
  it("төлсөн ч бичиг гараагүйг чухлаар нь эрэмбэлнэ: таараагүй төлбөр, зогссон, саатсан, хэрэглэгч хүлээж буй", () => {
    const list = attention(
      [
        o({ id: "wait", status: "NEEDS_REUPLOAD" }),
        o({ id: "slow", status: "ANALYZING", attempts: 4, error: "APIError 529" }),
        o({ id: "stop", status: "FAILED", error: "AiOutputError: x" }),
        o({ id: "pay", status: "AWAITING_PAYMENT", paidAt: null, error: "PaymentMismatch" }),
      ],
      now,
    );
    expect(list.map((x) => [x.id, x.kind])).toEqual([
      ["pay", "mismatch"],
      ["stop", "stopped"],
      ["slow", "delayed"],
      ["wait", "customer"],
    ]);
    expect(list[1]!.orderNo).toBe(orderNo("stop"));
  });

  it("дөнгөж төлсөн, хэвийн ажиллаж байгааг энд гаргахгүй; 10 минут хэтэрвэл гаргана", () => {
    expect(attention([o({ paidAt: ago(3) })], now)).toEqual([]);
    expect(attention([o({ paidAt: ago(11) })], now)).toHaveLength(1);
    expect(attention([o({ paidAt: ago(4), attempts: 3, error: "APIError 500" })], now)).toHaveLength(1);
  });

  it("алдааг ойлгомжтой хэлнэ, юу хийхийг хэлнэ", () => {
    expect(explainError("AnthropicAccount 400")).toMatch(/үлдэгдл/);
    expect(explainError("OverloadedError 529")).toMatch(/түр завгүй/);
    expect(explainError("APIConnectionError")).toMatch(/холболт/);
    expect(explainError("AiOutputError: AI output rejected: refusal")).toMatch(/AI ашиглах боломжтой хариу/);
    expect(explainError("LawLibraryIncomplete")).toMatch(/Хуулийн сан/);
    expect(explainError("Something")).toContain("Something");
    expect(explainError(null)).toBe("");
  });
});

describe("админ хуудас", () => {
  it("/admin/orlogo хатуу CSP-тэй, нүүрнээс нээгдэнэ", () => {
    expect(usesNonce("/admin/orlogo")).toBe(true);
    expect(readFileSync(new URL("../../app/admin/page.tsx", import.meta.url), "utf8")).toContain('"/admin/orlogo"');
  });

  it("захиалга өөрчлөх үйлдэл бүр эхлээд админ эсэхийг шалгана", () => {
    const src = readFileSync(new URL("../../app/admin/order-actions.ts", import.meta.url), "utf8");
    const fns = src.split(/export async function /).slice(1);
    expect(fns.map((f) => f.slice(0, f.indexOf("(")))).toEqual(["retryOrder", "refundOrder", "undoRefundOrder", "acceptOrder", "newLink"]);
    for (const f of fns) expect(f).toMatch(/^\w+\(form: FormData\) \{\n\s+if \(!\(await isAdmin\(\)\)\) redirect\("\/admin"\);/);
  });

  it("гэрээ, гомдлын агуулгыг админ хуудас уншдаггүй", () => {
    for (const p of ["app/admin/page.tsx", "app/admin/orlogo/page.tsx", "app/admin/geree/page.tsx", "app/admin/gomdol/page.tsx", "app/admin/bichuuleh/page.tsx", "app/admin/FindPaid.tsx", "lib/admin/attention.ts", "lib/admin/find-paid.ts", "lib/admin/money.ts"]) {
      expect(readFileSync(new URL(`../../${p}`, import.meta.url), "utf8")).not.toMatch(/\.(transcript|report|result|input|pendingInput|context)\b/);
    }
  });
});
