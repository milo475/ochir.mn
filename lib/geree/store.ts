import type { CheckContext } from "@/lib/geree/context";
import type {
  CheckStatus,
  ContractType,
  LawArticleData,
  LawCode,
  TranscriptPage,
  Usage,
  VerifiedReport,
} from "@/lib/geree/types";

/** Гэрээ шалгалтын бичлэг (DB) — гэрээний файл тусдаа (`files`) */
export interface CheckRecord {
  id: string;
  /** Нууц линкийн token-ий sha256 (token өөрөө хадгалагдахгүй) */
  tokenHash: string;
  type: ContractType;
  status: CheckStatus;
  pageCount: number;
  priceMnt: number;
  wirePaymentId: string | null;
  wireCheckedAt: Date | null;
  paidAt: Date | null;
  reuploadUsed: boolean;
  attempts: number;
  lockedUntil: Date | null;
  transcript: TranscriptPage[] | null;
  report: VerifiedReport | null;
  /** Шалгахаас өмнөх асуултын хариу (хаалга 1) — 30 хоногийн дараа null */
  context: CheckContext | null;
  /** Хэрэглэгчид харуулах тайлбар (жишээ нь «зураг уншигдсангүй») */
  message: string | null;
  /** Дотоод алдаа (гэрээний агуулгагүй) */
  error: string | null;
  test: boolean;
  usage: Usage | null;
  createdAt: Date;
  updatedAt: Date;
  doneAt: Date | null;
}

export type StoredMime = "image/jpeg" | "image/png" | "application/pdf";

export interface StoredFile {
  index: number;
  mime: StoredMime;
  bytes: Uint8Array;
}

export interface LawSourceRecord {
  code: LawCode;
  title: string;
  url: string;
  syncedAt: Date | null;
  articleCount: number;
  error: string | null;
  errorAt: Date | null;
}

export type CheckPatch = Partial<Omit<CheckRecord, "id" | "tokenHash" | "createdAt" | "updatedAt">>;

export interface CreateCheckInput {
  id: string;
  tokenHash: string;
  type: ContractType;
  priceMnt: number;
  pageCount: number;
  files: StoredFile[];
  context?: CheckContext | null;
  /** Админ туршилт: гэрээний текстийг шууд (уншилтгүй) */
  transcript?: TranscriptPage[] | null;
  test?: boolean;
  status?: CheckStatus;
}

export interface GereeStore {
  createCheck(i: CreateCheckInput): Promise<CheckRecord>;
  getById(id: string): Promise<CheckRecord | null>;
  getByTokenHash(tokenHash: string): Promise<CheckRecord | null>;
  update(id: string, patch: CheckPatch): Promise<CheckRecord>;
  /** Атомаар: төлөв `from`-д байвал л өөрчилнө, үгүй бол null (зэрэг ажиллахад дарж бичихгүй) */
  updateIf(id: string, from: CheckStatus[], patch: CheckPatch): Promise<CheckRecord | null>;
  /**
   * Атомаар «түрээслэх»: төлөв `from`-д байгаа бөгөөд lease чөлөөтэй (null
   * эсвэл `< now`) үед л `to` болгож, lockedUntil = now + leaseMs, attempts += 1.
   */
  claim(id: string, from: CheckStatus[], to: CheckStatus, leaseMs: number, now: Date): Promise<CheckRecord | null>;
  files(id: string): Promise<StoredFile[]>;
  replaceFiles(id: string, files: StoredFile[]): Promise<void>;
  deleteFiles(id: string): Promise<void>;
  listUnpaidOlderThan(t: Date): Promise<CheckRecord[]>;
  /** DONE эсвэл FAILED, doneAt < t (агуулгатай дууссан шалгалтууд — 30 хоногийн дараа устгана) */
  listDoneOlderThan(t: Date): Promise<CheckRecord[]>;
  /** Админд — transcript/report-гүй */
  listRecent(limit: number): Promise<CheckRecord[]>;
  replaceLaw(code: LawCode, meta: { title: string; url: string; syncedAt: Date }, articles: LawArticleData[]): Promise<void>;
  lawSources(): Promise<LawSourceRecord[]>;
  articles(ids: string[]): Promise<LawArticleData[]>;
  recordLawError(code: LawCode, error: string, at: Date): Promise<void>;
}
