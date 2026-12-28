import type { ListRow, ParsedDecision } from "@/lib/cases/parse";
import type { CourtDecision } from "@/lib/cases/types";

/** Төрөл бүрийн татах явц */
export interface CrawlState {
  type: number;
  /** Дараагийн татах хуудас, 1-ээс */
  page: number;
  /** Анхны дүүргэлт дууссан — одооноос зөвхөн шинээр гарсныг */
  filled: boolean;
  /** Сүүлд шинийг бүрэн шалгаж дууссан */
  freshAt: Date | null;
  /** shuukh.mn дээр энэ төрөлд байгаа нийт шийдвэр */
  total: number;
}

export interface CasesStore {
  /** Олдсон мөрүүдийг нэмнэ (байгаа бол төрлийг нь л нэмнэ). Шинээр нэмэгдсэн тоо */
  addFound(rows: ListRow[], type: number): Promise<number>;
  /** Дараагийн уншаагүй шийдвэр; 3 удаа алдсаныг алгасна */
  nextUnread(): Promise<number | null>;
  saveDecision(id: number, d: ParsedDecision, now: Date): Promise<void>;
  markFailed(id: number): Promise<void>;
  states(): Promise<CrawlState[]>;
  saveState(s: CrawlState): Promise<void>;
  /** Төрөл бүрт бүртгэгдсэн (уншсан, уншаагүй) */
  countByType(type: number): Promise<number>;
  counts(): Promise<{ found: number; read: number; failed: number; latest: string | null }>;
  /** Уншсан шийдвэрүүд, шинэ нь эхэнд. Төрөлгүй бол бүгдээс */
  decisions(types: number[], limit: number): Promise<CourtDecision[]>;
}

export const MAX_FAILURES = 3;
