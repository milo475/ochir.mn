import type { AnyReport, CheckWork } from "@/lib/geree/check/types";
import type { CheckContext } from "@/lib/geree/context";
import type {
  CheckStatus,
  ContractType,
  LawArticleData,
  LawCode,
  TranscriptPage,
  Usage,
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
  /** Бэлэн тайлан, эсвэл дуусаагүй ажлын завсрын байдал */
  report: AnyReport | CheckWork | null;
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
  /** AI-ийн ашиглах боломжгүй хариуны тоо (lib/geree/delivery.ts) */
  aiFailures: number;
  /** Хэрэглэгч үнэгүй дахин илгээсэн тоо */
  resubmits: number;
  /** Бичиг анх гарсан үе */
  deliveredAt: Date | null;
  refundedAt: Date | null;
  /** Бүртгэлтэй хүний бичиг бол Account.id: бэлэн болсон нь 30 хоногт устахгүй. Устгахад null */
  accountId: string | null;
  /** Багцаас эхлүүлсэн бол багцын дугаар (priceMnt 0) */
  passId: string | null;
}

/** `error`: мөнгө орсон ч захиалгын дүн, дугаартай таараагүй — эзэн шалгана */
export const PAYMENT_MISMATCH = "PaymentMismatch";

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
  accountId?: string | null;
  /** Админ туршилт: гэрээний текстийг шууд (уншилтгүй) */
  transcript?: TranscriptPage[] | null;
  test?: boolean;
  status?: CheckStatus;
}

/** Орлого, AI зардлын тооцоонд хэрэгтэй хэсэг (lib/admin/money.ts) — агуулгагүй */
export interface PaidRow {
  id: string;
  paidAt: Date;
  priceMnt: number;
  usage: Usage | null;
  refundedAt: Date | null;
  test: boolean;
}

export type ArticleTitle = Pick<LawArticleData, "id" | "lawCode" | "title">;

export interface GereeStore {
  createCheck(i: CreateCheckInput): Promise<CheckRecord>;
  getById(id: string): Promise<CheckRecord | null>;
  getByTokenHash(tokenHash: string): Promise<CheckRecord | null>;
  update(id: string, patch: CheckPatch): Promise<CheckRecord>;
  /** Атомаар: төлөв `from`-д байвал л өөрчилнө, үгүй бол null (зэрэг ажиллахад дарж бичихгүй) */
  updateIf(id: string, from: CheckStatus[], patch: CheckPatch): Promise<CheckRecord | null>;
  /**
   * Атомаар: нууц линкийн hash-ийг солино — хуучин линк тэр дороо хаагдана. Hash нь `from` хэвээр, захиалга нь
   * `canReissue` (lib/geree/delivery.ts) үед л; үгүй бол false.
   */
  swapToken(id: string, from: string, to: string): Promise<boolean>;
  /**
   * Атомаар «түрээслэх»: төлөв `from`-д байгаа бөгөөд lease чөлөөтэй (null
   * эсвэл `< now`) үед л `to` болгож, lockedUntil = now + leaseMs, attempts += 1.
   */
  claim(id: string, from: CheckStatus[], to: CheckStatus, leaseMs: number, now: Date): Promise<CheckRecord | null>;
  files(id: string): Promise<StoredFile[]>;
  replaceFiles(id: string, files: StoredFile[]): Promise<void>;
  deleteFiles(id: string): Promise<void>;
  listUnpaidOlderThan(t: Date): Promise<CheckRecord[]>;
  /** DONE, FAILED (doneAt < t) эсвэл NEEDS_REUPLOAD (updatedAt < t) — 30 хоногийн дараа агуулгыг устгана. Бүртгэлтэй хүний DONE ороогүй */
  listDoneOlderThan(t: Date): Promise<CheckRecord[]>;
  /** Бүртгэлийн бичгүүд, шинэ нь эхэндээ. Төлөөгүй хаагдсан, устгасан нь ороогүй. Агуулгагүй */
  listByAccount(accountId: string, limit: number): Promise<CheckRecord[]>;
  /** Админд — transcript/report-гүй */
  listRecent(limit: number): Promise<CheckRecord[]>;
  /** Дуусаагүй, хэн ч ажиллуулаагүй байгаа (lease чөлөөтэй) захиалгууд, хуучин нь эхэндээ */
  listRunnable(from: CheckStatus[], now: Date, limit: number): Promise<CheckRecord[]>;
  /** Төлбөрийн холбоостой ч төлөгдсөн нь мэдэгдээгүй, `since`-ээс хойш үүссэн — хамгийн удаан асуугаагүй нь эхэндээ. Агуулгагүй */
  listPayable(since: Date, limit: number): Promise<CheckRecord[]>;
  /** Төлсөн, бичиг гараагүй, буцаагаагүй (туршилт, устгасан ороогүй) + таараагүй төлбөр. Агуулгагүй */
  listOwed(limit: number): Promise<CheckRecord[]>;
  /** `since`-ээс хойш төлсөн бүгд */
  listPaid(since: Date): Promise<(PaidRow & { status: CheckStatus })[]>;
  replaceLaw(code: LawCode, meta: { title: string; url: string; syncedAt: Date }, articles: LawArticleData[]): Promise<void>;
  lawSources(): Promise<LawSourceRecord[]>;
  articles(ids: string[]): Promise<LawArticleData[]>;
  /** Тухайн хуулиудын бүх зүйлийн дугаар, гарчиг (AI чат хамаатайг нь сонгоно) */
  articleTitles(codes: LawCode[]): Promise<ArticleTitle[]>;
  recordLawError(code: LawCode, error: string, at: Date): Promise<void>;
}
