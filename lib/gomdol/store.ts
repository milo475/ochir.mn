import type { PaidRow, StoredFile } from "@/lib/geree/store";
import type { TranscriptPage, Usage } from "@/lib/geree/types";
import type { ComplaintInputAny, ComplaintResultAny, ComplaintStatus, ComplaintType, Door } from "@/lib/gomdol/types";

/** Гомдлын бичлэг (DB). Нэр, утас хадгалахгүй — тэдгээр нь зөвхөн хөтөч дээр. */
export interface ComplaintRecord {
  id: string;
  /** Нууц линкийн token-ий sha256 (token өөрөө хадгалагдахгүй) */
  tokenHash: string;
  type: ComplaintType;
  status: ComplaintStatus;
  priceMnt: number;
  /** «signed» — гэрээ хийсэн хаалга (гэрээний файл, transcript-тэй) */
  door: Door;
  /** Гэрээний хуудасны тоо (signed) */
  pageCount: number;
  /** Гэрээг дахин оруулах нэг удаагийн боломж ашигласан эсэх */
  reuploadUsed: boolean;
  /** Гэрээний уншилт (signed) — 30 хоногийн дараа, устгахад null */
  transcript: TranscriptPage[] | null;
  /** Хэрэглэгчийн бичсэн мэдээлэл — хугацаа дуусахад, устгахад null */
  input: ComplaintInputAny | null;
  wirePaymentId: string | null;
  wireCheckedAt: Date | null;
  paidAt: Date | null;
  revisionUsed: boolean;
  attempts: number;
  lockedUntil: Date | null;
  result: ComplaintResultAny | null;
  /** Хэрэглэгчид харуулах тайлбар (жишээ нь «юу болсныг тодорхой бичнэ үү») */
  message: string | null;
  /** Дотоод алдаа (агуулгагүй) */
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
  /** Бэлэн бичгийг дахин бичүүлэхээр ирсэн хариулт — амжилттай болтол `input`, `result` хэвээр */
  pendingInput: ComplaintInputAny | null;
  /** Бүртгэлтэй хүний бичиг бол Account.id: бэлэн болсон нь 30 хоногт устахгүй. Устгахад null */
  accountId: string | null;
  /** Багцаас эхлүүлсэн бол багцын дугаар (priceMnt 0) */
  passId: string | null;
}

export type ComplaintPatch = Partial<Omit<ComplaintRecord, "id" | "tokenHash" | "createdAt" | "updatedAt">>;

export interface CreateComplaintInput {
  id: string;
  tokenHash: string;
  type: ComplaintType;
  priceMnt: number;
  input: ComplaintInputAny | null;
  door?: Door;
  pageCount?: number;
  accountId?: string | null;
  /** Гэрээний зураг/PDF — уншилт дуусмагц устгана */
  files?: StoredFile[];
  /** Админ туршилт: гэрээний текстийг шууд (уншилтгүй) */
  transcript?: TranscriptPage[] | null;
  test?: boolean;
  status?: ComplaintStatus;
}

export interface GomdolStore {
  create(i: CreateComplaintInput): Promise<ComplaintRecord>;
  getById(id: string): Promise<ComplaintRecord | null>;
  getByTokenHash(tokenHash: string): Promise<ComplaintRecord | null>;
  update(id: string, patch: ComplaintPatch): Promise<ComplaintRecord>;
  /** Атомаар: төлөв `from`-д байвал л өөрчилнө, үгүй бол null */
  updateIf(id: string, from: ComplaintStatus[], patch: ComplaintPatch): Promise<ComplaintRecord | null>;
  /**
   * Атомаар: нууц линкийн hash-ийг солино — хуучин линк тэр дороо хаагдана. Hash нь `from` хэвээр, захиалга нь
   * `canReissue` (lib/geree/delivery.ts) үед л; үгүй бол false.
   */
  swapToken(id: string, from: string, to: string): Promise<boolean>;
  /** Атомаар «түрээслэх»: төлөв `from`-д, lease чөлөөтэй үед `to` болгож, lockedUntil = now + leaseMs, attempts += 1 */
  claim(id: string, from: ComplaintStatus[], to: ComplaintStatus, leaseMs: number, now: Date): Promise<ComplaintRecord | null>;
  listUnpaidOlderThan(t: Date): Promise<ComplaintRecord[]>;
  /** DONE, FAILED эсвэл NEEDS_REVISION, doneAt/updatedAt < t — 30 хоногийн дараа устгана. Бүртгэлтэй хүний DONE ороогүй */
  listDoneOlderThan(t: Date): Promise<ComplaintRecord[]>;
  /** Бүртгэлийн бичгүүд, шинэ нь эхэндээ. Төлөөгүй хаагдсан, устгасан нь ороогүй. Агуулгагүй */
  listByAccount(accountId: string, limit: number): Promise<ComplaintRecord[]>;
  /** Админд — input/result/transcript-гүй */
  listRecent(limit: number): Promise<ComplaintRecord[]>;
  /** Дуусаагүй, хэн ч ажиллуулаагүй байгаа (lease чөлөөтэй) захиалгууд, хуучин нь эхэндээ */
  listRunnable(from: ComplaintStatus[], now: Date, limit: number): Promise<ComplaintRecord[]>;
  /** Төлбөрийн холбоостой ч төлөгдсөн нь мэдэгдээгүй, `since`-ээс хойш үүссэн — хамгийн удаан асуугаагүй нь эхэндээ. Агуулгагүй */
  listPayable(since: Date, limit: number): Promise<ComplaintRecord[]>;
  /** Төлсөн, бичиг гараагүй, буцаагаагүй (туршилт, устгасан ороогүй) + таараагүй төлбөр. Агуулгагүй */
  listOwed(limit: number): Promise<ComplaintRecord[]>;
  /** `since`-ээс хойш төлсөн бүгд */
  listPaid(since: Date): Promise<(PaidRow & { door: Door; status: ComplaintStatus })[]>;
  files(id: string): Promise<StoredFile[]>;
  replaceFiles(id: string, files: StoredFile[]): Promise<void>;
  deleteFiles(id: string): Promise<void>;
}
