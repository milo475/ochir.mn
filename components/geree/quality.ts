/**
 * Хуудасны зураг илт бүдэг эсвэл харанхуй эсэхийг утсан дээр нь тооцно (сервер, AI-гүй). Зөвхөн сануулгад:
 * эргэлзвэл «зүгээр» гэж үзнэ, төлөхийг хэзээ ч хаахгүй.
 *
 * Тод байдал: зургийг жижиг нүдэнд хувааж, бичиг, шугамтай нүд бүрт нарийн зураас (3–5 пиксел) нь бүдүүн
 * хэлбэрийнхээ (15 пиксел) хэдэн хувь болохыг хэмжинэ. Бүдгэрвэл нарийн зураас эхэлж алга болдог. Хоосон цагаан
 * нүд, сүүдрийг тооцохгүй тул бичиг цөөтэй хуудас «бүдэг» болохгүй. Камерын шуугианыг хасна.
 */

/** Тооцоонд зургийг урт талыг нь үүнээс хэтрүүлэхгүй жижигрүүлнэ (resize.ts) */
export const CHECK_EDGE = 1288;
/** Цаасны гэрэл (хамгийн цайвар 5%-ийн доод хязгаар, 0–255) үүнээс бага бол харанхуй */
export const DARK_BELOW = 60;
/** Хамгийн тод нүднүүдийн нарийн зураасны хувь (0–1) үүнээс бага бол бүдэг */
export const BLURRY_BELOW = 0.15;
/** Нүдний тал (пиксел) */
const TILE = 32;
/** Нүдэн дэх ялгарал цаасны гэрлийн энэ хувиас бага бол бичиггүй (хоосон, сүүдэр) гэж үзнэ */
const TEXT_CONTRAST = 0.03;
/** Бичигтэй нүд үүнээс цөөн бол дүгнэхгүй (бараг хоосон хуудас) */
const MIN_TILES = 12;

export interface PageQuality {
  /** Цаасны гэрэл 0–255 */
  brightness: number;
  /** 0–1; null — дүгнэх бичиг хүрэлцэхгүй */
  sharpness: number | null;
}

/** `rgba` — canvas-ийн getImageData().data */
export function measureQuality(rgba: ArrayLike<number>, w: number, h: number): PageQuality {
  const hist = new Uint32Array(256);
  // Нийлбэрийн хүснэгт: дурын дөрвөлжний дундаж 4 уншилтаар гарна
  const W = w + 1;
  const sums = new Uint32Array(W * (h + 1));
  for (let y = 0, i = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++, i++) {
      const v = (rgba[i * 4]! * 77 + rgba[i * 4 + 1]! * 150 + rgba[i * 4 + 2]! * 29) >> 8;
      hist[v]!++;
      row += v;
      sums[(y + 1) * W + x + 1] = sums[y * W + x + 1]! + row;
    }
  }
  let brightness = 255;
  let left = w * h * 0.05 - hist[255]!;
  while (brightness > 0 && left > 0) left -= hist[--brightness]!;

  /** (2r+1)-ийн талтай дөрвөлжний дундаж */
  const mean = (x: number, y: number, r: number) => {
    const x0 = Math.max(0, x - r);
    const x1 = Math.min(w, x + r + 1);
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(h, y + r + 1);
    return (sums[y1 * W + x1]! - sums[y0 * W + x1]! - sums[y1 * W + x0]! + sums[y0 * W + x0]!) / ((x1 - x0) * (y1 - y0));
  };
  const tiles: { fine: number; coarse: number; text: boolean }[] = [];
  const minText = Math.max(2, brightness * TEXT_CONTRAST) * TILE ** 2;
  for (let ty = 0; ty + TILE <= h; ty += TILE) {
    for (let tx = 0; tx + TILE <= w; tx += TILE) {
      let fine = 0;
      let coarse = 0;
      let wide = 0;
      for (let y = ty; y < ty + TILE; y++) {
        for (let x = tx; x < tx + TILE; x++) {
          // Нэг пиксел биш 3×3 дундаж: камерын шуугиан гурав дахин багасна
          const v = mean(x, y, 1);
          fine += Math.abs(v - mean(x, y, 2));
          coarse += Math.abs(v - mean(x, y, 7));
          // Маш бүдэг бичиг зөвхөн мөрийн бараан зурвас болж үлддэг — түүнийг ч бичиг гэж танина
          wide += Math.abs(v - mean(x, y, 15));
        }
      }
      tiles.push({ fine, coarse, text: wide >= minText });
    }
  }
  const text = tiles.filter((t) => t.text);
  if (text.length < MIN_TILES) return { brightness, sharpness: null };
  // Бичиггүй нүдэнд үлдсэн зөрүү бол камерын шуугиан; тийм нүд цөөн бол хамгийн жигд нүднүүдээс
  const flat = tiles.filter((t) => !t.text);
  const [from, at] = flat.length >= MIN_TILES ? [flat, 0.5] : [tiles, 0.1];
  const noise = from.map((t) => t.fine).sort((a, b) => a - b)[Math.floor(from.length * at)]!;
  const sharp = text.map((t) => Math.sqrt(Math.max(0, t.fine ** 2 - noise ** 2)) / t.coarse).sort((a, b) => b - a);
  return { brightness, sharpness: sharp[Math.floor(sharp.length * 0.1)]! };
}

export const isUnclear = (q: PageQuality): boolean => q.brightness < DARK_BELOW || (q.sharpness !== null && q.sharpness < BLURRY_BELOW);
