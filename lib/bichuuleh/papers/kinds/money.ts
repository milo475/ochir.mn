import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMany, askMoney, askYesNo, when } from "@/lib/bichuuleh/kit/assemble";
import { CONSUMER_LAW, consumerOffice } from "@/lib/bichuuleh/papers/kinds/offices";
import { LATE, PENALTY_CAP, contractLimit, isYes, tooMuch, type Ask, type Ground, type Kind } from "@/lib/bichuuleh/papers/kinds/kind";
import { picked } from "@/lib/bichuuleh/multi";
import { byDayMn, dayMn, mntWords } from "@/lib/bichuuleh/text";
import type { ComplaintType } from "@/lib/gomdol/types";

/** Зөвхөн шаардах бичигт гардаг шаардлага: нэхэмжлэлийн маягт энэ хариултад `early`-гээр зогсдог */
const later = (text: string) => ({ key: "later", claim: text, letter: text });

/** Мөнгөн маргаан: зээл, төлөөгүй төлбөр, буцааж авах төлбөр, андуурсан шилжүүлэг */

const SIGNED_HELP = "Цахим гарын үсэгтэй гэрээ бас болно. Зөвхөн зурвас, шилжүүлгийн баримттай бол «Үгүй» гэж сонгоно.";

// ───────────────────────── Зээл ─────────────────────────

const PASSED = "Тохирсон өдөр нь өнгөрсөн";
const DEMANDED = "Өдөр тохироогүй, шаардаад нэг сар өнгөрсөн";
const FRESH = "Өдөр тохироогүй, шаардаагүй эсвэл шаардаад нэг сар болоогүй";
const NOT_YET = "Тохирсон өдөр нь болоогүй";
const INTEREST = "Хүү";
const FINE = "Алданги";

