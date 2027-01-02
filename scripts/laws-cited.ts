/**
 * lib/laws/cited.json үүсгэнэ: гэрээний заалт, гомдлын үндэслэл, дүрэм, заавар бүрийн тулгуурладаг хуулийн хэсгийг албан бичвэрээр нь.
 *   node --import ./scripts/ts.mjs scripts/laws-cited.ts          — шалгаад бичнэ
 *   node --import ./scripts/ts.mjs scripts/laws-cited.ts --check  — зөвхөн шалгана (юу өөрчлөгдсөнийг хэлнэ)
 *   … --only=lease,sublease  — зөвхөн эдгээр төрлийн эшлэлийг дахин цуглуулна (бичиж байх үед хурдан); бусдынх нь файлд байгаагаараа үлдэнэ
 * Хуулийн хуудсыг legalinfo.mn-ээс нэг удаа татаад node_modules/.cache/legalinfo-д хадгална; шинээр татах бол тэр хавтсыг устгана.
 * Хууль өөрчлөгдсөн бол: юу өөрчлөгдсөнийг уншиж, заалтаа засаад дахин ажиллуулна. Энэ файлыг ажиллуулах нь «заалт зөв хэвээр» гэсэн баталгаа.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { gunzipSync, gzipSync } from "node:zlib";
import { inForce } from "@/lib/geree/laws/in-force";
import { parseLawHtml } from "@/lib/geree/laws/parse";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import type { AnyLawCode, LawArticleData, LibraryCode } from "@/lib/geree/types";
import { citedParagraphs, parseCite, sameWords } from "@/lib/laws/cite";
import { readLaw } from "@/lib/laws/collect";
import { lawUrl } from "@/lib/laws/list";
import { effectiveFromText, mnDay, niceTitle } from "@/lib/laws/rules";
import { allCites, everyUse } from "../tests/laws/uses";

/** Мөрдөж эхлэх шинэ найруулгыг нь уншиж, манай бичвэр түүнд ч таарахыг баталсан эшлэлүүд → өдөр */
import reviewed from "./laws-next.json" with { type: "json" };

const FILE = "lib/laws/cited.json";
const CACHE = "node_modules/.cache/legalinfo";
const LISTED = "node_modules/.cache/legalinfo/list.json";
const now = new Date(process.env.LAWS_NOW ?? Date.now());

async function page(id: string): Promise<string> {
  const file = `${CACHE}/${id}.html.gz`;
  if (existsSync(file)) return gunzipSync(readFileSync(file)).toString("utf8");
  const res = await fetch(lawUrl(id), { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
  const html = await res.text();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, gzipSync(html));
  return html;
}

interface LawText {
  title: string;
  from: string | null;
  all: LawArticleData[];
}
async function law(code: string): Promise<LawText> {
  const core = LAW_SOURCES.find((s) => s.code === code);
  const id = core?.lawId ?? code.slice(1);
  const html = await page(id);
  const parsed = parseLawHtml(html, (core?.code ?? code) as AnyLawCode as LibraryCode, lawUrl(id));
  if (parsed.status !== "valid") throw new Error(`${code}: ${parsed.status}`);
  // Сайтын өөрийнх нь уншдагтай яг ижил (lib/geree/laws/sync.ts, lib/laws/collect.ts)
  const seen = new Set<string>();
  const articles = core ? parsed.articles.filter((a) => !seen.has(a.id) && seen.add(a.id)) : readLaw(html, { id, chars: 0 });
  const titles = existsSync(LISTED) ? (JSON.parse(readFileSync(LISTED, "utf8")) as Record<string, string>) : {};
  return { title: core?.title ?? titles[id] ?? niceTitle(parsed.title), from: effectiveFromText(articles.slice(-4).map((a) => a.text).join("\n")), all: articles };
}

/** Бүх хувилбарыг бөглөж эшлэл цуглуулах нь удаан тул хэд хэдэн процесст хувааж зэрэг хийнэ */
const PART = "--part=";
const part = process.argv.find((x) => x.startsWith(PART));
if (part) {
  process.stdout.write(JSON.stringify(allCites(part.slice(PART.length).split(","))));
  process.exit(0);
}
async function collect(only: string[] | null): Promise<Record<string, string[]>> {
  const names = everyUse().filter((u) => !only || only.some((o) => u === o || u === `draft:${o}`));
  const n = Math.min(8, Math.ceil(names.length / 4));
  if (n < 2) return allCites(only);
  const parts = Array.from({ length: n }, (_, i) => names.filter((_, j) => j % n === i));
  const got = await Promise.all(parts.map((p) => promisify(execFile)(process.execPath, ["--import", "./scripts/ts.mjs", process.argv[1]!, PART + p.join(",")], { maxBuffer: 1 << 28 })));
  return Object.assign({}, ...got.map((x) => JSON.parse(x.stdout) as Record<string, string[]>));
}

type Rows = [string, string][];
const only = process.argv.find((x) => x.startsWith("--only="))?.slice(7).split(",") ?? null;
const old = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, "utf8")) as { refs: Record<string, Rows[]>; by: Record<string, string[]> }) : null;
const by = { ...(only ? old?.by : {}), ...(await collect(only)) };
const refs = [...new Set(Object.values(by).flat())].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
const laws = new Map<string, LawText>();
for (const code of new Set(refs.map((r) => parseCite(r).code as string))) laws.set(code, await law(code));

