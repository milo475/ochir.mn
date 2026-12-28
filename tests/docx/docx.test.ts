import { createElement } from "react";
import { crc32 as nodeCrc } from "node:zlib";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { LetterDocument } from "@/components/gomdol/LetterDocument";
import { SAMPLE_V2_COURT, SAMPLE_V2_INPUT, SAMPLE_V2_ME, SAMPLE_V2_RESULT } from "@/components/gomdol/landing/sample-v2";
import { ClaimDocument } from "@/components/gomdol/v2/ClaimDocument";
import { PdfButtons } from "@/components/PdfButtons";
import { docxName, documentXml, makeDocx } from "@/lib/docx/make";
import { crc32 } from "@/lib/docx/zip";
import { claimModel, demandLetter, EMPTY_ME } from "@/lib/gomdol/v2/docs";
import { claimPdf, contractPdf, letterPdf, type PdfDoc } from "@/lib/pdf/document";
import { FULL_ANSWERS, make } from "../bichuuleh/fixtures";
import { buildContract } from "@/lib/bichuuleh/build";

const when = new Date("2026-12-25T04:00:00Z");
const letter = demandLetter(SAMPLE_V2_RESULT, SAMPLE_V2_ME, when);
const claim = claimModel(SAMPLE_V2_RESULT, SAMPLE_V2_INPUT, SAMPLE_V2_ME, when, SAMPLE_V2_COURT);
const blank = { name: "", rd: "", address: "", phone: "" };
const contract = buildContract(make(FULL_ANSWERS), [], { place: "", date: "2027-01-09", a: blank, b: blank, extra: {} });

const plain = (xml: string) =>
  xml
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/гарын үсэг/g, "")
    .normalize("NFC")
    .replace(/_{5,}/g, "")
    .replace(/\s+/g, "");
/** CSS-ээр зурдаг жагсаалтын дугааргүй */
const word = (d: PdfDoc) => plain(documentXml(d).replace(/<w:r><w:t[^>]*>\d+\.<\/w:t><\/w:r><w:r><w:tab\/><\/w:r>/g, ""));

/** Zip-ийн файлууд (шахалтгүй) — эхлэл, хэмжээ, CRC-г төгсгөлийн жагсаалттай нь тулгана */
function unzip(b: Uint8Array): Record<string, string> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const end = b.length - 22;
  expect(v.getUint32(end, true)).toBe(0x06054b50);
  let at = v.getUint32(end + 16, true);
  const out: Record<string, string> = {};
  for (let i = 0; i < v.getUint16(end + 10, true); i += 1) {
    expect(v.getUint32(at, true)).toBe(0x02014b50);
    const [crc, size, nameLen, local] = [v.getUint32(at + 16, true), v.getUint32(at + 24, true), v.getUint16(at + 28, true), v.getUint32(at + 42, true)];
    const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nameLen));
    expect(v.getUint32(local, true)).toBe(0x04034b50);
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const data = b.subarray(start, start + size);
    expect(nodeCrc(data)).toBe(crc);
    out[name] = new TextDecoder().decode(data);
    at += 46 + nameLen;
  }
  expect(at).toBe(end);
  return out;
}
/** Нээсэн мөчир бүр дарааллаараа хаагдсан */
function wellFormed(xml: string) {
  const stack: string[] = [];
  for (const [, close, name, self] of xml.matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) {
    if (close) expect(stack.pop()).toBe(name);
    else if (!self) stack.push(name!);
  }
  expect(stack).toEqual([]);
}

describe("Word файл", () => {
  it("хуудас дээрхтэй ижил текст, дарааллаараа: шаардлага, нэхэмжлэл", () => {
    expect(word(letterPdf(letter))).toBe(plain(renderToStaticMarkup(createElement(LetterDocument, { m: letter }))));
    expect(word(claimPdf(claim))).toBe(plain(renderToStaticMarkup(createElement(ClaimDocument, { m: claim }))));
  });

  it("гэрээний бүх заалт орно, хавсралт шинэ хуудаснаас", () => {
    const xml = documentXml(contractPdf(contract, "2027.01.09"));
    const text = plain(xml);
    for (const s of contract.sections) for (const c of s.clauses) expect(text).toContain(plain(c.text.replace(/&/g, "&amp;")));
    expect(plain(renderToStaticMarkup(createElement(ContractDocument, { m: contract })))).not.toBe("");
    expect(xml.match(/<w:pageBreakBefore\/>/g)).toHaveLength(contract.attachments.length);
    expect(contract.attachments.length).toBeGreaterThan(0);
  });

  it("зөв zip, зөв XML", () => {
    for (const d of [letterPdf(letter), claimPdf(claim), contractPdf(contract, "2027.01.09"), letterPdf(demandLetter(SAMPLE_V2_RESULT, EMPTY_ME, when))]) {
      const files = unzip(makeDocx(d));
      expect(Object.keys(files)).toEqual(["[Content_Types].xml", "_rels/.rels", "docProps/core.xml", "word/_rels/document.xml.rels", "word/styles.xml", "word/document.xml"]);
      Object.values(files).forEach(wellFormed);
    }
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("хүний бичсэн тусгай тэмдэгт файлыг эвдэхгүй", () => {
    const xml = documentXml({ title: "a", fileName: "a.pdf", blocks: [{ kind: "text", text: 'А & Б <w:p> "ишлэл" \u0007\ud800 ]]> 😀', before: 0 }] });
    expect(xml).toContain("А &amp; Б &lt;w:p&gt; &quot;ишлэл&quot;  ]]&gt; 😀");
    wellFormed(xml);
  });

  it("файлын нэр: төрөл, огноо л — хувийн мэдээлэлгүй", () => {
    expect(docxName(letterPdf(letter))).toBe("Shaardlaga-2026-12-25.docx");
  });

  it("товч PDF-ийн хажууд", () => {
    expect(renderToStaticMarkup(createElement(PdfButtons, { doc: letterPdf(letter) }))).toContain("Word татах");
  });
});
