import type { FontStyle, PdfBlock, PdfDoc } from "@/lib/pdf/document";
import { cleanText, MARGIN, PAGE } from "@/lib/pdf/layout";
import { zip } from "./zip";

/**
 * Бичгийн Word (.docx) файл — PDF-тэй нэг загвараас (lib/pdf/document.ts), ижил хэмжээ, зайтай: A4, 12pt, 1.5 мөр.
 * Хүн өөрөө засах боломжтой. Файл хөтөч дээр үүснэ, бичиг хаашаа ч явахгүй. Товч дарахад л ачаална.
 */

export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const docxName = (doc: PdfDoc) => doc.fileName.replace(/\.pdf$/, ".docx");

/** Word-ийн нэгж: 1pt = 20 */
const tw = (pt: number) => Math.round(pt * 20);
const EM = 12;
const em = (n: number) => tw(n * EM);
const WIDTH = PAGE.width - MARGIN.left - MARGIN.right;

const escape = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** XML-д хориотой тэмдэгт үлдэхгүй (cleanText нь \p{Cc}-г хасна; хагас surrogate-ийг энд) */
const safe = (t: string) => escape(cleanText(t).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]|[\ufffe\uffff]/g, ""));

interface RunStyle {
  style?: FontStyle;
  /** Хагас pt-ээр биш, pt-ээр */
  size?: number;
  spacing?: number;
  grey?: string;
}
function run(text: string, s: RunStyle = {}): string {
  const props = [
    s.style === "bold" ? "<w:b/>" : "",
    s.style === "italic" ? "<w:i/>" : "",
    s.grey ? `<w:color w:val="${s.grey}"/>` : "",
    s.spacing ? `<w:spacing w:val="${tw(s.spacing)}"/>` : "",
    s.size ? `<w:sz w:val="${s.size * 2}"/><w:szCs w:val="${s.size * 2}"/>` : "",
  ].join("");
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}<w:t xml:space="preserve">${safe(text)}</w:t></w:r>`;
}
const TAB = "<w:r><w:tab/></w:r>";

interface ParagraphStyle {
  before?: number;
  align?: "left" | "center" | "justify";
  keepNext?: boolean;
  /** Бүгд em-ээр */
  indent?: number;
  left?: number;
  hanging?: number;
  tabs?: { at: number; align: "left" | "right" }[];
  size?: number;
  pageBreakBefore?: boolean;
}
/** Мөчрүүдийн дараалал нь стандартынх (CT_PPr) — өөрчилбөл Word «файл эвдэрсэн» гэнэ */
function paragraph(content: string, p: ParagraphStyle = {}): string {
  const ind = [p.left ? `w:left="${em(p.left)}"` : "", p.hanging ? `w:hanging="${em(p.hanging)}"` : p.indent ? `w:firstLine="${em(p.indent)}"` : ""].filter(Boolean).join(" ");
  const props = [
    p.keepNext ? "<w:keepNext/>" : "",
    p.pageBreakBefore ? "<w:pageBreakBefore/>" : "",
    p.tabs?.length ? `<w:tabs>${p.tabs.map((t) => `<w:tab w:val="${t.align}" w:pos="${tw(t.at)}"/>`).join("")}</w:tabs>` : "",
    p.before ? `<w:spacing w:before="${tw(p.before * (p.size ?? EM))}"/>` : "",
    ind ? `<w:ind ${ind}/>` : "",
    p.align && p.align !== "left" ? `<w:jc w:val="${p.align === "justify" ? "both" : "center"}"/>` : "",
  ].join("");
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${content}</w:p>`;
}

/** Дээд хэсэг: хүрээгүй хоёр багана */
function head(b: Extract<PdfBlock, { kind: "head" }>): string {
  const col = tw(WIDTH / 2);
  const cell = (inner: string) => `<w:tc><w:tcPr><w:tcW w:w="${col}" w:type="dxa"/></w:tcPr>${inner}</w:tc>`;
  const left = b.left.map((l) => paragraph(run(l.text, { style: l.style }), { before: l.before })).join("");
  return (
    `<w:tbl><w:tblPr><w:tblW w:w="${col * 2}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="${em(1)}" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
    `<w:tblGrid><w:gridCol w:w="${col}"/><w:gridCol w:w="${col}"/></w:tblGrid><w:tr>${cell(left)}${cell(paragraph(run(b.right, { style: "bold" })))}</w:tr></w:tbl>`
  );
}

const SIGN_LINE = "______________________";

function block(b: PdfBlock, pageBreakBefore: boolean): string {
  switch (b.kind) {
    case "break":
      return "";
    case "head":
      return head(b);
    case "split":
      return paragraph(run(b.left) + TAB + run(b.right), { before: b.before, tabs: [{ at: WIDTH, align: "right" }], keepNext: true });
    case "pair": {
      const at = 11.6;
      return paragraph(run(b.label) + TAB + run(b.value), { before: b.before, left: at, hanging: at - 2.5, tabs: [{ at: at * EM, align: "left" }], keepNext: b.keepNext });
    }
    case "sign":
      return (
        paragraph(run(`${b.role}: ${SIGN_LINE} /${cleanText(b.name)}/`), { before: b.before ?? 3.5, align: "center", keepNext: true }) +
        paragraph(run("гарын үсэг", { size: 8, grey: "666666" }), { align: "center", size: 8 })
      );
    case "text": {
      const hanging = b.marker ? Math.min(b.left ?? 0, 2.6) : undefined;
      const size = b.small ? 9 : undefined;
      return paragraph((b.marker ? run(b.marker) + TAB : "") + run(b.text, { style: b.style, spacing: b.letterSpacing ? b.letterSpacing * EM : undefined, size, grey: b.small ? "555555" : undefined }), {
        before: b.before,
        align: b.align,
        keepNext: b.keepNext,
        indent: b.indent,
        left: b.left,
        hanging,
        size,
        pageBreakBefore,
      });
    }
  }
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG = "http://schemas.openxmlformats.org/package/2006";

export function documentXml(doc: PdfDoc): string {
  const body = doc.blocks.map((b, i) => block(b, doc.blocks[i - 1]?.kind === "break")).join("");
  const page =
    `<w:sectPr><w:pgSz w:w="${tw(PAGE.width)}" w:h="${tw(PAGE.height)}"/>` +
    `<w:pgMar w:top="${tw(MARGIN.top)}" w:right="${tw(MARGIN.right)}" w:bottom="${tw(MARGIN.bottom)}" w:left="${tw(MARGIN.left)}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
  return `${XML}<w:document ${W}><w:body>${body}${page}</w:body></w:document>`;
}

const STYLES =
  `${XML}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr>` +
  `<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="${EM * 2}"/><w:szCs w:val="${EM * 2}"/><w:lang w:val="mn-MN"/>` +
  `</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:widowControl/><w:spacing w:before="0" w:after="0" w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
  `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`;

export function makeDocx(doc: PdfDoc): Uint8Array {
  return zip([
    {
      name: "[Content_Types].xml",
      text:
        `${XML}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/word/document.xml" ContentType="${DOCX}.main+xml"/>` +
        `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
        `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      text:
        `${XML}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/>` +
        `<Relationship Id="rId2" Type="${PKG}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    },
    {
      name: "docProps/core.xml",
      text: `${XML}<cp:coreProperties xmlns:cp="${PKG}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${safe(doc.title)}</dc:title></cp:coreProperties>`,
    },
    { name: "word/_rels/document.xml.rels", text: `${XML}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/></Relationships>` },
    { name: "word/styles.xml", text: STYLES },
    { name: "word/document.xml", text: documentXml(doc) },
  ]);
}
