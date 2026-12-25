import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PdfButtons } from "@/components/PdfButtons";
import { LetterDocument } from "@/components/gomdol/LetterDocument";
import { SAMPLE_V2_COURT, SAMPLE_V2_INPUT, SAMPLE_V2_ME, SAMPLE_V2_RESULT } from "@/components/gomdol/landing/sample-v2";
import { ClaimDocument } from "@/components/gomdol/v2/ClaimDocument";
import { claimModel, demandLetter, EMPTY_ME } from "@/lib/gomdol/v2/docs";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";
import { claimPdf, letterPdf, type FontStyle, type PdfDoc } from "@/lib/pdf/document";
import { cleanText, HEIGHT, layout, MARGIN, PAGE, type Fonts, type PdfPage } from "@/lib/pdf/layout";
import { makePdf } from "@/lib/pdf/make";
import { TrueTypeFont } from "@/lib/pdf/truetype";

/** Шаардлага, нэхэмжлэлийн PDF: хуудас дээрхтэй ижил текст, A4, хэвлэлтийн захын зай, хуудас хуваалт */

const DIR = "public/fonts/liberation-serif-2.1.5";
const file = { regular: "Regular", bold: "Bold", italic: "Italic" } as const;
const load = async (s: FontStyle) => new Uint8Array(await readFile(`${DIR}/LiberationSerif-${file[s]}.ttf`));
const font = (s: FontStyle) => new TrueTypeFont(new Uint8Array(readFileSync(`${DIR}/LiberationSerif-${file[s]}.ttf`)));
const fonts: Fonts = { regular: font("regular"), bold: font("bold"), italic: font("italic") };

const when = new Date("2026-12-25T04:00:00Z");
const long: ComplaintResultV2 = {
  ...SAMPLE_V2_RESULT,
  facts: Array.from({ length: 6 }, () => SAMPLE_V2_RESULT.facts).flat(),
};
const letter = (r = SAMPLE_V2_RESULT, me = SAMPLE_V2_ME) => demandLetter(r, me, when);
const claim = (r = SAMPLE_V2_RESULT, me = SAMPLE_V2_ME) => claimModel(r, SAMPLE_V2_INPUT, me, when, SAMPLE_V2_COURT);

const squash = (t: string) => t.normalize("NFC").replace(/\s+/g, "");
const pageText = (html: string) =>
  squash(
    html
      .replace(/<[^>]+>/g, "")
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&"),
  );
/** PDF-д зурагдсан текст, дугаар болон «гарын үсэг» тайлбаргүй (хуудсанд CSS-ээр зурагддаг) */
const drawn = (pages: PdfPage[]) => squash(pages.flatMap((p) => p.texts.filter((t) => t.text !== "гарын үсэг" && !/^\d+\.$/.test(t.text)).map((t) => t.text)).join(""));
const width = (t: PdfPage["texts"][number]) => fonts[t.style]!.width(t.text.trimEnd(), t.size) + Array.from(t.text.trimEnd()).length * t.letterSpacing;
/** Нэг өндөр дэх мөрүүд */
const lines = (p: PdfPage) => new Set(p.texts.map((t) => t.y.toFixed(1))).size;

afterEach(() => vi.unstubAllGlobals());

describe("PDF ба хуудас ижил", () => {
  it.each([
    ["богино", letter()],
    ["урт", letter(long)],
    ["мэдээлэл бөглөөгүй", letter(SAMPLE_V2_RESULT, EMPTY_ME)],
    ["и-мэйлтэй", letter(SAMPLE_V2_RESULT, { ...SAMPLE_V2_ME, email: "saraa@example.mn" })],
  ])("шаардлага, %s — бүх текст, дарааллаараа", (_, m) => {
    expect(drawn(layout(letterPdf(m).blocks, fonts))).toBe(pageText(renderToStaticMarkup(createElement(LetterDocument, { m }))));
  });

  it.each([
    ["богино", claim()],
    ["урт", claim(long)],
    ["мэдээлэл бөглөөгүй", claim(SAMPLE_V2_RESULT, EMPTY_ME)],
    ["бүх нэмэлт талбартай", claim(SAMPLE_V2_RESULT, { ...SAMPLE_V2_ME, rd: "АА00000000", email: "saraa@example.mn" })],
  ])("нэхэмжлэл, %s — бүх текст, дарааллаараа", (_, m) => {
    expect(drawn(layout(claimPdf(m).blocks, fonts))).toBe(pageText(renderToStaticMarkup(createElement(ClaimDocument, { m }))));
  });

  it("зай нь globals.css-ийн хэвлэлттэй ижил", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const rule = (selector: string) => css.slice(css.indexOf(`\n${selector} {`), css.indexOf("}", css.indexOf(`\n${selector} {`)));
    expect(css).toContain("font-size: 12pt");
    expect(rule(".doc-sheet")).toContain("line-height: 1.5");
    expect(rule(".doc-title")).toContain("margin-top: 2.5em");
    expect(rule(".doc-title")).toContain("letter-spacing: 0.18em");
    expect(rule(".doc-subject")).toContain("margin-top: 1.5em");
    expect(rule(".doc-body p")).toContain("text-indent: 2.5em");
    expect(rule(".doc-body ol,\n.doc-attach ol")).toContain("padding-left: 4.5em");
    expect(rule(".doc-section ol")).toContain("padding-left: 2.5em");
    expect(rule(".doc-sign")).toContain("margin-top: 3.5em");
    expect(rule(".doc-sign-line")).toContain("width: 9em");
  });
});

