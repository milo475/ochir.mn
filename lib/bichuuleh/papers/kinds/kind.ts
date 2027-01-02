import { YES, rows } from "@/lib/bichuuleh/contracts/common";
import type { Ctx, Tell } from "@/lib/bichuuleh/kit/assemble";
import type { Doc } from "@/lib/bichuuleh/kit/paper";
import type { Said } from "@/lib/bichuuleh/kit/words";
import { LINE } from "@/lib/bichuuleh/text";
import type { Answers, ClauseSource, DraftQuestion, Note, PrivateField, Stop } from "@/lib/bichuuleh/types";
import type { ComplaintType } from "@/lib/gomdol/types";

/**
 * Маргааны нэг төрөл («Зээлсэн мөнгөө буцааж өгөхгүй байна»). Нэхэмжлэл (papers/claim.ts), шаардах бичиг (papers/demand.ts) хоёулаа эндээс угсарна.
 *  - Асуулт → үйл баримт, шаардлага, хуулийн үндэслэл. Хүний хариулаагүй зүйлийг бичихгүй.
 *  - Хуулийн үндэслэлд зөвхөн тухайн хариултад таарах заалтыг албан бичвэрээр нь иш татна.
 *  - Нэг ч заалт таарахгүй, хугацаа нь болоогүй хариултад `stop` тавьж, юу хийхийг нь хэлнэ.
 */
export interface Who {
  /** Бичиг гаргаж байгаа хүн: «Нэхэмжлэгч»; шаардах бичигт «Би» */
  me: Said;
  /** Нөгөө тал: «Хариуцагч»; шаардах бичигт «Та» */
  you: Said;
  /** «Талууд»; шаардах бичигт «Бид» */
  both: string;
  /** Шаардах бичиг эсэх */
  letter: boolean;
  /** Шүүхэд гаргаж байгаа эсэх: зөвхөн шүүхийн шийдвэрээр болдог зүйлийг бусад бичигт бичихгүй */
  court: boolean;
}

/** Мөнгөн шаардлага: «Хариуцагчаас үндсэн зээл 5 000 000 төгрөг гаргуулж, Нэхэмжлэгчид олгох» */
export interface MoneyAsk {
  key: string;
  what: string;
  sum: number;
}
/** Мөнгөн бус шаардлага */
export interface DeedAsk {
  key: string;
  /** Нэхэмжлэлд */
  claim: string;
  /** Шаардах бичигт; байхгүй бол зөвхөн шүүхээр шийдэгддэг шаардлага */
  letter?: string;
  /**
   * Мөнгөөр үнэлэгдэх бол нэхэмжлэлийн үнэ. 0 — өөр шаардлагын үнэд багтсан. "later" — үнэ нь одоо тодорхойгүй, хураамжийг шүүгч урьдчилан тогтооно (IHSH-58.1).
   * Өгөхгүй бол эдийн бус шаардлага
   */
  worth?: number | "later";
  /** Энэ шаардлагаар мөнгө төлүүлнэ: шаардах бичигт дансаа бичнэ */
  pay?: boolean;
}
export type Ask = MoneyAsk | DeedAsk;
export const isMoney = (a: Ask): a is MoneyAsk => "sum" in a;
/** Нэхэмжлэлийн үнэ: шаардлагуудын нийлбэр (IHSH-63.1.3); нэг нь ч үнэлэгдэхгүй бол null */
export const valueOf = (asks: Ask[]): number | null => {
  const sums = asks.map((a) => (isMoney(a) ? a.sum : a.worth)).filter((x): x is number => typeof x === "number");
  return sums.length ? sums.reduce((x, y) => x + y, 0) : null;
};
/** Эдийн бус, үнэлэх боломжгүй шаардлага байгаа эсэх: тусдаа хураамжтай (L515-7.1.2) */
export const hasNonMoney = (asks: Ask[]): boolean => asks.some((a) => !isMoney(a) && a.worth === undefined);
export const priceLater = (asks: Ask[]): boolean => asks.some((a) => !isMoney(a) && a.worth === "later");

/** Аль нутгийн шүүх: хариуцагчийн (IHSH-14.1), үл хөдлөх хөрөнгийн (16.1), нэхэмжлэгчийн, хүүхдийн */
export type Venue = "defendant" | "estate" | "mine" | "child";
export type Get = (id: string) => string;
export type CourtKind = "civil" | "family" | "admin";

