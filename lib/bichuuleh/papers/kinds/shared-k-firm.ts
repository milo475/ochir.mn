import type { Ctx } from "@/lib/bichuuleh/kit/assemble";
import type { Ask, Who } from "@/lib/bichuuleh/papers/kinds/kind";
import type { Note } from "@/lib/bichuuleh/types";

/**
 * Хамтрагч (mate.ts), компанийн хувьцаа эзэмшигчийн (firm.ts) маргаанд хоёуланд нь хэрэгтэй шаардлага:
 * нэхэмжлэлд «… оруулахыг хариуцагчид даалгах», шаардах бичигт «… оруулах».
 *  - `to` — хэнд даалгах; өгөхгүй бол нөгөө талд
 *  - `list` — хоёр цэгийн ард бичих зүйлс, `tail` — араас нь тусдаа өгүүлбэр
 */
export const deed = (key: string, what: string, verb: string, w: Who, o: { to?: { d: string }; list?: string; tail?: string; worth?: number | "later"; pay?: boolean } = {}): Ask => {
  const { to = w.you, list, tail, ...more } = o;
  const end = `${list ? `: ${list}.` : "."}${tail ? ` ${tail}` : ""}`;
  return { key, claim: `${what} ${verb}${/[аоу]/.test(verb) ? "ыг" : "ийг"} ${to.d} даалгах${end}`, letter: `${what} ${verb}${end}`, ...more };
};

/**
 * Шаардах бичиг нэг хүнд хандана, харин нэхэмжлэлд хариуцагч хэд хэд бол «шаардах бичгийг Хариуцагч нарт хүргүүлсэн» гэж бичигдэнэ (form.ts, givenFact).
 * Тэр өгүүлбэр үнэн байхын тулд бичгийг бүгдэд нь өгүүлнэ. `within` асуулт зөвхөн шаардах бичигт байдаг.
 */
export const giveEach = (c: Ctx, text = "Хэд хэдэн хүнээс шаардах бол хүн бүрд нь тусад нь ийм бичиг өгөөрэй."): string[] => (c.get("within") ? [text] : []);

/** Цагдаад мэдэгдэж болно гэж хэлсэн тохиолдол бүрд: шалгалт дуусаагүй байхад иргэний шүүх нэхэмжлэлийг авахгүй */
export const POLICE_FIRST: Note = { text: "Энэ асуудлыг эрүүгийн журмаар шалгаж байвал шүүх нэхэмжлэлийг хүлээж авахгүй. Цагдаад мэдэгдсэн бол хэрэг нээсэн эсэхийг эхлээд асуугаарай.", law: "IHSH-65.1.8" };
