import type { Ctx } from "@/lib/bichuuleh/kit/assemble";
import type { Ask, Ground, Who } from "@/lib/bichuuleh/papers/kinds/kind";
import type { Note } from "@/lib/bichuuleh/types";

/** Хөрш (near.ts), СӨХ-ийн (hoa.ts) маргаанд нийтлэг: хариултаас нэг тохиолдол сонгогдож, бичгийн бүх хэсэг түүнээс гарна */
export interface Case {
  subject: string;
  /** Хувийн талбар: ямар барилга, хэсэг, хаяг болох нь. `harm` — эрхийг нь яаж зөрчиж байгаа */
  part?: [label: string, placeholder: string];
  harm?: [label: string, placeholder: string];
  /** Огнооны асуулт; огноо хэрэггүй бол байхгүй */
  since?: string;
  facts(c: Ctx, w: Who): string[];
  ask(c: Ctx, w: Who): Ask | Ask[];
  law(c: Ctx, w: Who): Ground[];
  explain?(c: Ctx): string[];
  warn?(c: Ctx): Note[];
}

/** Шаардлага: нэхэмжлэлд «… даалгах», шаардах бичигт «…» (үйл үг нь -х төгсгөлтэй) */
export const deed = (key: string, what: string, w: Who, o: { tail?: string; worth?: number | "later"; pay?: boolean } = {}): Ask => {
  const { tail, ...rest } = o;
  const end = tail ? `: ${tail}.` : ".";
  return { key, claim: `${what}${/[аоуя]й?х$/u.test(what) ? "ыг" : "ийг"} ${w.you.d} даалгах${end}`, letter: `${what}${end}`, ...rest };
};

/** Шаардсаны дараа ч үргэлжилж байгаа бол шүүхэд (106.3); эзэмшигчид ч хамаарна (106.4) */
export const again = (owner: boolean, asked: boolean, { you, court }: Who): Ground[] =>
  court && asked ? [{ key: "again", text: `Шаардлага гаргасны дараа ч ${you.n} зөрчлийг арилгаагүй байна.`, law: owner ? ["106.3"] : ["106.3", "106.4"] }] : [];
/** Дундын хэсгийг ашиглах эрх: өмчлөгчид 148.1.2, хөлслөгчид 302.2 */
export const denied = ({ me }: Who, why: string, mine = true): Ground =>
  mine
    ? { key: "use", text: `${why} ${me.n} дундын өмчлөлийн зүйлийг зориулалтын дагуу ашиглах энэ эрхээ эдэлж чадахгүй байна.`, law: ["148.1.2"] }
    : { key: "use", text: `${why} ${me.n} дундын ашиглалтын талбайг бусдын адил ашиглах энэ эрхээ эдэлж чадахгүй байна.`, law: ["302.2"] };
/** Зөрчлийг арилгуулах эрх: өмчлөгчид 106.2, хууль ёсны эзэмшигчид 92.1 */
export const remove = (owner: boolean, asked: boolean, w: Who): Ground[] => [
  owner
    ? { key: "owner", text: `Иймд ${w.me.n} өмчлөгчийн хувьд энэ зөрчлийг арилгахыг шаардаж байна.`, law: ["106.2"] }
    : { key: "holder", text: `Иймд ${w.me.n} хууль ёсны эзэмшигчийн хувьд энэ саадыг арилгахыг шаардаж байна.`, law: ["92.1"] },
  ...again(owner, asked, w),
];
