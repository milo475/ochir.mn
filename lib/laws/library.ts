import { inForce } from "@/lib/geree/laws/in-force";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import type { ArticleTitle, GereeStore } from "@/lib/geree/store";
import type { AnyLawCode, LawArticleData, LawCode, LibraryCode } from "@/lib/geree/types";
import { CORE_CODE, usesOf } from "@/lib/laws/collect";
import { niceTitle } from "@/lib/laws/rules";
import type { LawsStore } from "@/lib/laws/store";

export interface LibraryLaw {
  code: AnyLawCode;
  title: string;
  /** Хэдэн зүйлтэй */
  articles?: number;
  /** Шинэ найруулга нь мөрдөгдөж эхлэх өдөр */
  nextAt?: string;
}

/** Өнөөдөр мөрдөгдөж байгаа бүх хууль: гэрээ шалгалтын 7 + legalinfo.mn-ийн үлдсэн бүгд */
export interface Library {
  laws(): Promise<LibraryLaw[]>;
  titles(codes: string[]): Promise<ArticleTitle[]>;
  /** Мөрдөгдөж байгаа заалтуудаараа, өгсөн дарааллаар */
  articles(ids: string[]): Promise<LawArticleData[]>;
  /** Үг бүрийг агуулсан, өнөөдөр мөрдөгдөж байгаа зүйлс (эрэмбэлээгүй). Нээлттэй хуулийн сангийн хайлтад */
  search?(words: readonly string[], limit: number): Promise<LawArticleData[]>;
}

const isCore = (code: string): code is LawCode => LAW_SOURCES.some((s) => s.code === code);
const CACHE_MS = 60_000;

export function lawLibrary(d: { store: LawsStore; core: GereeStore; now: () => Date }): Library {
  let cached: { at: number; laws: LibraryLaw[] } | null = null;
  const laws = async (): Promise<LibraryLaw[]> => {
    const now = d.now();
    if (cached && now.getTime() - cached.at < CACHE_MS) return cached.laws;
    const [rows, sources] = await Promise.all([d.store.all(), d.core.lawSources()]);
    const use = usesOf(rows, now);
    const nextOf = (id: string) => {
      const u = use.get(id);
      return u?.use && u.next ? { nextAt: u.next.at } : {};
    };
    const ready = new Map(sources.filter((s) => s.articleCount > 0).map((s) => [s.code, s.articleCount]));
    // Гэрээ шалгалтын хууль шинэ найруулгаар солигдсон бол (жагсаалтаас мэдэгдэнэ) чатад шинийг нь хэрэглэнэ
    const old = new Set(rows.filter((r) => CORE_CODE.has(r.id) && !use.get(r.id)?.use).map((r) => r.id));
    const core = LAW_SOURCES.filter((s) => ready.has(s.code) && !old.has(s.lawId)).map((s): LibraryLaw => ({ code: s.code, title: s.title, articles: ready.get(s.code), ...nextOf(s.lawId) }));
    const rest = rows
      .filter((r) => !CORE_CODE.has(r.id) && r.syncedAt && r.articleCount > 0 && use.get(r.id)?.use)
      .map((r): LibraryLaw => ({ code: `L${r.id}` as LibraryCode, title: niceTitle(r.title), articles: r.articleCount, ...nextOf(r.id) }))
      .sort((a, b) => a.title.localeCompare(b.title, "mn"));
    cached = { at: now.getTime(), laws: [...core, ...rest] };
    return cached.laws;
  };
  const inUse = async (list: LawArticleData[]): Promise<LawArticleData[]> => {
    const by = new Map((await laws()).map((l) => [l.code as string, l]));
    return inForce(
      list.flatMap((x) => {
        const law = by.get(x.lawCode);
        return law ? [{ ...x, lawTitle: law.title, ...(law.nextAt ? { lawNextAt: law.nextAt } : {}) }] : [];
      }),
      d.now(),
    );
  };
  return {
    laws,
    async search(words, limit) {
      const hits = await d.store.search(words, limit);
      if (d.store.searchesCore) return inUse(hits);
      // Локал туршилтын санд гэрээ шалгалтын хуулиуд тусдаа хадгалагддаг
      const core = await d.core.articles((await d.core.articleTitles(LAW_SOURCES.map((s) => s.code))).map((t) => t.id));
      return inUse([...core.filter((a) => words.every((w) => `${a.title}\n${a.text}`.toLowerCase().includes(w))), ...hits].slice(0, limit));
    },
    async titles(codes) {
      const [a, b] = await Promise.all([d.core.articleTitles(codes.filter(isCore)), d.store.titles(codes.filter((c) => !isCore(c)))]);
      const order = new Map(codes.map((c, i) => [c, i]));
      const num = (t: ArticleTitle) => t.id.slice(t.id.indexOf("-") + 1);
      return [...a, ...b].sort((x, y) => order.get(x.lawCode)! - order.get(y.lawCode)! || num(x).localeCompare(num(y), "en", { numeric: true }));
    },
    async articles(ids) {
      const by = new Map((await laws()).map((l) => [l.code as string, l]));
      const code = (id: string) => id.slice(0, id.indexOf("-"));
      const wanted = ids.filter((id) => by.has(code(id)));
      const [a, b] = await Promise.all([d.core.articles(wanted.filter((id) => isCore(code(id)))), d.store.articles(wanted.filter((id) => !isCore(code(id))))]);
      const found = new Map([...a, ...b].map((x) => [x.id, x]));
      const list = wanted.flatMap((id) => {
        const x = found.get(id);
        const law = by.get(code(id))!;
        return x ? [{ ...x, lawTitle: law.title, ...(law.nextAt ? { lawNextAt: law.nextAt } : {}) }] : [];
      });
      return inForce(list, d.now());
    },
  };
}
