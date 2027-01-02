/**
 * Гэрээ шалгагч — нийтлэг төрлүүд (сервер, клиент хоёуланд).
 * Загвар: docs/superpowers/specs/2026-12-14-geree-shalgagch-design.md
 */

export const CONTRACT_TYPES = [
  "apartment",
  "property",
  "rental",
  "loan",
  "employment",
  "vehicle",
  "work",
  "service",
  "insurance",
  "telecom",
  "other",
] as const;
export type ContractType = (typeof CONTRACT_TYPES)[number];

export const CONTRACT_TYPE_LABEL: Record<ContractType, string> = {
  apartment: "Орон сууц захиалга",
  property: "Байр, газар худалдах",
  rental: "Байр түрээс",
  loan: "Зээл",
  employment: "Хөдөлмөрийн гэрээ",
  vehicle: "Машин худалдах",
  work: "Засвар, ажил гүйцэтгэх",
  service: "Сургалт, агентлаг",
  insurance: "Даатгал",
  telecom: "Утас, интернэт",
  other: "Бусад",
};

export function isContractType(v: unknown): v is ContractType {
  return typeof v === "string" && (CONTRACT_TYPES as readonly string[]).includes(v);
}

export const CHECK_STATUSES = [
  "AWAITING_PAYMENT",
  "PAID",
  "READING",
  "NEEDS_REUPLOAD",
  "ANALYZING",
  "DONE",
  "FAILED",
  "EXPIRED",
  "DELETED",
] as const;
export type CheckStatus = (typeof CHECK_STATUSES)[number];

export const LAW_CODES = ["IH", "HT", "HEHT", "ZG406", "DT", "HHT", "IHSH"] as const;
export type LawCode = (typeof LAW_CODES)[number];
/** Бүх хуулийн сан (lib/laws): legalinfo.mn-ийн дугаараар, «L11634» */
export type LibraryCode = `L${number}`;
export type AnyLawCode = LawCode | LibraryCode;

export interface LawParagraph {
  /** "232.4", "3.1.1" эсвэл дугааргүй бол "" */
  num: string;
  text: string;
  /** «/Энэ хэсэгт … өөрчлөлт оруулсан/» гэх мэт тэмдэглэл */
  notes: string[];
}

export interface LawArticleData {
  /** `${lawCode}-${number}`, жишээ "IH-232" */
  id: string;
  lawCode: AnyLawCode;
  /** Бүх хуулийн сангийн зүйлд хуулийн нэр (LAW_SOURCES-д байхгүй тул) */
  lawTitle?: string;
  /** Энэ хуулийн шинэ найруулга мөрдөгдөж эхлэх өдөр, 2027-01-01 */
  lawNextAt?: string;
  /** Шинэ найруулга нь мөрдөгдөж эхлээгүй тул хассан хэсгүүд (хуучин үг нь хуудсанд байхгүй), эхлэх өдөртэй нь */
  pending?: { num: string; from: string }[];
  /** Удахгүй өөрчлөгдөх боловч өнөөдөр мөрдөгдөж байгаа үгийг нь тэмдэглэлээс сэргээсэн хэсгүүд, өөрчлөгдөх өдөртэй нь */
  changing?: { num: string; from: string }[];
  /** "232", "5/1" эсвэл нэмэгдсэн зүйл "42¹" */
  number: string;
  title: string;
  paragraphs: LawParagraph[];
  /** Хэсгүүдийг "232.4.Текст" хэлбэрээр мөр мөрөөр */
  text: string;
  sourceUrl: string;
}

/** Гэрээний уншилтад тод гараагүй үгийн оронд бичигдэнэ */
export const UNREADABLE = "[уншигдахгүй]";

export interface TranscriptPage {
  page: number;
  text: string;
  /** «[уншигдахгүй]» тэмдэглэгээний тоо */
  unreadable: number;
}

export interface Segment {
  /** "S1", "S2"… */
  id: string;
  page: number;
  text: string;
}

export type Severity = "high" | "medium" | "low";

export interface Quote {
  segmentId: string;
  text: string;
}

export interface LawRef {
  articleId: string;
  /** "232.4" — заавал биш */
  paragraph?: string;
  /** Тухайн заалтаас яг үг — заавал биш */
  quote?: string;
}

/** AI-ийн түүхий шинжилгээ (zod-оор шалгагдсан, хараахан баталгаажаагүй) */
export interface RawFinding {
  id: string;
  title: string;
  severity: Severity;
  quotes: Quote[];
  explanation: string;
  lawRefs: LawRef[];
  recommendation: string;
  suggestedText?: string;
}

export interface RawMissing {
  id: string;
  title: string;
  why: string;
  /** AI гэрээнээс хайсан түлхүүр үгс — гэрээнд байвал «дутуу» биш */
  searchTerms: string[];
  lawRefs: LawRef[];
  suggestedText?: string;
}

export interface RawReport {
  findings: RawFinding[];
  missing: RawMissing[];
  questions: string[];
  notChecked: string[];
  isContract: boolean;
  /** Зөвхөн орон сууц захиалга: ажил гүйцэтгэх (work) эсвэл худалдах-худалдан авах (sale) гэрээний бүлэг */
  apartmentBasis?: "work" | "sale";
}

/** Тайланд харуулах хуулийн лавлагаа — текст нь САНГААС (AI биш) */
export interface VerifiedLawRef {
  articleId: string;
  lawTitle: string;
  articleNumber: string;
  articleTitle: string;
  paragraphs: LawParagraph[];
  sourceUrl: string;
}

export interface VerifiedFinding {
  id: string;
  title: string;
  severity: Severity;
  quotes: (Quote & { page: number })[];
  explanation: string;
  basis: "law" | "advice";
  law: VerifiedLawRef[];
  recommendation: string;
  suggestedText?: string;
  /** Дотоод: хуулийн үндэслэлгүй атлаа хууль дурдсан — нягтлах дамжлагад. Хадгалахын өмнө арилгана. */
  needsReview?: boolean;
}

export interface VerifiedMissing {
  id: string;
  title: string;
  why: string;
  basis: "law" | "advice";
  law: VerifiedLawRef[];
  suggestedText?: string;
  needsReview?: boolean;
}

export interface VerifiedReport {
  version: 1;
  riskLevel: Severity;
  /** Хамгийн чухал 3 эрсдэлийн гарчиг */
  top: string[];
  findings: VerifiedFinding[];
  missing: VerifiedMissing[];
  questions: string[];
  notChecked: string[];
  dropped: { findings: number; quotes: number; lawRefs: number; missing: number };
}

export interface Usage {
  /** Кэш бичсэн, уншсан токен орсон */
  inputTokens: number;
  outputTokens: number;
  /** Дуудлага бүрийн үеийн үнээр ($). Энэ талбар нэмэгдэхээс өмнөх бүртгэлд байхгүй (lib/geree/usage.ts) */
  costUsd?: number;
}
