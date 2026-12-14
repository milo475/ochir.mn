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
 */

const HEADER_RE = /^(\d+(?:\/\d+)?)\s+(?:дугаар|дүгээр)\s+зүйл\.?\s*(.*)$/i;
const PARA_RE = /^(\d+(?:\.\d+)+)\.\s*([\s\S]*)$/;
const FLAT_PARA_RE = /^(\d+(?:\.\d+)*)\.\s*([\s\S]*)$/;
const NOTE_RE = /^\/[\s\S]*\/\.?$/;
/** «I ХЭСЭГ», «I ДЭД ХЭСЭГ», «НЭГДҮГЭЭР БҮЛЭГ», «АРВАН ЕСДҮГЭЭР БҮЛЭГ» */
const HEADING_RE = /^[IVXLC\dА-ЯЁӨҮ\s.,-]*(?:БҮЛЭГ|ХЭСЭГ)$/u;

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

function isUpperHeading(line: string): boolean {
  return HEADING_RE.test(line) && line === line.toUpperCase();
}

function articleText(paragraphs: LawParagraph[]): string {
  return paragraphs.map((p) => (p.num ? `${p.num}.${p.text}` : p.text)).join("\n");
}

export function parseLawHtml(html: string, code: LawCode, sourceUrl: string): { title: string; articles: LawArticleData[] } {
  const root = parse(html);
  const title = clean(root.querySelector("title")?.text ?? "");
  const lines = root
    .querySelectorAll(".main-huuliin-content p")
    .map((p) => clean(p.text))
    .filter((l) => l && l !== "Хэвлэх");

  const hasHeaders = lines.some((l) => HEADER_RE.test(l));
  if (!hasHeaders) return { title, articles: flatDocument(lines, code, sourceUrl, title) };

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
    const article: LawArticleData = cur;
    if (isUpperHeading(line)) {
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
  return { title, articles };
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
