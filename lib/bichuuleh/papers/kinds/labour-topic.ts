import { NO, YES } from "@/lib/bichuuleh/contracts/common";
import { picked } from "@/lib/bichuuleh/multi";
import type { Ctx, Tell } from "@/lib/bichuuleh/kit/assemble";
import type { Ask, Get, Ground, Who } from "@/lib/bichuuleh/papers/kinds/kind";
import type { Answers, ClauseSource, DraftQuestion, Note, PrivateField } from "@/lib/bichuuleh/types";

/**
 * Ажлын маргааны нэг шаардлага: «Юу шаардах вэ?» асуултын нэг сонголт, түүний асуулт, үйл баримт, шаардлага, хуулийн үндэслэл нэг дор.
 * labour.ts бүгдийг нь нэг төрөл (LABOUR) болгож нийлүүлнэ. Доорх функцуудыг зөвхөн энэ шаардлагыг сонгосон үед дуудна.
 */
export interface Topic {
  /** «Юу шаардах вэ?» асуултын сонголт. Өөрчлөхгүй: хадгалсан хариу үүгээр танигдана */
  want: string;
  /** Бичгийн товч утгад, жижиг үсгээр: «сахилгын шийтгэлийг хүчингүй болгуулах» */
  subject(c: Ctx): string;
  /** Асуулт бүр `jobWants`-аас эхэлсэн нөхцөлтэй байна */
  questions: DraftQuestion[];
  sample: Answers;
  check?(a: Answers): { id: string; message: string } | null;
  fields?(a: Answers): PrivateField[];
  facts(c: Ctx, w: Who): ClauseSource[];
  asks(c: Ctx, w: Who): Ask[];
  grounds(c: Ctx, w: Who): Ground[];
  /** Комисс, хороонд хандалгүй шүүхэд шууд гаргаж болохыг заасан хэсгүүд (HT-158.1.5); ийм заалтгүй бол заавал тэндээс эхэлнэ */
  straight?(get: Get): string[];
  requests?(c: Ctx, w: Who): ClauseSource[];
  explain?(t: Tell): string[];
  warn?(t: Tell): Note[];
  relies: string[];
}

// ───────────────────────── Хэд хэдэн хэсэгт хэрэгтэй сонголтууд ─────────────────────────

export const RETURN = "Ажилдаа эргэж орох";
export const SEVERANCE = "Халагдсаны тэтгэмж";
export const LEAVE = "Ээлжийн амралтын мөнгө";
/** Амралтын мөнгө: ажлаас гарсан хүн */
export const LEFT = "Ажлаас гарахад тооцож өгөөгүй";
/** Халаагүй, өөр ажилд шилжүүлсэн */
export const MOVED = "Өөр ажилд үндэслэлгүй шилжүүлсэн";
export const HURT = "Ажил дээр гэмтсэний нөхөн төлбөр";
/** Амралт, чөлөө: тэнд ажиллаж байгаа хүн авна */
export const TIME_OFF = "Амралт, чөлөө, богино цаг авах";
export const HARASSED = "Дарамт, ялгаварлалыг зогсоолгох";
/** Сахилгын шийтгэл ногдуулах хугацаа (HT-123.4, 123.6): ажлаас халсан, бусад шийтгэлийн асуултад */
export const PUNISH_LIMITS = "Зөрчил гарснаас хойш 6 сар, эсвэл илэрснээс хойш 1 сар өнгөрсөн бол шийтгэж болохгүй. Эмнэлгийн магадалгаатай, ээлжийн амралт, чөлөөтэй байсан, эсвэл хяналтын байгууллага зөрчлийг шалгаж байсан үед энэ хугацаа тасалдана.";

/** «Гурван талт хороонд хандсан уу?» асуултын хариу */
export const DECIDED = "Тийм: шийдвэрийг нь аваад ажлын 10 өдөр болоогүй";
export const IGNORED = "Тийм: ажил олгогч шийдвэрийг нь биелүүлэхгүй байна";
/** Комисс, хороон дээр тохиролцсон тэмдэглэл (HT-154.4) */
export const BROKEN = "Тийм: тохирсон ч ажил олгогч биелүүлэхгүй байна";
export const LATE_NOW = "Тийм: шийдвэрийг нь аваад ажлын 10 өдөр өнгөрсөн";
/** Комисс, хороо гомдлыг ажлын 10 өдөрт шийднэ (HT-154.3, 154.7) */
export const WAITING = "Тийм: гомдлоо өгсөн, шийдвэрээ хүлээж байна";
export const NOT_GONE = "Үгүй";
/** Комисс, хорооны шийдвэр, тохиролцоо гарчихсан: тэнд хандах хугацааны тухай анхааруулга хэрэггүй */
export const heard = (t: Pick<Ctx, "is">): boolean => t.is("jobStage", DECIDED, IGNORED, BROKEN);

/**
 * Хүний сонгосон шаардлагууд. Ажилдаа эргэж орвол ажлын харилцаа нь бүхэлдээ сэргэдэг (HT-61.2) тул ажлаас гарахад өгдөг мөнгийг
 * (тэтгэмж, 110.3-ын амралтын мөнгө) хасна: яагаад гэдгийг нь асуулт, тайлбар дээр хэлнэ.
 */
export const wantsOf = (get: Get): string[] => {
  const [wants, leave] = [get("jobWants"), get("jobLeaveWhy")];
  if (last.wants !== wants || last.leave !== leave) {
    const all = picked(wants);
    last = { wants, leave, list: all.includes(RETURN) ? all.filter((x) => x !== SEVERANCE && !(x === LEAVE && leave === LEFT)) : all };
  }
  return last.list;
};
/** Нэг бичигт хэдэн зуун удаа дуудагддаг тул сүүлийн хариуг нь санана; үр дүн нь зөвхөн энэ хоёр хариултаас хамаарна */
let last: { wants: string; leave: string; list: string[] } = { wants: "", leave: "", list: [] };
/** Ажлаас гарахад өгдөг мөнгө шаардаж байгаа: тэнд цаашид ажиллахгүй */
export const leaves = (get: Get): boolean => wantsOf(get).some((x) => x === SEVERANCE || (x === LEAVE && get("jobLeaveWhy") === LEFT));
/** Ажлын харилцаа дууссан нь өөр хариултаас тодорхой: «одоо ч ажилладаг уу?» гэж дахин асуухгүй */
export const gone = (get: Get): boolean => leaves(get) || (wantsOf(get).includes(RETURN) && get("jobFlaw") !== MOVED);
/** Тэнд ажилласаар байгаа нь өөр хариултаас тодорхой: чөлөө авна, эсвэл өөр ажилд шилжүүлсэн */
export const stays = (get: Get): boolean => !gone(get) && wantsOf(get).some((x) => x === TIME_OFF || x === RETURN);
/** Одоо ч тэнд ажилладаг */
export const works = (get: Get): boolean => stays(get) || (!gone(get) && get("jobStill") === YES);
/** Тэндээс гарсан, буцаж орохыг ч шаардаагүй */
export const left = (get: Get): boolean => leaves(get) || (!wantsOf(get).includes(RETURN) && get("jobStill") === NO);
