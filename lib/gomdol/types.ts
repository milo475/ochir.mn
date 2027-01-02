/**
 * Гомдол бичих — нийтлэг төрлүүд (сервер, клиент хоёуланд).
 * Загвар: docs/superpowers/specs/2026-12-15-gomdol-bichih-design.md
 */
import type { VerifiedLawRef } from "@/lib/geree/types";
import type { ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";
import type { ComplaintInputV3, ComplaintResultV3 } from "@/lib/gomdol/v3/types";

export const COMPLAINT_TYPES = ["shop", "service", "work", "employment", "rental", "loan", "insurance", "telecom", "other", "purchase"] as const;
export type ComplaintType = (typeof COMPLAINT_TYPES)[number];

/** Хаалга (2026-12-16): «none» — бичгээр гэрээгүй (/gomdol, 3-р хаалга), «signed» — гэрээ хийсэн, гэрээгээ оруулна (/margaan, 2-р хаалга) */
export const DOORS = ["none", "signed"] as const;
export type Door = (typeof DOORS)[number];

export const COMPLAINT_TYPE_LABEL: Record<ComplaintType, string> = {
  shop: "Дэлгүүр, бараа",
  service: "Үйлчилгээ",
  work: "Засвар, ажил",
  employment: "Ажил олгогч",
  rental: "Түрээс",
  loan: "Зээл",
  insurance: "Даатгал",
  telecom: "Утас, интернэт",
  other: "Бусад",
  purchase: "Орон сууц, машин, газар",
};

/** Маягтын товч тайлбар — ямар асуудал */
export const COMPLAINT_TYPE_HINT: Record<ComplaintType, string> = {
  shop: "Гэмтэлтэй, чанаргүй бараа, буцаалт, солилт",
  service: "Сургалт, аялал, агентлаг, гоо сайхан гэх мэт",
  work: "Засвар, барилга, тавилга хийлгэсэн",
  employment: "Цалин, хөдөлмөрийн гэрээ, ажлаас халах",
  rental: "Байр, эд зүйл түрээслэсэн",
  loan: "Банк, ББСБ, зээлийн гэрээ",
  insurance: "Нөхөн төлбөр, даатгалын гэрээ",
  telecom: "Утас, интернэт, кабелийн үйлчилгээ",
  other: "Дээрхэд ороогүй",
  purchase: "Захиалгат орон сууц, байр, байшин, газар, машин худалдан авсан",
};

export const DEMANDS = ["refund", "replace", "repair", "discount", "pay", "compensation", "cancel", "perform", "reinstate", "other"] as const;
export type Demand = (typeof DEMANDS)[number];

export const DEMAND_LABEL: Record<Demand, string> = {
  refund: "Мөнгөө буцааж авах",
  replace: "Солиулах",
  repair: "Үнэгүй засуулах",
  discount: "Үнэ бууруулах",
  pay: "Цалин, төлбөрөө авах",
  compensation: "Хохирлоо барагдуулах",
  cancel: "Гэрээг цуцлах",
  perform: "Үйлчилгээг зохих ёсоор үзүүлэх",
  reinstate: "Ажилдаа эгүүлэн орох",
  other: "Бусад",
};

/** «Гэрээ хийсэн» маягтад төрөл бүрт сонгож болох шаардлага (маягт, сервер хоёул шалгана) */
export const DEMANDS_FOR: Record<ComplaintType, Demand[]> = {
  shop: ["refund", "replace", "repair", "discount", "compensation", "other"],
  service: ["refund", "perform", "discount", "compensation", "cancel", "other"],
  work: ["repair", "refund", "discount", "compensation", "cancel", "other"],
  employment: ["pay", "compensation", "reinstate", "other"],
  rental: ["refund", "repair", "compensation", "cancel", "other"],
  loan: ["refund", "compensation", "cancel", "other"],
  insurance: ["pay", "compensation", "cancel", "other"],
  telecom: ["refund", "perform", "repair", "compensation", "cancel", "other"],
  other: ["refund", "pay", "compensation", "cancel", "perform", "other"],
  purchase: ["refund", "perform", "compensation", "discount", "repair", "cancel", "other"],
};

/** Төрлөөс хамаарсан шаардлагын нэр (жишээ нь орон сууцанд «perform» нь үйлчилгээ биш, хүлээлгэн өгөх) */
const DEMAND_LABEL_FOR: Partial<Record<ComplaintType, Partial<Record<Demand, string>>>> = {
  purchase: { perform: "Гэрээгээ биелүүлж хүлээлгэж өгөх", repair: "Доголдлыг үнэгүй засуулах" },
};

export const demandLabel = (type: ComplaintType, d: Demand): string => DEMAND_LABEL_FOR[type]?.[d] ?? DEMAND_LABEL[d];

/** Хамгийн анхны нэг хуудас маягтын хариулт (2026-12-15–16): шинээр үүсэхгүй, хадгалсан бичгийг харуулахад */
export interface ComplaintInput {
  type: ComplaintType;
  recipient: string;
  facts: string;
  demands: Demand[];
  demandOther: string;
  evidence: string;
}

export const COMPLAINT_STATUSES = ["AWAITING_PAYMENT", "PAID", "WRITING", "NEEDS_REVISION", "NEEDS_REUPLOAD", "DONE", "FAILED", "EXPIRED", "DELETED"] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const DOC_TITLES = ["ГОМДОЛ", "ШААРДЛАГА"] as const;
export type DocTitle = (typeof DOC_TITLES)[number];

/** Гомдолд оруулах хуулийн үндэслэл — хуулийн нэр, дугаар, ишлэлийг код бичнэ */
export interface LegalPoint {
  claim: string;
  /** Албан текстээс тулгагдсан үг хэллэг */
  quote: string;
  /** "254.1" эсвэл "" (бүхэл зүйл) */
  paragraph: string;
  law: VerifiedLawRef;
}

export interface EscalationPoint {
  /** Хуулийн хэсгийн текстэд яг нэрлэгдсэн байгууллага */
  body: string;
  note: string;
  paragraph: string;
  law: VerifiedLawRef;
}

export interface ComplaintResult {
  version: 1;
  docTitle: DocTitle;
  addressee: string;
  subject: string;
  facts: string[];
  legal: LegalPoint[];
  demands: string[];
  deadlineDays: number;
  escalation: EscalationPoint[];
  /** Хэрэглэгчийн «баримт» талбараас (AI биш) */
  attachments: string[];
  missingInfo: string[];
  dropped: { lawRefs: number; legal: number; escalation: number; numbers: number; sentences: number };
}

/** v3 — бэлэн заалтаас угсардаг; v2 — гэрээтэй маргаан, хуучин захиалгууд (AI бичсэн); v1 — хамгийн хуучин, нэг хуудас маягт */
export type ComplaintInputAny = ComplaintInput | ComplaintInputV2 | ComplaintInputV3;
export type ComplaintResultAny = ComplaintResult | ComplaintResultV2 | ComplaintResultV3;

export const isV2Input = (i: ComplaintInputAny | null | undefined): i is ComplaintInputV2 => !!i && (i as { v?: unknown }).v === 2;
export const isV2Result = (r: ComplaintResultAny | null | undefined): r is ComplaintResultV2 => !!r && r.version === 2;
export const isV3Input = (i: ComplaintInputAny | null | undefined): i is ComplaintInputV3 => !!i && (i as { v?: unknown }).v === 3;
export const isV3Result = (r: ComplaintResultAny | null | undefined): r is ComplaintResultV3 => !!r && r.version === 3;
