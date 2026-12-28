import type { PaidRow } from "@/lib/geree/store";
import type { Usage } from "@/lib/geree/types";
import type { DraftInput, DraftResult, DraftStatus, DraftType } from "@/lib/bichuuleh/types";

/** Гэрээний захиалга (DB). Нэр, регистр, хаяг, утас, данс хадгалахгүй — зөвхөн хөтөчид */
export interface DraftRecord {
  id: string;
  /** Нууц линкийн token-ий sha256 */
  tokenHash: string;
  type: DraftType;
  status: DraftStatus;
  priceMnt: number;
  input: DraftInput | null;
  /** AI-аар дахин найруулуулахаар ирсэн хариулт — амжилттай болтол `input`, `result` хэвээр */
  pendingInput: DraftInput | null;
  /** AI-ийн хэсэг; үндсэн гэрээ `input`-ээс шууд гарна */
  result: DraftResult | null;
  wirePaymentId: string | null;
  wireCheckedAt: Date | null;
  paidAt: Date | null;
  /** AI-аар дахин найруулуулах нэг үнэгүй боломж */
  revisionUsed: boolean;
  attempts: number;
  aiFailures: number;
  resubmits: number;
  lockedUntil: Date | null;
  message: string | null;
  /** Дотоод алдаа (агуулгагүй) */
  error: string | null;
  test: boolean;
  usage: Usage | null;
  createdAt: Date;
  updatedAt: Date;
  doneAt: Date | null;
  deliveredAt: Date | null;
  refundedAt: Date | null;
  /** Бүртгэлтэй хүний бичиг бол Account.id: бэлэн болсон нь 30 хоногт устахгүй. Устгахад null */
  accountId: string | null;
  /** Багцаас эхлүүлсэн бол багцын дугаар (priceMnt 0) */
  passId: string | null;
}

export type DraftPatch = Partial<Omit<DraftRecord, "id" | "tokenHash" | "createdAt" | "updatedAt">>;

export interface CreateDraftInput {
  id: string;
  tokenHash: string;
  type: DraftType;
  priceMnt: number;
  input: DraftInput;
  test: boolean;
  status: DraftStatus;
  accountId?: string | null;
}

export interface DraftStore {
  create(i: CreateDraftInput): Promise<DraftRecord>;
  getById(id: string): Promise<DraftRecord | null>;
  getByTokenHash(tokenHash: string): Promise<DraftRecord | null>;
  update(id: string, patch: DraftPatch): Promise<DraftRecord>;
  /** Атомаар: төлөв `from`-д байвал л өөрчилнө, үгүй бол null */
  updateIf(id: string, from: DraftStatus[], patch: DraftPatch): Promise<DraftRecord | null>;
  /** Атомаар: нууц линкийг солино (canReissue үед л) */
  swapToken(id: string, from: string, to: string): Promise<boolean>;
  /** Атомаар «түрээслэх»: lease чөлөөтэй үед төлөвийг `to`, attempts += 1 */
  claim(id: string, from: DraftStatus[], to: DraftStatus, leaseMs: number, now: Date): Promise<DraftRecord | null>;
  listUnpaidOlderThan(t: Date): Promise<DraftRecord[]>;
  /** Бүртгэлтэй хүний DONE ороогүй */
  listDoneOlderThan(t: Date): Promise<DraftRecord[]>;
  /** Бүртгэлийн бичгүүд, шинэ нь эхэндээ. Төлөөгүй хаагдсан, устгасан нь ороогүй. Агуулгагүй */
  listByAccount(accountId: string, limit: number): Promise<DraftRecord[]>;
  /** Доорх жагсаалтууд input/result-гүй */
  listRecent(limit: number): Promise<DraftRecord[]>;
  listRunnable(from: DraftStatus[], now: Date, limit: number): Promise<DraftRecord[]>;
  listPayable(since: Date, limit: number): Promise<DraftRecord[]>;
  listOwed(limit: number): Promise<DraftRecord[]>;
  listPaid(since: Date): Promise<(PaidRow & { status: DraftStatus })[]>;
}

export const ENDED: DraftStatus[] = ["DONE", "FAILED", "NEEDS_REVISION"];
