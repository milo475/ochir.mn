import { PAPERS } from "@/lib/geree/check/topics/general";
import type { CheckCtx, Facts, Rule, Topic } from "@/lib/geree/check/types";

/**
 * Хөдөлмөрийн гэрээнд дагалдах гэрээнүүдийн нийтлэг сэдвүүд. Ерөнхий сэдвүүд Иргэний хуулиар ярьдаг тул хөдөлмөрийн харилцаанд
 * таарахгүй: маргааныг комисс, гурван талт хороо шийднэ (HT-154), барьцаа авахыг хориглоно (HT-10.1), ажилтны эрхийг
 * дордуулсан нөхцөл хүчин төгөлдөр бус (HT-12.3).
 */

/** Энэ гэрээ хөдөлмөрийн харилцаа мөн үү: yes — уншсанаар мөн, no — биш, maybe — гэрээнээс нь мэдэгдэхгүй */
export interface Scope {
  of(c: CheckCtx): "yes" | "maybe" | "no";
  /** maybe үед тайлбарын төгсгөлд нэмэх нөхцөл */
  maybe: string;
  law: readonly string[];
}

type Say = string | ((f: Facts, c: CheckCtx) => string);
const say = (s: Say, f: Facts, c: CheckCtx) => (typeof s === "string" ? s : s(f, c));

/**
 * Хуулийн хэмжээ зөвхөн хөдөлмөрийн харилцаанд үйлчилнэ. Гэрээ тийм эсэх нь мэдэгдэхгүй бол «limit» гэж хэлэхгүй: ижил дүрмийг
 * нөхцөлийг нь дурдсан «care» болгож, тусдаа дугаартай (`…Maybe`) гаргана.
 */
export const strict = (s: Scope, r: Rule): Rule[] => [
  { ...r, when: (f, c) => s.of(c) === "yes" && r.when(f, c) },
  {
    ...r,
    id: `${r.id}Maybe`,
    level: "care",
    when: (f, c) => s.of(c) === "maybe" && r.when(f, c),
    explain: (f, c) => `${say(r.explain, f, c)} ${s.maybe}`,
    law: [...new Set([...(r.law ?? []), ...s.law])],
  },
];

const DISPUTE_TEXT =
  "Хөдөлмөрийн маргааныг талууд эхлээд харилцан тохиролцож шийдвэрлэнэ. Тохиролцож чадахгүй бол Хөдөлмөрийн тухай хуульд заасан журмаар хөдөлмөрийн эрхийн маргаан таслах комисс, сум, дүүргийн гурван талт хороо, шүүхээр шийдвэрлүүлнэ.";

export const labourDispute = (s: Scope): Topic => ({
  id: "dispute",
  label: "Маргаан шийдэх",
  find: "How disputes about the contract are settled: a labour dispute commission (маргаан таслах комисс), the tripartite committee (гурван талт хороо), a court, arbitration or talks, or a clause that takes away the right to complain. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэн шийдэх",
      ask: "who decides in the end",
      options: [
        { id: "court", label: "Комисс, хороо, шүүх", ask: "a labour dispute commission, the tripartite committee, a court, or simply as the law says (хуулийн дагуу)" },
        { id: "arbitration", label: "Арбитр", ask: "arbitration (арбитр)" },
        { id: "final", label: "Ажил олгогчийн шийдвэр эцсийнх", ask: "the employer's own decision is final, or the worker gives up the right to complain or to go to court" },
        { id: "talk", label: "Зөвхөн ярилцана", ask: "only talks between the parties are named" },
      ],
    },
  ],
  note: "Хөдөлмөрийн маргаанд эхлээд байгууллагын маргаан таслах комисс, комиссгүй бол сум, дүүргийн гурван талт хороонд ханддаг. Ажлаас гаргасан шийдвэрт гомдлоо түүнийг авснаас хойш 30 хоногийн, бусад асуудалд эрхээ зөрчигдсөнийг мэдсэнээс хойш 90 хоногийн дотор гаргана. Хорооны шийдвэрийг зөвшөөрөхгүй бол ажлын 10 өдрийн дотор шүүхэд хандана. Харин гэрээний нөхцөл нь хөдөлмөрийн хууль зөрчсөн гэсэн гомдлоо ажилтан шүүхэд шууд гаргаж болно.",
  law: ["HT-154.2", "HT-154.2.1", "HT-154.2.2", "HT-154.8", "HT-158.1.3"],
  also: "маргаан шүүх гомдол",
  rules: [
    ...strict(s, {
      id: "final",
      level: "limit",
      when: (f) => f.is("how", "final"),
      title: "Гомдол гаргах эрхийг хаажээ",
      explain: (_, c) =>
        `Ажилтан эрхээ зөрчигдсөн гэж үзвэл гомдол гаргаж, маргаанаа комисс, гурван талт хороо, дараа нь шүүхээр шийдүүлэх эрхтэй. Ажилтны хуулиар олгосон эрхийг дордуулсан нөхцөл хүчин төгөлдөр бус гэж хуульд заасан. ${
          c.me === "a" ? "Ийм заалттай гэрээнд гарын үсэг зурсан ч гомдол гаргах эрх тань хэвээр." : "Тиймээс маргаан гарахад энэ заалт танд хамгаалалт болохгүй."
        }`,
      advice: "Маргааныг хуульд заасан журмаар шийднэ гэж солиулаарай.",
      text: DISPUTE_TEXT,
      law: ["HT-42.1.5", "HT-154.2", "HT-154.8", "HT-12.3"],
    }),
    ...strict(s, {
      id: "arbitration",
      level: "care",
      when: (f) => f.is("how", "arbitration"),
      title: "Хөдөлмөрийн маргааныг арбитр шийдэхээр бичжээ",
      explain: "Хуулиар ажилтан, ажил олгогч хоёрын маргааныг эхлээд маргаан таслах комисс, гурван талт хороо, дараа нь шүүх шийддэг. Арбитраар шийдүүлэх заалт аль замаар явах вэ гэдэг нэмэлт маргаан дагуулж болзошгүй.",
      advice: "Маргааныг хуульд заасан журмаар шийднэ гэж солиулаарай.",
      text: DISPUTE_TEXT,
      law: ["HT-154.2", "HT-154.8"],
    }),
  ],
});

