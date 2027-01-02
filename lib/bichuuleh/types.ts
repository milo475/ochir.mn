import type { VerifiedLawRef } from "@/lib/geree/types";

/**
 * Гэрээ, бичиг бичүүлэх — нийтлэг төрлүүд (сервер, хөтөч хоёуланд).
 * Загвар: docs/superpowers/specs/2026-12-30-ready-clauses-design.md
 *  - Хууль зүйн бичвэрийг AI бичихгүй. Гэрээ, бичиг бүрийг КОД албан хуультай тулгасан бэлэн заалтаас угсарна (contracts/, papers/).
 *  - Хүний өөрийн үг өөрчлөгдөхгүй, «Нэмэлт нөхцөл» эсвэл болсон явдал болж орно (own.ts).
 *  - Нэр, регистр, хаяг, утас, данс (Details) зөвхөн хөтөчид — сервер, AI-д очихгүй.
 */
export const DRAFT_TYPES = [
  "loan", "rental", "vehicle", "work",
  "property", "sale", "preorder", "supply", "gift", "barter", "landright", "bizsale",
  "lease", "carrent", "equiprent", "landlease", "bizlease", "sublease", "freeuse",
  "employment", "apprentice", "herder", "household", "hire", "liability", "training", "noncompete", "labour_supply", "collective",
  "service", "construction", "design", "software", "transport", "tour", "storage",
  "broker", "mandate", "agent", "commission", "trust",
  "pledge", "surety", "repay", "debt_transfer", "assign", "netting",
  "partnership", "invest", "founders", "shareholders", "shares", "franchise", "trademark", "copyright", "nda", "mou",
  "marital", "divorce", "child_support", "division", "inheritance", "care",
  "amend", "terminate", "settlement", "compensation", "general",
  "claim", "complaint", "petition", "demand", "reply", "appeal", "poa", "will", "notice", "receipt", "travel_consent", "paper",
  // Хуучин: AI-аар бичүүлсэн дурын бичиг. Шинээр захиалахгүй, өмнө төлснийг нь харуулна (free/)
  "free",
] as const;
export type DraftType = (typeof DRAFT_TYPES)[number];

/** multi — бэлэн заалтуудаас хэдийг ч сонгоно; хариу нь « | »-аар залгасан сонголтууд, юу ч сонгоогүй бол NONE */
export type DraftQuestionKind = "date" | "money" | "percent" | "count" | "choice" | "yesno" | "multi";

export interface DraftQuestion {
  id: string;
  label: string;
  /** Төлөхөөс өмнөх хураангуй, AI-д өгөх товч нэр */
  short: string;
  help?: string;
  kind: DraftQuestionKind;
  options?: readonly string[];
  /** Олон сонголттой асуултад: сонголтуудыг сэдвээр бүлэглэж харуулна. `options` нь бүтнээрээ хэвээр */
  groups?: readonly { title: string; options: readonly string[] }[];
  example?: string;
  /** Хоосон үлдээж, гэрээнд гараар бөглөх зураас гаргаж болох эсэх */
  blankAllowed: boolean;
  /** Бүх нөхцөл биелсэн үед л асууна. multi асуултад: дурдсан сонголтын аль нэг нь сонгогдсон */
  showIf?: { id: string; is: readonly string[] }[];
  /** `showIf`-ээр илэрхийлэх боломжгүй нөхцөлд асуухгүй */
  skip?(get: (id: string) => string): boolean;
  /** percent, count */
  min?: number;
  max?: number;
  /** count: тооны хажууд бичих нэгж, өгөхгүй бол «сар» */
  unit?: string;
  /** Энэ хариултад манай загвар тохирохгүй — цааш явуулахгүй */
  stop?: Stop | Stop[];
  /** Асуултын үг өмнөх хариултаас хамаарах бол; `label`, `help` нь хамаарахгүй үеийнх */
  ask?(get: (id: string) => string): { label: string; help?: string };
}
export interface Stop {
  is: string;
  message: string;
}
export const stopsOf = (q: DraftQuestion): Stop[] => [q.stop ?? []].flat();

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

/**
 * Заалтын эх. `law` — тулгуурласан хуулийн хэсгүүд: «282.3» бол Иргэний хууль, бусад нь кодтой («HT-49.1», «L310-34.1»; lib/laws/cite.ts).
 * Албан эх бичвэртэй нь тестээр тулгаж, өөрчлөгдвөл тухайн төрлийг түр хаана (lib/laws/cited.json)
 */
export interface ClauseSource {
  key: string;
  text: string;
  law?: string[];
  /** Хаягласан бичигт: `law`-ийн албан бичвэрийг өмнө нь иш татна («… хуулийн 281 дүгээр зүйлийн 281.1-д «…» гэж заасан.») */
  quote?: boolean;
}
export interface SectionSource {
  key: string;
  /** Хаягласан бичигт гарчиггүй хэсэг байж болно ("") */
  heading: string;
  /** Хаягласан бичигт: 1, 2, 3 гэж дугаарлах жагсаалт (шаардлага, хавсаргах баримт). Гэрээ өөрөө дугаарлагдана */
  numbered?: boolean;
  clauses: ClauseSource[];
}
export interface AttachmentSource {
  key: string;
  title: string;
  paragraphs: string[];
  items?: string[];
  /** Гарын үсэг зурах хүмүүс: «a», «b» — талууд; өөр нэр бол тэр нэрээр нь мөр гарна («Батлан даагч») */
  sign: string[];
}

/** Кодоор бичсэн анхааруулга; `law` — ClauseSource.law-тэй ижил бичлэгээр нэг эшлэл */
export interface Note {
  text: string;
  law?: string;
}

