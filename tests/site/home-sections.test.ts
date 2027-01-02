import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";
import { sampleReport } from "@/components/geree/landing/sample";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import { COURTS_SOURCE } from "@/lib/gomdol/v2/courts";
import { FEE_SOURCE, courtFeeMnt, feeEstimate } from "@/lib/gomdol/v2/fee";

const home = renderToStaticMarkup(await HomePage());
const text = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
const section = (id: string) => new RegExp(`<section[^>]*aria-labelledby="${id}"[\\s\\S]*?</section>`).exec(home)?.[0] ?? "";

describe("feeEstimate — тооцоолуурт бичсэн дүнгээс", () => {
  it.each([
    ["5 000 000", 5_000_000],
    ["5000000₮", 5_000_000],
    ["450,000 төгрөг", 450_000],
  ])("«%s»", (raw, value) => {
    expect(feeEstimate(raw)).toEqual({ valueMnt: value, feeMnt: courtFeeMnt(value) });
  });

  it("хоосон, тэг, тоо биш, хэт том дүнд тооцоо гаргахгүй", () => {
    for (const raw of ["", "  ", "0", "мянга", "-5000", "12.5", "9".repeat(20)]) expect(feeEstimate(raw), raw).toBeNull();
  });
});

describe("нүүр: шүүхийн хураамжийн тооцоолуур", () => {
  const s = section("fee-h");
  it("нээгдэхдээ жишээ дүнгийн үр дүнтэй, эх сурвалж, огноотой", () => {
    expect(s).toMatch(/<input[^>]*id="fee-amount"/);
    expect(text(s)).toContain("5 000 000₮");
    expect(text(s)).toContain("94 950₮");
    expect(s).toContain(FEE_SOURCE.url);
    expect(text(s)).toContain(FEE_SOURCE.checked.replaceAll("-", "."));
  });

  it("эцсийн дүн биш гэдгийг, ажил олгогчтой маргаан өөр гэдгийг хэлнэ", () => {
    expect(text(s)).toMatch(/шүүх эцэслэн тогтоо/i);
    expect(text(s)).toMatch(/ажил олгогчтой/i);
  });
});

describe("нүүр: нэг заалтын өмнө, дараа", () => {
  const s = text(section("fix-h"));
  it("жишээ тайлангийн ишлэл, хуулийн эх, санал болгосон үгийг яг хэвээр нь", async () => {
    const r = await sampleReport();
    const f = r.items.find((x) => x.id === "penalty.daily")!;
    expect(s).toContain(r.reading.clauses.find((c) => f.clauses.includes(c.id))!.quote.replace(/^[\d.]+\s*/, ""));
    expect(s).toContain(f.law.flatMap((ref) => r.laws[ref]!.paragraphs).find((p) => p.num === "232.6")!.text);
    expect(s).toContain(f.text!);
    expect(s).toMatch(/зохиомол/);
  });

  it("мөнгөний зөрүү зөв: 1 200 000₮, 30 хоног, 1% ба 0,5%", () => {
    expect(s).toContain("360 000₮");
    expect(s).toContain("180 000₮");
  });
});

describe("нүүр: хуулиуд", () => {
  it("ашигладаг хууль бүр legalinfo.mn-ийн албан ёсны хуудас руу холбоостой", () => {
    const s = section("laws-h");
    const urls = [...LAW_SOURCES.map((l) => l.url), FEE_SOURCE.url, COURTS_SOURCE.url];
    for (const u of urls) expect(s).toContain(`href="${u}"`);
    expect(s.match(/target="_blank" rel="noopener noreferrer"/g)).toHaveLength(urls.length);
  });
});

describe("нүүр: гарчиг", () => {
  it("h1 нэг", () => expect(home.match(/<h1/g)).toHaveLength(1));
});
