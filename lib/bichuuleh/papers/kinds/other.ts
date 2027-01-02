import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askMoney, askYesNo, when } from "@/lib/bichuuleh/kit/assemble";
import { contractLimit, type Ask, type Ground, type Kind } from "@/lib/bichuuleh/papers/kinds/kind";
import { rows } from "@/lib/bichuuleh/contracts/common";
import { LINE, mntWords } from "@/lib/bichuuleh/text";

/** Жагсаалтад байхгүй маргаан: шаардлагаа хүн өөрөө бичнэ, хуулийн үндэслэлийг бид таамаглахгүй */
const PEOPLE = "Хүн, компанитай маргаж байна";
const KIN = "Гэр бүл, хүүхдийн асуудал";
const STATE = "Төрийн байгууллагын шийдвэр";
const CRIME = "Гэмт хэрэг, зөрчил";

const sentence = (s: string) => (/[.!?…»)]$/u.test(s) ? s : `${s}.`);

export const OTHER: Kind = {
  key: "else",
  option: "Өөр асуудал",
  group: "Бусад",
  others: true,
  subject: (c) => c.field("elseTopic"),
  questions: [
    askChoice("elseArea", "Маргаан хэнтэй, юуны тухай вэ?", "Маргааны төрөл", [PEOPLE, KIN, STATE, CRIME], {
      stop: [
        { is: STATE, message: "Төрийн байгууллагын шийдвэрт тусдаа журамтай. Өмнөх асуултад «Төрийн байгууллагын шийдвэрийг эсэргүүцэж байна» гэж сонгоорой." },
        { is: CRIME, message: "Гэмт хэрэг, зөрчлийг шүүхэд биш, цагдаагийн байгууллагад мэдэгддэг. «Гомдол» гэсэн бичгийг сонгоорой. Шүүх шийдсэний дараа хохирлоо энд шаардаж болно." },
      ],
    }),
    askYesNo("elsePriced", "Мөнгө, эсвэл мөнгөөр үнэлэх зүйл шаардаж байна уу?", "Мөнгөн шаардлага"),
    askMoney("elseSum", "Шаардаж байгаа зүйлийн нийт үнэ хэдэн төгрөг вэ?", "Нийт үнэ", { example: "4 000 000", showIf: [when("elsePriced", YES)] }),
    askYesNo("elseLand", "Байр, газартай холбоотой юу?", "Үл хөдлөх хөрөнгө", { showIf: [when("elseArea", PEOPLE)] }),
  ],
  sample: { elseSum: "4000000" },
  fields: () => [
    { key: "elseTopic", label: "Юуны тухай вэ? Нэг мөрөөр", placeholder: "Гэрээний үүргээ биелүүлэхийг шаардах тухай" },
    { key: "elseAsk", label: "Яг юу шаардаж байна вэ? Мөр бүрд нэг шаардлага", placeholder: "2026-05-01-ний өдрийн гэрээний 3.2-т заасан тоног төхөөрөмжийг хүлээлгэн өгүүлэх", multiline: true },
    { key: "elseLaw", label: "Тулгуурлах хууль, заалт. Мэдэхгүй бол хоосон үлдээнэ", placeholder: "Иргэний хуулийн 208.1", multiline: true },
  ],
  asks: (c): Ask[] => rows(c, "elseAsk", [LINE]).map((t, i) => ({ key: `ownAsk${i + 1}`, claim: sentence(t), letter: sentence(t), ...(c.yes("elsePriced") ? { worth: i ? 0 : c.num("elseSum") } : {}) })),
  facts: (c) => (c.yes("elsePriced") ? [{ key: "sum", text: `Шаардаж байгаа зүйлийн нийт үнэ ${mntWords(c.num("elseSum"))} болно.` }] : []),
  grounds: (c): Ground[] => ((c.details.extra.elseLaw ?? "").trim() ? rows(c, "elseLaw", []).map((t, i) => ({ key: `ownLaw${i + 1}`, text: sentence(t), law: [] })) : []),
  docs: [
    { option: "Гэрээ, тохиролцоо", text: "Гэрээ, тохиролцооны хуулбар" },
    { option: "Төлбөрийн баримт, дансны хуулга", text: "Төлбөрийн баримт, дансны хуулга" },
    { option: "Гэрчилгээ, лавлагаа", text: "Гэрчилгээ, лавлагааны хуулбар" },
    { option: "Зураг, бичлэг", text: "Зураг, бичлэг" },
    { option: "Зурвас, чат", text: "Зурвас, чатын хэвлэмэл хуулбар" },
    { option: "Мэргэжлийн дүгнэлт", text: "Мэргэжлийн дүгнэлт" },
    { option: "Гэрчийн нэр, утас", text: "Гэрчүүдийн жагсаалт" },
    { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: (get) => (get("elseLand") === YES ? "estate" : "defendant"),
  court: (get) => (get("elseArea") === KIN ? "family" : "civil"),
  explain: () => ["Энэ төрлийн маргааны хуулийн үндэслэлийг бид урьдчилан бэлдээгүй. Шаардлага, хуулийн үндэслэлээ өөрөө бичнэ. Тохирох заалтыг «Хууль» хуудаснаас хайж болно."],
  warn: () => [contractLimit()],
};