export interface BuildContext {
  /** Хариулт; хоосон үлдээсэн бол "" */
  get(id: string): string;
  details: Details;
  /** Хүний өөрийн үгээр бичсэн мөрүүд (own.ts). `ContractDef.own` байхгүй гэрээнд «Нэмэлт нөхцөл» болж өөрөө ордог; байгаа бол sections дотор хэрэглэнэ */
  own: string[];
  /** Хүний өөрөө бичсэн, эсвэл жагсаалтаас сонгосон нэр */
  name: string;
  /** Гэрээнээсээ иш татахаар сонгосон заалтууд */
  terms?: ContractTerm[];
}

/** Хаягласан бичиг, итгэмжлэлийн дээд хэсэг: хэнд, хэнээс */
export interface HeadSource {
  /** Хэнд; хэнд ч хаяглаагүй бол "" */
  to: string;
  parties: [string, string][];
}
/** Маягтын «өөрийн үгээр» алхам. Гэрээнд заавал биш; бичигт болсон явдлыг эндээс авна */
export interface OwnStep {
  label: string;
  help: string;
  /** Хамгийн цөөн тэмдэгт; 0 — заавал биш */
  min: number;
  max: number;
}

export interface ContractDef {
  type: DraftType;
  label: string;
  hint: string;
  /** Гэрээний албан нэр, том үсгээр */
  title: string;
  /** Нэр нь хариултаас хамаарах бол */
  titleOf?(c: BuildContext): string;
  /** Гэрээ (анхдагч), хаягласан бичиг, эсвэл нэг хүний баримт */
  form?: FreeForm;
  /** letter, deed: дээд хэсэг */
  head?(c: BuildContext): HeadSource;
  /** letter: «… тухай» гэсэн мөр */
  subject?(c: BuildContext): string;
  /** a, b-ээс гадна гарын үсэг зурах хүмүүсийн үүрэг («Гурав дахь хамтрагч», «Батлан даагч»); нэрийг нь гараар бөглөнө */
  more?(c: BuildContext): string[];
  /** Баримтын өөрийнх нь нэр, жижиг үсгээр: «тохиролцоо», «санамж бичиг». Анхдагч нь «гэрээ» */
  self?: string;
  own?: OwnStep;
  /** Нэрийг нь хүн өөрөө бичдэг бичиг («Өөр гэрээ», «Өөр бичиг»): маягтын нэрийн талбар */
  named?: { label: string; placeholder: string };
  /** Гэрээний үндэслэл — оршил өгүүлбэрт */
  basis: string;
  /** Үндэслэл нь хариултаас хамаарах бол */
  basisOf?(c: BuildContext): string;
  roles: { a: string; b: string };
  questions: DraftQuestion[];
  /** Хариултууд хоорондоо зөрсөн эсэх */
  check(a: Answers): { id: string; message: string } | null;
  /** Хүн өөрөө аль тал вэ */
  side(a: Answers): "a" | "b";
  privateFields(a: Answers): PrivateField[];
  /** Асуулт бүрийн жишээ хариу: сонголтын аль ч хослолд check-ийг давна (тест, жишээ гэрээ) */
  sample: Answers;
  situationExamples: string[];
  sections(c: BuildContext): SectionSource[];
  attachments(c: BuildContext): AttachmentSource[];
  /** Гол үүрэг, дүн, хугацааг энгийн үгээр — AI дутуу хэлэх эрсдэлгүй байхаар код бичнэ */
  explain(c: BuildContext, side: "a" | "b"): string[];
  /** Тухайн талд үргэлж хэлэх ёстой эрсдэл — мөн код бичнэ */
  warnings(c: BuildContext, side: "a" | "b"): Note[];
  /** Гарын үсэг зурахаас өмнө шалгах зүйлс */
  beforeSigning(c: BuildContext): string[];
  /** Тайлбар, зогсоох хариулт тулгуурласан, бичвэрт иш татдаггүй хуулийн хэсгүүд (lib/laws/cited.json-оор хянана) */
  relies?: string[];
}

/** Хариулт (серверт). Хувийн мэдээлэл энд байхгүй */
export interface DraftInput {
  v: 1;
  type: DraftType;
  answers: Answers;
  /** Хүний өөрөө бичсэн, эсвэл жагсаалтаас сонгосон нэр («Кофе шопоо түрээслэх гэрээ») */
  name?: string;
  /** Хүний өөрийн үгээр бичсэн нэмэлт тохиролцоо, болсон явдал — үгчлэн орно */
  situation: string;
  /** Гэрээнээсээ иш татахаар сонгосон заалтууд: зөвхөн гэрээтэй маргааны бичигт */
  terms?: ContractTerm[];
}

/** Хүний байгуулсан гэрээний заалт: бичигт үгчлэн орно */
export interface ContractTerm {
  id: string;
  /** Заалтын дугаар «4.2»; дугааргүй бол "" */
  no: string;
  quote: string;
  /** Хуулийн хязгаараас хэтэрсэн гэж бичигтээ дурдах бол тэр хуулийн эшлэлүүд */
  law?: string[];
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
  /** 1 — нэмэлт нөхцөл, тайлбарыг AI бичсэн хуучин гэрээ; 2 — бүх заалт бэлэн, хүний өөрийн нөхцөл үгчлэн орсон */
  version: 1 | 2;
  clauses: AiClause[];
  /** Гэрээнд оруулаагүй хүсэлт, шалтгаан */
  unused: { quote: string; reason: string }[];
  questions: string[];
  cautions: AiCaution[];
  explanation: string[];
  dropped: { clauses: number; cautions: number; explanation: number; reviewed: number };
  /** Заалт, анхааруулгын эшлэл → хуулийн сангаас авсан бүтэн текст */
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
