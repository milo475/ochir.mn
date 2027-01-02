import type { Said } from "@/lib/bichuuleh/kit/words";
import type { CheckKey } from "@/lib/geree/check/kinds";
import type { RawReading } from "@/lib/geree/check/read";
import type { ContractType, VerifiedLawRef, VerifiedReport } from "@/lib/geree/types";

/**
 * Гэрээ шалгах дүрэм. AI зөвхөн унших ажил хийнэ: тухайн сэдвийн заалт хаана байна, тэнд ямар тоо, ямар нөхцөл бичигдсэн бэ.
 * Дүгнэлт, хуулийн эшлэл, зөвлөгөө, засах үг бүр энд урьдчилан бичигдэж, албан ёсны хуультай тулгагдсан. AI нэг ч үгийг нь зохиохгүй.
 */

/** Гэрээний хоёр тал: `a` — CONTRACT_SIDES-ийн эхнийх (ихэвчлэн жирийн хүн), `b` — нөгөө нь */
export type Side = "a" | "b";
export type Who = Side | "both";
export const flip = (s: Side): Side => (s === "a" ? "b" : "a");

export interface Choice {
  id: string;
  /** Хүнд: «Хоног тутам» */
  label: string;
  /** AI-д, англиар */
  ask: string;
}
/** Заалтаас унших нэг зүйл. `label` — хүн уншилтыг засахад харагдана; `ask` — AI-д, англиар */
export type Field = { id: string; label: string; ask: string } & (
  | { kind: "who" }
  | { kind: "choice"; options: readonly Choice[] }
  | { kind: "percent" | "money" | "count"; /** «хоног», «сар» */ unit?: string; max?: number }
);

/** Уншсан нэг заалтын баримт. Эргэлзээтэй уншилт дүрэмд орохгүй: хүн баталтал `is` худал, `num` null */
export interface Facts {
  id: string;
  /** Гэрээний өөрийнх нь үг; хүн өөрөө нэмсэн бол "" */
  quote: string;
  is(field: string, ...values: string[]): boolean;
  num(field: string): number | null;
  /** Гэрээнд энэ нь бичигдээгүй */
  none(field: string): boolean;
  /** «who» талбарт: над дээр үйлчилнэ (хоёуланд нь үйлчилбэл мөн) */
  mine(field?: string): boolean;
  /** «who» талбарт: нөгөө талд үйлчилнэ (хоёуланд нь үйлчилбэл мөн) */
  theirs(field?: string): boolean;
}

export interface CheckCtx {
  /** Шалгуулж байгаа хүн аль тал нь вэ */
  me: Side;
  /** Гэрээний бичвэрт, том үсгээр: «Түрээслэгч», «Түрээслэгчийн» */
  A: Said;
  B: Said;
  Me: Said;
  You: Said;
  /** Тайлбарт, жижиг үсгээр: нөгөө тал */
  you: Said;
  /** Нөгөө тал байгууллага эсэх; хэлээгүй бол null */
  org: boolean | null;
  /** Энэ сэдвээр олдсон заалтууд */
  found(topic: string): readonly Facts[];
}

