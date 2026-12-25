import { PDFDocument, rgb, setCharacterSpacing } from "pdf-lib";
import type { FontStyle, PdfDoc } from "./document";
import { INK, layout, PAGE, type Fonts } from "./layout";
import { TrueTypeFont } from "./truetype";

/**
 * Бичгийн PDF файлыг хөтөч дээр үүсгэнэ. Сүлжээгээр зөвхөн фонтын файл ТАТНА — бичгийн текст, нэр, хаяг хаашаа ч
 * явахгүй. Энэ модуль pdf-lib-тэй тул зөвхөн товч дарахад ачаална (components/PdfButtons.tsx).
 */

const STYLES: FontStyle[] = ["regular", "bold", "italic"];
const FILE = { regular: "Regular", bold: "Bold", italic: "Italic" } as const;
/** Liberation Serif — Times New Roman-тай ижил хэмжээтэй, нээлттэй (OFL) фонт; лиценз нь хажууд нь */
const FONT_DIR = "/fonts/liberation-serif-2.1.5";

export type LoadFont = (style: FontStyle) => Promise<Uint8Array>;

const loaded = new Map<FontStyle, Promise<Uint8Array>>();

const fetchFont: LoadFont = (style) => {
  const known = loaded.get(style);
  if (known) return known;
  const p = (async () => {
    const r = await fetch(`${FONT_DIR}/LiberationSerif-${FILE[style]}.ttf`);
    if (!r.ok) throw new Error(`Font ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  })();
  loaded.set(style, p);
  // Сүлжээ тасарсан бол дараагийн даралтад дахин татна
  p.catch(() => loaded.delete(style));
  return p;
};

export interface MadePdf {
  bytes: Uint8Array;
  /** Фонтод байхгүй тэмдэгт (ж: эможи) — хүнд хэлнэ */
  missing: string[];
}

export async function makePdf(doc: PdfDoc, loadFont: LoadFont = fetchFont): Promise<MadePdf> {
  const wanted = STYLES.filter((s) => s !== "italic" || doc.blocks.some((b) => b.kind === "text" && b.style === s));
  const fonts: Fonts = {};
  await Promise.all(wanted.map(async (s) => void (fonts[s] = new TrueTypeFont(await loadFont(s)))));

  const pages = layout(doc.blocks, fonts);
  const texts = pages.flatMap((p) => p.texts);

  const pdf = await PDFDocument.create();
  pdf.setTitle(doc.title);
  pdf.setLanguage("mn");
  pdf.setCreator("ochirservice.com");
  pdf.setProducer("ochirservice.com");

  const missing = new Set<string>();
  const embedded = {} as Record<FontStyle, Awaited<ReturnType<typeof pdf.embedFont>>>;
  for (const style of wanted) {
    const font = fonts[style]!;
    const used = new Set<string>();
    for (const t of texts) if (t.style === style) for (const ch of t.text) used.add(ch);
    for (const ch of used) if (!font.glyphId(ch.codePointAt(0)!)) missing.add(ch);
    const codePoints = [...used].map((ch) => ch.codePointAt(0)!);
    // pdf-lib-ийн fontkit-ээс хэрэглэдэг хэсэг нь л forPdfLib-д бий
    const fontkit = { create: () => font.forPdfLib(codePoints) } as unknown as Parameters<typeof pdf.registerFontkit>[0];
    pdf.registerFontkit(fontkit);
    embedded[style] = await pdf.embedFont(font.prune(codePoints), { customName: `OCHIR${style[0]!.toUpperCase()}+LiberationSerif-${FILE[style]}` });
  }

  for (const p of pages) {
    const page = pdf.addPage([PAGE.width, PAGE.height]);
    for (const t of p.texts) {
      if (t.letterSpacing) page.pushOperators(setCharacterSpacing(t.letterSpacing));
      page.drawText(t.text, { x: t.x, y: PAGE.height - t.y, size: t.size, font: embedded[t.style], color: rgb(t.grey, t.grey, t.grey) });
      if (t.letterSpacing) page.pushOperators(setCharacterSpacing(0));
    }
    for (const l of p.rules) {
      const y = PAGE.height - l.y;
      page.drawLine({ start: { x: l.x, y }, end: { x: l.x + l.width, y }, thickness: 0.75, dashArray: [0.75, 1.5], color: rgb(INK, INK, INK) });
    }
  }
  return { bytes: await pdf.save(), missing: [...missing] };
}
