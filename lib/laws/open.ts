import type { LawArticleData } from "@/lib/geree/types";
import type { Library, LibraryLaw } from "@/lib/laws/library";

/**
 * Нээлттэй хуулийн сан (/huuli): хэн ч, хэдэн ч удаа үнэгүй уншиж, хайна. AI оролцохгүй: үгээр нь хайж, кодоор эрэмбэлнэ.
 * Эх бичвэр нь legalinfo.mn-ийнх; энд зөвхөн өнөөдөр мөрдөгдөж байгаа найруулга харагдана.
 */
export const QUERY_MAX = 80;
const WORDS_MAX = 5;
const FETCH = 240;
export const PAGE = 20;

/** Залгаварыг нь тайлж язгуурт ойртуулна: «түрээсийн» → «түрээс», «гэрээг» → «гэрээ». Бичвэрт «агуулсан» гэж хайдаг тул язгуур нь хангалттай */
const ENDINGS = ["нуудын", "нүүдийн", "уудын", "үүдийн", "ийнхээ", "ынхаа", "нууд", "нүүд", "гаас", "гээс", "гоос", "гөөс", "наас", "нээс", "ноос", "нөөс", "ийн", "ийг", "тай", "тэй", "той", "аас", "ээс", "оос", "өөс", "аар", "ээр", "оор", "өөр", "ууд", "үүд", "ний", "ын", "ны", "ыг", "ад", "эд", "од", "өд", "д", "т", "г"];
export function stem(word: string): string {
  for (const e of ENDINGS) if (word.length - e.length >= 3 && word.endsWith(e)) return word.slice(0, -e.length);
  return word;
}
/** Утга багатай үгс: хайлтыг нарийсгахгүй */
const SKIP = new Set(["хууль", "хуулийн", "тухай", "зүйл", "заалт", "дугаар", "дүгээр", "гэж", "юу", "вэ", "бэ", "уу", "үү", "ямар", "хэрхэн", "яаж", "байна", "болох", "ба", "болон", "эсвэл", "нь"]);
const NUMBER = /^\d+[¹²³⁴⁵⁶⁷⁸⁹]?(?:\.\d+)*$/u;

export interface Query {
  /** Хайх язгуурууд, жижиг үсгээр */
  words: string[];
  /** «232» эсвэл «232.4»: зүйлийн дугаар бичсэн бол */
  number: string | null;
  /** Хуулийн нэрийг танихад: утга багатай үгсийг оролцуулсан бүх үг */
  all: string[];
}
export function parseQuery(text: string): Query {
  const tokens = text.slice(0, QUERY_MAX).toLowerCase().split(/[^0-9a-zа-яёөү¹²³⁴⁵⁶⁷⁸⁹.]+/u).map((t) => t.replace(/^\.+|\.+$/g, "")).filter(Boolean);
  const number = tokens.find((t) => NUMBER.test(t)) ?? null;
  const all = tokens.filter((t) => !NUMBER.test(t) && t.length >= 2);
  const words = [...new Set(all.filter((t) => !SKIP.has(t)).map(stem))].filter((w) => w.length >= 3).slice(0, WORDS_MAX);
  return { words, number, all };
}

export interface Hit {
  /** Хуудасны хаяг: /huuli/IH/232 */
  href: string;
  lawTitle: string;
  number: string;
  title: string;
  /** Хамгийн их таарсан хэсэг: дугаар, товчилсон бичвэр */
  part: { num: string; text: string } | null;
  score: number;
}

export const articleHref = (lawCode: string, number: string): string => `/huuli/${encodeURIComponent(lawCode)}/${encodeURIComponent(number)}`;
export const lawHref = (lawCode: string): string => `/huuli/${encodeURIComponent(lawCode)}`;
/** Эшлэлийн зүйлээс («IH-232») хуудасны хаяг */
export const hrefOfArticleId = (articleId: string): string => {
  const i = articleId.indexOf("-");
  return articleHref(articleId.slice(0, i), articleId.slice(i + 1));
};

const count = (text: string, word: string): number => text.split(word).length - 1;
const shorten = (text: string, words: readonly string[], max = 260): string => {
  if (text.length <= max) return text;
  const at = Math.min(...words.map((w) => text.toLowerCase().indexOf(w)).filter((i) => i >= 0), text.length);
  const from = Math.max(0, Math.min(at - 60, text.length - max));
  return `${from > 0 ? "…" : ""}${text.slice(from, from + max).trim()}${from + max < text.length ? "…" : ""}`;
};