describe("хуудаслалт", () => {
  const docs: [string, PdfDoc][] = [
    ["шаардлага", letterPdf(letter(long))],
    ["нэхэмжлэл", claimPdf(claim(long))],
  ];

  it("захын зай хэвлэлтийнхтэй ижил: 20/15/20/30 мм", () => {
    const mm = (n: number) => Math.round((n * 25.4) / 72);
    expect([MARGIN.top, MARGIN.right, MARGIN.bottom, MARGIN.left].map(mm)).toEqual([20, 15, 20, 30]);
  });

  it.each(docs)("%s: олон хуудас, юу ч захаас гарахгүй", (_, doc) => {
    const pages = layout(doc.blocks, fonts);
    expect(pages.length).toBeGreaterThan(1);
    for (const t of pages.flatMap((p) => p.texts)) {
      expect(t.x).toBeGreaterThanOrEqual(MARGIN.left - 0.01);
      expect(t.x + width(t)).toBeLessThanOrEqual(PAGE.width - MARGIN.right + 0.01);
      expect(t.y).toBeGreaterThan(MARGIN.top);
      expect(t.y).toBeLessThan(PAGE.height - MARGIN.bottom);
    }
  });

  it("текст ямар ч урттай байсан гарчиг, гарын үсэг ганцаараа үлдэхгүй", () => {
    for (let n = 0; n < 60; n++) {
      const facts = [...SAMPLE_V2_RESULT.facts, ...Array.from({ length: n }, () => "Нэг мөр нэмэлт баримт.")];
      const m = claim({ ...SAMPLE_V2_RESULT, facts });
      const pages = layout(claimPdf(m).blocks, fonts);
      const headings = new Set([...m.sections.map((s) => `${s.heading}:`), ...m.parties.map((p) => `${p.role}:`)]);
      for (const p of pages) {
        const bottom = Math.max(...p.texts.map((t) => t.y));
        expect(p.texts.filter((t) => t.y === bottom && t.style === "bold" && headings.has(t.text))).toEqual([]);
      }
      const signed = pages.findIndex((p) => p.rules.length);
      expect(signed).toBe(pages.length - 1);
      // Гарын үсэг, тайлбар, зүүлтээс гадна бичвэрийн дор хаяж нэг мөр
      expect(lines(pages[signed]!)).toBeGreaterThanOrEqual(4);
    }
  });

  it("маш урт үг, урт нэр таслагдаж багтана, үсэг алга болохгүй", () => {
    const word = "https://example.mn/" + "а".repeat(400);
    const me = { ...SAMPLE_V2_ME, givenName: "Ө".repeat(100), address: "Ү".repeat(300) };
    for (const [doc, html] of [
      [letterPdf(letter({ ...SAMPLE_V2_RESULT, facts: [word] }, me)), renderToStaticMarkup(createElement(LetterDocument, { m: letter({ ...SAMPLE_V2_RESULT, facts: [word] }, me) }))],
      [claimPdf(claim({ ...SAMPLE_V2_RESULT, facts: [word] }, me)), renderToStaticMarkup(createElement(ClaimDocument, { m: claim({ ...SAMPLE_V2_RESULT, facts: [word] }, me) }))],
    ] as const) {
      const pages = layout(doc.blocks, fonts);
      expect(drawn(pages)).toBe(pageText(html));
      for (const t of pages.flatMap((p) => p.texts)) expect(t.x + width(t)).toBeLessThanOrEqual(PAGE.width - MARGIN.right + 0.01);
    }
  });

  it("мөр хуудаснаас урт бүлэг ч тасрахгүй", () => {
    const blocks = Array.from({ length: 80 }, (_, i) => ({ kind: "text" as const, text: `Мөр ${i}`, before: 0, keepNext: true }));
    const pages = layout(blocks, fonts);
    expect(pages.length).toBe(Math.ceil((80 * 18) / HEIGHT));
    expect(pages.flatMap((p) => p.texts)).toHaveLength(80);
  });
});

