import type { PaidRow } from "@/lib/geree/store";

export const REVIEW_KINDS = ["geree", "gomdol"] as const;
export type ReviewKind = (typeof REVIEW_KINDS)[number];
export const REVIEW_STATUSES = ["AWAITING_PAYMENT", "PAID", "ANSWERED", "EXPIRED", "DELETED"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

/** Хуульчийн хяналтын захиалга (DB). Нэг бичигт нэг. Бичиг нь устахад асуулт, утас, хариу хамт устна */
export interface ReviewRecord {
  id: string;
  kind: ReviewKind;
  /** Шалгалт эсвэл гомдлын id */
  refId: string;
  status: ReviewStatus;
  priceMnt: number;
  question: string | null;
  phone: string | null;
  answer: string | null;
  wirePaymentId: string | null;
  wireCheckedAt: Date | null;
  paidAt: Date | null;
  /** Энэ цагаас өмнө хариулна гэж амласан */
  dueAt: Date | null;
  /** Хугацаа хэтэрснийг эзэнд мэдэгдсэн */
  remindedAt: Date | null;
  answeredAt: Date | null;
  refundedAt: Date | null;
  error: string | null;
  /** Сүүлд захиалсан цаг (хугацаа нь дуусаад дахин захиалбал шинэчлэгдэнэ) */
  orderedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type ReviewPatch = Partial<Omit<ReviewRecord, "id" | "kind" | "refId" | "createdAt" | "updatedAt">>;
export type NewReview = Pick<ReviewRecord, "id" | "kind" | "refId" | "priceMnt" | "question" | "phone">;

export interface ReviewStore {
  /** Тэр бичигт захиалга аль хэдийн байвал null (зэрэг дарсан ч нэг л үүснэ) */
  create(i: NewReview): Promise<ReviewRecord | null>;
  getById(id: string): Promise<ReviewRecord | null>;
  getByRef(kind: ReviewKind, refId: string): Promise<ReviewRecord | null>;
  update(id: string, patch: ReviewPatch): Promise<ReviewRecord>;
  /** Атомаар: төлөв `from`-д байвал л */
  updateIf(id: string, from: ReviewStatus[], patch: ReviewPatch): Promise<ReviewRecord | null>;
  /** Хуульчийн жагсаалт: төлсөн, хариулсан, буцаагаагүй */
  listForLawyer(limit: number): Promise<ReviewRecord[]>;
  listPayable(since: Date, limit: number): Promise<ReviewRecord[]>;
  listUnpaidOlderThan(t: Date): Promise<ReviewRecord[]>;
  /** Асуулт, утас, хариу нь үлдсэн */
  listWithContent(limit: number): Promise<ReviewRecord[]>;
  listOwed(limit: number): Promise<ReviewRecord[]>;
  listPaid(since: Date): Promise<(PaidRow & { status: ReviewStatus })[]>;
}

export const UNPAID: ReviewStatus[] = ["AWAITING_PAYMENT", "EXPIRED", "DELETED"];
