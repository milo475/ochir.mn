/**
 * TrueType фонт уншигч — pdf-lib-д фонт суулгахад хэрэгтэй хэсэг нь л (cmap, өргөн, хэмжээс). pdf-lib-ийн
 * `registerFontkit`-д fontkit-ийн оронд өгнө. Манай фонт (public/fonts) энгийн glyf фонт тул үүнээс илүү
 * боломж (OpenType shaping, CFF) хэрэггүй. Кирилл үсэг нэг тэмдэгт — нэг дүрс.
 */

export interface Glyph {
  id: number;
  codePoints: number[];
  advanceWidth: number;
}

/** PDF-д суулгах фонтод заавал байх хүснэгтүүд. cmap, нэр, kerning хэрэггүй: PDF дүрсийн дугаараар бичдэг */
const EMBED_TABLES = ["cvt ", "fpgm", "glyf", "head", "hhea", "hmtx", "loca", "maxp", "prep"];

const pad4 = (n: number) => (n + 3) & ~3;

function checksum(bytes: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 4) {
    sum = (sum + (((bytes[i] ?? 0) << 24) | ((bytes[i + 1] ?? 0) << 16) | ((bytes[i + 2] ?? 0) << 8) | (bytes[i + 3] ?? 0))) >>> 0;
  }
  return sum;
}

export class TrueTypeFont {
  private readonly view: DataView;
  private readonly tables = new Map<string, { offset: number; length: number }>();
  private readonly cmap: (codePoint: number) => number;
  private readonly hMetrics: number;

  readonly unitsPerEm: number;
  readonly ascent: number;
  readonly descent: number;
  readonly numGlyphs: number;

