import type { Ctx } from "@/lib/bichuuleh/kit/assemble";
import type { Ground, Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { FINANCE, board } from "@/lib/bichuuleh/papers/kinds/offices";
import type { ClauseSource, DraftQuestion, Note } from "@/lib/bichuuleh/types";
import { simpleCourt } from "@/lib/courts";
import { claimSize } from "@/lib/wage";

/**
 * Илүү төлсөн мөнгөө буцааж авах нь гэрээний бус үүрэг (IH-492.1.1). Тусгайлсан журамд «гэрээний дагуу» гаргуулах мөнгө л хамаарна (IHSH-75¹.1.1)
 * тул нэхэмжлэлийг иргэний хэргийн шүүхэд хандуулна (`quick` биш). Өөрөөр үзэж болох тул тусдаа хялбар ажиллагааны шүүхтэй дүүрэгт, бага дүн дээр лавлахыг сануулна.
 * `at`-г зөвхөн нэхэмжлэлд асуудаг: шаардах бичигт гарахгүй
 */
export const smallRefund = (t: Pick<Ctx, "get" | "num">, ...sums: string[]): Note[] =>
  simpleCourt(t.get("at")) && claimSize(sums.reduce((all, id) => all + t.num(id), 0)) !== "big"
    ? [{ text: "Ийм дүнтэй нэхэмжлэлийг хялбар ажиллагааны шүүх шийддэг байж магадгүй. Аль шүүхэд өгөхөө шүүхийн тамгын газраас асуугаарай.", law: "IHSH-75¹.1.1" }]
    : [];

/** Урьдчилж авахыг хориглосон ч ашигласан хугацааны хүү төлөгдөх ёстой тул бүтнээр нь нэхэхгүй (L16230554816671-21.1, L16532149634331-18.2) */
export const USED_TIME = "Урьдчилж авсан хүүгээс зээлээ үнэхээр ашигласан хугацаанд ногдох хэсгийг хасаад, үлдсэнийг нь л шаардаарай.";
/** Хөдлөх хөрөнгийн барьцааны бүртгэл: гурван хоног нь бичгээр өгсөн мэдэгдлээс эхэлнэ (L11220-44.2.1) */
export const THREE_DAYS = "Нөгөө тал таны бичгээр өгсөн мэдэгдлээс хойш гурван хоногийн дотор барьцааны бүртгэлийг цуцлуулах ёстой. Тиймээс шаардах бичгээ өгөөд, өгсөн баримтаа хадгалаарай.";

/** Шийдвэр хүний талд гарсан ч нөгөө тал нь биелүүлээгүй: «зөвшөөрөхгүй байна» гэвэл худал болно */
export const DISOBEYED = "Тийм: нөгөө тал шийдвэрийг нь биелүүлээгүй";
/** ББСБ, хоршооны маргааны өмнөх шат: `board()` дээр шийдвэр биелээгүй байдлыг нэмнэ. Шүүхэд хандах эрх нь IHSH-3.1 */
export function financeBoard(id: string, about: string, showIf?: DraftQuestion["showIf"]) {
  const b = board(FINANCE, id, about, showIf);
  const [refused, silent] = b.stage.then as [{ value: string; label: string }, { value: string; label: string }];
  const why = `${about} маргааныг хуулиар шүүхээс өмнө ${FINANCE.name} шийддэг.`;
  return {
    ...b,
    question: { ...b.question, options: [refused.value, DISOBEYED, silent.value, b.stage.none] },
    stage: {
      ...b.stage,
      must: () => `${why} Эхлээд гомдлоо тийшээ өгнө. Шийдвэрийг нь зөвшөөрөхгүй, нөгөө тал түүнийг биелүүлэхгүй, эсвэл хороо хугацаанд нь шийдэхгүй бол дээрээс сонгоход нэхэмжлэл тань бэлэн гарна.`,
      then: [refused, { value: DISOBEYED, label: `Нөгөө тал ${FINANCE.g} шийдвэрийг биелүүлээгүй` }, silent],
    },
    facts: (c: Ctx, w: Who): ClauseSource[] => (c.is(id, DISOBEYED) ? [{ key: "board", text: `Маргааныг ${FINANCE.ins} хянан шийдвэрлүүлсэн боловч ${w.you.n} шийдвэрийг нь биелүүлээгүй.` }] : b.facts(c, w)),
    grounds: (c: Ctx, w: Who): Ground[] => (c.is(id, DISOBEYED) ? [{ key: "board", text: `Иймд ${w.me.n} шүүхэд хандаж байна.`, law: ["IHSH-3.1"] }] : b.grounds(c, w)),
  };
}
