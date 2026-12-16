import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PRINT_A4_CSS, PrintStyle } from "@/components/PrintStyle";

describe("PrintStyle — хэвлэлтийн CSS серверээс эвдрэлгүй", () => {
  it("«>» сонгогчийг &gt; болгохгүй (hydration алдаа, CSS эвдрэл)", () => {
    const html = renderToString(createElement(PrintStyle, { css: PRINT_A4_CSS }));
    expect(html).toContain("main .space-y-6 > *");
    expect(html).not.toContain("&gt;");
    expect(html.startsWith("<style>")).toBe(true);
  });

  it("A4, захын зай 20/15/20/30 мм", () => {
    expect(PRINT_A4_CSS).toContain("@page { size: A4; margin: 20mm 15mm 20mm 30mm; }");
  });
});