  constructor(private readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.byteLength < 12 || this.view.getUint32(0) !== 0x00010000) throw new Error("Not a TrueType font");
    for (let i = 0, n = this.view.getUint16(4); i < n; i++) {
      const at = 12 + i * 16;
      const tag = String.fromCharCode(...bytes.subarray(at, at + 4));
      this.tables.set(tag, { offset: this.view.getUint32(at + 8), length: this.view.getUint32(at + 12) });
    }
    this.unitsPerEm = this.view.getUint16(this.at("head") + 18);
    this.ascent = this.view.getInt16(this.at("hhea") + 4);
    this.descent = this.view.getInt16(this.at("hhea") + 6);
    this.hMetrics = this.view.getUint16(this.at("hhea") + 34);
    this.numGlyphs = this.view.getUint16(this.at("maxp") + 4);
    this.cmap = this.readCmap();
  }

  private at(tag: string): number {
    const t = this.tables.get(tag);
    if (!t) throw new Error(`Font table ${tag} is missing`);
    return t.offset;
  }

  /** Юникодын BMP хүснэгт (format 4) — кирилл, тэмдэгтүүд бүгд энд */
  private readCmap(): (codePoint: number) => number {
    const v = this.view;
    const base = this.at("cmap");
    let sub = -1;
    for (let i = 0, n = v.getUint16(base + 2); i < n; i++) {
      const rec = base + 4 + i * 8;
      const at = base + v.getUint32(rec + 4);
      const platform = v.getUint16(rec);
      if ((platform === 0 || (platform === 3 && v.getUint16(rec + 2) === 1)) && v.getUint16(at) === 4) sub = at;
    }
    if (sub < 0) throw new Error("Unicode cmap is missing");
    const segX2 = v.getUint16(sub + 6);
    const ends = sub + 14;
    const starts = ends + segX2 + 2;
    const deltas = starts + segX2;
    const ranges = deltas + segX2;
    return (cp) => {
      if (cp > 0xffff) return 0;
      for (let i = 0; i < segX2; i += 2) {
        if (cp > v.getUint16(ends + i)) continue;
        const start = v.getUint16(starts + i);
        if (cp < start) return 0;
        const range = v.getUint16(ranges + i);
        const delta = v.getUint16(deltas + i);
        if (range === 0) return (cp + delta) & 0xffff;
        const id = v.getUint16(ranges + i + range + (cp - start) * 2);
        return id === 0 ? 0 : (id + delta) & 0xffff;
      }
      return 0;
    };
  }

  glyphId(codePoint: number): number {
    return this.cmap(codePoint);
  }

  advance(id: number): number {
    return this.view.getUint16(this.at("hmtx") + Math.min(id, this.hMetrics - 1) * 4);
  }

  /** Текстийн өргөн, `size` хэмжээгээр (pt) */
  width(text: string, size: number): number {
    let w = 0;
    for (const ch of text) w += this.advance(this.cmap(ch.codePointAt(0)!));
    return (w * size) / this.unitsPerEm;
  }

  private glyphRange(id: number): [number, number] {
    const loca = this.at("loca");
    const long = this.view.getInt16(this.at("head") + 50) === 1;
    const read = (i: number) => (long ? this.view.getUint32(loca + i * 4) : this.view.getUint16(loca + i * 2) * 2);
    return [read(id), read(id + 1)];
  }

  /** Нийлмэл дүрс (ж: Й = И + тэмдэг) ямар дүрсээс бүтдэг вэ */
  private components(id: number): number[] {
    const [from, to] = this.glyphRange(id);
    if (to <= from) return [];
    const v = this.view;
    let p = this.at("glyf") + from;
    if (v.getInt16(p) >= 0) return [];
    p += 10;
    const out: number[] = [];
    for (;;) {
      const flags = v.getUint16(p);
      out.push(v.getUint16(p + 2));
      p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
      if (!(flags & 0x20)) return out;
    }
  }

  /**
   * Бичигт орсон үсгийн дүрсийг л үлдээсэн фонт. Дүрсийн дугаар өөрчлөгдөхгүй (хэрэглээгүйнх нь хоосон), тиймээс
   * үсэг солигдох эрсдэлгүй. Бүтэн фонт гурвуулаа PDF-д 600 КБ орчим, ингэхэд хэдэн арван КБ.
   */
  prune(codePoints: Iterable<number>): Uint8Array {
    const keep = new Set<number>([0]);
    const queue = [...codePoints].map((cp) => this.cmap(cp));
    while (queue.length) {
      const id = queue.pop()!;
      if (keep.has(id)) continue;
      keep.add(id);
      queue.push(...this.components(id));
    }
    const glyfAt = this.at("glyf");
    const loca = new DataView(new ArrayBuffer((this.numGlyphs + 1) * 4));
    const parts: Uint8Array[] = [];
    let size = 0;
    for (let id = 0; id < this.numGlyphs; id++) {
      loca.setUint32(id * 4, size);
      if (!keep.has(id)) continue;
      const [from, to] = this.glyphRange(id);
      if (to <= from) continue;
      parts.push(this.bytes.subarray(glyfAt + from, glyfAt + to));
      size += pad4(to - from);
    }
    loca.setUint32(this.numGlyphs * 4, size);
    const glyf = new Uint8Array(size);
    let at = 0;
    for (const part of parts) {
      glyf.set(part, at);
      at += pad4(part.length);
    }

    const tables = EMBED_TABLES.filter((tag) => this.tables.has(tag)).map((tag) => {
      const t = this.tables.get(tag)!;
      let data = this.bytes.slice(t.offset, t.offset + t.length);
      if (tag === "glyf") data = glyf;
      if (tag === "loca") data = new Uint8Array(loca.buffer);
      if (tag === "head") {
        const head = new DataView(data.buffer);
        head.setUint32(8, 0); // checkSumAdjustment — доор бодно
        head.setInt16(50, 1); // loca нь урт хэлбэртэй
      }
      return { tag, data };
    });

    const n = tables.length;
    const power = 2 ** Math.floor(Math.log2(n));
    const out = new Uint8Array(tables.reduce((s, t) => s + pad4(t.data.length), 12 + n * 16));
    const o = new DataView(out.buffer);
    o.setUint32(0, 0x00010000);
    o.setUint16(4, n);
    o.setUint16(6, power * 16);
    o.setUint16(8, Math.log2(power));
    o.setUint16(10, (n - power) * 16);
    let offset = 12 + n * 16;
    let headAt = 0;
    tables.forEach(({ tag, data }, i) => {
      const rec = 12 + i * 16;
      for (let c = 0; c < 4; c++) out[rec + c] = tag.charCodeAt(c);
      o.setUint32(rec + 4, checksum(data));
      o.setUint32(rec + 8, offset);
      o.setUint32(rec + 12, data.length);
      out.set(data, offset);
      if (tag === "head") headAt = offset;
      offset += pad4(data.length);
    });
    o.setUint32(headAt + 8, (0xb1b0afba - checksum(out)) >>> 0);
    return out;
  }

  /** pdf-lib-ийн хүлээдэг «fontkit» фонт. `used` — бичигт орсон тэмдэгтүүд (хуулах, хайхад хэрэгтэй хүснэгт) */
  forPdfLib(used: number[]) {
    const head = this.at("head");
    const post = this.at("post");
    const os2 = this.at("OS/2");
    const glyph = (cp: number): Glyph => {
      const id = this.cmap(cp);
      return { id, codePoints: [cp], advanceWidth: this.advance(id) };
    };
    return {
      postscriptName: "LiberationSerif",
      familyName: "Liberation Serif",
      unitsPerEm: this.unitsPerEm,
      ascent: this.ascent,
      descent: this.descent,
      capHeight: this.view.getInt16(os2 + 88),
      xHeight: this.view.getInt16(os2 + 86),
      italicAngle: this.view.getInt32(post + 4) / 65536,
      bbox: {
        minX: this.view.getInt16(head + 36),
        minY: this.view.getInt16(head + 38),
        maxX: this.view.getInt16(head + 40),
        maxY: this.view.getInt16(head + 42),
      },
      characterSet: used,
      cff: false,
      "OS/2": { sFamilyClass: this.view.getInt16(os2 + 30) },
      head: { macStyle: { italic: (this.view.getUint16(head + 44) & 2) !== 0 } },
      post: { isFixedPitch: false },
      glyphForCodePoint: glyph,
      hasGlyphForCodePoint: (cp: number) => this.cmap(cp) !== 0,
      layout: (text: string) => ({ glyphs: Array.from(text, (ch) => glyph(ch.codePointAt(0)!)) }),
    };
  }
}