export const LOAN: Kind = {
  key: "lent",
  option: "Зээлсэн мөнгөө буцааж өгөхгүй байна",
  group: "Мөнгө, өр, зээл",
  type: () => "loan",
  deal: true,
  hold: true,
  subject: () => "Зээлийн төлбөр гаргуулах тухай",
  questions: [
    askDate("lentOn", "Мөнгөө хэзээ зээлдүүлсэн бэ?", "Зээлдүүлсэн өдөр"),
    askMoney("lent", "Зээлсэн мөнгөнөөс хэдэн төгрөг төлөөгүй байна вэ?", "Төлөөгүй зээл", { example: "5 000 000", help: "Хүү, алдангийг энд оруулахгүй." }),
    askChoice("lentTerm", "Буцааж төлөх өдрийг яаж тохирсон бэ?", "Буцааж төлөх хугацаа", [PASSED, DEMANDED, FRESH, NOT_YET], {
      stop: [{ is: NOT_YET, message: "Тохирсон өдрөөс өмнө зээлээ буцааж төлөхийг шаардах эрхгүй. Тэр өдөр өнгөрсний дараа энэ бичгийг хийгээрэй." }],
    }),
    askDate("lentDue", "Аль өдөр төлөх ёстой байсан бэ?", "Төлөх ёстой байсан өдөр", { showIf: [when("lentTerm", PASSED)] }),
    askDate("lentAsked", "Буцааж төлөхийг хэзээ шаардсан бэ?", "Шаардсан өдөр", { showIf: [when("lentTerm", DEMANDED)] }),
    askYesNo("lentPaper", "Хоёулаа гарын үсэг зурсан зээлийн гэрээ бий юү?", "Гарын үсэгтэй гэрээ", { help: SIGNED_HELP }),
    askMany("lentExtra", "Тэр гэрээнд хүү, алданги бичсэн үү?", "Хүү, алданги", [INTEREST, FINE], { showIf: [when("lentPaper", YES)], help: "Гэрээнд бичээгүй хүү, алдангийг шаардах эрхгүй." }),
    askMoney("lentInterest", "Хүүнээс хэдэн төгрөг төлөөгүй байна вэ?", "Төлөөгүй хүү", { example: "300 000", showIf: [when("lentExtra", INTEREST)] }),
    askMoney("lentFine", "Алданги хэдэн төгрөг болсон бэ?", "Алданги", { example: "250 000", showIf: [when("lentExtra", FINE)], help: "Хоногт 0,5 хувиас, нийтдээ төлөөгүй зээлийн тал хувиас ихгүй. Алдангийг хүүнээс тооцохгүй." }),
  ],
  sample: { lentOn: "2026-03-01", lent: "5000000", lentDue: "2026-09-01", lentAsked: "2026-10-01", lentInterest: "300000", lentFine: "250000" },
  early: { lentTerm: { is: FRESH, message: "Буцааж төлөх өдөр тохироогүй зээлийг шаардсанаас хойш нэг сарын дотор төлдөг. Эхлээд «Шаардах бичиг» өгөөд, нэг сарын дараа нэхэмжлэлээ гаргаарай." } },
  later: { lentTerm: { from: FRESH, to: DEMANDED, date: "lentAsked" } },
  check: (a) =>
    a.lentTerm === FRESH && picked(a.lentExtra).includes(FINE)
      ? { id: "lentExtra", message: "Төлөх хугацаа нь өнгөрөөгүй тул алданги бодогдоогүй байна. Алдангийг сонголтоос хасаарай." }
      : tooMuch(a.lentFine, a.lent)
        ? { id: "lentFine", message: PENALTY_CAP }
        : null,
  asks: (c) => [
    { key: "lent", what: "төлөөгүй зээл", sum: c.num("lent") },
    ...(c.has("lentExtra", INTEREST) ? [{ key: "lentInterest", what: "зээлийн хүү", sum: c.num("lentInterest") }] : []),
    ...(c.has("lentExtra", FINE) ? [{ key: "lentFine", what: "алданги", sum: c.num("lentFine") }] : []),
  ],
  facts: (c, { me, you, both }) => [
    { key: "lent", text: `${me.N} ${dayMn(c.get("lentOn"))} ${you.d} мөнгө зээлдүүлсэн. Үүнээс ${mntWords(c.num("lent"))} одоог хүртэл төлөгдөөгүй байна.` },
    c.is("lentTerm", PASSED)
      ? { key: "term", text: `${both} зээлийг ${byDayMn(c.get("lentDue"))} буцааж төлөхөөр тохиролцсон.` }
      : { key: "term", text: `${both} зээлийг буцааж төлөх өдрийг тохироогүй.${c.is("lentTerm", DEMANDED) ? ` ${me.N} зээлээ буцааж төлөхийг ${you.abl} ${dayMn(c.get("lentAsked"))} шаардсан.` : ""}` },
    ...(c.yes("lentPaper") ? [{ key: "paper", text: `${both} зээлийн гэрээг бичгээр байгуулж, гарын үсэг зурсан.${c.has("lentExtra", INTEREST) && c.has("lentExtra", FINE) ? " Гэрээнд хүү, алданги төлөхөөр заасан." : c.has("lentExtra", INTEREST) ? " Гэрээнд хүү төлөхөөр заасан." : c.has("lentExtra", FINE) ? " Гэрээнд алданги төлөхөөр заасан." : ""}` }] : []),
  ],
  grounds: (c, { me, you, both }): Ground[] => [
    { key: "loan", text: c.is("lentTerm", FRESH) ? `${you.N} зээлсэн мөнгөө буцааж өгөх ийм үүрэгтэй.` : `${you.N} зээлсэн мөнгөө буцааж өгөх энэ үүргээ гүйцэтгээгүй байна.`, law: ["281.1"] },
    c.is("lentTerm", PASSED)
      ? { key: "due", text: "Зээлийг буцааж төлөх тохирсон хугацаа өнгөрсөн.", law: ["208.1"] }
      : c.is("lentTerm", DEMANDED)
        ? { key: "due", text: `${me.N} зээлээ шаардсанаас хойш нэг сар өнгөрсөн боловч ${you.n} төлөөгүй.`, law: ["283.1"] }
        : { key: "due", text: `Иймд ${you.n} энэ бичгийг хүлээн авснаас хойш нэг сарын дотор зээлээ буцааж төлөх үүрэгтэй.`, law: ["283.1"] },
    ...(c.has("lentExtra", INTEREST) ? [{ key: "interest", text: `${both} хүүг бичгээр тохиролцсон.`, law: ["282.1", "282.3"] }] : []),
    ...(c.has("lentExtra", FINE) ? [{ key: "fine", text: `${both} алдангийг бичгээр тохиролцсон.`, law: ["232.3", "232.6"] }] : []),
  ],
  docs: [
    { option: "Зээлийн гэрээ", text: "Зээлийн гэрээний хуулбар" },
    { option: "Мөнгө шилжүүлсэн баримт, дансны хуулга", text: "Мөнгө шилжүүлсэн баримт, дансны хуулга" },
    { option: "Мөнгө авснаа бичсэн гар бичмэл", text: "Мөнгө авснаа бичсэн гар бичмэлийн хуулбар" },
    { option: "Зурвас, чат", text: "Зурвас, чатын хэвлэмэл хуулбар" },
    { option: "Шаардаж өгсөн бичиг", text: "Төлөхийг шаардсан бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: () => "defendant",
  quick: () => true,
  explain: (t) => [
    ...(t.yes("lentPaper") ? [] : ["Гарын үсэгтэй гэрээ байхгүй ч зээлсэн мөнгөө шаардаж болно. Шилжүүлгийн баримт, зурвас зэргээр зээлдүүлснээ нотолно."]),
    ...(t.has("lentExtra", FINE) ? ["Алданги хэт их байвал шүүх багасгаж болно."] : []),
  ],
  warn: (t) => [
    contractLimit(),
    ...(t.yes("lentPaper") ? [] : [{ text: "Хүүг зөвхөн бичгээр тохирсон бол шаардах эрхтэй. Амаар тохирсон хүүг энэ бичигт оруулаагүй.", law: "282.3" }]),
  ],
  relies: ["208.4", "232.4", "232.8", "222.6", "82.1"],
};

// ───────────────────────── Төлөөгүй төлбөр ─────────────────────────

const GOODS = "Зарсан бараа, эд зүйл";
const WORK = "Хийж өгсөн ажил";
const SERVICE = "Үзүүлсэн үйлчилгээ";
const HOME = "Байр, орон сууцны түрээс";
const HIRE = "Машин, тоног төхөөрөмжийн түрээс";
const SHOP = "Оффис, дэлгүүр, агуулахын түрээс";
const OWED: Record<string, { what: string; fact(me: string, you: { d: string; g: string }): string; law: string[] }> = {
  [GOODS]: { what: "барааны үнэ", fact: (me, y) => `${me} ${y.d} бараа, эд зүйл худалдаж, шилжүүлэн өгсөн.`, law: ["243.1"] },
  [WORK]: { what: "ажлын хөлс", fact: (me, y) => `${me} ${y.g} захиалсан ажлыг гүйцэтгэж, хүлээлгэн өгсөн.`, law: ["343.1", "351.1.1"] },
  [SERVICE]: { what: "үйлчилгээний хөлс", fact: (me, y) => `${me} ${y.d} тохиролцсон үйлчилгээг үзүүлсэн.`, law: ["359.1"] },
  [HOME]: { what: "орон сууцны хөлс", fact: (me, y) => `${me} ${y.d} орон сууц хөлслүүлсэн.`, law: ["302.1"] },
  [HIRE]: { what: "эд хөрөнгө ашигласны хөлс", fact: (me, y) => `${me} ${y.d} эд хөрөнгө хөлслүүлсэн.`, law: ["287.1"] },
  [SHOP]: { what: "түрээсийн төлбөр", fact: (me, y) => `${me} ${y.d} үйл ажиллагаа явуулах байр түрээслүүлсэн.`, law: ["318.1"] },
};
/** Бичгээр хийгээгүй, эсвэл бүртгүүлээгүй түрээс: гэрээ хүчингүй, ашигласны үнийг шаардана (318.3, 318.4, 56.5) */
const voidLease = (a: { get(id: string): string }) => a.get("owedFor") === SHOP && !(a.get("owedPaper") === YES && a.get("owedReg") === YES);

export const UNPAID: Kind = {
  key: "owed",
  option: "Бараа, ажил, түрээсийн мөнгөө өгөхгүй байна",
  group: "Мөнгө, өр, зээл",
  deal: true,
  hold: true,
  subject: (c) => (voidLease(c) ? "Байр ашигласны үнэ гаргуулах тухай" : "Төлбөр гаргуулах тухай"),
  questions: [
    askChoice("owedFor", "Юуны төлбөр вэ?", "Юуны төлбөр", [GOODS, WORK, SERVICE, HOME, HIRE, SHOP], { help: "Цалингаа аваагүй бол өмнөх асуултад «Ажил олгогчтойгоо маргаж байна» гэж сонгоорой." }),
    askMoney("owed", "Хэдэн төгрөг төлөөгүй байна вэ?", "Төлөөгүй мөнгө", { example: "3 000 000", help: "Алданги, торгуулийг энд оруулахгүй." }),
    askDate("owedDue", "Төлөх хугацаа нь хэзээ болсон бэ?", "Төлөх ёстой байсан өдөр", { help: "Хэд хэдэн сарын төлбөр бол хамгийн түрүүнийх нь өдөр." }),
    askYesNo("owedPaper", "Хоёулаа гарын үсэг зурсан гэрээ бий юү?", "Гарын үсэгтэй гэрээ", { help: SIGNED_HELP }),
    askYesNo("owedReg", "Түрээсийн гэрээг улсын бүртгэлд бүртгүүлсэн үү?", "Бүртгүүлсэн эсэх", { showIf: [when("owedFor", SHOP), when("owedPaper", YES)] }),
    askYesNo("owedFined", "Тэр гэрээнд алданги, торгууль бичсэн үү?", "Алданги, торгууль", { showIf: [when("owedPaper", YES)] }),
    askMoney("owedFine", "Алданги, торгууль нийт хэдэн төгрөг болсон бэ?", "Алданги, торгуулийн дүн", { example: "200 000", showIf: [when("owedFined", YES)], help: "Алданги хоногт 0,5 хувиас, алданги, торгууль нийлээд төлөөгүй мөнгөний 50 хувиас ихгүй байна." }),
  ],
  sample: { owed: "3000000", owedDue: "2026-08-15", owedFine: "200000" },
  check: (a) =>
    a.owedFor === SHOP && a.owedReg !== YES && isYes(a, "owedFined")
      ? { id: "owedFined", message: "Бүртгүүлээгүй түрээсийн гэрээ хүчин төгөлдөр бус тул түүнд бичсэн алданги, торгуулийг шаардах үндэслэлгүй. «Үгүй» гэж сонгоорой." }
      : tooMuch(a.owedFine, a.owed)
        ? { id: "owedFine", message: PENALTY_CAP }
        : null,
  asks: (c) => [
    { key: "owed", what: voidLease(c) ? "байр ашигласны үнэ" : OWED[c.get("owedFor")]!.what, sum: c.num("owed") },
    ...(c.yes("owedFined") ? [{ key: "owedFine", what: "алданги, торгууль", sum: c.num("owedFine") }] : []),
  ],
  facts: (c, { me, you, both }) => [
    { key: "given", text: OWED[c.get("owedFor")]!.fact(me.N, you) },
    ...(c.yes("owedPaper") ? [{ key: "paper", text: `${both} гэрээг бичгээр байгуулж, гарын үсэг зурсан.${c.yes("owedFined") ? " Гэрээнд төлбөрөө хугацаанд нь төлөөгүй тал анз (алданги, торгууль) төлөхөөр заасан." : ""}` }] : []),
    // Сар бүр төлдөг түрээс, хөлсөнд асуулт хамгийн түрүүний өдрийг асуудаг: бүх дүнгийн хугацаа тэр өдөр болсон мэт бичихгүй
    { key: "owed", text: c.is("owedFor", HOME, HIRE, SHOP) ? `${you.N} хамгийн эхний төлөөгүй төлбөрөө ${dayMn(c.get("owedDue"))} төлөх ёстой байсан бөгөөд одоог хүртэл нийт ${mntWords(c.num("owed"))} төлөөгүй байна.` : `Төлбөр төлөх хугацаа ${dayMn(c.get("owedDue"))} болсон боловч ${you.n} ${mntWords(c.num("owed"))} одоог хүртэл төлөөгүй байна.` },
  ],
  grounds: (c, { you, both }): Ground[] =>
    voidLease(c)
      ? [
          { key: "form", text: c.yes("owedPaper") ? "Энэ түрээсийн гэрээ улсын бүртгэлд бүртгэгдээгүй тул хүчин төгөлдөр бус." : "Энэ түрээсийн гэрээ бичгээр байгуулж, улсын бүртгэлд бүртгүүлэх шаардлагыг хангаагүй тул хүчин төгөлдөр бус.", law: ["318.3", "318.4"] },
          { key: "return", text: `${you.N} байрыг ашигласан. Ашигласныг эд зүйл шиг буцааж өгөх боломжгүй тул ${you.n} үнийг нь төлөх үүрэгтэй.`, law: ["56.5"] },
        ]
      : [
          { key: "duty", text: `${you.N} энэ үүргээ гүйцэтгээгүй байна.`, law: OWED[c.get("owedFor")]!.law },
          { key: "due", text: "Төлбөр төлөх хугацаа өнгөрсөн.", law: ["208.1"] },
          ...(c.yes("owedFined") ? [{ key: "fine", text: `${both} анзыг (алданги, торгуулийг) бичгээр тохиролцсон.`, law: ["232.1", "232.3"] }] : []),
        ],
  docs: [
    { option: "Гэрээ", text: "Гэрээний хуулбар" },
    { option: "Хүлээлгэн өгсөн акт, падаан", text: "Хүлээлгэн өгсөн акт, падаан" },
    { option: "Нэхэмжлэх", text: "Төлбөрийн нэхэмжлэх" },
    { option: "Шилжүүлгийн баримт, дансны хуулга", text: "Шилжүүлгийн баримт, дансны хуулга" },
    { option: "Зурвас, чат", text: "Зурвас, чатын хэвлэмэл хуулбар" },
    { option: "Шаардаж өгсөн бичиг", text: "Төлөхийг шаардсан бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: () => "defendant",
  quick: (c) => !voidLease(c),
  explain: (t) => (voidLease(t) ? ["Оффис, дэлгүүр, агуулахын түрээсийн гэрээг бичгээр хийж, улсын бүртгэлд бүртгүүлэх ёстой. Энэ шаардлагыг хангаагүй тул түрээсийн төлбөр биш, байр ашигласны үнийг шаардахаар бичлээ."] : []),
  warn: (t) => [
    t.is("owedFor", HOME, HIRE, SHOP) ? { text: `Сар бүр төлдөг түрээс, хөлсийг гурван жилийн дотор шаардах ёстой. ${LATE}`, law: "75.2.3" } : contractLimit(),
    ...(t.is("owedFor", HOME, SHOP) ? [{ text: "Үл хөдлөх хөрөнгөтэй холбоотой нэхэмжлэлийг тэр хөрөнгө байгаа газрын шүүхэд өгдөг. Нөгөө тал өөр дүүрэг, аймагт амьдардаг бол аль шүүхэд өгөхөө шүүхийн лавлахаас тодруулаарай.", law: "IHSH-16.1" }] : []),
    ...(t.is("owedFor", WORK) ? [{ text: "Нөгөө тал ажлыг хугацаанд нь хүлээж аваагүй бол хүлээж авсанд тооцдог. Ажлаа хүлээлгэн өгөхийг санал болгосон баримтаа хавсаргаарай.", law: "351.2" }] : []),
  ],
  relies: ["232.4", "232.6", "82.1"],
};

// ───────────────────────── Төлсөн мөнгөө буцааж авах ─────────────────────────

const THINGS = "Бараа, эд зүйл";
const JOB = "Ажил, засвар";
const SERVE = "Үйлчилгээ, сургалт, аялал";
const DEPOSIT = "Байр, машины барьцаа мөнгө";
const HANDED_BACK = "Тийм, буцааж өгсөн";
const STILL_USING = "Үгүй, гэрээ дуусаагүй";
const NOT_GIVEN = "Барааг өгөөгүй";
const BAD_THING = "Бараа гэмтэлтэй, тохирсноосоо өөр";
const NOT_DONE = "Хийгээгүй, дуусгаагүй";
const BAD_JOB = "Муу, алдаатай хийсэн";
const PROMISED = "Буцааж өгнө гэж тохирсон ч өгөөгүй";
const GAVE_TIME = "Тийм, хугацаа өгсөн ч үр дүн гараагүй";
const HOPELESS = "Үгүй, гүйцэтгэхгүй нь илт болсон";
const NOT_ASKED = "Үгүй, шаардаагүй";
const BACK = "Төлсөн мөнгөө буцааж авах";
const FREE_FIX = "Үнэгүй засуулах";
const REPAIR = "Өөрөө засуулсан зардлаа авах";
const CHEAPER = "Үнийг нь бууруулж, зөрүүг авах";
const SWAP = "Гэмтэлгүй бараагаар солиулах";
const IN_WARRANTY = "Баталгаат хугацаанд нь";
const IN_HALF_YEAR = "Баталгаагүй, авснаас хойш 6 сарын дотор";
const TOO_LATE = "Түүнээс хойш";

const TYPE: Record<string, ComplaintType> = { [THINGS]: "shop", [JOB]: "work", [SERVE]: "service", [DEPOSIT]: "rental" };
const PAID_WHAT: Record<string, string> = { [THINGS]: "барааны үнийг", [JOB]: "ажлын хөлсийг", [SERVE]: "үйлчилгээний хөлсийг" };
type G = { get(id: string): string };
const wrong = (c: G) => (c.get("refFor") === THINGS ? c.get("refThing") : c.get("refFor") === DEPOSIT ? DEPOSIT : c.get("refJob"));
const want = (c: G) => (wrong(c) === BAD_THING ? c.get("refWant") : wrong(c) === BAD_JOB ? c.get("refWantJob") : BACK);
/** Дахин шаардаж, нэмэлт хугацаа өгсөн эсэх (225.1, 226.1, 352.2.2) */
const asked = (c: G): string => (wrong(c) === NOT_GIVEN ? c.get("refAskedThing") : wrong(c) === NOT_DONE ? c.get("refAsked") : wrong(c) === BAD_JOB ? c.get("refFixAsked") : "");
/** Хараахан шаардаагүй: шаардах бичигт эхлээд үүргээ гүйцэтгэхийг шаардана, нэхэмжлэл гаргахад эрт */
const fresh = (c: G) => asked(c) === NOT_ASKED;

export const REFUND: Kind = {
  key: "ref",
  option: "Төлсөн мөнгөө буцааж авмаар байна",
  group: "Бараа, үйлчилгээ, засвар",
  type: (get) => TYPE[get("refFor")] ?? "other",
  deal: true,
  hold: true,
  subject: (c) => (want(c) === SWAP ? "Доголдолтой барааг солиулах тухай" : want(c) === FREE_FIX ? "Барааны доголдлыг арилгуулах тухай" : want(c) === REPAIR ? "Доголдол арилгасан зардал гаргуулах тухай" : want(c) === CHEAPER ? "Үнийн зөрүү гаргуулах тухай" : wrong(c) === DEPOSIT ? "Барьцаа мөнгийг буцаан гаргуулах тухай" : "Төлсөн мөнгийг буцаан гаргуулах тухай"),
  questions: [
    askChoice("refFor", "Юуны төлөө мөнгө төлсөн бэ?", "Юуны төлөө төлсөн", [THINGS, JOB, SERVE, DEPOSIT]),
    askChoice("refBack", "Гэрээ дуусаж, байр, машинаа буцааж өгсөн үү?", "Буцааж өгсөн эсэх", [HANDED_BACK, STILL_USING], {
      showIf: [when("refFor", DEPOSIT)],
      stop: { is: STILL_USING, message: "Барьцаа мөнгийг гэрээ дуусаж, байр, машинаа буцааж өгсний дараа буцааж авдаг. Гэрээгээ эрт дуусгах бол эхлээд гэрээ цуцлах тухайгаа нөгөө талдаа мэдэгдээрэй." },
    }),
    askChoice("refThing", "Юу болсон бэ?", "Барааны асуудал", [NOT_GIVEN, BAD_THING, PROMISED], { showIf: [when("refFor", THINGS)] }),
    askChoice("refJob", "Юу болсон бэ?", "Ажил, үйлчилгээний асуудал", [NOT_DONE, BAD_JOB, PROMISED], { showIf: [when("refFor", JOB, SERVE)] }),
    askDate("refOn", "Мөнгөө хэзээ төлсөн бэ?", "Төлсөн өдөр"),
    askYesNo("refShop", "Дэлгүүр, компаниас, өөрийн хэрэгцээнд авсан уу?", "Хувийн хэрэгцээнд авсан эсэх", {
      showIf: [when("refFor", THINGS, JOB, SERVE)],
      ask: (get) =>
        get("refFor") === THINGS
          ? { label: "Дэлгүүр, компаниас, өөрийн хэрэгцээнд авсан уу?", help: "Тийм бол хэрэглэгчийн эрхийг хамгаалах байгууллагад өгөх гомдол хамт гарна. Хувь хүнээс авсан, эсвэл бизнестээ хэрэглэх гэж авсан бол «Үгүй»." }
          : { label: "Компани, бизнес эрхэлдэг хүнд, өөрийн хэрэгцээнд захиалсан уу?", help: "Тийм бол хэрэглэгчийн эрхийг хамгаалах байгууллагад өгөх гомдол хамт гарна. Бизнестээ хэрэгтэй ажил, үйлчилгээ байсан бол «Үгүй»." },
    }),
    askChoice("refAskedThing", "Барааг өгөхийг нь дахин шаардаж, нэмэлт хугацаа өгсөн үү?", "Нэмэлт хугацаа", [GAVE_TIME, HOPELESS, NOT_ASKED], { showIf: [when("refThing", NOT_GIVEN)] }),
    askChoice("refAsked", "Гүйцэтгэхийг нь дахин шаардаж, нэмэлт хугацаа өгсөн үү?", "Нэмэлт хугацаа", [GAVE_TIME, HOPELESS, NOT_ASKED], { showIf: [when("refJob", NOT_DONE)] }),
    askChoice("refFound", "Гэмтлийг нь хэзээ мэдсэн бэ?", "Гэмтэл илэрсэн үе", [IN_WARRANTY, IN_HALF_YEAR, TOO_LATE], {
      showIf: [when("refThing", BAD_THING)],
      stop: { is: TOO_LATE, message: "Барааны гэмтлийг баталгаат хугацаанд нь, баталгаат хугацаагүй бол авснаас хойш 6 сарын дотор илрүүлсэн бол шаардлага гаргадаг. Худалдагч гэмтлийг мэдсээр байж нуусан бол «Гэрээг хүчингүйд тооцуулмаар байна» гэж сонгоорой." },
    }),
    askChoice("refWant", "Худалдагчаас юу шаардах вэ?", "Шаардлага", [BACK, FREE_FIX, SWAP, CHEAPER, REPAIR], { showIf: [when("refThing", BAD_THING)] }),
    askChoice("refFixAsked", "Алдааг нь засахыг шаардаж, хугацаа өгсөн үү?", "Засах хугацаа", [GAVE_TIME, HOPELESS, NOT_ASKED], { showIf: [when("refJob", BAD_JOB)] }),
    askChoice("refWantJob", "Гүйцэтгэгчээс юу шаардах вэ?", "Шаардлага", [REPAIR, CHEAPER, BACK], { showIf: [when("refJob", BAD_JOB)] }),
    askMoney("refSum", "Хэдэн төгрөг буцааж авах вэ?", "Буцааж авах мөнгө", {
      example: "1 200 000",
      skip: (get) => want({ get }) === FREE_FIX,
      ask: (get) => {
        const w = want({ get });
        return w === REPAIR ? { label: "Засварт хэдэн төгрөг зарцуулсан бэ?" } : w === CHEAPER ? { label: "Хэдэн төгрөгийн зөрүү авах вэ?", help: "Гэмтлийг засахад хэрэгтэй мөнгө, эсвэл гэмтэлгүй байх үнээс буурсан зөрүү." } : w === SWAP ? { label: "Барааны үнэ хэдэн төгрөг вэ?" } : { label: "Хэдэн төгрөг буцааж авах вэ?" };
      },
    }),
  ],
  sample: { refOn: "2026-09-10", refSum: "1200000" },
  early: {
    refAskedThing: { is: NOT_ASKED, message: "Мөнгөө буцааж авахын өмнө барааг өгөх нэмэлт хугацаа өгч шаардах ёстой. Эхлээд «Шаардах бичиг» өгөөд, хугацаа нь өнгөрсний дараа нэхэмжлэлээ гаргаарай." },
    refAsked: { is: NOT_ASKED, message: "Мөнгөө буцааж авахын өмнө ажлаа гүйцэтгэх нэмэлт хугацаа өгч шаардах ёстой. Эхлээд «Шаардах бичиг» өгөөд, хугацаа нь өнгөрсний дараа нэхэмжлэлээ гаргаарай." },
    refFixAsked: { is: NOT_ASKED, message: "Эхлээд алдааг нь засах хугацаа өгч шаардах ёстой. «Шаардах бичиг» өгөөд, хугацаа нь өнгөрсний дараа нэхэмжлэлээ гаргаарай." },
  },
  later: Object.fromEntries(["refAskedThing", "refAsked", "refFixAsked"].map((id) => [id, { from: NOT_ASKED, to: GAVE_TIME }])),
  asks: (c, { me, you }): Ask[] =>
    fresh(c)
      ? [later(wrong(c) === NOT_GIVEN ? "Төлбөрийг нь төлсөн барааг өгөх." : wrong(c) === NOT_DONE ? "Тохирсон ажил, үйлчилгээгээ бүрэн гүйцэтгэх." : "Доголдлыг өөрийн зардлаар арилгах.")]
      : want(c) === SWAP
      ? [{ key: "swap", claim: `Доголдолтой барааг доголдолгүй ижил бараагаар солихыг ${you.d} даалгах.`, letter: "Доголдолтой барааг доголдолгүй ижил бараагаар солих.", worth: c.num("refSum") }]
      : want(c) === FREE_FIX
      ? [{ key: "freeFix", claim: `Барааны доголдлыг өөрийн зардлаар арилгахыг ${you.d} даалгах.`, letter: "Барааны доголдлыг өөрийн зардлаар арилгах.", worth: "later" }]
      : [{ key: "refund", what: want(c) === REPAIR ? "доголдлыг арилгахад гарсан зардал" : want(c) === CHEAPER ? "үнийн зөрүү" : wrong(c) === DEPOSIT ? "барьцаа мөнгө (дэнчин)" : `${me.g} төлсөн мөнгө`, sum: c.num("refSum") }],
  closing: (c, { me }) => (fresh(c) ? `Энэ хугацаанд үүргээ гүйцэтгэхгүй бол ${me.n} гэрээнээс татгалзаж, төлсөн ${mntWords(c.num("refSum"))}өө буцааж авна.` : ""),
  facts: (c, { me, you, both }) => [
    { key: "paid", text: `${me.N} ${dayMn(c.get("refOn"))} ${you.d} ${wrong(c) === DEPOSIT ? "барьцаа мөнгө (дэнчин) өгсөн" : `${PAID_WHAT[c.get("refFor")]} төлсөн`}.` },
    { key: "wrong", text: wrong(c) === DEPOSIT ? `Гэрээ дуусгавар болж, ${me.n} хөлсөлж авсан эд хөрөнгөө буцааж хүлээлгэн өгсөн боловч ${you.n} барьцаа мөнгийг буцааж өгөөгүй байна.` : wrong(c) === NOT_GIVEN ? `${you.N} барааг одоог хүртэл өгөөгүй.` : wrong(c) === NOT_DONE ? `${you.N} тохирсон ${c.is("refFor", JOB) ? "ажлыг" : "үйлчилгээг"} гүйцэтгээгүй.` : wrong(c) === BAD_THING ? `Бараа доголдолтой байсан. ${me.N} үүнийг ${c.is("refFound", IN_WARRANTY) ? "баталгаат хугацаанд нь" : "барааг авснаас хойш зургаан сарын дотор"} мэдсэн.` : wrong(c) === BAD_JOB ? `${you.N} ${c.is("refFor", JOB) ? "ажлыг" : "үйлчилгээг"} доголдолтой гүйцэтгэсэн.` : `${both} гэрээгээ цуцалж, ${you.n} авсан мөнгөө буцааж өгөхөөр тохиролцсон боловч өгөөгүй байна.` },
    ...(asked(c) === GAVE_TIME ? [{ key: "asked", text: `${me.N} үүргээ зохих ёсоор гүйцэтгэхийг ${you.abl} шаардаж, нэмэлт хугацаа өгсөн боловч үр дүн гараагүй.` }] : asked(c) === HOPELESS ? [{ key: "asked", text: `${you.N} үүргээ гүйцэтгэхгүй нь илт болсон тул нэмэлт хугацаа өгөх нь үр дүнгүй байсан.` }] : []),
    ...(want(c) === REPAIR && !fresh(c) ? [{ key: "repaired", text: `${me.N} доголдлыг арилгуулахад ${mntWords(c.num("refSum"))} зарцуулсан.` }] : []),
    ...(want(c) === BACK && wrong(c) === BAD_THING ? [{ key: "ready", text: `${me.N} барааг ${you.d} буцааж өгөхөд бэлэн байна.` }] : []),
  ],
  grounds: (c, { me, you, letter }): Ground[] => {
    const shop = c.yes("refShop");
    if (wrong(c) === DEPOSIT) return [{ key: "deposit", text: `${you.N} барьцаа мөнгийг буцааж өгөх энэ үүргээ гүйцэтгээгүй байна.`, law: ["233.2"] }];
    if (wrong(c) === PROMISED) return [{ key: "return", text: `${you.N} авсан мөнгөө буцааж өгөх үүргээ гүйцэтгээгүй байна.`, law: ["205.1", "206.1"] }];
    if (wrong(c) === BAD_THING) {
      const text = want(c) === BACK ? `Иймд ${me.n} гэрээг цуцалж, төлсөн мөнгөө буцааж авахыг шаардаж байна.` : want(c) === REPAIR ? `Иймд ${me.n} доголдлыг арилгахад гаргасан зардлаа шаардаж байна.` : want(c) === SWAP ? `Иймд ${me.n} барааг доголдолгүй бараагаар солихыг шаардаж байна.` : want(c) === FREE_FIX ? `Иймд ${me.n} доголдлыг арилгуулахыг шаардаж байна.` : `Иймд ${me.n} үнийг доголдлын хэмжээгээр бууруулахыг шаардаж байна.`;
      const consumer = [want(c) === REPAIR || want(c) === FREE_FIX ? "HEHT-6.3.1" : want(c) === CHEAPER ? "HEHT-6.3.2" : "HEHT-6.3.4", ...(c.is("refFound", IN_WARRANTY) && (want(c) === FREE_FIX || want(c) === SWAP) ? ["HEHT-6.3.7"] : [])];
      return [
        { key: "defect", text, law: want(c) === CHEAPER ? ["254.2"] : ["254.1"] },
        { key: "time", text: "Доголдлыг энэ хугацаанд илрүүлсэн.", law: ["254.6"] },
        ...(shop ? [{ key: "consumer", text: `${me.N} барааг өөрийн хэрэгцээнд авсан хэрэглэгч тул энэ шаардлагыг гаргах эрхтэй.`, law: consumer }] : []),
      ];
    }
    const job = c.is("refFor", JOB);
    if (fresh(c))
      return [
        ...(job && wrong(c) === BAD_JOB ? [{ key: "fix", text: `Иймд ${me.n} доголдлыг арилгахыг шаардаж байна.`, law: ["352.2.1"] }] : []),
        { key: "quit", text: `Иймд ${letter ? "энэ бичигт заасан" : "нэмэлт"} хугацаанд үр дүн гарахгүй бол ${me.n} гэрээнээс татгалзах эрхтэй болно.`, law: ["225.1"] },
        { key: "return", text: `Энэ тохиолдолд ${you.n} авсан мөнгөө буцааж өгөх үүрэгтэй.`, law: ["205.1"] },
      ];
    if (want(c) === BACK)
      return [
        asked(c) === HOPELESS
          ? { key: "quit", text: `${you.N} үүргээ гүйцэтгэхгүй нь илт болсон тул ${me.n} гэрээнээс татгалзаж байна.`, law: ["225.1", "226.1.1"] }
          : { key: "quit", text: `Нэмэлт хугацаанд үр дүн гараагүй тул ${me.n} гэрээнээс татгалзаж байна.`, law: ["225.1"] },
        { key: "return", text: `Иймд ${you.n} авсан мөнгөө буцааж өгөх үүрэгтэй.`, law: ["205.1"] },
      ];
    return want(c) === REPAIR
      ? [{ key: "repair", text: `Иймд ${me.n} доголдлыг арилгахад гаргасан зардлаа шаардаж байна.`, law: asked(c) === HOPELESS ? ["219.1", "219.3"] : [job ? "352.2.2" : "227.5"] }]
      : [
          { key: "cheaper", text: job ? `Иймд ${me.n} хөлсийг доголдлын хэмжээгээр бууруулж, илүү төлсөн мөнгөө шаардаж байна.` : `Иймд ${me.n} доголдолтой үйлчилгээнээс учирсан хохирлоо шаардаж байна.`, law: [job ? "352.2.3" : "219.1"] },
          ...(shop ? [{ key: "consumer", text: `${me.N} өөрийн хэрэгцээнд захиалсан хэрэглэгч тул энэ шаардлагыг гаргах эрхтэй.`, law: ["HEHT-6.4.1"] }] : []),
        ];
  },
  docs: [
    { option: "Төлбөрийн баримт, дансны хуулга", text: "Төлбөрийн баримт, дансны хуулга" },
    { option: "Гэрээ, захиалгын хуудас", text: "Гэрээ, захиалгын хуудасны хуулбар" },
    { option: "Баталгааны хуудас", text: "Баталгааны хуудасны хуулбар" },
    { option: "Гэмтэл, алдааг харуулсан зураг, бичлэг", text: "Гэмтэл, алдааг харуулсан зураг, бичлэг" },
    { option: "Мэргэжлийн дүгнэлт, үнэлгээ", text: "Мэргэжлийн дүгнэлт, үнэлгээ" },
    { option: "Зурвас, чат", text: "Зурвас, чатын хэвлэмэл хуулбар" },
    { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: () => "defendant",
  quick: (c) => want(c) !== SWAP && want(c) !== FREE_FIX,
  office: (c) => (c.yes("refShop") ? consumerOffice() : null),
  explain: (t) => (t.yes("refShop") && [FREE_FIX, SWAP].includes(want(t)) ? ["Доголдлыг арилгах хугацаа хүндэтгэх шалтгаангүй хэтэрвэл хэрэглэгч хоног тутам барааны үнийн 0,1 хувийн алданги шаардаж болно."] : []),
  warn: (t) => [
    contractLimit(),
    ...(wrong(t) === BAD_THING ? [{ text: "Барааг буруу тээвэрлэсэн, хадгалсан, ашигласнаас болж гэмтсэн, эсвэл авахдаа гэмтлийг нь мэдэж байсан бол шаардах эрхээ алддаг.", law: "255.1" }] : []),
    ...(wrong(t) === BAD_JOB && t.is("refFor", JOB) ? [{ text: "Ажлыг хүлээж авахдаа алдааг нь мэдсэн атлаа гомдол гаргаагүй бол шаардах эрхээ алддаг.", law: "352.4" }] : []),
    ...(wrong(t) === DEPOSIT ? [{ text: "Төлөөгүй хөлс, таны эвдсэн зүйлийн засвар байвал нөгөө тал түүнийг барьцаа мөнгөнөөс хасаж тооцох эрхтэй.", law: "233.3" }] : []),
    ...(asked(t) && want(t) === BACK ? [{ text: "Ялимгүй зөрчлийн төлөө гэрээнээс татгалзаж болохгүй. Зөрчил нь хэр ноцтойг баримтаар харуулаарай.", law: "225.4.1" }] : []),
  ],
  relies: ["225.2", "204.1", "205.7", "59.2", "82.1", "HEHT-15.2", ...CONSUMER_LAW],
};
// ───────────────────────── Андуурч шилжүүлсэн мөнгө ─────────────────────────

export const MISTAKE: Kind = {
  key: "sent",
  option: "Андуурч шилжүүлсэн мөнгөө авмаар байна",
  group: "Мөнгө, өр, зээл",
  hold: true,
  subject: () => "Андуурч шилжүүлсэн мөнгийг буцаан гаргуулах тухай",
  questions: [
    askDate("sentOn", "Хэзээ шилжүүлсэн бэ?", "Шилжүүлсэн өдөр"),
    askMoney("sent", "Хэдэн төгрөг буцааж авах вэ?", "Буцааж авах мөнгө", { example: "450 000" }),
    askYesNo("sentAsked", "Буцааж өгөхийг нь шаардсан уу?", "Шаардсан эсэх", { help: "Утсаар, зурвасаар, банкаар дамжуулан хэлсэн бол «Тийм»." }),
  ],
  sample: { sentOn: "2026-11-20", sent: "450000" },
  later: { sentAsked: { from: "Үгүй", to: "Тийм" } },
  asks: (c) => [{ key: "sent", what: "андуурч шилжүүлсэн мөнгө", sum: c.num("sent") }],
  facts: (c, { me, you, both }) => [
    { key: "sent", text: `${me.N} ${dayMn(c.get("sentOn"))} ${you.g} дансанд ${mntWords(c.num("sent"))} андуурч шилжүүлсэн.` },
    { key: "none", text: `${both} ийм төлбөр төлөхөөр тохироогүй, ${me.n} ${you.d} өргүй.` },
    ...(c.yes("sentAsked") ? [{ key: "asked", text: `${me.N} шилжүүлсэн мөнгийг буцааж өгөхийг ${you.abl} шаардсан боловч ${you.n} өгөөгүй.` }] : []),
  ],
  grounds: (c, { me, you }): Ground[] => [{ key: "unjust", text: `${me.N} ${you.d} мөнгө төлөх үүрэггүй байсан тул шилжүүлсэн мөнгөө буцааж авах эрхтэй.`, law: ["492.1.1"] }],
  docs: [
    { option: "Дансны хуулга, шилжүүлгийн баримт", text: "Дансны хуулга, шилжүүлгийн баримт" },
    { option: "Банкинд гаргасан хүсэлт, банкны хариу", text: "Банкинд гаргасан хүсэлт, банкны хариу" },
    { option: "Зурвас, чат", text: "Зурвас, чатын хэвлэмэл хуулбар" },
    { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: () => "defendant",
  explain: () => ["Нэхэмжлэл гаргахаасаа өмнө банкиндаа хандаж, мөнгө авсан хүнтэй холбогдож өгөхийг хүсээрэй."],
  warn: () => [{ text: "Мөнгө авсан хүний нэр, хаягийг мэдэхгүй бол нэхэмжлэлийг хүлээж авахгүй. Банк танд хэлэхгүй бол хаягийг нь тогтоолгох, баримтыг банкнаас гаргуулах хүсэлтээ нэхэмжлэлдээ оруулаарай.", law: "IHSH-14.4" }],
  relies: ["IHSH-38.6", "IHSH-65.1.9"],
};
