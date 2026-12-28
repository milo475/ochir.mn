import { tagsOf } from "@/lib/cases/tags";
import type { CourtDecision, Outcome } from "@/lib/cases/types";

/**
 * shuukh.mn-ийн жагсаалт, шийдвэрийн хуудсыг уншина. AI биш, дүрмээр. Баттай биш бол null / «other» — таамаглаж
 * бичихгүй. Дүрмийг 2026-12-28-нд 180 орчим бодит шийдвэр дээр шалгасан (tests/cases).
 */

/** Дүрэм өөрчлөгдвөл нэмнэ — хуучин мөрүүдийг ялгахад */
export const PARSER_VERSION = 1;

const ENTITY: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };
const code = (n: number) => (Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "");
const decode = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (m, hex: string | undefined, dec: string | undefined, name: string | undefined) =>
    hex ? code(parseInt(hex, 16)) : dec ? code(Number(dec)) : (ENTITY[name!.toLowerCase()] ?? m),
  );

/** HTML → догол мөр бүр нэг мөр */
export function htmlText(html: string): string {
  const t = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(style|script|xml)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/<\/(?:p|div|tr|li|h\d)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "");
  return decode(t)
    .normalize("NFC")
    .replace(/[\u00a0\u2000-\u200b\t ]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");
}

export interface ListRow {
  id: number;
  court: string;
  number: string;
  date: string;
}
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const NUMBER = /\/(?:ШШ|ШЗ)\d{4}\//u;

/** Жагсаалтын хариу (JSON) → мөрүүд. Танихгүй хэлбэр бол алдаа — чимээгүй хоосон гэж үзэхгүй */
export function parseList(body: string): { rows: ListRow[]; total: number } {
  const at = body.indexOf("{");
  if (at < 0) throw new Error("жагсаалт JSON биш");
  const data = JSON.parse(body.slice(at)) as { view?: unknown; count?: unknown };
  if (typeof data.view !== "string") throw new Error("жагсаалтад view алга");
  const total = Number(String(data.count ?? "").replace(/\D/g, ""));
  const rows: ListRow[] = [];
  for (const [row] of data.view.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)) {
    const id = Number(/\/single_case\/(\d+)/.exec(row)?.[1]);
    if (!id || rows.some((r) => r.id === id)) continue;
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => htmlText(m[1]!).replace(/\s+/g, " ").trim());
    rows.push({ id, court: cells.find((c) => /шүүх/iu.test(c)) ?? "", date: cells.find((c) => DATE.test(c)) ?? "", number: cells.find((c) => NUMBER.test(c)) ?? "" });
  }
  return { rows, total: Number.isFinite(total) ? total : 0 };
}

// ───────────────────────── Дүн ─────────────────────────

