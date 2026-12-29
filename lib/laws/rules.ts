/**
 * Монголын бүх хүчинтэй хуулийн сан: legalinfo.mn-ийн «Монгол Улсын хууль» жагсаалтаас аль актыг чатад хэрэглэхийг
 * шийдэх дүрэм. Жагсаалтад ~970 акт байдаг ч тал нь «өөрчлөлт оруулах», «хүчингүй болсонд тооцох» зэрэг өөрөө
 * хэм хэмжээ агуулдаггүй акт, зарим нь шинэ найруулга гарсан ХУУЧИН хувилбар (Эрүүгийн хууль 1986, 2002, 2015 гурвуулаа
 * «хүчинтэй» гэж байдаг). Хуучнаар нь хариулахгүйн тулд хувилбарыг энд ялгана.
 */

/** Жагсаалтын нэг мөр */
export interface ListedLaw {
  /** legalinfo.mn-ийн lawId */
  id: string;
  title: string;
  /** Баталсан өдөр, 2015-12-03 */
  enactedAt: string;
  /** Дагаж мөрдөх өдөр; жагсаалтад байхгүй бол "" */
  effectiveAt: string;
}

/** «24.3амын хөдөлгөөний …»: эх хуудсанд «З» үсгийг «3» цифрээр бичсэн. «3 сар», «3дугаар» нь жинхэнэ тоо */
const THREE_AS_LETTER = /(?<![\d,])3(?=[а-яёөү]{2})(?!(?:дугаар|дүгээр|дахь|дах|дэх|сар|хоног|жил|цаг|минут|өдөр|өдр|удаа|хувь|хувиар|сая|мянг|тэрбум|төгрөг|хүртэл|оны|нас|хүн|талт|шат|нэгж|давхар|метр|км|га(?![а-яёөү])))/gu;

/** Гарчгийн латин y, v болон хуучин кодчиллын є, ї → кирилл */
export function fixLetters(s: string): string {
  return s
    .replace(THREE_AS_LETTER, "З")
    .replace(/є/g, "ө")
    .replace(/Є/g, "Ө")
    .replace(/ї/g, "ү")
    .replace(/Ї/g, "Ү")
    .replace(/(?<=[А-Яа-яЁёӨөҮү])[yv]|[yv](?=[А-Яа-яЁёӨөҮү])/g, "ү")
    .replace(/(?<=[А-Яа-яЁёӨөҮү])[YV]|[YV](?=[А-Яа-яЁёӨөҮү])/g, "Ү");
}

/**
 * Өөрөө хэм хэмжээ агуулдаггүй, эсвэл нэг удаагийн акт. Өөрчлөлт нь үндсэн хуулийн текстэд аль хэдийн шингэсэн байдаг.
 * «Уур амьсгалын өөрчлөлтийн тухай», «Төсвийн тухай» зэрэг жинхэнэ хуулийг хасахгүйгээр бичсэн.
 */
const NOT_A_LAW = [
  /(?:НЭМЭЛТ|ӨӨРЧЛӨЛТ).*(?:ОРУУЛАХ|ОРУУЛСАН)/,
  /НАЙРУУЛГЫН\s+(?:ШИНЖТЭЙ\s+)?(?:ӨӨРЧЛӨЛТ|ЗАСВАР)/,
  /ДАГАЖ\s+МӨРДӨХ/,
  /ХҮЧИНГҮЙ/,
  /ХОЙШЛУУЛАХ|ТҮДГЭЛЗҮҮЛЭХ|ҮЙЛЧЛЭЛИЙГ\s+(?:ЗОГСООХ|СЭРГЭЭХ)/,
  /\d{4}(?:\s*-\s*\d{4})?\s+ОНЫ\s.*ТӨС(?:ӨВ|ВИЙН)/,
  /ЧӨЛӨӨЛӨХ/,
  /ТАТВАРЫГ\s+ХӨНГӨЛӨХ/,
  /ӨРШӨӨЛ\s+ҮЗҮҮЛЭХ/,
  /ЗАСГИЙН\s+ГАЗАРТ\s+ЭРХ\s+ОЛГОХ|^ЭРХ\s+ОЛГОХ/,
  /ЗАСГИЙН\s+ГАЗРЫН\s+(?:БҮРЭЛДЭХҮҮНИЙ|БҮТЦИЙН)/,
  /СОНГОГДСОН\s+ГЭЖ\s+ҮЗЭЖ|БҮРЭН\s+ЭРХИЙГ\s+ХҮЛЭЭН\s+ЗӨВШӨӨРӨХ/,
  /СОЁРХОН\s+БАТЛАХ|НЭГДЭН\s+ОРОХ/,
  /ШИНЭЭР\s+ОЛГОХЫГ\s+ХОРИ/,
];

