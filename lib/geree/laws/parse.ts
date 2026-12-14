import { parse } from "node-html-parser";
import type { LawArticleData, LawCode, LawParagraph } from "@/lib/geree/types";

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
const HEADER_RE = /^(\d+(?:\/\d+)?[⁰¹²³⁴⁵⁶⁷⁸⁹]*)\s*(?:дугаар|дүгээр)\s+зүйл\.?\s*(.*)$/i;
const PARA_RE = /^(\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*(?:\.\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*)+)\.\s*([\s\S]*)$/;
const FLAT_PARA_RE = /^(\d+(?:\.\d+)*)\.\s*([\s\S]*)$/;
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
  return (mongolian.length ? mongolian : all)
    .flatMap((c) => c.querySelectorAll("p"))
    .filter((p) => !seen.has(p) && seen.add(p))
    .map((p) => clean(p.text))
    .filter((l) => l && l !== "Хэвлэх");
}

function articleText(paragraphs: LawParagraph[]): string {
  return paragraphs.map((p) => (p.num ? `${p.num}.${p.text}` : p.text)).join("\n");
}

export function parseLawHtml(
  html: string,
  code: LawCode,
  sourceUrl: string,
): { title: string; status: LawStatus; articles: LawArticleData[] } {
  const root = parse(superscripts(html));
  const title = clean(root.querySelector("title")?.text ?? "");
  const status = lawStatus(root);
  const lines = contentLines(root);

  const hasHeaders = lines.some((l) => HEADER_RE.test(l));
  if (!hasHeaders) return { title, status, articles: flatDocument(lines, code, sourceUrl, title) };

  const articles: LawArticleData[] = [];
  let cur: LawArticleData | null = null;
  /** Бүлгийн гарчгийн дараах нэр (жишээ «Үүргийн гүйцэтгэлийг хангах арга») — дараагийн зүйл хүртэл алгасна */
  let inHeading = false;

  const finish = () => {
    if (cur) {
      cur.text = articleText(cur.paragraphs);
      articles.push(cur);
    }
    cur = null;
  };

  for (const line of lines) {
    const h = HEADER_RE.exec(line);
    if (h) {
      finish();
      inHeading = false;
      const number = h[1]!;
      cur = { id: `${code}-${number}`, lawCode: code, number, title: (h[2] ?? "").trim(), paragraphs: [], text: "", sourceUrl };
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
      const last = article.paragraphs[article.paragraphs.length - 1];
      if (last) last.notes.push(line);
      else article.paragraphs.push({ num: "", text: "", notes: [line] });
      continue;
    }
    const m = PARA_RE.exec(line);
    if (m) {
      article.paragraphs.push({ num: m[1]!, text: m[2]!.trim(), notes: [] });
      continue;
    }
    // Дугааргүй мөр — өмнөх хэсгийн үргэлжлэл эсвэл (хэсэггүй бол) дугааргүй хэсэг
    const last = article.paragraphs[article.paragraphs.length - 1];
    if (last && last.text) last.text = `${last.text} ${line}`;
    else article.paragraphs.push({ num: "", text: line, notes: [] });
  }
  finish();
  return { title, status, articles };
}

function flatDocument(lines: string[], code: LawCode, sourceUrl: string, title: string): LawArticleData[] {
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
