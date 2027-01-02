import "server-only";
import type { AnyLawCode, LawArticleData, VerifiedLawRef } from "@/lib/geree/types";
import { citedParagraphs, parseCite, sameWords } from "@/lib/laws/cite";
import snapshot from "@/lib/laws/cited.json";
import type { Library } from "@/lib/laws/library";
import { mnDay } from "@/lib/laws/rules";

/**
 * Хуулийн өөрчлөлтөөс хамгаалах. Гэрээний заалт, гомдлын үндэслэл, заавар бүр тодорхой хуулийн хэсэгт тулгуурладаг (`law`).
 * Тэдгээрийг бичихдээ тулгасан албан эх бичвэрийг cited.json-д хадгалсан. Сайтын хуулийн сан (legalinfo.mn-ээс өөрөө шинэчлэгддэг)
 * дахь текст түүнээс зөрвөл тухайн заалтыг хэрэглэдэг зүйлийг л түр зогсооно: хуучин хуулиар бичиг гаргахгүй.
 * cited.json-ийг scripts/laws-cited.ts үүсгэнэ — гараар засахгүй.
 */
interface Snapshot {
  laws: Record<string, string>;
  articles: Record<string, string>;
  /** Эшлэл → зөвшөөрсөн найруулгууд (одоогийнх, мөрдөж эхлэх өдөр нь мэдэгдсэн дараагийнх); найруулга бүр [дугаар, бичвэр] мөрүүд */
  refs: Record<string, [string, string][][]>;
  /** Хэрэглэгч («draft:loan», «complaint:shop») → эшлэлүүд */
  by: Record<string, string[]>;
  /** Баталсан ч мөрдөж эхлээгүй байсан эшлэл → эхлэх өдөр (2027-01-01) */
  starts: Record<string, string>;
}
const CITED = snapshot as unknown as Snapshot;

export const usesOfLaw = (prefix: string): string[] => Object.keys(CITED.by).filter((k) => k.startsWith(prefix));
export const refsOf = (use: string): string[] | null => CITED.by[use] ?? null;

/** changed — эх бичвэр нь зөрсөн; missing — сангаас олдохгүй (хүчингүй болсон, мөрдөж эхлээгүй, татагдаагүй) */
export type CiteProblem = "changed" | "missing";

const OK_MS = 10 * 60_000;
const BAD_MS = 60_000;
const cache = new WeakMap<Library, { at: number; value: Promise<Map<string, CiteProblem>> }>();

async function compare(library: Library): Promise<Map<string, CiteProblem>> {
  const refs = Object.keys(CITED.refs);
  const found = new Map((await library.articles([...new Set(refs.map((r) => parseCite(r).articleId))])).map((a) => [a.id, a]));
  const out = new Map<string, CiteProblem>();
  for (const ref of refs) {
    const now = citedParagraphs(ref, found.get(parseCite(ref).articleId));
    if (!now.length) out.set(ref, "missing");
    else if (!CITED.refs[ref]!.some((edition) => sameWords(edition, now.map((p) => [p.num, p.text])))) out.set(ref, "changed");
  }
  return out;
}

/** Зөрсөн эшлэлүүд. Санг 10 минут тутам нэг л удаа тулгана (зөрүүтэй үед минут тутам) */
export async function brokenCites(library: Library, now: Date, fresh = false): Promise<Map<string, CiteProblem>> {
  const hit = cache.get(library);
  if (hit && !fresh) {
    const value = await hit.value.catch(() => null);
    if (value && now.getTime() - hit.at < (value.size ? BAD_MS : OK_MS)) return value;
  }
  const value = compare(library);
  cache.set(library, { at: now.getTime(), value });
  return value;
}

/** Энэ хэрэглэгчийн зөрсөн эшлэлүүд; хоосон бол ашиглаж болно. Бүртгэлгүй хэрэглэгч үргэлж хаалттай */
export async function lawProblems(library: Library, use: string, now: Date, fresh = false): Promise<string[]> {
  const refs = refsOf(use);
  if (!refs) return ["бүртгэлгүй"];
  const broken = await brokenCites(library, now, fresh);
  return refs.filter((r) => broken.has(r));
}

