import { askChoice, paper, type Ctx, type Part } from "@/lib/bichuuleh/kit/assemble";
import { personLine, story, tell } from "@/lib/bichuuleh/kit/paper";
import { ME, YOU, capital } from "@/lib/bichuuleh/kit/words";
import { docsPart, from, kindOf, kindPart, quoted, said, samplesOf, termFacts, termGrounds, type Form } from "@/lib/bichuuleh/papers/kinds/form";
import { LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import { isMoney, type Ask, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { addDays, addMonths, mntWords } from "@/lib/bichuuleh/text";
import type { ClauseSource } from "@/lib/bichuuleh/types";

/** Шаардах бичиг: шүүхэд хандахаас өмнө нөгөө талдаа өгдөг. Нэхэмжлэлтэй нэг эх сурвалжаас (papers/kinds) угсарна */
const form: Form = { kinds: LETTER_KINDS, who: () => ({ me: ME, you: YOU, both: "Бид", letter: true, court: false }) };

const WEEK = "7 хоног";
const TWO_WEEKS = "14 хоног";
const MONTH = "1 сар";
const TERM: Record<string, string> = { [WEEK]: "7 хоногийн", [TWO_WEEKS]: "14 хоногийн", [MONTH]: "нэг сарын" };
/** Бичгийг өгсөн өдрөөс тоолсон хугацааны сүүлийн өдөр */
export const termEnds = (within: string, givenOn: string): string => (within === MONTH ? addMonths(givenOn, 1) : addDays(givenOn, within === TWO_WEEKS ? 14 : 7));
/** Өдөр тохироогүй зээлийг шаардсанаас хойш нэг сарын дотор төлнө (IH-283.1) */
const freeLoan = (get: (id: string) => string) => get("lentTerm").startsWith("Өдөр тохироогүй");
const within: Part = {
  questions: [askChoice("within", "Хэдий хугацаанд биелүүлэхийг шаардах вэ?", "Биелүүлэх хугацаа", [WEEK, TWO_WEEKS, MONTH], { help: "Бичгийг хүлээж авсан өдрөөс эхлэн тоолно." })],
  check: (a) => (a.about === LETTER_KINDS[0]!.option && freeLoan((id) => a[id] ?? "") && a.within && a.within !== MONTH ? { id: "within", message: "Төлөх өдрийг нь тохироогүй зээлийг хуулиар шаардсанаас хойш нэг сарын дотор төлдөг. «1 сар» гэж сонгоорой." } : null),
};

const askText = (x: Ask, w: Who): string | null => (isMoney(x) ? `${capital(x.what)} ${mntWords(x.sum)}ийг ${w.me.d} төлөх.` : (x.letter ?? null));
/** Мөнгө шилжүүлэх шаардлага байгаа эсэх: дансаа бичнэ */
const pays = (c: Ctx): boolean => !!kindOf(form, c.get)?.asks(c, form.who(c)).some((x) => isMoney(x) || x.pay);
const account: Part = {
  fields: (_, c) => (pays(c) ? [{ key: "payTo", label: "Мөнгө хүлээж авах банк, дансны дугаар, эзэмшигчийн нэр", placeholder: "Хаан банк, 5000000000, Батын Болд" }] : []),
};

export const demand = paper({
  type: "demand",
  form: "letter",
  title: "ШААРДАХ БИЧИГ",
  roles: { a: "Илгээгч", b: "Хүлээн авагч" },
  head: (c) => ({ to: "", parties: [["Хэнд", personLine(c, "b", { rd: false, phone: !!c.details.b.phone.trim() })], ["Хэнээс", personLine(c, "a", { rd: false })]] }),
  subject: (c) => kindOf(form, c.get)?.subject(c) ?? "",
  own: tell("Юу болсныг дарааллаар нь бичээрэй", "Хэзээ, хаана, хэн юу хийсэн, юу гэж тохирсныг энгийн үгээр бичнэ. Доромжилсон, сүрдүүлсэн үг бүү оруулаарай. Дээрх хариултууд бичигт өөрөө орно."),
  first: [kindPart(form, true, "Юуны тухай шаардах вэ?", "Шаардлагын төрөл"), within, account],
  sections: [
    { key: "facts", heading: "Болсон явдал", parts: [from(form, (k, c, w) => k.facts(c, w).map((x) => ({ ...x, key: `fact_${x.key}` }))), story(), termFacts] },
    { key: "grounds", heading: "Хуулийн үндэслэл", parts: [from(form, (k, c, w) => quoted(k.grounds(c, w)).map((x) => ({ ...x, key: x.key.startsWith("own") ? x.key : `law_${x.key}` }))), termGrounds] },
    {
      key: "asks",
      heading: "Шаардлага",
      numbered: true,
      parts: [from(form, (k, c, w) => k.asks(c, w).flatMap((x): ClauseSource[] => (askText(x, w) ? [{ key: x.key, text: askText(x, w)! }] : [])))],
    },
    {
      key: "term",
      heading: "Хугацаа",
      parts: [
        from(form, (k, c, w) => [
          { key: "term", text: `Дээрх шаардлагыг энэ бичгийг хүлээн авснаас хойш ${TERM[c.get("within")]} дотор биелүүлнэ үү.` },
          ...(pays(c) ? [{ key: "payTo", text: `Мөнгийг дараах дансанд шилжүүлнэ үү: ${c.field("payTo")}.` }] : []),
          { key: "close", text: k.closing?.(c, w) || "Энэ хугацаанд биелүүлэхгүй бол би шүүхэд нэхэмжлэл гаргаж, шүүхийн зардлаа хамт гаргуулахаар шаардана." },
        ]),
      ],
    },
    { key: "docs", heading: "Хавсаргасан баримт бичиг", numbered: true, parts: [docsPart(form, () => [])] },
    {
      key: "talk",
      heading: "",
      parts: [
        said(form, {
          explain: () => ["Энэ бичгийг өгснөөр шаардлагаа албан ёсоор тавьсан баримттай болно. Нөгөө тал биелүүлэхгүй бол нэхэмжлэлдээ хавсаргаарай."],
          warn: () => [{ text: "Шаардах бичиг өгөхөд хуулийн хугацаа зогсохгүй, үргэлжилсээр байна. Хугацаа дуусах дөхсөн бол хариу хүлээлгүй гомдол, нэхэмжлэлээ гаргаарай.", law: "79.1" }],
          before: () => ["Хоёр хувь хэвлэж, хоёуланд нь гарын үсгээ зураарай.", "Нэгийг нь нөгөө талд өгч, нөгөө дээр нь «Хүлээн авсан» гэж огноотой гарын үсэг зуруулна.", "Гарын үсэг зурахгүй бол баталгаат шуудангаар явуулж, баримтыг нь хадгалаарай."],
        }),
      ],
    },
  ],
  sample: samplesOf(form),
});
