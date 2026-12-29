import { parse } from "node-html-parser";
import { fixLetters } from "@/lib/laws/rules";
import type { AnyLawCode, LawArticleData, LawParagraph } from "@/lib/geree/types";

/**
 * legalinfo.mn-ийн хуулийн хуудсыг (сервер талд рендерлэсэн HTML) зүйл,
 * хэсэг болгон задлана. Зөвхөн `.main-huuliin-content` доторх `<p>`-г уншина
 * (хажуугийн «сонсох» жагсаалт, «Хэвлэх» товч гэх мэт нь орохгүй).
 *
 * Мөрүүд:
 *   «232 дугаар зүйл. Анз»                — зүйлийн толгой (дугаар/дүгээр)
 *   «232.4.Анз нь …»                      — хэсэг (дугаар нь цэгтэй олон түвшин)
 *   «/Энэ хэсэгт … өөрчлөлт оруулсан/»     — өмнөх хэсгийн тэмдэглэл
 *   «АРВАН ЕСДҮГЭЭР БҮЛЭГ», дараа нь нэр   — бүлгийн гарчиг, алгасна
 * Зүйлийн толгой огт байхгүй (жишээ нь тогтоол) бол бүхэлд нь нэг зүйл.
 *
 * Нэмэгдсэн зүйл, хэсгийг legalinfo.mn «42<sup>1</sup>дүгээр зүйл» гэж бичдэг — «42¹» болгож уншина
 * (текстээр нь уншвал «421» болж, жинхэнэ 61-р зүйлтэй «6¹» давхцдаг байв).
 */

/** Дээд индексийн цифр: «42¹», «6¹.1» */
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const HEADER_RE = /^(\d+(?:[./]\d+)?[⁰¹²³⁴⁵⁶⁷⁸⁹]*)\s*\.?\s*(?:дугаар|дүгээр)\s+зүйл\s*[.:]?\s*(.*)$/i;
const PARA_RE = /^(\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*(?:\.\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*)+)(?:\.|(?=\/\s*Энэ))\s*([\s\S]*)$/;
/** Нэг түвшний дугаар «1.Энэ хуулийн …»: Эрүүгийн, Зөрчлийн хууль («11.1 дүгээр зүйл»), Үндсэн хууль, хуучин хуулиуд. «1.500 төгрөг» биш */
const SINGLE_PARA_RE = /^(\d{1,2}[⁰¹²³⁴⁵⁶⁷⁸⁹]*)\s*[.)]\s*(?=\D)([\s\S]+)$/;
const FLAT_PARA_RE = /^(\d+(?:\.\d+)*)\.\s*([\s\S]*)$/;
/** «/Энэ бүлгийг …», «/Дээрх Тавдугаар бүлгийг …», «/Дээрх "АРВАН ХОЁРДУГААР БҮЛЭГ¹"-ийг …» */
const CHAPTER_NOTE_RE = /^\/\s*(?:Энэ|Дээрх)\s+[^/\d]{0,60}?бүл(?:гийг|эг[^\s\p{L}]*-ийг)\s+(?=[^/]*хүчингүй)/iu;
const COMMENT_RE = /^Тайлбар\s*[:.-]/i;
/** Үндсэн хууль зүйлээ үгээр дугаарладаг: «Арван зургадугаар зүйл» */
const WORD_HEADER_RE = /^((?:[\p{L}]+\s+){0,2}[\p{L}]+(?:дугаар|дүгээр))\s+зүйл\s*[.:]?\s*(.*)$/iu;
const TENS: Record<string, number> = { арван: 10, хорин: 20, гучин: 30, дөчин: 40, тавин: 50, жаран: 60, далан: 70, аравдугаар: 10, хорьдугаар: 20, гучдугаар: 30, дөчдүгээр: 40, тавьдугаар: 50, жардугаар: 60, далдугаар: 70 };
const ONES: Record<string, number> = { нэгдүгээр: 1, хоёрдугаар: 2, гуравдугаар: 3, дөрөвдүгээр: 4, тавдугаар: 5, зургадугаар: 6, зургаадугаар: 6, долдугаар: 7, долоодугаар: 7, наймдугаар: 8, есдүгээр: 9 };

