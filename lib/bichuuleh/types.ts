import type { VerifiedLawRef } from "@/lib/geree/types";

/**
 * Гэрээ бичүүлэх — нийтлэг төрлүүд (сервер, хөтөч хоёуланд).
 * Загвар: docs/superpowers/specs/2026-12-28-geree-bichuuleh-design.md
 *  - Гэрээний үндсэн заалтыг КОД бичнэ (contracts/*.ts), AI өөрчлөхгүй.
 *  - AI зөвхөн хүний өөрийн үгээс нэмэлт нөхцөл, тайлбар бэлдэнэ; код, хоёр дахь AI шалгана (verify.ts).
 *  - Нэр, регистр, хаяг, утас, данс (Details) зөвхөн хөтөчид — сервер, AI-д очихгүй.
 */
/** `free` — дурын сэдвийн гэрээ, нэхэмжлэл, гомдол, итгэмжлэл…: бичвэрийг AI бичиж, код, хоёр дахь AI шалгана (lib/bichuuleh/free) */
export const DRAFT_TYPES = ["loan", "rental", "vehicle", "work", "free"] as const;
export type DraftType = (typeof DRAFT_TYPES)[number];

export type DraftQuestionKind = "date" | "money" | "percent" | "count" | "choice" | "yesno";

export interface DraftQuestion {
  id: string;
  label: string;
  /** Төлөхөөс өмнөх хураангуй, AI-д өгөх товч нэр */
  short: string;
  help?: string;
  kind: DraftQuestionKind;
  options?: readonly string[];
  example?: string;
  /** Хоосон үлдээж, гэрээнд гараар бөглөх зураас гаргаж болох эсэх */
  blankAllowed: boolean;
  /** Бүх нөхцөл биелсэн үед л асууна */
  showIf?: { id: string; is: readonly string[] }[];
  /** percent, count */
  min?: number;
  max?: number;
  /** count: тооны хажууд бичих нэгж, өгөхгүй бол «сар» */
  unit?: string;
  /** Энэ хариултад манай загвар тохирохгүй — цааш явуулахгүй */
  stop?: { is: string; message: string };
}

export type Answers = Record<string, string>;

/** Нэг талын мэдээлэл — зөвхөн хөтөчид */
export interface Person {
  name: string;
  rd: string;
  address: string;
  phone: string;
}

/** Гэрээнд орох хувийн мэдээлэл — зөвхөн хөтөчид. Хоосон бол бөглөх зураас гарна */
export interface Details {
  place: string;
  /** YYYY-MM-DD */
  date: string;
  a: Person;
  b: Person;
  /** Төрөл бүрийн нэмэлт талбар (данс, хаяг, арлын дугаар…) */
  extra: Record<string, string>;
}

export interface PrivateField {
  key: string;
  label: string;
  placeholder?: string;
  /** Мөр бүрд нэг зүйл бичих жагсаалт (тавилга, хийх ажил) */
  multiline?: boolean;
}

/** Заалтын эх: `law` — тулгуурласан Иргэний хуулийн хэсгүүд («282.3»), тестээр хуулийн сантай тулгана */
export interface ClauseSource {
  key: string;
  text: string;
  law?: string[];
}
export interface SectionSource {
  key: string;
  heading: string;
  clauses: ClauseSource[];
}
export interface AttachmentSource {
  key: string;
  title: string;
  paragraphs: string[];
  items?: string[];
  /** Хавсралтад гарын үсэг зурах талууд */
  sign: ("a" | "b")[];
}

/** Кодоор бичсэн анхааруулга; `law` — «284.1» */
export interface Note {
  text: string;
  law?: string;
}

export interface BuildContext {
  /** Хариулт; хоосон үлдээсэн бол "" */
  get(id: string): string;
  details: Details;
}