/** Үүнээс бага дүн нь бараг үргэлж алдаатай бичилт («395,00 төгрөг») — хэлэхгүй */
const MIN_AMOUNT = 1000;
/** «12,596,780», «25 000 000», «11.218.987.4», «1,435,395.89» → бүхэл төгрөг; танигдахгүй бол null */
export function amount(raw: string): number | null {
  const s = raw.trim().replace(/\s+/g, " ");
  const grouped = /^(\d{1,3}(?:([ .,’'])\d{3})(?:\2\d{3})*)(?:[.,]\d{1,2})?$/.exec(s);
  const n = grouped ? Number(grouped[1]!.replace(/\D/g, "")) : /^\d+(?:[.,]\d{1,2})?$/.test(s) ? Math.floor(Number(s.replace(",", "."))) : NaN;
  return Number.isSafeInteger(n) && n >= MIN_AMOUNT && n < 1e12 ? n : null;
}
/** «…12,596,780 /арван хоёр сая/ төгрөг» */
const MONEY = /(?<![\d.,])(\d[\d .,’']*\d|\d)\s*(?:[/(][^/()]{3,160}[/)]\s*)?төг(?:рөг|\.)/giu;
const moneyIn = (t: string) => [...t.matchAll(MONEY)].map((m) => ({ at: m.index, end: m.index + m[0].length, mnt: amount(m[1]!) }));

// ───────────────────────── Хууль ─────────────────────────

const LAW_NAMES: [RegExp, string | null][] = [
  [/^Иргэний\s+хууль?/iu, "IH"],
  [/^Хөдөлмөрийн\s+тухай\s+хууль?/iu, "HT"],
  [/^Хэрэглэгчийн\s+эрхийг\s+хамгаалах\s+тухай\s+хууль?/iu, "HEHT"],
  [/^Даатгалын\s+тухай\s+хууль?/iu, "DT"],
  [/^Харилцаа\s+холбооны\s+тухай\s+хууль?/iu, "HHT"],
];
/** Аль нэг хуулийн нэр. Том үсгээр эхэлсэн, «хууль»-аар төгссөн */
const ANY_LAW = /(?<![\p{L}])[А-ЯӨҮЁ][а-яөүё]+(?:\s+[а-яөүё,]+){0,9}?\s+хууль?(?=[\p{L}\s,/.-]|$)/gu;

/** Тухайн хэсэгт дурдсан хуулийн хэсгүүд: «IH-318.1». Зүйлийн дугаар нь «N дугаар зүйл» гэж бичигдсэн байх ёстой */
export function citedLaws(text: string): string[] {
  const flat = text.replace(/\s+/g, " ");
  const names = [...flat.matchAll(ANY_LAW)];
  const out = new Set<string>();
  names.forEach((m, i) => {
    const law = LAW_NAMES.find(([re]) => re.test(m[0]))?.[1];
    if (!law) return;
    const part = flat.slice(m.index + m[0].length, names[i + 1]?.index ?? flat.length);
    const articles = new Set([...part.matchAll(/(?<![\d.])(\d{1,3})\s*-?\s*(?:дугаар|дүгээр|дахь|дэх)?\s*зүйл/giu)]
        // «287 1 дүгээр зүйл» (287¹)-ийн «1» нь тусдаа зүйл биш
        .filter((x) => !(x[1]!.length === 1 && /\d{3}\s$/.test(part.slice(0, x.index))))
        .map((x) => x[1]!)
        .filter((a) => !new RegExp(`(?<!\\d)${a}[1-9]\\.\\d`).test(part)));
    // «2871.1» нь 287¹ зүйл — дээд индекс нь текстэд арилдаг тул 287 гэж буруу бичихгүй, алгасна
    for (const [, a, rest] of part.matchAll(/(?<![\d.,])(\d{1,3})((?:\.\d{1,2}){1,3})(?![\d]|\s*(?:төг|хувь|м\.?кв|мкв))/gu)) if (articles.has(a!)) out.add(`${law}-${a}${rest}`);
    for (const a of articles) if (![...out].some((x) => x.startsWith(`${law}-${a}.`))) out.add(`${law}-${a}`);
  });
  return [...out];
}

// ───────────────────────── Үр дүн ─────────────────────────

const OPERATIVE = /ТОГТООХ|ЗАХИРАМЖЛАХ/gu;
/** Тогтоох хэсгийн дугаартай заалтууд */
function clauses(operative: string): string[] {
  const flat = operative.replace(/\n+/g, " ⏎ ");
  return flat
    .split(/(?:^|⏎)\s*(?=\d{1,2}\s*[.)]\s*(?!\d))/u)
    .map((c) => c.replace(/⏎/g, " ").replace(/\s+/g, " ").trim())
    .filter((c) => /^\d{1,2}\s*[.)]/.test(c));
}
/** Хураамж, гомдол гаргах эрх, гардуулах гэх мэт дагалдах заалт */
const SIDE = /тэмдэгтийн\s+хураамж|хураамжид|давж\s+заалдах|гомдол\s+гаргах|гардан|гардуул|хүчинтэй\s+бол|албадан\s+(?:гүйцэтг|биелүүл)|биелүүлээгүй\s+(?:бол|тохиолдолд)|зардл(?:ыг|аа)\s+.{0,40}хариуц/iu;
/** Зөвхөн процессын хуулиар мөнгө гаргуулсан дараагийн заалт — зардал, хураамж */
const PROCEDURAL = /^\d{1,2}\s*[.)]\s*Иргэний\s+хэрэг\s+шүүхэд/iu;
const AWARD =
  /(?<![\p{L}])ол?го(?:ж|н|сугай)(?!\p{L})|олгуул(?:ж|сугай)|даалга(?:ж|сугай)|тогтоо(?:ж|сугай|лгосугай)|хүчингүй(?:д)?\s+(?:болго(?:ж|сугай)|тооц(?:ож|сугай|он))|хангаж|хангасугай|цуцал(?:ж|сугай)|чөлөөлүүл(?:ж|сүгэй)|гаргуулсугай|төлүүлсүгэй|албадан\s+гарга(?:ж|сугай)/iu;
const DISMISS = /хэрэгсэхгүй\s*болго|хангахаас\s+татгалз|хангахгүй\s+орхи/iu;
const WITHDRAWN = /татгалзса?н|татгалзал|татгалзаж|буцаан\s+татсан/iu;
const COUNTER = /сөрөг\s+(?:нэхэмжлэл|шаардлага)/iu;

interface Verdict {
  outcome: Outcome;
  awardedMnt: number | null;
  rejectedMnt: number | null;
}
const NOTHING: Verdict = { outcome: "other", awardedMnt: null, rejectedMnt: null };

/** Захирамж: хялбаршуулсан журам (74, 75) — эвлэрсэн, зөвшөөрсөн, татгалзсан */
function orderVerdict(text: string): Verdict {
  const settled = /эвлэр/iu.test(text);
  const admitted = /зөвшөөр/iu.test(text);
  const withdrawn = WITHDRAWN.test(text);
  const outcome: Outcome = settled ? "settled" : admitted ? "admitted" : withdrawn ? "withdrawn" : "other";
  return { ...NOTHING, outcome };
}

export function verdict(operative: string, order: boolean): Verdict {
  if (order) return orderVerdict(operative);
  const all = clauses(operative);
  const main = (all.length ? all : [operative.replace(/\s+/g, " ")]).filter((c, i) => !SIDE.test(c) || (i === 0 && (AWARD.test(c) || DISMISS.test(c)) && !/^\d{1,2}\s*[.)]\s*(?:Улсын\s+тэмдэгт|Иргэний\s+хэрэг\s+шүүхэд)/iu.test(c)));
  let awards = 0;
  let dismissals = 0;
  const awarded: (number | null)[] = [];
  const rejected: (number | null)[] = [];
  for (const [i, c] of main.entries()) {
    if (i > 0 && PROCEDURAL.test(c) && !DISMISS.test(c) && !citedLaws(c).length) continue;
    if (COUNTER.test(c)) {
      // Хоёр талын шаардлага нэг заалтад холилдсон — хэн нь хожсоныг программ баттай хэлэхгүй
      if (AWARD.test(c)) return NOTHING;
      continue;
    }
    const d = DISMISS.exec(c);
    const a = AWARD.exec(c);
    const withdrawal = !!d && WITHDRAWN.test(c.slice(0, d.index));
    const money = moneyIn(c);
    const beforeAward = a && (!d || a.index < d.index);
    if (beforeAward) {
      awards += 1;
      const pay = money.filter((m) => m.at < a.index);
      awarded.push(pay.length === 1 && /гаргуул|төлүүл/iu.test(c.slice(0, a.index)) ? pay[0]!.mnt : null);
    }
    if (d && !withdrawal) {
      dismissals += 1;
      const part = money.filter((m) => m.at < d.index && (!beforeAward || m.at > a.index));
      rejected.push(part.length === 1 ? part[0]!.mnt : null);
    }
    // Шийдвэр гэж нэрлэсэн ч агуулга нь зөвшөөрөл, эвлэрлийг баталсан
    if (d && !beforeAward && main.length === 1 && /эвлэр/iu.test(c)) return { ...NOTHING, outcome: "settled" };
    if (d && !beforeAward && main.length === 1 && /зөвшөөрсн|зөвшөөрлийг/iu.test(c)) return { ...NOTHING, outcome: "admitted" };
    if (d && withdrawal && !beforeAward && main.length === 1) return { ...NOTHING, outcome: "withdrawn" };
  }
  if (!awards && !dismissals) return /эвлэр/iu.test(operative) ? { ...NOTHING, outcome: "settled" } : NOTHING;
  return {
    outcome: awards && dismissals ? "partial" : awards ? "granted" : "dismissed",
    awardedMnt: awarded.length === 1 ? awarded[0]! : null,
    rejectedMnt: awards && rejected.length === 1 ? rejected[0]! : null,
  };
}

// ───────────────────────── Хуудас ─────────────────────────

const cell = (html: string, name: string) => {
  const m = new RegExp(`<th[^>]*>\\s*${name}\\s*</th>\\s*<td[^>]*>([\\s\\S]*?)</td>`, "iu").exec(html);
  return m ? htmlText(m[1]!).replace(/\s+/g, " ").trim() : "";
};

export type ParsedDecision = Pick<CourtDecision, "court" | "number" | "date" | "outcome" | "awardedMnt" | "rejectedMnt" | "laws" | "tags" | "appealed">;

/** Шийдвэрийн хуудас. Шийдвэрийн хуудас биш (алдаа, хаалт) бол алдаа шиднэ */
export function parseDecision(html: string): ParsedDecision {
  const start = html.indexOf('id="printableArea"');
  const [court, number, date] = [cell(html, "Шүүх"), cell(html, "Дугаар"), cell(html, "Огноо")];
  if (start < 0 || !court || !DATE.test(date)) throw new Error("шийдвэрийн хуудас биш");
  const rest = html.slice(html.indexOf(">", start) + 1);
  const ends = ["<!--content end", 'id="exampleModalCenter"', "<footer", 'class="footer'].map((e) => rest.indexOf(e)).filter((i) => i > 0);
  const text = htmlText(rest.slice(0, ends.length ? Math.min(...ends) : undefined));
  const marks = [...text.matchAll(OPERATIVE)];
  const last = marks[marks.length - 1];
  const operative = last ? text.slice(last.index + last[0].length) : "";
  const order = last?.[0] === "ЗАХИРАМЖЛАХ";
  const related = html.slice(html.indexOf("Холбоотой шийдвэрүүд</h6>"), start);
  const main = clauses(operative).filter((c) => !SIDE.test(c) || /^1/.test(c));
  return {
    court,
    number,
    date,
    ...(last ? verdict(operative, order) : NOTHING),
    laws: citedLaws((main.length ? main : [operative]).join(" ")),
    tags: tagsOf(last ? text.slice(0, last.index) : text),
    appealed: /\/single_case\/\d+[^"]*[?&]id=[23]\b/.test(related),
  };
}
