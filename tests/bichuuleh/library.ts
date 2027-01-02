import type { AnyLawCode, LawArticleData } from "@/lib/geree/types";
import { citedArticles } from "@/lib/laws/cited";
import type { Library } from "@/lib/laws/library";

/** Эшилсэн бүх зүйл нь жинхэнэ бичвэрээрээ байгаа сан. `edit` — хууль өөрчлөгдсөн, хүчингүй болсон үеийг турших */
export function citedLibrary(edit: (list: LawArticleData[]) => LawArticleData[] = (x) => x): Library {
  let map: Map<string, LawArticleData> | null = null;
  const all = () => (map ??= new Map(edit(citedArticles()).map((a) => [a.id, a])));
  return {
    laws: async () => [...new Map([...all().values()].map((a) => [a.lawCode, { code: a.lawCode as AnyLawCode, title: a.lawTitle ?? "" }])).values()] as Awaited<ReturnType<Library["laws"]>>,
    titles: async (codes) => [...all().values()].filter((a) => codes.includes(a.lawCode)).map(({ id, lawCode, title }) => ({ id, lawCode, title })),
    articles: async (ids) => ids.flatMap((id) => all().get(id) ?? []),
  };
}
/** Нэг хэсгийн үгийг өөрчилсөн сан */
export const changedLaw = (articleId: string, num: string) => (list: LawArticleData[]): LawArticleData[] =>
  list.map((a) => (a.id === articleId ? { ...a, paragraphs: a.paragraphs.map((p) => (p.num === num ? { ...p, text: `${p.text} Шинээр нэмсэн өгүүлбэр.` } : p)) } : a));