export function isMainLaw(title: string): boolean {
  const t = fixLetters(title).toUpperCase().replace(/\s+/g, " ");
  return !NOT_A_LAW.some((re) => re.test(t));
}

/**
 * Жагсаалтад «хүчинтэй» гэж байгаа ч чатад хэрэглэхгүй актууд, шалтгаантай нь (2026-12-29-нд гараар үзсэн).
 * Ижил нэртэй хувилбарыг `inUse` өөрөө ялгана; энд нэр нь өөрчлөгдсөн, эсвэл нэг удаагийнх нь л бий.
 */
export const SKIP: Record<string, string> = {
  "7106": "1986 оны Эрүүгийн хууль: 11634 (2015) орлосон",
  "12172": "2002 оны Эрүүгийн хууль: 11634 (2015) орлосон",
  "12178": "2015 оны Сонгуулийн хууль: УИХ, Ерөнхийлөгч, орон нутгийн сонгууль тус бүр 2019-2020 оны өөрийн хуультай болж, холбогдох бүлгүүд нь хүчингүй болсон",
};

/** Хувилбар таних нэр: «ЭРҮҮГИЙН ХУУЛЬ», «МОНГОЛ УЛСЫН ЭРҮҮГИЙН ХУУЛЬ /Шинэчилсэн найруулга/» → «ЭРҮҮГИЙН» */
export function sameLawKey(title: string): string {
  return fixLetters(title)
    .toUpperCase()
    .replace(/\/?\s*ШИНЭЧИЛСЭН\s+НАЙРУУЛГА\s*\/?/g, " ")
    .replace(/[^А-ЯЁӨҮ0-9]+/g, " ")
    .replace(/(^| )(?:МОНГОЛ УЛСЫН|ТУХАЙ|ХУУЛЬ)(?= |$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Монгол Улсын өнөөдөр (UTC+8), 2026-12-29 */
export const mnDay = (now: Date) => new Date(now.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);

const MONTH_DAY = String.raw`(\d{4})\s+оны\s+(\d{1,2})\s*(?:дугаар|дүгээр)?\s+сарын\s+(\d{1,2})`;
const EFFECTIVE_RE = new RegExp(String.raw`Энэ\s+хууль?ийг\s+${MONTH_DAY}[^.]{0,40}?(?:өдрөөс)?[^.]{0,40}?дагаж\s+мөрд`, "iu");

/** «86.1.Энэ хуулийг 2027 оны 01 дүгээр сарын 01-ний өдрөөс эхлэн дагаж мөрдөнө.» → 2027-01-01 */
export function effectiveFromText(text: string): string | null {
  const m = EFFECTIVE_RE.exec(text);
  return m ? `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}` : null;
}

/** Жагсаалт, хуулийн текст хоёр зөрвөл хожуу нь: эрт мөрдөгдсөн гэж андуурахгүй */
export const laterDay = (a: string | null | undefined, b: string | null | undefined): string | null => [a, b].filter((x): x is string => !!x).sort().at(-1) ?? null;

export interface Edition {
  id: string;
  title: string;
  enactedAt: string;
  /** Мэдэгдэж байгаа мөрдөх өдөр. null — мэдэгдэхгүй */
  effectiveAt: string | null;
}

export type Use = { use: true; /** Удахгүй мөрдөгдөх шинэ найруулга */ next?: { id: string; at: string } } | { use: false; why: "old" | "future" | "unknown_date" | "skip" };

/**
 * Үндсэн хуулийн 26.3: хуульд өөрөөр заагаагүй бол албан ёсоор нийтэлснээс хойш арав хоногийн дараа хүчин төгөлдөр болно.
 * Нийтлэх, гарын үсэг зурах хугацааг оруулаад баталснаас хойш ийм хоногт огноо заагаагүй хуулийг мөрдөгдөж байна гэж үзнэ.
 */
const SETTLED_DAYS = 60;

/** «… ТУХАЙ ХУУЛИЙГ ДАГАЖ МӨРДӨХ ЖУРМЫН ТУХАЙ» → тэр хуулийн нэр (өдрийг нь өөр хуулиар тогтоосон). Нэмэлт, өөрчлөлтийнх хамаагүй */
export function startsByAnotherLaw(title: string): string | null {
  const t = fixLetters(title).toUpperCase();
  const m = /^(.*?)\s*(?:ХУУЛИЙГ|\/-Г)\s*ДАГАЖ\s+МӨРДӨХ/.exec(t);
  return m && !/ХУУЛЬД\s/.test(m[1]!) ? sameLawKey(m[1]!) : null;
}

/**
 * Ижил нэртэй хувилбаруудаас өнөөдөр мөрдөгдөж байгаа нэгийг сонгоно. `elsewhere` — мөрдөх өдрийг нь тусдаа хуулиар
 * тогтоосон нэрүүд: өдөр нь мэдэгдэхгүй бол таахгүй, эзэн шалгах хүртэл хуучин хувилбар хэвээр.
 */
export function inUse(laws: Edition[], now: Date, elsewhere: ReadonlySet<string> = new Set()): Map<string, Use> {
  const today = mnDay(now);
  const settled = mnDay(new Date(now.getTime() - SETTLED_DAYS * 86_400_000));
  const longAgo = mnDay(new Date(now.getTime() - 365 * 86_400_000));
  const out = new Map<string, Use>();
  const groups = new Map<string, Edition[]>();
  for (const l of laws) {
    if (SKIP[l.id]) {
      out.set(l.id, { use: false, why: "skip" });
      continue;
    }
    const k = sameLawKey(l.title);
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  for (const [key, g] of groups) {
    const started = (l: Edition) => (l.effectiveAt ? l.effectiveAt <= today : l.enactedAt <= (elsewhere.has(key) ? longAgo : settled));
    const live = g.filter(started).sort((a, b) => (a.enactedAt < b.enactedAt ? 1 : -1));
    const next = g.filter((l) => l.effectiveAt && l.effectiveAt > today).sort((a, b) => (a.effectiveAt! < b.effectiveAt! ? -1 : 1))[0];
    for (const l of g) {
      if (l === live[0]) out.set(l.id, { use: true, ...(next ? { next: { id: next.id, at: next.effectiveAt! } } : {}) });
      else if (live.includes(l)) out.set(l.id, { use: false, why: "old" });
      else out.set(l.id, { use: false, why: l.effectiveAt ? "future" : "unknown_date" });
    }
  }
  return out;
}

const PROPER = ["Монгол", "Улсын Их Хур", "Засгийн газ", "Үндсэн хуул", "Ерөнхийлөгч", "Улаанбаатар", "Хүннү", "Оюутолгой", "Чингис"];

/** «ГЭР БҮЛИЙН ТУХАЙ /Шинэчилсэн найруулга/» → «Гэр бүлийн тухай хууль» */
export function niceTitle(title: string): string {
  const low = fixLetters(title)
    .replace(/\/?\s*шинэчилсэн\s+найруулга\s*\/?/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  let t = low.charAt(0).toUpperCase() + low.slice(1);
  for (const p of PROPER) t = t.replace(new RegExp(p, "gi"), p);
  t = t.replace(/Монгол улс/g, "Монгол Улс");
  return /хууль$/i.test(t) ? t : `${t} хууль`;
}