/** Зөвхөн мөрдөж эхлээгүй хуулиас болж хаалттай бол нээгдэх өдөр */
export function opensOn(problems: readonly string[], now: Date, starts: Record<string, string> = CITED.starts): string | null {
  const days = problems.map((r) => starts[r] ?? "");
  return days.length && days.every((x) => x > mnDay(now)) ? days.sort().at(-1)! : null;
}

/** Эшлэл → хүнд харуулах албан текст, сангаас. Олдоогүйг орхино */
export async function lawTexts(library: Pick<Library, "articles">, refs: readonly string[]): Promise<Record<string, VerifiedLawRef>> {
  const found = new Map((await library.articles([...new Set(refs.map((r) => parseCite(r).articleId))])).map((a) => [a.id, a]));
  const out: Record<string, VerifiedLawRef> = {};
  for (const ref of refs) {
    const a = found.get(parseCite(ref).articleId);
    const paragraphs = citedParagraphs(ref, a);
    if (a && paragraphs.length) out[ref] = { articleId: a.id, lawTitle: a.lawTitle ?? CITED.laws[a.lawCode] ?? "", articleNumber: a.number, articleTitle: a.title, paragraphs: paragraphs.map(({ num, text }) => ({ num, text, notes: [] })), sourceUrl: a.sourceUrl };
  }
  return out;
}

/** «Иргэний хууль 232.4» — эзэнд мэдэгдэх, админд харуулахад */
export function citeName(ref: string): string {
  const { code, articleId, paragraph } = parseCite(ref);
  return `${CITED.laws[code] ?? code} ${paragraph || articleId.slice(code.length + 1)}`;
}

const told = new WeakMap<Library, string>();

/** Хууль өөрчлөгдөж ямар нэг зүйл түр зогссон бол эзэнд нэг удаа хэлнэ (шинэ өөрчлөлт бүрд). `name` — хэрэглэгчийн нэр: «Мөнгө зээлэх гэрээ» */
export async function watchCites(library: Library, now: Date, name: (use: string) => string, notify: (t: string) => Promise<void>, starts: Record<string, string> = CITED.starts): Promise<string[]> {
  const broken = await brokenCites(library, now);
  // Мөрдөж эхлэх өдөр нь болоогүй хууль бол хүлээж байгаа, мэдэгдэх зүйлгүй
  const refs = [...broken.keys()].filter((r) => !opensOn([r], now, starts)).sort();
  const key = refs.join(",");
  if (key === (told.get(library) ?? "")) return refs;
  told.set(library, key);
  if (!refs.length) {
    await notify("✅ Хууль: эшилсэн бүх заалт legalinfo.mn-тэй таарч байна. Зогссон зүйл алга.").catch(() => undefined);
    return refs;
  }
  const uses = Object.entries(CITED.by).filter(([, v]) => v.some((r) => refs.includes(r))).map(([k]) => name(k));
  const short = (list: string[]) => `${list.slice(0, 12).join(", ")}${list.length > 12 ? ` … (нийт ${list.length})` : ""}`;
  await notify(`🔴 Эшилсэн хууль өөрчлөгдлөө: ${short(refs.map(citeName))}.\nТүр зогссон: ${short(uses)}.\nБичвэрээ шинэ хуультай тулгаж засах хэрэгтэй.`).catch(() => undefined);
  return refs;
}

/** Локал туршилт, тестэд: эшилсэн зүйлсийг жинхэнэ бичвэрээр нь сан болгоно */
export function citedArticles(): LawArticleData[] {
  const out = new Map<string, LawArticleData>();
  for (const [ref, editions] of Object.entries(CITED.refs)) {
    const { articleId, code } = parseCite(ref);
    const a = out.get(articleId) ?? { id: articleId, lawCode: code as AnyLawCode, lawTitle: CITED.laws[code], number: articleId.slice(code.length + 1), title: CITED.articles[articleId] ?? "", paragraphs: [], text: "", sourceUrl: `https://legalinfo.mn/mn/detail?lawId=${code.replace(/^L/, "")}` };
    for (const [num, text] of editions[0]!) if (!a.paragraphs.some((p) => p.num === num)) a.paragraphs.push({ num, text, notes: [] });
    out.set(articleId, a);
  }
  for (const a of out.values()) {
    a.paragraphs.sort((x, y) => x.num.localeCompare(y.num, "en", { numeric: true }));
    a.text = a.paragraphs.map((p) => (p.num ? `${p.num}.${p.text}` : p.text)).join("\n");
  }
  return [...out.values()];
}
