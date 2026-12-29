import { getLibrary } from "@/lib/laws/deps";
import type { LibraryLaw } from "@/lib/laws/library";

export interface LibraryFacts {
  laws: number;
  /** Мянгаар доош тоймлосон: «13 000 гаруй» гэж бичихэд хэзээ ч илүү гарахгүй */
  articles: number;
}

/** Сан дүүрээгүй үед (шинэ суулгац) бага тоо гаргахгүй */
const MIN_LAWS = 300;
const WAIT_MS = 1_000;

export function countLibrary(laws: Pick<LibraryLaw, "articles">[]): LibraryFacts | null {
  const articles = Math.floor(laws.reduce((n, l) => n + (l.articles ?? 0), 0) / 1000) * 1000;
  return laws.length >= MIN_LAWS && articles > 0 ? { laws: laws.length, articles } : null;
}

/** Нүүрний тоо сангаас шууд. Сан удвал, алдвал нүүр түүнийг хүлээхгүй, тоогүй нээгдэнэ */
export async function libraryFacts(read: () => Promise<LibraryLaw[]> = () => getLibrary().laws()): Promise<LibraryFacts | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<null>((r) => (timer = setTimeout(() => r(null), WAIT_MS)));
    const laws = await Promise.race([read(), late]);
    return laws && countLibrary(laws);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