/** `extra` — энэ гэрээнд хамаатай нэмэлт: хууль өөрөө зөвшөөрсөн тохиолдол гэх мэт */
export const labourChange = (s: Scope, extra?: { explain: string; law: readonly string[] }): Topic => ({
  id: "change",
  label: "Нөхцөлийг өөрчлөх",
  find: "A clause that lets a party change the pay, the work, the place or another term after signing, or says how the contract may be changed. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж өөрчлөх",
      ask: "how the change is made",
      options: [
        { id: "alone", label: "Нэг тал дангаараа", ask: "one party decides alone; telling the other party is not consent" },
        { id: "agree", label: "Хоёр тал тохиролцоно", ask: "only by agreement of both parties" },
      ],
    },
    { id: "who", kind: "who", label: "Хэн өөрчлөх", ask: "the party that may change it alone; both if agreement of both is needed" },
  ],
  note: "Хөдөлмөрийн гэрээнд өөрчлөлтийг талууд харилцан тохиролцож оруулна гэж хуульд заасан.",
  law: ["HT-52.1"],
  also: "өөрчлөх дангаараа нэмэх хасах",
  rules: strict(s, {
    id: "alone",
    level: "care",
    when: (f) => f.is("how", "alone") && f.is("who", "b"),
    title: (_, c) => (c.me === "a" ? "Ажил олгогч нөхцөлийг дангаараа өөрчилж болохоор байна" : "Нөхцөлийг дангаараа өөрчлөх заалт маргаан дагуулна"),
    explain: (_, c) =>
      c.me === "a"
        ? `Таны зөвшөөрөлгүйгээр гэрээний нөхцөл өөрчлөгдөж болохоор бичигджээ. Хуулиар хөдөлмөрийн гэрээнд өөрчлөлтийг талууд харилцан тохиролцож оруулна.${extra ? ` ${extra.explain}` : ""}`
        : `Хуулиар хөдөлмөрийн гэрээнд өөрчлөлтийг талууд харилцан тохиролцож оруулна. Ажилтны эрхийг хуульд зааснаас дордуулсан нөхцөл хүчин төгөлдөр бус тул дангаараа хийсэн өөрчлөлт маргаанд хүчингүй болж болзошгүй.${extra ? ` ${extra.explain}` : ""}`,
    advice: "Өөрчлөлт бүрийг хоёр тал бичгээр тохиролцохоор солиулаарай.",
    text: "Энэ гэрээнд нэмэлт, өөрчлөлтийг зөвхөн талууд харилцан тохиролцож, бичгээр оруулна.",
    law: ["HT-52.1", "HT-12.3", ...(extra?.law ?? [])],
  }),
});