/** Маргааныг шийддэг, хянадаг төрийн байгууллагад гаргах гомдол (papers/office.ts): тэнд үйл баримт, үндэслэлийн араас орно */
export interface Office {
  /** Хэнд, тийн ялгалтай нь: «Харилцаа холбооны зохицуулах хороонд» */
  to: string;
  /** Энэ байгууллага шийддэг, хянадаг гэсэн үндэслэл */
  right: Ground[];
  /** Байгууллагаас хүсэх зүйл: бүтэн өгүүлбэр бүр нэг дугаар */
  asks: ClauseSource[];
  /** Зөвхөн энэ гомдолд хамаатай тайлбар: шийдвэрийнх нь дараа юу болох */
  explain: string[];
  warn?: Note[];
}
/** Шүүхээс өмнө эрх бүхий байгууллагаар орсон эсэх. Асуулт нь `claimOnly`-д орно: шаардах бичиг, гомдолд хамаагүй */
export interface Stage {
  /** «… хандсан уу?» асуулт */
  id: string;
  /** Хараахан хандаагүй гэсэн хариу нь */
  none: string;
  /** Хандаагүй бол нэхэмжлэл гаргуулахгүй шалтгаан (бүтэн өгүүлбэрүүд); шууд гаргаж болох бол null */
  must(get: Get): string | null;
  /** Шууд гаргаж болох үед үр дүнгийн хуудсан дээрх сонголт */
  straight?: string;
  /** Байгууллагаар орсны дараах байдал: асуултын хариу → үр дүнгийн хуудсан дээрх үг */
  then: readonly { value: string; label: string }[];
}

/** «Юуны тухай вэ?» асуултын сэдвүүд, дарааллаараа */
export const KIND_GROUPS = ["Мөнгө, өр, зээл", "Бараа, үйлчилгээ, засвар", "Байр, газар, хөрш", "Ажил, цалин", "Гэр бүл, өв", "Хохирол, хувийн эрх", "Гэрээ, бизнес", "Бусад"] as const;

