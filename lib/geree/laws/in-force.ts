import type { LawArticleData, LawParagraph } from "@/lib/geree/types";

/**
 * legalinfo.mn хүчингүй болсон хэсгийн текстийг устгадаггүй — доор нь тэмдэглэдэг:
 *   «/Энэ хэсгийг 2022 оны 11 дүгээр сарын 04-ний өдрийн хуулиар хүчингүй болсонд тооцсон./» (ИХ 283.3)
 *   «/Энэ хэсгийг Үндсэн хуулийн цэцийн 2015 оны … 11 дүгээр тогтоолоор хүчингүй болгосон/» (ИХ 171.2)
 *   «/19.1.1-19.1.3 дахь заалтыг …/», «/Энэ хэсгийн 6.5, 6.13 дахь заалтыг …/»
 *   «25.4./Энэ хэсгийг … хүчингүйд тооцсон/» (текст нь өөрөө тэмдэглэл)
 * Хугацааг ч мөн тэмдэглэдэг: «… 2027 оны 01 дүгээр сарын 01-ний өдрөөс эхлэн дагаж мөрдөнө./» (хараахан мөрдөгдөөгүй),
 * «… 2024 оны 12 дугаар сарын 31-ний өдрийг дуустал дагаж мөрдөнө./» (дууссан байж болно).
 * Ийм хэсгийг AI-д, тайланд хуулийн заалт гэж өгөхгүй. Хэсэг үлдээгүй зүйлийг жагсаалтаас хасна. Эргэлзээтэй үед хасах тал руу:
 * хүчингүй заалтыг хууль гэж хэлэх нь дутуу хэлснээс муу. Харин хүчингүй болох өдөр нь болоогүй заалт хэвээр мөрдөгдөнө.
 */