const COPY = "Эхийг нь өгч, авч болохгүй. Шаардлагатай бол хуулбарыг нь хавсаргана.";
export const labourPapers = (s: Scope): Topic => ({
  ...PAPERS,
  label: "Бичиг баримт, мөнгө барьцаалах",
  find: "The employer keeps the originals of the worker's documents (иргэний үнэмлэх, паспорт, диплом, мэргэжлийн үнэмлэх, машин, байрны гэрчилгээ) or takes money or things from the worker as security (барьцаа, дэнчин). Handing over a copy (хуулбар), showing a document, or a promise not to take anything does not belong here. One entry per kind of document.",
  fields: [
    { id: "who", kind: "who", label: "Хэний бичиг баримт, мөнгө", ask: "the party whose documents or money are kept" },
    {
      id: "what",
      kind: "choice",
      label: "Юуг авч үлдэх",
      ask: "what is kept",
      options: [
        { id: "id", label: "Иргэний үнэмлэх", ask: "the identity card (иргэний үнэмлэх)" },
        { id: "pass", label: "Гадаад паспорт, төрсний, гэрлэлтийн гэрчилгээ", ask: "a passport, or a birth or marriage certificate" },
        { id: "doc", label: "Диплом, мэргэжлийн үнэмлэх, машин, байрны гэрчилгээ", ask: "a diploma, a professional or driving licence, a vehicle or property certificate, or another personal document" },
        { id: "money", label: "Мөнгө, эд зүйл", ask: "money or a thing taken as security" },
      ],
    },
  ],
  note: "Ажил олгогч ажилд орох хүн, ажилтнаас мөнгө, эд зүйл, хувийн бичиг баримтын эх хувийг шаардан авч барьцаалахыг хориглоно гэж хуульд заасан.",
  law: ["HT-10.1"],
  rules: [
    ...PAPERS.rules!.filter((r) => r.id !== "other"),
    ...strict(s, {
      id: "doc",
      level: "limit",
      when: (f) => f.is("who", "a", "both") && f.is("what", "doc"),
      title: "Хувийн бичиг баримтын эхийг барьцаалахыг хуулиар хориглосон",
      explain: "Ажил олгогч ажилд орох хүн, ажилтнаас диплом, мэргэжлийн үнэмлэх, эд хөрөнгийн гэрчилгээ зэрэг бичиг баримтын эх хувийг шаардан авч барьцаалахыг хориглоно. Зөрчсөн ажил олгогчийг торгохоор хуульд заасан.",
      advice: COPY,
      law: ["HT-10.1", "HT-10.2", "L12695-10.16#14"],
    }),
    ...strict(s, {
      id: "money",
      level: "limit",
      when: (f) => f.is("who", "a", "both") && f.is("what", "money"),
      title: "Ажилтнаас барьцаа мөнгө, эд зүйл авахыг хуулиар хориглосон",
      explain: "Ажил олгогч ажилд орох хүн, ажилтнаас мөнгө, эд зүйл шаардан авч барьцаалахыг хориглоно. Зөрчсөн ажил олгогчийг торгохоор хуульд заасан.",
      advice: (_, c) => (c.me === "a" ? "Барьцаа өгөхгүй гэдгээ хэлж, энэ заалтыг хасуулаарай. Хохирол гарвал хуульд заасан журмаар тооцдог." : "Энэ заалтыг хасаарай. Хохирол гарвал хуульд заасан журмаар нэхдэг."),
      law: ["HT-10.1", "HT-10.2", "L12695-10.16#14", "HT-129.2"],
    }),
  ],
});

