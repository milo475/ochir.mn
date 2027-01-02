import "server-only";
import { compose, type ContractModel } from "@/lib/bichuuleh/compose";
import { type Details, EMPTY_DETAILS } from "@/lib/bichuuleh/types";
import { NO_PROGRESS, claimOf, flowRefs, letterOf, type FlowInput } from "@/lib/gomdol/v3/flow";
import { citedArticles, lawTexts } from "@/lib/laws/cited";

/**
 * Танилцуулгын жишээ шаардах бичиг, нэхэмжлэл: зохиомол хүн, дэлгүүр. Бодит хэрэглэгчийнхтэй ижил кодоор угсарна,
 * хуулийн текст нь legalinfo.mn-тэй тулгасан хуулбараас (lib/laws/cited.json).
 */
const INPUT: FlowInput = {
  kind: "ref",
  answers: {
    refFor: "Бараа, эд зүйл",
    refThing: "Бараа гэмтэлтэй, тохирсноосоо өөр",
    refOn: "2026-11-03",
    refShop: "Тийм",
    refFound: "Баталгаат хугацаанд нь",
    refWant: "Төлсөн мөнгөө буцааж авах",
    refSum: "450000",
    within: "7 хоног",
    at: "Баянзүрх дүүрэг",
    others: "Үгүй",
    hold: "Үгүй",
    wishes: "Байхгүй",
    refDocs: ["Төлбөрийн баримт, дансны хуулга", "Баталгааны хуудас", "Гэмтэл, алдааг харуулсан зураг, бичлэг"].join(" | "),
  },
  situation: "Угаалгын машин худалдан авснаас хойш хоёр долоо хоногийн дараа доороос нь ус гоожиж эхэлсэн. Дэлгүүрт очиход засварт өг, мөнгө буцаахгүй гэж хариулсан.",
};

/** Шаардах бичгээ өгсөн өдөр */
const GIVEN = "2026-11-25";
const DETAILS: Details = {
  ...EMPTY_DETAILS,
  place: "Улаанбаатар хот",
  date: "2026-12-16",
  a: { name: "Боржигин овогт Батын Сарангэрэл", rd: "УБ00000000", address: "Сүхбаатар дүүрэг, 1-р хороо, 15-р байр, 42 тоот", phone: "9911-XXXX" },
  b: { name: "«Гэрэлт Электроникс» ХХК", rd: "0000000", address: "Баянзүрх дүүрэг, 26-р хороо, Энхтайвны өргөн чөлөө 50", phone: "7700-XXXX" },
  extra: { payTo: "Хаан банк, 5000XXXXXX, Б.Сарангэрэл" },
};

async function build(): Promise<{ letter: ContractModel; claim: ContractModel }> {
  const known = citedArticles();
  const laws = await lawTexts({ articles: async (ids) => known.filter((a) => ids.includes(a.id)) }, flowRefs(INPUT));
  const paper = (details: Details, { def, input }: { def: Parameters<typeof compose>[0]; input: Parameters<typeof compose>[1] }) => compose(def, input, { version: 2, clauses: [], laws }, details);
  const claim = claimOf(INPUT, { ...NO_PROGRESS, given: true, givenOn: GIVEN });
  if ("why" in claim) throw new Error(claim.why);
  return { letter: paper({ ...DETAILS, date: GIVEN }, letterOf(INPUT)), claim: paper({ ...DETAILS, extra: { ...DETAILS.extra, givenOn: GIVEN } }, claim) };
}

let made: ReturnType<typeof build> | undefined;
export const samplePapers = (): ReturnType<typeof build> => (made ??= build());