/** Гарчигт таарсан нь бичвэрт таарснаас, олон таарсан нь цөөнөөс дээр; ижил бол богино зүйл дээр */
export function rank(articles: readonly LawArticleData[], q: Query): Hit[] {
  return articles
    .map((a): Hit => {
      const title = a.title.toLowerCase();
      const lawTitle = (a.lawTitle ?? "").toLowerCase();
      const text = a.text.toLowerCase();
      let score = 0;
      for (const w of q.words) score += (title.includes(w) ? 6 : 0) + (lawTitle.includes(w) ? 3 : 0) + Math.min(count(text, w), 5);
      if (q.words.length > 1 && q.words.every((w) => title.includes(w))) score += 6;
      score -= Math.min(a.text.length / 4000, 2);
      const parts = a.paragraphs.filter((p) => p.num && p.text).map((p) => ({ p, n: q.words.reduce((n, w) => n + (p.text.toLowerCase().includes(w) ? 1 : 0), 0) }));
      const best = parts.sort((x, y) => y.n - x.n)[0];
      return { href: articleHref(a.lawCode, a.number), lawTitle: a.lawTitle ?? "", number: a.number, title: a.title, part: best && best.n > 0 ? { num: best.p.num, text: shorten(best.p.text, q.words) } : null, score };
    })
    .sort((x, y) => y.score - x.score || x.lawTitle.localeCompare(y.lawTitle, "mn") || x.number.localeCompare(y.number, "en", { numeric: true }));
}

/** «Иргэний хууль 232», «хөдөлмөрийн 80.1» гэж бичсэн бол тэр хууль: нэрнийх нь үг бүр асуултад (язгуураар) байгаа хамгийн богино нэртэй нь */
export function lawNamed(laws: readonly LibraryLaw[], q: Query): LibraryLaw | null {
  const said = q.all.map(stem);
  if (!said.length) return null;
  const fits = laws
    .map((l) => ({ l, names: l.title.toLowerCase().split(/[^а-яёөү]+/u).filter((w) => w.length >= 2 && !SKIP.has(w)).map(stem) }))
    .filter((x) => x.names.length > 0 && said.filter((s) => !SKIP.has(s)).length > 0 && said.filter((s) => !SKIP.has(s)).every((s) => x.names.some((n) => n.startsWith(s) || s.startsWith(n))));
  return fits.sort((a, b) => a.names.length - b.names.length || a.l.title.length - b.l.title.length)[0]?.l ?? null;
}

export interface Found {
  /** Нэр, дугаараар нь шууд таньсан зүйл */
  direct: Hit | null;
  /** Нэрээр нь таньсан хууль (дугааргүй бичсэн бол гарчгийг нь санал болгоно) */
  law: LibraryLaw | null;
  hits: Hit[];
  total: number;
}

const cache = new Map<string, { at: number; found: Found }>();
const CACHE_MS = 10 * 60_000;
const CACHE_MAX = 400;

export async function searchLaws(library: Library, text: string, now: Date): Promise<Found> {
  const q = parseQuery(text);
  const key = `${q.all.join(" ")}|${q.number ?? ""}`;
  const kept = cache.get(key);
  if (kept && now.getTime() - kept.at < CACHE_MS) return kept.found;
  const law = lawNamed(await library.laws(), q);
  let direct: Hit | null = null;
  if (law && q.number) {
    const [a] = await library.articles([`${law.code}-${q.number.split(".")[0]}`]);
    if (a) {
      const p = a.paragraphs.find((x) => x.num === q.number);
      direct = { href: `${articleHref(a.lawCode, a.number)}${p ? `#p-${p.num}` : ""}`, lawTitle: a.lawTitle ?? law.title, number: a.number, title: a.title, part: p ? { num: p.num, text: shorten(p.text, []) } : null, score: 100 };
    }
  }
  const articles = q.words.length && library.search ? await library.search(q.words, FETCH) : [];
  const hits = rank(articles, q).filter((h) => h.href !== direct?.href.split("#")[0]);
  const found: Found = { direct, law, hits: hits.slice(0, PAGE * 3), total: hits.length };
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, { at: now.getTime(), found });
  return found;
}

/** Нэг хуулийн гарчиг: зүйлүүд дугаарын дарааллаар */
export async function lawContents(library: Library, code: string): Promise<{ law: LibraryLaw; articles: { number: string; title: string }[] } | null> {
  const law = (await library.laws()).find((l) => l.code === code);
  if (!law) return null;
  const titles = await library.titles([code]);
  return { law, articles: titles.map((t) => ({ number: t.id.slice(t.id.indexOf("-") + 1), title: t.title })) };
}

/** Нэг зүйл, өмнөх дараах зүйлийн дугаартай нь */
export async function lawArticle(library: Library, code: string, number: string): Promise<{ law: LibraryLaw; article: LawArticleData; prev: string | null; next: string | null } | null> {
  const contents = await lawContents(library, code);
  if (!contents) return null;
  const i = contents.articles.findIndex((a) => a.number === number);
  const [article] = i < 0 ? [] : await library.articles([`${code}-${number}`]);
  if (!article) return null;
  return { law: contents.law, article, prev: contents.articles[i - 1]?.number ?? null, next: contents.articles[i + 1]?.number ?? null };
}