/** «Заалт бүрээр» ба «бүх заалтаар» дүрэмд нийтлэг */
type Say = string | ((f: Facts, c: CheckCtx) => string);
interface Said4 {
  /** Гарчиг, цэггүй: «Алданги хуулийн дээд хэмжээнээс өндөр» */
  title: Say;
  /** Яагаад анхаарах вэ */
  explain: Say;
  /** Юу хийх вэ */
  advice: Say;
  /** Энэ заалтын оронд санал болгох бэлэн үг */
  text?: Say;
  law?: readonly string[];
}
/** limit — хуулийн тогтоосон хэмжээнээс гарсан, хуулиар хориглосон; care — болох ч танд ашиггүй, тодорхойгүй */
export type Level = "limit" | "care";
export interface Rule extends Said4 {
  id: string;
  level: Level;
  when(f: Facts, c: CheckCtx): boolean;
}
/** Сэдвийн бүх заалтыг хамтад нь харна: зөвхөн нэг талд хариуцлага тооцсон гэх мэт. Ишлэх заалтуудыг буцаана; хоосон бол хамаарахгүй */
export interface WholeRule extends Said4 {
  id: string;
  level: Level;
  when(all: readonly Facts[], c: CheckCtx): readonly Facts[];
}
export interface Missing {
  /** «Барьцаа мөнгийг хэзээ буцаах нь бичигдээгүй» */
  title: string;
  why: string | ((c: CheckCtx) => string);
  /** Нэмүүлэх бэлэн заалт */
  text?: string | ((c: CheckCtx) => string);
  law?: readonly string[];
  /** Үгийн эхлэлүүд. Гэрээнд аль нэг нь байвал «алга» гэхгүй, өөрөө харахыг хүснэ */
  words: readonly string[];
  when?(c: CheckCtx): boolean;
}

export interface Topic {
  id: string;
  /** Тайланд: «Алданги, торгууль» */
  label: string;
  /** AI-д, англиар: ямар заалтыг энд оруулах вэ */
  find: string;
  fields?: readonly Field[];
  /** Хуульд энэ талаар юу гэж заадгийг дүгнэлтгүйгээр. Дүрэм хамаараагүй заалтын хажууд гарна */
  note?: string;
  law?: readonly string[];
  rules?: readonly Rule[];
  whole?: readonly WholeRule[];
  missing?: Missing;
  /** Хүний асуултыг энэ сэдэвт холбоход туслах үгс */
  also?: string;
}

export interface Before {
  text: string;
  law?: readonly string[];
  /** Зөвхөн энэ талд хамаатай бол */
  only?: Side;
}
export interface CheckDef {
  /** Дүрмийн багцын нэр: «rental». Нэр, хоёр тал нь lib/geree/check/kinds.ts-д. Хуулийн өөрчлөлтийн хамгаалалтад `check:rental` */
  key: CheckKey;
  /** AI-д, англиар: ямар гэрээ энэ багцад орох вэ. Хүн төрлөө хэлээгүй үед таних, буруу сонгосныг мэдэхэд */
  what: string;
  topics: readonly Topic[];
  /** Ерөнхий сэдвүүдээс энэ төрөлд хамаарахгүй нь */
  without?: readonly string[];
  /** Гарын үсэг зурахаас өмнө өөрөө шалгах зүйлс */
  before: readonly Before[];
}

// ───────────────────────── Уншилт ─────────────────────────

/** `v`: "" — гэрээнд бичигдээгүй; `sure` — хоёр тусдаа уншилт таарсан, эсвэл хүн баталсан */
export interface Value {
  v: string;
  sure: boolean;
}
export interface Found {
  /** "c1", "c2"… */
  id: string;
  topic: string;
  segmentId: string;
  page: number;
  /** Заалтын дугаар: «4.2» */
  no: string;
  /** Гэрээний үг. Хүн өөрөө нэмсэн бол "" */
  quote: string;
  values: Record<string, Value>;
  /** Гурван уншилтын хоёр нь энэ сэдвийн заалт гэсэн, эсвэл хүн баталсан. Үгүй бол дүрэм ажиллахгүй, хүнээс асууна */
  sure: boolean;
  /** Хүн «энэ сэдэвт хамаагүй» гэсэн: дүрэмд орохгүй, буцааж болно */
  off?: boolean;
}
/** pay — төлөх, do — хийх, not — хийж болохгүй */
export type DutyKind = "pay" | "do" | "not";
export interface Duty {
  who: Side;
  kind: DutyKind;
  page: number;
  no: string;
  quote: string;
}
export interface Reading {
  /** Гэрээнд талуудыг яаж нэрлэснээр */
  roles: { a: string; b: string };
  clauses: Found[];
  duties: Duty[];
  /** Хүний санаа зовсон зүйлд хамаатай сэдвүүд */
  worry: string[];
  /** Хүн «гэрээнд минь байгаа» гэж тэмдэглэсэн сэдвүүд */
  here: string[];
}