export const labourAnnex = (s: Scope): Topic => ({
  id: "annex",
  label: "Дотоод журам, дагалдах бичиг",
  find: "Other papers that are made part of the contract or that the worker must follow: internal rules (дотоод журам), a job description, a list of prices or fines, a training plan, other annexes. One entry per kind.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар бичиг",
      ask: "what kind of paper it is",
      options: [
        { id: "rules", label: "Дотоод журам, ажлын байрны тодорхойлолт, торгуулийн жагсаалт", ask: "rules that the worker must follow: internal rules, a job description, a list of fines, a secrecy rule" },
        { id: "other", label: "Хавсралт, хөтөлбөр, бусад", ask: "another annex: a training programme, a list of things, a form, another contract" },
      ],
    },
  ],
  note: "Ажил олгогч хөдөлмөрийн дотоод журмаа нийт ажилтанд танилцуулж, харагдахуйц газар байршуулна.",
  law: ["HT-122.2"],
  also: "журам дүрэм хавсралт",
  rules: [
    ...strict(s, {
      id: "read",
      level: "care",
      when: (f) => !f.is("what", "other"),
      title: "Гэрээнд дотоод журам, өөр бичиг дагалдана",
      explain: (_, c) =>
        c.me === "a"
          ? "Цаг, сахилга, хариуцлагын дүрэм ихэвчлэн тэр бичигт байдаг, танд мөн үйлчилнэ. Ажил олгогч дотоод журмаа ажилтнуудад танилцуулж, харагдахуйц газар байршуулах үүрэгтэй. Журмын нөхцөл таны эрхийг хуульд зааснаас дордуулсан бол хүчин төгөлдөр бус."
          : "Дотоод журмаа ажилтнуудад танилцуулж, харагдахуйц газар байршуулах үүрэгтэй. Танилцуулсныг нотлох бичиг байхгүй бол журмаа зөрчсөн гэж хариуцлага тооцоход маргаан гардаг.",
      advice: (_, c) => (c.me === "a" ? "Гарын үсэг зурахаасаа өмнө тэр бичгийг авч уншаарай." : "Танилцуулж, гарын үсэг авсан хувиа хадгалаарай."),
      law: ["HT-122.2", "HT-12.3"],
    }),
    {
      id: "other",
      level: "care",
      when: (f) => f.is("what", "other"),
      title: "Гэрээнд хавсралт дагалдана",
      explain: (_, c) => (c.me === "a" ? "Хавсралтад бичсэн зүйл гэрээтэй адил үйлчилж болно. Уншаагүй байж гарын үсэг зурвал юу зөвшөөрснөө мэдэхгүй үлдэнэ." : "Хавсралтыг өгсөн нь тодорхойгүй бол юуг тохирсон дээр маргаан гардаг."),
      advice: (_, c) => (c.me === "a" ? "Гарын үсэг зурахаасаа өмнө хавсралтыг авч уншаад, нэг хувийг өөртөө үлдээгээрэй." : "Хавсралтыг гэрээний хамт өгч, хоёр тал гарын үсэг зураарай."),
    },
  ],
});

export const labourCurrency = (s: Scope): Topic => ({
  id: "currency",
  label: "Гадаад валют",
  find: "Pay or compensation to the worker that is set or paid in a foreign currency, or in төгрөг by the exchange rate of a foreign currency. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж олгох",
      ask: "how it is paid",
      options: [
        { id: "paid", label: "Валютаар олгоно", ask: "paid in the foreign currency itself" },
        { id: "rate", label: "Ханшаар бодож төгрөгөөр", ask: "counted by the exchange rate and paid in төгрөг" },
      ],
    },
  ],
  note: "Цалин, олговрыг мөнгөөр, төгрөгөөр олгоно гэж хуульд заасан.",
  law: ["HT-105.1"],
  also: "доллар юань вон ханш валют",
  rules: [
    ...strict(s, {
      id: "paid",
      level: "limit",
      when: (f) => f.is("how", "paid"),
      title: "Цалин, олговрыг гадаад валютаар олгохоор бичжээ",
      explain: "Ажилтны цалин, нэмэгдэл, олговрыг үндэсний мөнгөн тэмдэгтээр, өөрөөр хэлбэл төгрөгөөр олгоно гэж хуульд заасан.",
      advice: "Дүнг төгрөгөөр бичүүлээрэй.",
      text: (_, c) => `${c.B.N} ${c.A.d} олгох цалин, олговрыг төгрөгөөр тогтоож, төгрөгөөр олгоно.`,
      law: ["HT-105.1"],
    }),
    {
      id: "rate",
      level: "care",
      when: (f) => f.is("how", "rate"),
      title: "Авах мөнгө валютын ханшаас хамаарахаар байна",
      explain: (_, c) => (c.me === "a" ? "Ханш буурвал таны авах мөнгө багасна. Аль банкны, хэдний өдрийн ханшаар бодох нь тодорхойгүй бол маргаан гардаг." : "Ханш өсвөл таны төлөх мөнгө нэмэгдэнэ. Аль банкны, хэдний өдрийн ханшаар бодох нь тодорхойгүй бол маргаан гардаг."),
      advice: "Дүнг төгрөгөөр тогтоох, эсвэл ханшийг хаанаас, хэзээ авахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} ${c.A.d} олгох цалин, олговрыг төгрөгөөр тогтоож, төгрөгөөр олгоно.`,
    },
  ],
});