describe("фонт", () => {
  it("монгол кирилл, тэмдэгтүүд гурван хэлбэрт бүгд бий", () => {
    const all = "АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмноөпрстуүфхцчшщъыьэюя0123456789₮«»№–—„“”…()[]/.,:;!?%+-\u00a0";
    for (const f of Object.values(fonts)) expect([...all].filter((c) => !f.glyphId(c.codePointAt(0)!))).toEqual([]);
  });

  it("цөөлсөн фонтод хэрэгтэй дүрс хэвээр, дугаар нь өөрчлөгдөөгүй", () => {
    const f = fonts.regular!;
    const small = f.prune([..."ӨөҮүЙй₮№"].map((c) => c.codePointAt(0)!));
    expect(small.length).toBeLessThan(120_000);
    const v = new DataView(small.buffer);
    let sum = 0;
    for (let i = 0; i < small.length; i += 4) sum = (sum + v.getUint32(i)) >>> 0;
    expect(sum).toBe(0xb1b0afba);
  });

  it("лицензийн файл хажууд нь", () => expect(readFileSync(`${DIR}/LICENSE.txt`, "utf8")).toContain("SIL OPEN FONT LICENSE Version 1.1"));

  it("хуулсан текстийн задарсан «й», «ё», нуугдмал тэмдэгт цэвэрлэгдэнэ", () => {
    expect(cleanText(" хии\u0306д \n е\u0308 а\u200bб\u00ad ")).toBe("хийд ё аб");
  });
});

describe("файл", () => {
  it("A4 хуудастай, жижиг файл; нэр, гарчигт хувийн мэдээлэл алга", async () => {
    for (const [doc, name] of [
      [letterPdf(letter(long)), "Shaardlaga-2026-12-25.pdf"],
      [claimPdf(claim(long)), "Nehemjlel-2026-12-25.pdf"],
    ] as const) {
      expect(doc.fileName).toBe(name);
      const { bytes, missing } = await makePdf(doc, load);
      expect(missing).toEqual([]);
      expect(bytes.length).toBeLessThan(200_000);
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBe(layout(doc.blocks, fonts).length);
      expect(pdf.getPage(0).getSize().width).toBeCloseTo(595.28, 1);
      expect(pdf.getPage(0).getSize().height).toBeCloseTo(841.89, 1);
      expect(pdf.getTitle()).not.toMatch(/Сарангэрэл|Гэрэлт/);
    }
  });

  it("фонтод байхгүй тэмдэгтийг хэлнэ", async () => {
    const { missing } = await makePdf(letterPdf(letter({ ...SAMPLE_V2_RESULT, facts: ["Баярлалаа 😀"] })), load);
    expect(missing).toEqual(["😀"]);
  });

  it("сүлжээгээр зөвхөн фонт татна: бичгийн агуулга хүсэлтэд орохгүй, унасан фонтыг дахин татна", async () => {
    let down = true;
    const get = vi.fn(async (url: string, init?: RequestInit) => {
      expect(init).toBeUndefined();
      expect(url).toMatch(/^\/fonts\/liberation-serif-2\.1\.5\/LiberationSerif-(Regular|Bold|Italic)\.ttf$/);
      return down ? new Response("", { status: 503 }) : new Response(await readFile(`public${url}`));
    });
    vi.stubGlobal("fetch", get);
    await expect(makePdf(letterPdf(letter()))).rejects.toThrow();
    down = false;
    await makePdf(letterPdf(letter()));
    await makePdf(claimPdf(claim()));
    expect(get).toHaveBeenCalledTimes(6);
  });
});

describe("товчнууд", () => {
  it("серверээс «PDF татах» ирнэ; «Илгээх» зөвхөн утас дэмжвэл хөтөч дээр", () => {
    const html = renderToStaticMarkup(createElement(PdfButtons, { doc: letterPdf(letter()) }));
    expect(html).toContain("PDF татах");
    expect(html).not.toContain("Илгээх");
    expect(html).toContain("no-print");
  });

  it("«Хэвлэх / PDF» товч хэвээр; pdf-lib, фонт зөвхөн дарахад ачаална", () => {
    for (const f of ["components/gomdol/v2/ResultV2.tsx", "components/gomdol/LetterView.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src).toContain("window.print()");
      expect(src).toContain("Хэвлэх / PDF");
      expect(src).not.toMatch(/from "(pdf-lib|@\/lib\/pdf\/(make|layout|truetype))"/);
    }
    const buttons = readFileSync("components/PdfButtons.tsx", "utf8");
    expect(buttons).toContain('await import("@/lib/pdf/make")');
    expect(buttons).not.toMatch(/from "(pdf-lib|@\/lib\/pdf\/(make|layout|truetype))"/);
  });
});