export interface Kind {
  /** Тогтмол түлхүүр: энэ төрлийн асуултын id-ийн угтвар болно. Өөрчлөхгүй (хадгалсан хариу үүгээр танигдана) */
  key: string;
  /** «Юуны тухай вэ?» асуултын сонголт */
  option: string;
  /** Тэр асуултад аль сэдвийн дор байх */
  group: (typeof KIND_GROUPS)[number];
  /** Захиалгын төрөл: төстэй шүүхийн хэрэг хайх, тоонд. Анхдагч нь «other» */
  type?(get: Get): ComplaintType;
  /** Гэрээнээс үүссэн маргаан: гэрээнд нь арбитр, зуучлал заасан байж болзошгүйг хэлнэ (IHSH-13.2) */
  deal?: boolean;
  /** Нөгөө талын хөрөнгийг түр битүүмжлүүлэхийг санал болгох эсэх (IHSH-69.1.1) */
  hold?: boolean;
  /** Хамт хариуцах өөр хүн байгаа эсэхийг асуух уу. Анхдагч нь: энгийн иргэний хэрэгт асууна */
  others?: boolean;
  /** Товч утга: «Зээлийн төлбөр гаргуулах тухай» */
  subject(c: Ctx): string;
  /** Зөвхөн энэ төрлийг сонгоход асууна; `about`-ын нөхцөлийг угсрагч нь нэмнэ. id нь бусад төрлийнхөөс өөр */
  questions: DraftQuestion[];
  /** Сонголтгүй асуулт бүрийн жишээ хариу (ContractDef.sample) */
  sample: Answers;
  /** Зөвхөн нэхэмжлэлд хамаатай асуултууд: шаардах бичигт асуухгүй */
  claimOnly?: string[];
  /** Нэхэмжлэл гаргахад эрт (эхлээд шаардах ёстой) хариултууд: асуултын id → шалтгаан. Шаардах бичигт хэвийн */
  early?: Record<string, Stop>;
  /** Шаардах бичгийг өгөөд хугацаа нь өнгөрсөн бол хариу нь ингэж өөрчлөгдөнө: асуултын id → өмнөх, шинэ хариу; `date` — өгсөн өдрийг нь бичих асуулт */
  later?: Record<string, { from: string; to: string; date?: string }>;
  check?(a: Answers): { id: string; message: string } | null;
  fields?(a: Answers): PrivateField[];
  asks(c: Ctx, w: Who): Ask[];
  /** Хариултаас гарсан үйл баримт; хүний өөрийн үгийн өмнө орно */
  facts(c: Ctx, w: Who): ClauseSource[];
  /** Хуулийн үндэслэл: `law`-ийн албан бичвэр + нэг өгүүлбэр */
  grounds(c: Ctx, w: Who): Ground[];
  /** Шаардах бичгийн төгсгөлд: биелүүлэхгүй бол юу болох. "" бол «шүүхэд нэхэмжлэл гаргана» */
  closing?(c: Ctx, w: Who): string;
  /** Төрийн байгууллагад гомдол гаргаж болох бол; энэ хариултад байхгүй бол null */
  office?(c: Ctx, w: Who): Office | null;
  stage?: Stage;
  /** Шүүхээс хүсэх нэмэлт зүйл (зөвхөн нэхэмжлэлд) */
  requests?(c: Ctx, w: Who): ClauseSource[];
  /** `must` — энэ хариултад хүн тэмдэглээгүй байсан ч жагсаалтад орно: урьдчилан шийдвэрлүүлсэн баримт гэх мэт (IHSH-62.1.6, 65.1.3) */
  docs: (Doc & { must?(c: Ctx): boolean })[];
  venue(get: Get): Venue;
  /** «Нөгөө тал аль дүүрэг, аймагт байдаг вэ?» асуултын өөр үг */
  at?: { label: string; help?: string };
  /** Бага дүнтэй бол тусгайлсан журмаар шийдэгдэх мөнгөн шаардлага (IHSH-75¹.1.1–75¹.1.4) */
  quick?(c: Ctx): boolean;
  /** Улсын тэмдэгтийн хураамжаас чөлөөлөгддөг бол шалтгаан (бүтэн өгүүлбэр), заалт нь (L515-41.1) */
  free?(c: Ctx): { why: string; law: string } | null;
  /** Аль төрлийн шүүх; анхдагч нь иргэний. Гэр бүлийн, захиргааны хэрэг тусдаа шүүх, тусдаа журамтай */
  court?(get: Get): CourtKind;
  /** Нөгөө тал нь үргэлж хувь хүн */
  person?: boolean;
  /** Шаардах бичиг хийх утгагүй (зөвхөн шүүх шийддэг) */
  courtOnly?: boolean;
  explain?(t: Tell): string[];
  warn?(t: Tell): Note[];
  before?(c: Ctx): string[];
  /** Асуулт, тайлбар нь тулгуурласан боловч иш татдаггүй хуулийн хэсгүүд */
  relies?: string[];
}
export type Ground = ClauseSource & { law: string[] };

/** Хугацаа өнгөрвөл яах вэ (IH-82.1). Зөвхөн хүнд хэлнэ, бичигт оруулахгүй */
export const LATE = "Хугацаа өнгөрсөн бол нөгөө тал төлөхөөс татгалзах эрхтэй болдог.";
/** Гэрээний шаардлагын хугацаа */
export const contractLimit = (): Note => ({ text: `Гэрээтэй холбоотой шаардлагыг гурван жилийн дотор гаргах ёстой. ${LATE}`, law: "75.2.1" });

export const isYes = (a: Answers, id: string) => a[id] === YES;
/** Анз нь гүйцэтгээгүй үүргийн 50 хувиас хэтэрсэн эсэх (IH-232.4) */
export const tooMuch = (penalty: string | undefined, owed: string | undefined): boolean => Number(penalty) * 2 > Number(owed);
export const PENALTY_CAP = "Алданги, торгуулийн нийт дүн төлөөгүй мөнгөний тал хувиас хэтэрч болохгүй. Дүнгээ багасгаарай.";

/** Хувийн талбарын мөрүүдийг нэг өгүүлбэрт: «а; б; в» */
export const joined = (c: Ctx, key: string): string => rows(c, key, [LINE]).join("; ");
