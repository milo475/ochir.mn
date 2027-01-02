import { parseLawHtml } from "@/lib/geree/laws/parse";
import { LAW_SOURCES, lawSource } from "@/lib/geree/laws/sources";
import type { GereeStore, LawSourceRecord } from "@/lib/geree/store";
import type { LawArticleData, LawCode } from "@/lib/geree/types";
import { refsOf } from "@/lib/laws/cited";
import { parseCite } from "@/lib/laws/cite";

/**
 * Хуулийн санг legalinfo.mn-ээс шинэчлэх. Хуудас дутуу/өөрчлөгдсөн бол
 * (зүйл цөөн, шаардлагатай зүйл алга) ХУУЧИН сангаа үлдээж, Telegram-д анхааруулна.
 */

export interface LawSyncDeps {
  store: GereeStore;
  fetchHtml: (url: string) => Promise<string>;
  now: () => Date;
  notify: (t: string) => Promise<void>;
}

export interface LawSyncResult {
  code: LawCode;
  ok: boolean;
  count: number;
  error?: string;
}

const DAY = 86_400_000;
const STALE_MS = 7 * DAY;
/** Алдаа гарснаас хойш автоматаар дахин оролдохгүй хугацаа (Telegram-ыг үерлэхгүй) */
const ERROR_BACKOFF_MS = DAY;
const MIN_BYTES = 50_000;
const UA = "OchirGereeBot/1.0 (+https://ochirservice.com)";

class Rejected extends Error {}

/**
 * Ямар ч гэрээнд хэрэглэдэг нийтлэг дүрмүүдийн эшилсэн зүйлсээс энэ санд (LAW_SOURCES) байх ёстой нь: эдгээргүй бол гэрээ шалгахгүй,
 * хуудсыг нь буруу уншсан гэж үзнэ. Бусад хууль нь тусдаа санд (lib/laws), эшлэл нь алга бол тухайн дүрэм ажиллахгүй (check/make.ts)
 */
export const requiredArticleIds = (): string[] => {
  const ids = new Set((refsOf("check:other") ?? []).map(parseCite).filter((c) => !!lawSource(c.code as LawCode)).map((c) => c.articleId));
  return [...ids];
};

export async function syncLaws(d: LawSyncDeps, codes: LawCode[] = LAW_SOURCES.map((s) => s.code)): Promise<LawSyncResult[]> {
  const required = requiredArticleIds();
  const results: LawSyncResult[] = [];
  for (const code of codes) {
    const src = lawSource(code);
    if (!src) {
      results.push({ code, ok: false, count: 0, error: "эх сурвалж тодорхойгүй" });
      continue;
    }
    let count = 0;
    try {
      const html = await d.fetchHtml(src.url);
      const law = parseLawHtml(html, code, src.url);
      if (law.status === "repealed") throw new Rejected("legalinfo.mn дээр хүчингүй болсон гэж тэмдэглэгдсэн");
      if (law.status === "suspended") throw new Rejected("legalinfo.mn дээр үйлчлэл нь зогссон гэж тэмдэглэгдсэн");
      const parsed = law.articles;
      // Давхардсан id (байх ёсгүй) — эхнийхийг үлдээнэ
      const seen = new Set<string>();
      const articles: LawArticleData[] = parsed.filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)));
      count = articles.length;
      if (count < src.minArticles) throw new Rejected(`зүйлийн тоо ${count} (хамгийн багадаа ${src.minArticles} байх ёстой)`);
      const missing = required.filter((id) => id.startsWith(`${code}-`) && !seen.has(id));
      if (missing.length) throw new Rejected(`шаардлагатай зүйл олдсонгүй: ${missing.slice(0, 10).join(", ")}`);
      await d.store.replaceLaw(code, { title: src.title, url: src.url, syncedAt: d.now() }, articles);
      results.push({ code, ok: true, count });
    } catch (e) {
      const reason = e instanceof Rejected ? e.message : `татаж чадсангүй (${e instanceof Error ? e.message.slice(0, 120) : "алдаа"})`;
      await d.store.recordLawError(code, reason, d.now());
      await d.notify(`⚠️ Хуулийн сан шинэчлэгдсэнгүй: ${src.title} — ${reason}`).catch(() => undefined);
      results.push({ code, ok: false, count, error: reason });
    }
  }
  return results;
}

/** Бүх шаардлагатай зүйл санд байвал ready — үгүй бол шалгалт хүлээж авахгүй */
export async function lawLibraryStatus(store: GereeStore): Promise<{ ready: boolean; missing: string[]; sources: LawSourceRecord[] }> {
  const required = requiredArticleIds();
  const found = new Set((await store.articles(required)).map((a) => a.id));
  const missing = required.filter((id) => !found.has(id));
  return { ready: missing.length === 0, missing, sources: await store.lawSources() };
}

const running = new WeakMap<GereeStore, Promise<void>>();

/**
 * Хэзээ ч татаагүй эсвэл 7 хоногоос хуучин эх сурвалжийг шинэчилнэ (нэг зэрэг нэг л удаа).
 * Сүүлийн 24 цагт алдаа гарсан эх сурвалжийг алгасна. Алдаа гарвал зөвхөн мэдэгдэнэ.
 */
export function maybeAutoSync(d: LawSyncDeps): Promise<void> {
  const cur = running.get(d.store);
  if (cur) return cur;
  const p = (async () => {
    const now = d.now().getTime();
    const byCode = new Map((await d.store.lawSources()).map((s) => [s.code, s]));
    const stale = LAW_SOURCES.filter((src) => {
      const s = byCode.get(src.code);
      if (s?.errorAt && now - s.errorAt.getTime() < ERROR_BACKOFF_MS) return false;
      return !s?.syncedAt || now - s.syncedAt.getTime() > STALE_MS;
    }).map((s) => s.code);
    if (stale.length) await syncLaws(d, stale);
  })()
    .catch(async (e: unknown) => {
      await d.notify(`⚠️ Хуулийн сан: автомат шинэчлэлт амжилтгүй (${e instanceof Error ? e.name : "алдаа"})`).catch(() => undefined);
    })
    .finally(() => running.delete(d.store));
  running.set(d.store, p);
  return p;
}

/** legalinfo.mn-ээс HTML татах (production) */
export async function fetchLegalinfo(url: string): Promise<string> {
  if (new URL(url).hostname !== "legalinfo.mn") throw new Error("legalinfo.mn биш хаяг");
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html" },
    signal: AbortSignal.timeout(60_000),
    cache: "no-store",
  });
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  if (buf.byteLength < MIN_BYTES) throw new Error(`хуудас хэт жижиг (${buf.byteLength} байт)`);
  return new TextDecoder("utf-8").decode(buf);
}