const today = mnDay(now);
const out = { laws: {} as Record<string, string>, articles: {} as Record<string, string>, refs: {} as Record<string, Rows[]>, by: Object.fromEntries(Object.entries(by).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, [...v].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))])), starts: {} as Record<string, string> };
const errors: string[] = [];
for (const ref of refs) {
  const { code, articleId } = parseCite(ref);
  const text = laws.get(code)!;
  const raw = text.all.find((a) => a.id === articleId);
  if (!raw) {
    errors.push(`${ref}: ийм зүйл алга`);
    continue;
  }
  const at = (day: string): Rows => (text.from && day < text.from ? [] : citedParagraphs(ref, inForce([raw], new Date(`${day}T04:00:00Z`))[0]).map((p) => [p.num, p.text.trim()]));
  const days = [...new Set([...(text.from ? [text.from] : []), ...raw.paragraphs.flatMap((p) => p.notes.flatMap((n) => [...n.matchAll(/(\d{4})\s+оны\s+(\d{1,2})\s*(?:дугаар|дүгээр)?\s+сарын\s+(\d{1,2})[^/]{0,12}өдрөөс/giu)].map((m) => `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}`)))])].filter((d) => d > today).sort();
  const current = at(today);
  const editions: Rows[] = current.length ? [current] : [];
  for (const day of days) {
    const next = at(day);
    if (!editions.length && next.length) {
      editions.push(next);
      out.starts[ref] = day;
    } else if (next.length && !editions.some((e) => sameWords(e, next))) {
      if ((reviewed as Record<string, string>)[ref] === day) editions.push(next);
      else errors.push(`${ref}: ${day}-ээс өөр болно, уншаад scripts/laws-next.json-д нэмнэ:\n${next.map(([n, t]) => `      ${n} ${t}`).join("\n")}`);
    } else if (!next.length) errors.push(`${ref}: ${day}-ээс хүчингүй болно`);
  }
  if (!editions.length) {
    errors.push(`${ref}: ийм хэсэг алга`);
    continue;
  }
  out.refs[ref] = editions;
  out.laws[code] = text.title;
  out.articles[articleId] = raw.title;
}

for (const [ref, editions] of Object.entries(out.refs)) {
  const was = old?.refs[ref]?.[0];
  if (was && !sameWords(was, editions[0]!)) console.log(`ӨӨРЧЛӨГДСӨН ${ref}\n   өмнө: ${was.map((x) => x.join(" ")).join(" / ")}\n   одоо: ${editions[0]!.map((x) => x.join(" ")).join(" / ")}`);
}
if (errors.length) {
  console.log(`АЛДАА ${errors.length}:\n   ${errors.join("\n   ")}`);
  process.exitCode = 1;
}
if (!process.argv.includes("--check") && (!errors.length || process.argv.includes("--force"))) writeFileSync(FILE, `${JSON.stringify(out, null, 0).replace(/("refs":\{|"by":\{|"articles":\{|"laws":\{|"starts":\{)/g, "\n$1").replace(/(\]\]\]|\]),"/g, '$1,\n"')}\n`);
console.log(`${Object.keys(out.by).length} хэрэглэгч, ${refs.length} эшлэл, ${laws.size} хууль`);
