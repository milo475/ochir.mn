import { PRINT_A4_CSS } from "@/components/PrintStyle";
import type { FontStyle, PdfBlock } from "./document";
import type { TrueTypeFont } from "./truetype";

/**
 * Бичгийг A4 хуудаснууд дээр байрлуулна: мөр таслах, хоёр талаас тэгшлэх, хуудас хуваах. Хэмжээ pt-ээр.
 * Дүрэм нь хөтчийн хэвлэлттэй адил (globals.css): 12pt үсэг, 1.5 мөр, эхний, сүүлийн мөр ганцаараа үлдэхгүй.
 */

const MM = 72 / 25.4;
export const PAGE = { width: 210 * MM, height: 297 * MM };

/** Захын зайг хэвлэлтийн CSS-ээс (@page) уншина — хоёр газар бичихгүй */
export const MARGIN = (() => {
  const m = /@page \{[^}]*margin: (\d+)mm (\d+)mm (\d+)mm (\d+)mm/.exec(PRINT_A4_CSS);
  if (!m) throw new Error("@page margin not found");
  const [top, right, bottom, left] = m.slice(1).map((x) => Number(x) * MM) as [number, number, number, number];
  return { top, right, bottom, left };
})();

const EM = 12;
const LEADING = 1.5;
const WIDTH = PAGE.width - MARGIN.left - MARGIN.right;
export const HEIGHT = PAGE.height - MARGIN.top - MARGIN.bottom;

export const INK = 0x11 / 255;
const GREY = { footnote: 0x55 / 255, caption: 0x66 / 255 };

export type Fonts = Partial<Record<FontStyle, TrueTypeFont>>;

export interface TextItem {
  text: string;
  x: number;
  /** Дээрээс суурь шугам хүртэл */
  y: number;
  style: FontStyle;
  size: number;
  grey: number;
  letterSpacing: number;
}
export interface RuleItem {
  x: number;
  y: number;
  width: number;
}
/** Нэг хуудас — координат хуудасны зүүн дээд булангаас */
export interface PdfPage {
  texts: TextItem[];
  rules: RuleItem[];
}

interface Row {
  before: number;
  height: number;
  /** Дараагийн мөртэйгээ нэг хуудсанд */
  keep: boolean;
  /** Шинэ хуудаснаас эхэлнэ */
  fresh?: boolean;
  texts: TextItem[];
  rules: RuleItem[];
}

/**
 * Дэлгэц дээрхтэй адил: олон зай нэг болно, нуугдмал тэмдэгт алга. NFC — iPhone-оос хуулсан «й», «ё» нь хоёр
 * тэмдэгт байж болдог.
 */
export const cleanText = (t: string) =>
  t
    .normalize("NFC")
    .replace(/[ \t\r\n\f]+/g, " ")
    .replace(/[\p{Cc}\p{Cf}\ufe00-\ufe0f]/gu, "")
    .trim();

interface Piece {
  text: string;
  /** Өмнө нь зай бий */
  space: boolean;
}

/** Мөр таслаж болох хэсгүүд: зай, мөн үгийн доторх зураасны дараа («Мэдээлэл-технологи», «дүүрэг-н») */
const pieces = (text: string): Piece[] =>
  text.split(" ").flatMap((word) => word.split(/(?<=[\p{L}\p{N}]-)(?=\p{L})/u).map((t, i) => ({ text: t, space: i === 0 })));

interface Line {
  words: Piece[];
  width: number;
  last: boolean;
}

function breakLines(text: string, measure: (t: string) => number, max: number, indent = 0): Line[] {
  const space = measure(" ");
  const lines: Line[] = [];
  let words: Piece[] = [];
  let width = 0;
  const room = () => max - (lines.length ? 0 : indent);
  const flush = () => {
    lines.push({ words, width, last: false });
    words = [];
    width = 0;
  };
  for (const p of pieces(text)) {
    let rest = p.text;
    let w = measure(rest);
    if (words.length && width + (p.space ? space : 0) + w > room()) flush();
    // Мөрөнд багтахгүй урт үг (линк, код) — үсгээр нь хуваана, юу ч тасрахгүй
    while (w > room()) {
      const chars = Array.from(rest);
      let n = 1;
      while (n < chars.length && measure(chars.slice(0, n + 1).join("")) <= room()) n++;
      if (n === chars.length) break;
      words = [{ text: chars.slice(0, n).join(""), space: false }];
      width = measure(words[0]!.text);
      flush();
      rest = chars.slice(n).join("");
      w = measure(rest);
    }
    const spaced = p.space && words.length > 0;
    words.push({ text: rest, space: spaced });
    width += (spaced ? space : 0) + w;
  }
  flush();
  lines[lines.length - 1]!.last = true;
  return lines;
}