function wordNumber(words: string): string | null {
  let n = 0;
  for (const w of words.toLowerCase().split(/\s+/)) {
    const v = TENS[w] ?? ONES[w];
    if (v === undefined) return null;
    n += v;
  }
  return n ? String(n) : null;
}

/** Зүйлийн толгой: дугаар, гарчиг */
function header(line: string): { number: string; title: string } | null {
  const h = HEADER_RE.exec(line);
  if (h) return { number: h[1]!, title: (h[2] ?? "").trim() };
  const w = WORD_HEADER_RE.exec(line);
  const number = w && wordNumber(w[1]!);
  return number ? { number, title: (w[2] ?? "").trim() } : null;
}

/** Гарчиггүй хуулийн толгойн мөр нь өөрөө заалт байдаг: «2 дугаар зүйл.Даатгуулагчид … шилжүүлнэ.» */
const TITLE_MAX = 160;
const NOTE_RE = /^\/[\s\S]*\/\.?$/;
/** «I ХЭСЭГ», «I ДЭД ХЭСЭГ», «НЭГДҮГЭЭР БҮЛЭГ», «АРВАН ЕСДҮГЭЭР БҮЛЭГ» */
const HEADING_RE = /^[IVXLC\dА-ЯЁӨҮ\s.,-]*(?:БҮЛЭГ|ХЭСЭГ)$/u;
/** Жижиг үсгийн дэд бүлэг: «Хоёрдугаар дэд бүлэг», «Арван нэгдүгээр дэд бүлэг» (дараагийн мөр нь нэр) */
const ORDINAL_HEADING_RE = /^[\p{L}\s]*(?:дугаар|дүгээр)\s+(?:дэд\s+)?(?:бүлэг|хэсэг)$/iu;
/** Гарын үсэг: «МОНГОЛ УЛСЫН ИХ ХУРЛЫН ДАРГА С.ТӨМӨР-ОЧИР», «… САЙД Н.УЧРАЛ» — албан ёсны текст энд дуусна */
const SIGNATURE_RE = /(?:^|\s)[А-ЯЁӨҮ]\.[А-ЯЁӨҮ]+(?:-[А-ЯЁӨҮ]+)*$/u;
const CYRILLIC_RE = /[А-ЯЁӨҮа-яёөү]/g;
const LATIN_RE = /[A-Za-z]/g;

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const clean = (s: string) => decode(s).replace(/\s+/g, " ").trim();

function isHeading(line: string): boolean {
  return (HEADING_RE.test(line) && line === line.toUpperCase()) || ORDINAL_HEADING_RE.test(line);
}