export interface ContractDef {
  type: DraftType;
  label: string;
  hint: string;
  /** Гэрээний албан нэр, том үсгээр */
  title: string;
  /** Гэрээний үндэслэл — оршил өгүүлбэрт */
  basis: string;
  roles: { a: string; b: string };
  questions: DraftQuestion[];
  /** Хариултууд хоорондоо зөрсөн эсэх */
  check(a: Answers): { id: string; message: string } | null;
  /** Хүн өөрөө аль тал вэ */
  side(a: Answers): "a" | "b";
  privateFields(a: Answers): PrivateField[];
  /** AI-д өгөх Иргэний хуулийн зүйлс */
  articles: string[];
  /** Зөвхөн код бичдэг зүйлс — AI-д хэлнэ (prompts.ts, 5-р дүрэм) */
  coded: string;
  situationExamples: string[];
  sections(c: BuildContext): SectionSource[];
  attachments(c: BuildContext): AttachmentSource[];
  /** Гол үүрэг, дүн, хугацааг энгийн үгээр — AI дутуу хэлэх эрсдэлгүй байхаар код бичнэ */
  explain(c: BuildContext, side: "a" | "b"): string[];
  /** Тухайн талд үргэлж хэлэх ёстой эрсдэл — мөн код бичнэ */
  warnings(c: BuildContext, side: "a" | "b"): Note[];
  /** AI-ийн хүнд хэлэх бичвэрт хоёр талыг андуурсан үгийг засна */
  wording?(text: string, side: "a" | "b"): string;
  /** `warnings`-д гарч болох бүх эшлэл */
  noteLaws: string[];
  /** Гарын үсэг зурахаас өмнө шалгах зүйлс */
  beforeSigning(c: BuildContext): string[];
}

/** Хариулт (серверт). Хувийн мэдээлэл энд байхгүй */
export interface DraftInput {
  v: 1;
  type: DraftType;
  answers: Answers;
  /** «Өөр гэрээ, бичиг»: хүний сонгосон, эсвэл өөрөө бичсэн нэр («Машин түрээслэх гэрээ») — AI-д очно */
  name?: string;
  /** Хүний өөрийн үгээр бичсэн нэмэлт тохиролцоо — AI-д очно */
  situation: string;
}

export interface AiClause {
  id: string;
  text: string;
  /** Хүний бичсэнээс яг үг — аль хүсэлтийг тусгасныг харуулна */
  basis: string;
}
export type FreeForm = "contract" | "letter" | "deed";
/** Нэг догол мөр буюу заалт. Хүний үг (`basis`) эсвэл хуулийн ишлэл хоёрын нэг нь заавал бий (free/verify.ts) */
export interface FreeItem {
  id: string;
  text: string;
  basis: string;
  law: { quote: string; paragraph: string; ref: VerifiedLawRef }[];
}
export interface FreeDoc {
  form: FreeForm;
  title: string;
  /** «… тухай»; байхгүй бол "" */
  subject: string;
  /** Хэнд хаягласан; мэдэгдэхгүй бол "" — зураас гарна */
  addressee: string;
  /** a — бичүүлж байгаа хүн; b — нөгөө тал, байхгүй бол "" */
  roles: { a: string; b: string };
  /** Гэрээнд гарын үсэг зурах бусад хүний үүрэг («Батлан даагч») */
  signers: string[];
  sections: { heading: string; items: FreeItem[] }[];
  attachments: string[];
}

export interface AiCaution {
  text: string;
  law: VerifiedLawRef | null;
}
export interface DraftResult {
  version: 1;
  clauses: AiClause[];
  /** Гэрээнд оруулаагүй хүсэлт, шалтгаан */
  unused: { quote: string; reason: string }[];
  questions: string[];
  cautions: AiCaution[];
  explanation: string[];
  dropped: { clauses: number; cautions: number; explanation: number; reviewed: number };
  /** Кодын анхааруулгын эшлэл: дугаар → хуулийн сангаас авсан бүтэн текст */
  laws?: Record<string, VerifiedLawRef>;
  /** Зөвхөн `free` төрөлд: бичгийн бүтэн бичвэр */
  doc?: FreeDoc;
  /** AI ажилласны дараа хүн нөхцөлөө өөрөө зассан */
  stale: boolean;
}

export const DRAFT_STATUSES = ["AWAITING_PAYMENT", "PAID", "WRITING", "NEEDS_REVISION", "DONE", "FAILED", "EXPIRED", "DELETED"] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];

export const EMPTY_PERSON: Person = { name: "", rd: "", address: "", phone: "" };
export const EMPTY_DETAILS: Details = { place: "Улаанбаатар хот", date: "", a: EMPTY_PERSON, b: EMPTY_PERSON, extra: {} };