const plain = (l: Line) => l.words.map((w) => (w.space ? " " : "") + w.text).join("");

export function layout(blocks: PdfBlock[], fonts: Fonts): PdfPage[] {
  const font = (s: FontStyle) => {
    const f = fonts[s];
    if (!f) throw new Error(`Font ${s} is not loaded`);
    return f;
  };
  /** Мөрийн өндөр доторх суурь шугам (CSS line-height-тай адил голлоно) */
  const baseline = (style: FontStyle, size: number, height: number) => {
    const f = font(style);
    const up = (f.ascent / f.unitsPerEm) * size;
    const down = (-f.descent / f.unitsPerEm) * size;
    return (height - up - down) / 2 + up;
  };
  const item = (text: string, x: number, top: number, style: FontStyle = "regular", size = EM, height = size * LEADING): TextItem => ({
    text,
    x,
    y: top + baseline(style, size, height),
    style,
    size,
    grey: INK,
    letterSpacing: 0,
  });
  const width = (text: string, style: FontStyle = "regular", size = EM) => font(style).width(text, size);
  const wrap = (text: string, style: FontStyle, max: number) => breakLines(cleanText(text), (t) => width(t, style), max).map(plain);
  const LH = EM * LEADING;

  const rows: Row[] = [];
  for (const b of blocks) {
    if (b.kind === "break") {
      rows.push({ before: 0, height: 0, keep: true, fresh: true, texts: [], rules: [] });
    } else if (b.kind === "split") {
      const right = cleanText(b.right);
      const max = WIDTH - width(right) - 2 * EM;
      wrap(b.left, "regular", max).forEach((line, i) =>
        rows.push({ before: i ? 0 : b.before * EM, height: LH, keep: true, texts: [item(line, 0, 0), ...(i ? [] : [item(right, WIDTH - width(right), 0)])], rules: [] }),
      );
    } else if (b.kind === "head") {
      const col = (WIDTH - 2 * EM) / 2;
      const texts: TextItem[] = [];
      let y = 0;
      for (const l of b.left) {
        y += (l.before ?? 0) * EM;
        for (const line of wrap(l.text, l.style ?? "regular", col)) {
          texts.push(item(line, 0, y, l.style));
          y += LH;
        }
      }
      const right = wrap(b.right, "bold", col);
      right.forEach((line, i) => texts.push(item(line, col + 2 * EM, i * LH, "bold")));
      rows.push({ before: 0, height: Math.max(y, right.length * LH), keep: false, texts, rules: [] });
    } else if (b.kind === "pair") {
      const label = cleanText(b.label);
      const left = 2.5 * EM;
      const column = Math.max(8.5 * EM, width(label));
      const x = left + column + 0.6 * EM;
      wrap(b.value, "regular", WIDTH - x).forEach((line, i, all) =>
        rows.push({
          before: i ? 0 : b.before * EM,
          height: LH,
          keep: i < all.length - 1 || !!b.keepNext,
          texts: [...(i ? [] : [item(label, left, 0)]), item(line, x, 0)],
          rules: [],
        }),
      );
    } else if (b.kind === "sign") {
      signature(b.role, b.name, b.before);
    } else {
      const style = b.style ?? "regular";
      const size = b.small ? EM * 0.75 : EM;
      const height = size * LEADING;
      const left = (b.left ?? 0) * EM;
      const max = WIDTH - left;
      const extra = (b.letterSpacing ?? 0) * size;
      const indent = (b.indent ?? 0) * EM;
      const measure = (t: string) => width(t, style, size) + Array.from(t).length * extra;
      const lines = breakLines(cleanText(b.text), measure, max, indent);
      lines.forEach((l, i) => {
        const free = max - (i ? 0 : indent) - l.width;
        const x = left + (i ? 0 : indent) + (b.align === "center" ? free / 2 : 0);
        const texts: TextItem[] = [];
        const gaps = l.words.filter((w) => w.space).length;
        if (b.align === "justify" && !l.last && gaps) {
          let at = x;
          let run = "";
          const put = (text: string) => {
            texts.push(item(text, at, 0, style, size));
            at += measure(text) + free / gaps;
          };
          for (const w of l.words) {
            if (w.space) {
              put(`${run} `);
              run = "";
            }
            run += w.text;
          }
          put(run);
        } else {
          texts.push({ ...item(plain(l), x, 0, style, size), letterSpacing: extra });
        }
        if (b.marker && i === 0) texts.unshift(item(b.marker, left - width(`${b.marker} `), 0));
        if (b.small) for (const t of texts) t.grey = GREY.footnote;
        rows.push({
          before: i ? 0 : b.before * size,
          height,
          // Догол мөрийн эхний, сүүлийн мөр ганцаараа үлдэхгүй (orphans, widows: 2)
          keep: i === lines.length - 1 ? !!b.keepNext : i === 0 || i === lines.length - 2,
          texts,
          rules: [],
        });
      });
    }
  }
  return paginate(rows);

  /** «Нэхэмжлэгч: ......... /Б.Нэр/» — голлож; багтахгүй урт нэр дараагийн мөрөнд */
  function signature(role: string, name: string, before = 3.5) {
    const LINE = 9 * EM;
    const CAPTION = 0.7 * EM;
    const parts: { text: string | null; width: number }[] = [
      ...wrap(`${role}:`, "regular", WIDTH).map((text) => ({ text, width: width(text) })),
      { text: null, width: LINE },
      ...wrap(`/${name}/`, "regular", WIDTH).map((text) => ({ text, width: width(text) })),
    ];
    const lines: (typeof parts)[] = [[]];
    let used = 0;
    for (const p of parts) {
      const current = lines[lines.length - 1]!;
      if (current.length && used + EM + p.width > WIDTH) {
        lines.push([p]);
        used = p.width;
      } else {
        used += (current.length ? EM : 0) + p.width;
        current.push(p);
      }
    }
    lines.forEach((line, i) => {
      let x = (WIDTH - line.reduce((s, p) => s + p.width, (line.length - 1) * EM)) / 2;
      const row: Row = { before: (i ? 0.6 : before) * EM, height: LH, keep: true, texts: [], rules: [] };
      for (const p of line) {
        if (p.text !== null) row.texts.push(item(p.text, x, 0));
        else {
          row.rules.push({ x, y: LH, width: LINE });
          const caption = "гарын үсэг";
          const cx = x + (LINE - width(caption, "regular", CAPTION)) / 2;
          row.texts.push({ ...item(caption, cx, LH + 0.15 * CAPTION, "regular", CAPTION, CAPTION * 1.2), grey: GREY.caption });
          // Тайлбар шугамын доор — хуудасны ирмэгт тасрахгүй байх зай
          row.height += 1.35 * CAPTION;
        }
        x += p.width + EM;
      }
      rows.push(row);
    });
  }
}