const REPEALED = String.raw`хүчингүй(?:\s*болсон)?д\s*тооц(?:сон|ов)|хүчингүй\s*бол(?:сон|госон)`;
const REPEALED_RE = new RegExp(REPEALED, "i");
const DATE_RE = /(\d{4})\s+оны\s+(\d{1,2})\s*(?:дугаар|дүгээр)?\s+сарын\s+(\d{1,2})(?:\s*-\s*[а-яёөү]+)?\s+(өдрөө?с|(?:өдөр|өдрийг)\s+(?:хүртэл|дуустал))/gi;
/** «Энэ хэсгийн 47.5.11, 47.5.12 дахь заалтыг», «Энэ "13.6", "13.7" дахь заалтуудыг», «19.1.1-19.1.3 дахь заалтыг» */
const LISTED_RE = /^(?:(?:энэ|дээрх)\s+)?(?:(?:хэсгийн|зүйлийн|заалтын)\s+)?["“”«]?(\d[\d.,\s–"“”«»⁰¹²³⁴⁵⁶⁷⁸⁹-]*?)["“”»]?\s*-?\s*(?:дахь|дэх|дах|дугаар|дүгээр)\s+(хэсг|заалт|дэд\s+заалт)/i;
const OWN_RE = /^(?:энэ|дээрх)\s+(?:дэд\s+)?(?:хэсг|хэсэг|заалт)/i;
const WHOLE_RE = /^(?:(?:энэ|дээрх)\s+(?:[\d⁰¹²³⁴⁵⁶⁷⁸⁹./]+\s*(?:дугаар|дүгээр)\s+)?зүйл(?:ийг|\s)|зүйлийг)/i;
const COMMENT_RE = /^(?:энэ|дээрх)\s+зүйлийн\s+тайлбар/i;
/** «Энэ хэсгийн "…" гэснийг»: зөвхөн үг нь хүчингүй. Тэр үг текстэд үлдсэн бол хэсгийг бүхэлд нь хасна */
const WORDS_RE = /["“«]([^"”»]+)["”»]\s*(?:гэснийг|гэсэн)/i;
/** Мөрийн төгсгөлд хаалтгүй наалдсан тэмдэглэл: «…үнэлгээ; Энэ заалтыг 2026 оны … хүчингүй болсонд тооцсон./» */
const TAIL_RE = new RegExp(String.raw`(?:^|[\s/.;])((?:Энэ|Дээрх)\s+(?:хэсгийг|заалтыг|зүйлийг)\s[^/]{0,240}?(?:${REPEALED})[^/]{0,160})\/?\s*\.?\s*$`, "i");
/** Монгол Улсын цаг UTC+8 — хууль тухайн өдрийн 00:00-өөс мөрдөгдөнө */
const MN_OFFSET_MS = 8 * 3_600_000;
const DAY = 86_400_000;

const bare = (note: string) => note.replace(/^[\s/.]+/, "");

/** before — мөрдөж эхлээгүй, over — мөрдөх хугацаа нь дууссан */
function period(note: string, now: Date): "before" | "over" | "now" {
  if (!/мөрд/i.test(note)) return "now";
  for (const m of note.matchAll(DATE_RE)) {
    const at = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - MN_OFFSET_MS;
    const word = m[4]!.toLowerCase();
    if (/с$/.test(word)) {
      if (now.getTime() < at) return "before";
    } else if (now.getTime() >= (word.endsWith("дуустал") ? at + DAY : at)) return "over";
  }
  return "now";
}

/** «19.1.1-19.1.3, 19.1.7» → хасах хэсгүүдийн индекс. Дугаарыг зүйл, хэсгийнх нь угтваргүй ч бичдэг: «6 дахь заалтыг» */
function listedIndexes(spec: string, host: LawParagraph, a: LawArticleData): number[] {
  const at = (num: string) => {
    for (const n of [num, `${host.num}.${num}`, `${a.number}.${num}`, `${host.num.replace(/\.[^.]+$/, "")}.${num}`]) {
      const i = a.paragraphs.findIndex((p) => p.num === n);
      if (i >= 0) return i;
    }
    return -1;
  };
  const out: number[] = [];
  for (const part of spec.replace(/["“”«»\s]/g, "").split(",").filter(Boolean)) {
    const [from, to] = part.replace(/^[.–-]+|[.–-]+$/g, "").split(/[–-]/);
    const i = at(from!);
    const j = to ? at(to) : i;
    if (i >= 0 && j >= i) for (let k = i; k <= j; k++) out.push(k);
  }
  return out;
}

/** Хэсэг хасагдвал түүний дэд заалтууд ч хамт: «47.5» → «47.5.1», «47.5.2» */
function withChildren(i: number, paragraphs: LawParagraph[]): number[] {
  const num = paragraphs[i]!.num;
  return num ? [i, ...paragraphs.flatMap((p, k) => (p.num.startsWith(`${num}.`) ? [k] : []))] : [i];
}

/** Хүчингүй болгосон хуулийг нь Цэц хүчингүй болгосон: заалт хэвээр (ИХШХШ 176¹, 177) */
const RESTORED_RE = /хүчингүй\s+болсонд\s+тооцсугай[^/]*гэсэн\s+нь[^/]*Үндсэн\s+хууль\s+зөрчсөн/i;

/** «Энэ хэсэгт … нэмэлт, өөрчлөлт оруулсан» (хэсэг өөрөө өмнө нь байсан) */
const AMENDED_RE = /^(?:энэ|дээрх)\s+(?:хэсэгт|заалтад)/i;
const inside = (x: LawParagraph, p: LawParagraph) => x === p || (!!p.num && x.num.startsWith(`${p.num}.`));
/** Өөрчилсөн хуулийн өдөр: «… 2023 оны 07 дугаар сарын 07-ны өдрийн хуулиар» */
const actDate = (n: string) => {
  const m = /(\d{4})\s+оны\s+(\d{1,2})\s*(?:дугаар|дүгээр)?\s+сарын\s+(\d{1,2})(?:\s*-\s*[а-яёөү]+)?\s+(?:өдрийн\s+)?хуулиар/i.exec(n);
  return m ? Number(m[1]) * 10_000 + Number(m[2]) * 100 + Number(m[3]) : 0;
};

/** Мөрдөж эхлэх өдөр: «2027-01-01» */
function startsOn(note: string): string {
  for (const m of note.matchAll(DATE_RE)) if (/с$/i.test(m[4]!)) return `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}`;
  return "";
}

const QUOTED = String.raw`["“”«»„]([^"“”«»„]+)["“”«»„]`;
const REPLACED_RE = new RegExp(String.raw`${QUOTED}\s*гэснийг\s*${QUOTED}\s*гэж`, "gi");
const INSERTED_RE = new RegExp(String.raw`${QUOTED}\s*гэсний\s+дараа\s*${QUOTED}`, "gi");
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Бүтэн үг, бүтэн тоогоороо таарах газрууд: «400» нь «1 400 000», «400.5» дотор таарахгүй */
const whole = (s: string) => new RegExp(String.raw`(?<![\p{L}\d]|\d[.,\s])${escape(s)}(?!\d|[.,]\d|\s\d{3}(?!\d))`, "gu");
const count = (text: string, s: string) => [...text.matchAll(whole(s))].length;

/**
 * legalinfo.mn удахгүй мөрдөгдөх үгийг шууд текстэд нь оруулаад, хуучныг нь тэмдэглэлд үлдээдэг: «"50" гэснийг "400" гэж
 * өөрчлөлт оруулсан бөгөөд 2027 … эхлэн дагаж мөрдөнө». Шинэ үг нь хэсэгт яг нэг удаа байгаа бол буцааж солиход өнөөдрийн үг яг
 * гарна. Ганц эргэлзээ байвал null: хэсгийг урьдын адил хасна.
 */
function wordingToday(p: LawParagraph, children: LawParagraph[], notes: string[]): string | null {
  let text = p.text;
  for (const n of [...notes].reverse()) {
    const own = bare(n);
    const scope = own.split(/["“”«»„]/)[0]!;
    if (/дугаарыг|найруул|нэмсэн|хас(?:сан|аж|ч)/i.test(own) || /зүйлийн|\d\s*(?:дахь|дэх|дах)\s/i.test(scope)) return null;
    const swaps = [...own.matchAll(REPLACED_RE)].map((m) => ({ now: m[2]!.trim(), was: m[1]!.trim() }));
    const adds = [...own.matchAll(INSERTED_RE)].map((m) => ({ now: `${m[1]!.trim()} ${m[2]!.trim()}`, was: m[1]!.trim() }));
    const all = [...swaps, ...adds];
    if (!all.length || all.length !== [...own.matchAll(/гэс[а-яөү]*ий/gi)].length || (/нэмэлт/i.test(own) && !adds.length)) return null;
    if (all.some((x) => !x.now || !x.was || count(text, x.now) !== 1 || children.some((c) => count(c.text, x.now)))) return null;
    // Нэг солилтын үр дүн нөгөөгийнхөө үгийг дахин үүсгэхгүйн тулд бүгдийг эхний текст дээрх байраар нь
    const places = all.map((x) => ({ ...x, at: [...text.matchAll(whole(x.now))][0]!.index })).sort((a, b) => b.at - a.at);
    if (places.some((x, i) => i > 0 && x.at + x.now.length > places[i - 1]!.at)) return null;
    for (const x of places) text = text.slice(0, x.at) + x.was + text.slice(x.at + x.now.length);
  }
  return text;
}

type Effect = "whole" | number[];

/** Хүчингүй болгосон тэмдэглэл юуг хассан бэ */
function repeals(note: string, i: number, a: LawArticleData): Effect {
  const host = a.paragraphs[i]!;
  const out: number[] = [];
  // «Энэ хэсэгт … нэмэлт оруулсан, энэ хэсгийг … хүчингүй болсонд тооцсон»: хасах тухай хэсгийг нь л
  for (const clause of bare(note).split(/,\s*(?=(?:энэ|дээрх)\s)/i)) {
    if (!REPEALED_RE.test(clause)) continue;
    const listed = LISTED_RE.exec(clause);
    if (listed) out.push(...listedIndexes(listed[1]!, host, a).flatMap((k) => withChildren(k, a.paragraphs)));
    else if (COMMENT_RE.test(clause)) {
      if (/^тайлбар/i.test(host.text)) out.push(i);
    }
    else if (WHOLE_RE.test(clause)) return "whole";
    else if (OWN_RE.test(clause)) {
      const words = WORDS_RE.exec(clause)?.[1]?.replace(/^[\s.…]+|[\s.…]+$/g, "");
      // «энэ хэсгийн 2 дах өгүүлбэрийг»: тэр өгүүлбэр нь хуудаснаас аль хэдийн хасагдсан байж болно
      const nth = /(\d)\s*-?\s*(?:дахь|дэх|дах)\s+өгүүлбэр/i.exec(clause)?.[1];
      const gone = nth ? host.text.split(/(?<=[.!?])\s+/).length < Number(nth) : !!words && !host.text.includes(words);
      if (!gone) out.push(...withChildren(i, a.paragraphs));
    }
  }
  return out;
}

function articleText(paragraphs: LawParagraph[]): string {
  return paragraphs.map((p) => (p.num ? `${p.num}.${p.text}` : p.text)).join("\n");
}

export function inForce(articles: LawArticleData[], now: Date): LawArticleData[] {
  const out: LawArticleData[] = [];
  for (const a of articles) {
    const drop = new Set<number>();
    const pending = new Map<string, string>();
    const restored = new Map<number, { text: string; from: string }>();
    let gone = false;
    a.paragraphs.forEach((p, i) => {
      const tail = TAIL_RE.exec(p.text)?.[1];
      const future = p.notes.filter((n) => !REPEALED_RE.test(n) && period(n, now) === "before");
      const today = future.length ? wordingToday(p, a.paragraphs.filter((x) => x !== p && inside(x, p)), future) : null;
      if (today) restored.set(i, { text: today, from: future.map(startsOn).filter(Boolean).sort()[0] ?? "" });
      for (const n of tail ? [...p.notes, tail] : p.notes) {
        const when = period(n, now);
        const own = n === tail;
        if (REPEALED_RE.test(n)) {
          // Хүчингүй болох өдөр нь болоогүй: одоо хэвээр мөрдөгдөж байна
          if (when === "before") continue;
          const effect = repeals(n, i, a);
          if (effect === "whole") gone = true;
          else for (const k of own ? effect.filter((x) => x === i) : effect) drop.add(k);
        } else if (when === "over" && AMENDED_RE.test(bare(n)) && a.paragraphs.some((x) => inside(x, p) && x.notes.some((m) => actDate(m) > actDate(n)))) {
          // Түр өөрчлөлтийн дараа дахин өөрчилсөн: текст нь сүүлийнхээрээ
        } else if (today && when === "before") {
          // Өнөөдрийн үг нь сэргэсэн: үлдээнэ
        } else if (when !== "now") {
          // Шинэ найруулга нь мөрдөгдөөгүй (хуучин үг нь хуудсанд алга), эсвэл түр заалтын хугацаа дууссан
          const name = p.num || (/^тайлбар/i.test(p.text) ? "тайлбар" : "");
          if (when === "before" && name && /өөрчл/i.test(n)) pending.set(name, startsOn(n));
          if (/^энэ\s+зүйлийг/i.test(bare(n))) gone = true;
          else for (const k of withChildren(i, a.paragraphs)) drop.add(k);
        }
      }
      // Текст нь зөвхөн тэмдэглэл: хэлэх зүйлгүй
      if (tail && bare(p.text).length <= tail.length + 3) drop.add(i);
    });
    if (gone && !a.paragraphs.some((p) => p.notes.some((n) => RESTORED_RE.test(n)))) continue;
    if (!drop.size && !restored.size) {
      out.push(a);
      continue;
    }
    const kept = a.paragraphs.map((p, i) => ({ i, p: restored.has(i) ? { ...p, text: restored.get(i)!.text } : p })).filter(({ i }) => !drop.has(i));
    const paragraphs = kept.map(({ p }) => p);
    const changing = kept.flatMap(({ i, p }) => (restored.has(i) ? [{ num: p.num || "тайлбар", from: restored.get(i)!.from }] : []));
    if (!paragraphs.some((p) => p.text)) continue;
    out.push({ ...a, paragraphs, text: articleText(paragraphs), ...(pending.size ? { pending: [...pending].map(([num, from]) => ({ num, from })) } : {}), ...(changing.length ? { changing } : {}) });
  }
  return out;
}