// ───────────────────────── Тайлан ─────────────────────────

export interface Item {
  /** Сэдэв.дүрэм: «penalty.daily» */
  id: string;
  topic: string;
  level: Level;
  title: string;
  explain: string;
  advice: string;
  text?: string;
  /** `text` нь заалтын оронд биш, нэмж бичүүлэх заалт */
  adds?: boolean;
  law: string[];
  /** Found.id */
  clauses: string[];
}
export interface Lack {
  topic: string;
  title: string;
  why: string;
  text?: string;
  law: string[];
  /** Хамаатай үг нь байгаа хуудсууд: «алга» гэж баттай хэлэхгүй */
  pages: number[];
  /** Хүн «гэрээнд минь байгаа» гэвэл асуух талбарууд */
  fields: ReadField[];
}
export interface Pair {
  topic: string;
  label: string;
  note?: string;
  law: string[];
  clauses: string[];
}
/** Талбар хүнд харагдах хэлбэрээрээ: дүрмийн файл дараа нь өөрчлөгдсөн ч хуучин тайлан хэвээр уншигдана */
export interface ReadField {
  id: string;
  label: string;
  kind: Field["kind"];
  unit?: string;
  options: { v: string; label: string }[];
}
/** Уншсан зүйлс, хүн засахад бэлэн */
export interface ReadTopic {
  topic: string;
  label: string;
  fields: ReadField[];
  /** Found.id */
  clauses: string[];
}
export interface CheckReport {
  version: 2;
  /** CheckDef.key */
  key: string;
  /** Хүн төрлөө хэлээгүй тул гэрээний үгээр нь таньсан */
  guessed: boolean;
  /** Сонгосон төрлөөс нь өөр төрөлтэй илүү төстэй бол тэр багц */
  like: string | null;
  type: ContractType;
  side: Side;
  /** Аль тал гэдгээ хэлээгүй: тайлан дээр асууна */
  askSide: boolean;
  org: boolean | null;
  /** Хүний өөрийнх нь бичсэн: юунд санаа зовж байна */
  worry: string;
  reading: Reading;
  read: ReadTopic[];
  /** Хүн «гэрээнд минь байгаа» гэж жагсаалтаас хассан сэдвүүд */
  kept: { topic: string; label: string }[];
  items: Item[];
  lacks: Lack[];
  pairs: Pair[];
  before: { text: string; law: string[] }[];
  /** Бөглөөгүй хоосон зайтай хуудсууд */
  blanks: number[];
  /** Уншигдаагүй үгтэй хуудсууд */
  unread: { page: number; n: number }[];
  /** Дүрэм хамраагүй заалтууд */
  rest: { no: string; page: number; text: string }[];
  laws: Record<string, VerifiedLawRef>;
  /** Хууль нь дөнгөж өөрчлөгдсөн тул энэ удаа шалгаагүй сэдвүүдийн нэр */
  off: string[];
}

/** 2026 онд гарсан хуучин хэлбэрийн тайлан ч хэвээр нээгдэнэ */
export type AnyReport = VerifiedReport | CheckReport;
export const isRuleReport = (r: AnyReport): r is CheckReport => r.version === 2;

/** Дуусаагүй ажил. Төлсөн уншилтыг дахин хийлгэхгүйн тулд бичлэгт хадгална; хүнд харагдахгүй */
export interface CheckWork {
  work: true;
  key: CheckKey;
  guessed: boolean;
  like: CheckKey | null;
  one: RawReading | null;
  two: RawReading | null;
  /** Өөр төрлөөр дахин шалгаж байгаа бол өмнөх тайлан: бүтэхгүй бол буцааж харуулна */
  prev: CheckReport | null;
}
export const isWork = (r: unknown): r is CheckWork => typeof r === "object" && r !== null && (r as { work?: unknown }).work === true;