function paginate(rows: Row[]): PdfPage[] {
  const pages: PdfPage[] = [];
  let page: PdfPage = { texts: [], rules: [] };
  let y = 0;
  const next = () => {
    pages.push(page);
    page = { texts: [], rules: [] };
    y = 0;
  };
  for (let i = 0; i < rows.length; ) {
    let end = i;
    while (end < rows.length - 1 && rows[end]!.keep && !rows[end + 1]!.fresh) end++;
    if (rows[i]!.fresh && y) next();
    const group = rows.slice(i, end + 1);
    const need = group.reduce((s, r, k) => s + r.height + (k || y ? r.before : 0), 0);
    if (y && y + need > HEIGHT) next();
    for (const r of group) {
      if (y && y + r.before + r.height > HEIGHT) next();
      // Шинэ хуудасны эхэнд дээд зай авахгүй (хөтчийн адил)
      const top = MARGIN.top + y + (y ? r.before : 0);
      for (const t of r.texts) page.texts.push({ ...t, x: t.x + MARGIN.left, y: t.y + top });
      for (const l of r.rules) page.rules.push({ ...l, x: l.x + MARGIN.left, y: l.y + top });
      y = top - MARGIN.top + r.height;
    }
    i = end + 1;
  }
  pages.push(page);
  return pages;
}
