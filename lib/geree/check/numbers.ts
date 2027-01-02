/**
 * AI-ийн уншсан тоо гэрээнд үнэхээр байгаа эсэх. Тоо цифрээр («1 200 000», «0,5%», «1.5 сая») ч, үсгээр
 * («гучин хоног», «нэг сая хоёр зуун мянга») ч бичигдсэн байж болно.
 */

const UNITS: Record<string, number> = {
  нэг: 1, нэгэн: 1, хоёр: 2, гурав: 3, гурван: 3, дөрөв: 4, дөрвөн: 4, тав: 5, таван: 5, зургаа: 6, зургаан: 6, долоо: 7, долоон: 7, найм: 8, найман: 8, ес: 9, есөн: 9,
  арав: 10, арван: 10, хорь: 20, хорин: 20, гуч: 30, гучин: 30, дөч: 40, дөчин: 40, тавь: 50, тавин: 50, жар: 60, жаран: 60, дал: 70, далан: 70, ная: 80, наян: 80, ер: 90, ерэн: 90, хагас: 0.5,
};
const HUNDRED = /^зуу(?:н|ны|нд|наас|гаар)?$/;
const SCALE: readonly [RegExp, number][] = [
  [/^мянг(?:а|ан|ын|аны|аас|аар)$/, 1e3],
  [/^сая(?:ын|аас|аар)?$/, 1e6],
  [/^тэрбум(?:ын|аас|аар)?$/, 1e9],
];
/** «гурваас», «тавны»: тооны үгийн ард залгавар. Өөр үгтэй андуурагдах богино үгсэд («дал», «ер», «ес») залгавар зөвшөөрөхгүй */
const SUFFIX = /(?:ны|ний|ын|ийн|аас|ээс|оос|өөс|аар|ээр|оор|өөр|аа|ээ|оо|өө|д|т)$/;
const SHORT = new Set(["дал", "ер", "ес", "тав", "жар", "ная", "хагас"]);

function wordValue(w: string): number | null {
  if (w in UNITS) return UNITS[w]!;
  const stem = w.replace(SUFFIX, "");
  if (stem !== w && !SHORT.has(stem)) {
    if (stem in UNITS) return UNITS[stem]!;
    // «гурваас» → «гурв»
    const full = Object.keys(UNITS).find((u) => !SHORT.has(u) && u.length > 3 && u.replace(/[аэоөи]?[внь]$/, "") === stem);
    if (full) return UNITS[full]!;
  }
  return null;
}
const scaleOf = (w: string) => SCALE.find(([re]) => re.test(w))?.[1] ?? null;

/** Цифрэн тоо олон уншилттай: «1.200» нь 1200 ч, 1,2 ч байж болно */
function digits(raw: string): number[] {
  const s = raw.replace(/[\s\u00a0\u202f'’]/g, "");
  const out = new Set<number>();
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(s)) out.add(Number(s.replace(/[.,]/g, "")));
  const dec = s.replace(",", ".");
  if (/^\d+(?:\.\d+)?$/.test(dec)) out.add(Number(dec));
  const mixed = s.replace(/[.,](?=\d{3}(?:[.,]|$))/g, "").replace(",", ".");
  if (/^\d+(?:\.\d+)?$/.test(mixed)) out.add(Number(mixed));
  return [...out];
}

const TOKEN = /\d{1,3}(?:[ \u00a0\u202f'’]\d{3})+(?!\d)(?:[.,]\d+)?|\d+(?:[.,]\d+)*|\p{L}+/gu;

export function numbersOf(text: string): Set<number> {
  const out = new Set<number>();
  const src = text.toLocaleLowerCase("mn");
  let total = 0;
  let current = 0;
  let open = false;
  let end = 0;
  const close = () => {
    if (open) out.add(round(total + current));
    [total, current, open] = [0, 0, false];
  };
  for (const m of src.matchAll(TOKEN)) {
    const w = m[0];
    // Тоонууд хооронд нь зай, хаалт л байвал нэг тоо; өөр тэмдэг байвал шинэ тоо
    if (open && !/^[\s\u00a0\u202f]*$/.test(src.slice(end, m.index))) close();
    end = m.index + w.length;
    if (/^\d/.test(w)) {
      // «1 сая 200 мянга»: сая-ийн ард үргэлжилж байгаа тоо
      if (!(open && total > 0 && current === 0)) close();
      const all = digits(w);
      all.forEach((n) => out.add(n));
      // Ард нь «сая», «мянга» дагаж болно
      current = all.length === 1 ? all[0]! : Number(w.replace(/[\s\u00a0\u202f'’]/g, "").replace(",", ".")) || 0;
      open = true;
      continue;
    }
    const big = scaleOf(w);
    if (big !== null) {
      total += (current || 1) * big;
      current = 0;
      open = true;
      out.add(round(total));
      continue;
    }
    if (HUNDRED.test(w)) {
      current = (current || 1) * 100;
      open = true;
      continue;
    }
    const v = wordValue(w);
    if (v === null) {
      close();
      continue;
    }
    current += v;
    open = true;
  }
  close();
  return out;
}
const round = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * `n` нь `text`-д байгаа эсэх. Хугацааг өөр нэгжээр бичсэн байж болно: «нэг сарын өмнө» = 30 хоног, «2 жил» = 24 сар.
 * 0 («шууд», «мэдэгдэлгүй») тоогоор бичигддэггүй тул шалгахгүй.
 */
export function hasNumber(text: string, n: number, unit?: string): boolean {
  if (n === 0) return true;
  const all = numbersOf(text);
  const has = (x: number) => all.has(round(x));
  if (has(n)) return true;
  const t = text.toLocaleLowerCase("mn");
  if (unit === "хоног")
    return (/сар/.test(t) && (has(n / 30) || (n === 30 && /(?:^|[^\p{L}])сар(?:ын)?\s+(?:өмнө|дотор)/u.test(t)))) || (/долоо\s+хоног|7\s*хоног/.test(t) && has(n / 7)) || (/жил/.test(t) && (has(n / 365) || has(n / 360)));
  if (unit === "сар") return /жил/.test(t) && has(n / 12);
  return false;
}
