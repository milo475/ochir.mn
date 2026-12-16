/**
 * Гомдол бичих — нийтлэг төрлүүд (сервер, клиент хоёуланд).
 * Загвар: docs/superpowers/specs/2026-12-15-gomdol-bichih-design.md
 */
import { z } from "zod";
import type { LawRef, VerifiedLawRef } from "@/lib/geree/types";
import type { ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";

export const COMPLAINT_TYPES = ["shop", "service", "work", "employment", "rental", "loan", "insurance", "telecom", "other", "purchase"] as const;
export type ComplaintType = (typeof COMPLAINT_TYPES)[number];

/**
 * Хаалга (2026-12-16): «none» — бичгээр гэрээгүй (/gomdol, 3-р хаалга), «signed» — гэрээ хийсэн, гэрээгээ оруулна
 * (/margaan, 2-р хаалга). «purchase» (орон сууц, машин, газар) зөвхөн гэрээтэй хаалганд.
 */
export const DOORS = ["none", "signed"] as const;
export type Door = (typeof DOORS)[number];

export const DOOR_TYPES: Record<Door, ComplaintType[]> = {
  none: COMPLAINT_TYPES.filter((t) => t !== "purchase"),
  signed: [...COMPLAINT_TYPES],
};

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

/** «Хэнд» талбарын жишээ — бодит брэнд нэр бичихгүй */
export const RECIPIENT_PLACEHOLDER: Record<ComplaintType, string> = {
  shop: "Дэлгүүрийн нэр, салбар",
  service: "Үйлчилгээ үзүүлсэн байгууллагын нэр",
  work: "Засвар хийсэн компани эсвэл хүний нэр",
  employment: "Ажил олгогч байгууллагын нэр",
  rental: "Түрээслүүлэгчийн нэр (хүн эсвэл компани)",
  loan: "Банк, ББСБ-ын нэр",
  insurance: "Даатгалын компанийн нэр",
  telecom: "Үйлчилгээ үзүүлэгч компанийн нэр",
  other: "Байгууллага эсвэл хүний нэр",
  purchase: "Барилгын компани, худалдагчийн нэр",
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

/** Төрөл бүрт сонгож болох шаардлага (маягт, сервер хоёул шалгана) */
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

export const LIMITS = { recipient: [2, 200], facts: [60, 4000], demandOther: [0, 300], evidence: [0, 500] } as const;

const text = (min: number, max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\r\n?/g, "\n").trim())
    .pipe(z.string().min(min).max(max));

export const complaintInputZ = z
  .object({
    type: z.enum(COMPLAINT_TYPES),
    recipient: text(...LIMITS.recipient),
    facts: text(...LIMITS.facts),
    demands: z
      .array(z.enum(DEMANDS))
      .max(DEMANDS.length)
      .transform((a) => [...new Set(a)]),
    demandOther: text(...LIMITS.demandOther).default(""),
    evidence: text(...LIMITS.evidence).default(""),
  })
  .superRefine((v, ctx) => {
    if (!v.demands.length) ctx.addIssue({ code: "custom", path: ["demands"], message: "empty" });
    if (v.demands.some((d) => !DEMANDS_FOR[v.type].includes(d))) ctx.addIssue({ code: "custom", path: ["demands"], message: "type" });
    if (v.demands.includes("other") && !v.demandOther) ctx.addIssue({ code: "custom", path: ["demandOther"], message: "empty" });
  });

export type ComplaintInput = z.output<typeof complaintInputZ>;

const FIELD_ERROR: Record<string, string> = {
  type: "Асуудлын төрлөө сонгоно уу",
  recipient: "Хэнд гомдол гаргахаа бичнэ үү (2–200 тэмдэгт)",
  facts: `Болсон явдлаа дэлгэрэнгүй бичнэ үү (${LIMITS.facts[0]}–${LIMITS.facts[1]} тэмдэгт)`,
  demands: "Юу хүсч байгаагаа сонгоно уу",
  demandOther: "«Бусад» шаардлагаа бичнэ үү (300 хүртэл тэмдэгт)",
  evidence: "Баримтын жагсаалт хэт урт байна (500 хүртэл тэмдэгт)",
};

/** zod алдааг хэрэглэгчид ойлгомжтой нэг өгүүлбэр болгоно */
export function inputError(e: z.ZodError): string {
  const field = String(e.issues[0]?.path[0] ?? "");
  return FIELD_ERROR[field] ?? "Маягтаа шалгаад дахин илгээнэ үү";
}

export const COMPLAINT_STATUSES = ["AWAITING_PAYMENT", "PAID", "WRITING", "NEEDS_REVISION", "NEEDS_REUPLOAD", "DONE", "FAILED", "EXPIRED", "DELETED"] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const DOC_TITLES = ["ГОМДОЛ", "ШААРДЛАГА"] as const;
export type DocTitle = (typeof DOC_TITLES)[number];

/** AI-ийн түүхий ноорог (zod-оор шалгагдсан, хараахан баталгаажаагүй) */
export interface RawDraft {
  ok: boolean;
  reason: string;
  docTitle: DocTitle;
  addressee: string;
  subject: string;
  facts: string[];
  legal: { claim: string; lawRef: LawRef }[];
  demands: string[];
  deadlineDays: number;
  escalation: { body: string; note: string; lawRef: LawRef }[];
  missingInfo: string[];
}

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

/** v1 (нэг хуудас маягт) эсвэл v2 (алхам алхмаар асуулт) */
export type ComplaintInputAny = ComplaintInput | ComplaintInputV2;
export type ComplaintResultAny = ComplaintResult | ComplaintResultV2;

export const isV2Input = (i: ComplaintInputAny | null | undefined): i is ComplaintInputV2 => !!i && (i as { v?: unknown }).v === 2;
export const isV2Result = (r: ComplaintResultAny | null | undefined): r is ComplaintResultV2 => !!r && r.version === 2;
