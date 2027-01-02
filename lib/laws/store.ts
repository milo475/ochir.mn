import type { ArticleTitle } from "@/lib/geree/store";
import type { LawArticleData } from "@/lib/geree/types";
import type { ListedLaw } from "@/lib/laws/rules";

/** legalinfo.mn-ийн жагсаалтын нэг хууль, манай сан дахь төлөвтэй нь */
export interface LawRow {
  /** legalinfo.mn-ийн lawId */
  id: string;
  title: string;
  enactedAt: string;
  /** Мөрдөх өдөр: жагсаалтаас, байхгүй бол хуулийн текстээс */
  effectiveAt: string | null;
  /** Мөрдөх өдрийг нь тусдаа хуулиар тогтоосон */
  startsElsewhere: boolean;
  /** Албан жагсаалтад «хүчинтэй» гэж байгаа. Жагсаалтаас хасагдвал чатад хэрэглэхээ болино */
  listed: boolean;
  seenAt: Date;
  /** Текстийг нь хамгийн сүүлд бүрэн уншсан */
  syncedAt: Date | null;
  articleCount: number;
  chars: number;
  error: string | null;
  errorAt: Date | null;
}

export type Listed = ListedLaw & { startsElsewhere: boolean };

export interface LawsStore {
  all(): Promise<LawRow[]>;
  /** Жагсаалтыг бүхэлд нь солино: байхгүй болсныг `listed=false`. Анх удаа харагдсаныг буцаана */
  saveList(laws: Listed[], now: Date): Promise<Listed[]>;
  /** Нэг хуулийн бүх зүйлийг нэг дор солино */
  saveLaw(id: string, articles: LawArticleData[], effectiveAt: string | null, now: Date): Promise<void>;
  saveError(id: string, error: string, now: Date): Promise<void>;
  titles(codes: string[]): Promise<ArticleTitle[]>;
  articles(ids: string[]): Promise<LawArticleData[]>;
  /** Үг бүрийг (язгуураар нь) гарчиг, бичвэртээ агуулсан зүйлс. Эрэмбэлэхгүй: дуудагч нь эрэмбэлнэ */
  search(words: readonly string[], limit: number): Promise<LawArticleData[]>;
  /** Гэрээ шалгалтын 7 хуулийн зүйлс энэ хайлтад орсон эсэх (нэг хүснэгтэд байдаг бол тийм) */
  searchesCore: boolean;
}

/** Гарчиггүй хуучин хуулийн зүйлийг эхний үгсээр нь танина */
export const titleOf = (a: { title: string; text: string }) => a.title || `${a.text.trim().replace(/\s+/g, " ").slice(0, 110)}…`;
export const charsOf = (articles: LawArticleData[]) => articles.reduce((n, a) => n + a.text.length, 0);