/** legalinfo.mn-ийн эвдэрсэн тэмдэглэгээ: `<p style="padding-left: 3rem; >text-align:justify">196.1.8.…` — үлдэгдэл нь текст болж харагддаг */
const mended = (html: string) => html.replace(/;\s*>\s*(?:[a-z-]+\s*:\s*[^;:<>"]{1,40};?\s*)+"\s*>/gi, ';">');

/** `<sup>1</sup>` → «¹» (задлахаас өмнө, түүхий HTML дээр) */
function superscripts(html: string): string {
  return html.replace(/<sup\b[^>]*>(?:\s|&nbsp;)*(\d+)(?:\s|&nbsp;)*<\/sup>/gi, (_, d: string) =>
    [...d].map((c) => SUP[Number(c)]).join(""),
  );
}

/**
 * legalinfo.mn хуулийн хуудасны эхний таб: хүчинтэй бол «Эрх зүйн акт», хүчингүй болсон бол
 * «Хүчингүй эрх зүйн акт», үйлчлэл нь зогссон бол «Үйлчлэл зогссон эрх зүйн акт».
 */
export type LawStatus = "valid" | "repealed" | "suspended" | "unknown";

function lawStatus(root: ReturnType<typeof parse>): LawStatus {
  const tab = root.querySelector('ul.nav-tabs a[href="#bordered-tab1"]');
  const label = tab ? clean(tab.text) : "";
  if (/хүчингүй/i.test(label)) return "repealed";
  if (/зогссон/i.test(label)) return "suspended";
  if (/эрх зүйн акт/i.test(label)) return "valid";
  return "unknown";
}

function isSignature(line: string): boolean {
  return line === line.toUpperCase() && SIGNATURE_RE.test(line);
}

const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0;

/**
 * legalinfo.mn-ийн хуулийн хуудсанд хоёр `.main-huuliin-content` байдаг: эхнийх нь монгол
 * текст, дараагийнх нь албан бус англи орчуулга. Кирилл үсэг давамгайлсан хэсгүүдийг л уншина.
 */
function contentLines(root: ReturnType<typeof parse>): string[] {
  const all = root.querySelectorAll(".main-huuliin-content");
  const mongolian = all.filter((c) => count(c.text, CYRILLIC_RE) >= count(c.text, LATIN_RE));
  const seen = new Set<unknown>();
  return mongolian
    .flatMap((c) => c.querySelectorAll("p"))
    .filter((p) => !seen.has(p) && seen.add(p))
    .map((p) => fixLetters(clean(p.text)))
    .filter((l) => l && l !== "Хэвлэх");
}

function articleText(paragraphs: LawParagraph[]): string {
  return paragraphs.map((p) => (p.num ? `${p.num}.${p.text}` : p.text)).join("\n");
}

const withoutBody = (html: string) => {
  const at = html.search(/<div[^<>]*id="bordered-tab1"/);
  return at < 0 ? html : html.slice(0, at);
};

/**
 * Албан ёсны эх нь эхний таб («bordered-tab1»), албан бус англи орчуулга нь дараагийн табад. Зарим хуулийн HTML-ийн
 * хаалт буруугаас уншигч эхний табыг алдаж англи орчуулгыг авдаг байсан тул эхлээд түүхий текстээр нь таслана.
 */
function officialPart(html: string): string {
  const from = html.search(/<div[^<>]*id="bordered-tab1"/);
  if (from < 0) return "";
  const rest = html.slice(from);
  const to = rest.search(/<div[^<>]*id="(?:bordered-tab(?!1")\d+|active-tab-\d+)"/);
  return to < 0 ? rest : rest.slice(0, to);
}

/** Эхний табын зөвхөн догол мөрүүд: хаалтын алдаанаас хамаарахгүй */
function officialLines(html: string): string[] {
  const part = officialPart(html);
  const at = part.indexOf("main-huuliin-content");
  if (at < 0) return [];
  const out = [...part.slice(at).matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => fixLetters(clean(m[1]!.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, ""))))
    .filter((l) => l && l !== "Хэвлэх");
  const text = out.join(" ");
  return count(text, CYRILLIC_RE) >= count(text, LATIN_RE) ? out : [];
}

export function parseLawHtml(
  html: string,
  code: AnyLawCode,
  sourceUrl: string,
): { title: string; status: LawStatus; articles: LawArticleData[] } {
  const source = superscripts(mended(html));
  const official = officialLines(source);
  // Бүтэн хуудас 6 MB хүрдэг: эх нь олдсон бол толгой, табын хэсгийг л задална
  const root = parse(official.length ? withoutBody(source) : source);
  const title = clean(root.querySelector("title")?.text ?? "");
  const status = lawStatus(root);
  const lines = official.length ? official : contentLines(root);

  const hasHeaders = lines.some((l) => header(l));
  // Орчин үеийн хууль «232.4.» гэж, Эрүүгийн, Зөрчлийн, Үндсэн, хуучин хуулиуд «4.» гэж дугаарладаг. Орчин үеийнхэд ганц
  // дугаартай мөр нь хэсэг биш, өмнөх хэсгийн үргэлжлэл
  const single = lines.filter((l) => !PARA_RE.test(l) && SINGLE_PARA_RE.test(l)).length;
  const singles = single > lines.filter((l) => PARA_RE.test(l)).length;
  if (!hasHeaders) return { title, status, articles: flatDocument(lines, code, sourceUrl, title) };

  const articles: LawArticleData[] = [];
  let cur: LawArticleData | null = null;
  /** Бүлгийн гарчгийн дараах нэр (жишээ «Үүргийн гүйцэтгэлийг хангах арга») — дараагийн зүйл хүртэл алгасна */
  let inHeading = false;

  const finish = () => {
    if (cur) {
      // Гарчиг нь өөрөө заалт: хэсэггүй, эсвэл гарчиг байхын аргагүй урт
      if (cur.title && (!cur.paragraphs.some((p) => p.text) || cur.title.length > TITLE_MAX)) {
        cur.paragraphs = [{ num: "", text: cur.title, notes: cur.paragraphs.filter((p) => !p.text).flatMap((p) => p.notes) }, ...cur.paragraphs.filter((p) => p.text)];
        if (cur.title.length > TITLE_MAX) cur.title = `${cur.title.slice(0, TITLE_MAX - 1).trimEnd()}…`;
      }
      cur.text = articleText(cur.paragraphs);
      articles.push(cur);
    }
    cur = null;
  };

  /** Одоогийн бүлгийн эхний зүйлийн байр */
  let chapterFrom = 0;

  for (const line of lines) {
    const h = header(line);
    if (h) {
      if (inHeading) {
        finish();
        chapterFrom = articles.length;
      }
      finish();
      inHeading = false;
      cur = { id: `${code}-${h.number}`, lawCode: code, number: h.number, title: h.title, paragraphs: [], text: "", sourceUrl };
      continue;
    }
    if (!cur) continue; // оршил (хуулийн нэр, огноо, эхний бүлгийн гарчиг)
    if (isSignature(line)) break;
    const article: LawArticleData = cur;
    if (isHeading(line)) {
      inHeading = true;
      continue;
    }
    if (inHeading) continue;
    if (NOTE_RE.test(line)) {
      // «/Энэ бүлгийг … хүчингүй болсонд тооцсон/» бүлгийн сүүлийн зүйлийн доор байдаг: бүлгийн бүх зүйлд хамаатай
      if (CHAPTER_NOTE_RE.test(line)) {
        const note = line.replace(CHAPTER_NOTE_RE, "/Энэ зүйлийг ");
        for (const a of [...articles.slice(chapterFrom), article]) (a.paragraphs.at(-1) ?? a.paragraphs[a.paragraphs.push({ num: "", text: "", notes: [] }) - 1]!).notes.push(note);
        continue;
      }
      const last = article.paragraphs[article.paragraphs.length - 1];
      if (last) last.notes.push(line);
      else article.paragraphs.push({ num: "", text: "", notes: [line] });
      continue;
    }
    const m = PARA_RE.exec(line) ?? (singles || article.number.includes(".") ? SINGLE_PARA_RE.exec(line) : null);
    if (m) {
      article.paragraphs.push({ num: m[1]!, text: m[2]!.trim(), notes: [] });
      continue;
    }
    // Дугааргүй мөр — өмнөх хэсгийн үргэлжлэл эсвэл (хэсэггүй бол) дугааргүй хэсэг
    const last = article.paragraphs[article.paragraphs.length - 1];
    // «Тайлбар:» нь сүүлийн хэсгийнх биш, зүйлийнх: Эрүүгийн, Зөрчлийн хуульд нэр томьёо, хэмжээг тогтоодог
    if (last && last.text && !COMMENT_RE.test(line)) last.text = `${last.text} ${line}`;
    else article.paragraphs.push({ num: "", text: line, notes: [] });
  }
  finish();
  return { title, status, articles };
}

function flatDocument(lines: string[], code: AnyLawCode, sourceUrl: string, title: string): LawArticleData[] {
  const paragraphs: LawParagraph[] = [];
  let started = false;
  for (const line of lines) {
    const m = FLAT_PARA_RE.exec(line);
    if (m) {
      started = true;
      paragraphs.push({ num: m[1]!, text: m[2]!.trim(), notes: [] });
      continue;
    }
    if (!started) continue; // гарчиг, огноо
    if (isSignature(line)) break;
    if (NOTE_RE.test(line) && paragraphs.length) {
      paragraphs[paragraphs.length - 1]!.notes.push(line);
      continue;
    }
    const last = paragraphs[paragraphs.length - 1];
    if (last) last.text = `${last.text} ${line}`;
  }
  if (!paragraphs.length) return [];
  return [{ id: `${code}-1`, lawCode: code, number: "1", title, paragraphs, text: articleText(paragraphs), sourceUrl }];
}
