import type { ComplaintType, Door } from "@/lib/gomdol/types";

/**
 * Гомдол v2 — алхам алхмаар асуух асуултууд (өгөгдөл). Асуулт бүр тайлан, шаардлага, нэхэмжлэлд хэрэгтэй үйл
 * баримтыг цуглуулна: хэзээ, юу, хэдэн төгрөг, юу болсон, хандсан эсэх. Хүний хувийн мэдээллийг (нэр, регистр,
 * хаяг, утас) энд асуухгүй — тэдгээр нь зөвхөн хөтөчид (components/gomdol/v2).
 * Загвар: docs/superpowers/specs/2026-12-16-huvi-hund-3-haalga-design.md
 */

export type QuestionKind = "text" | "long" | "date" | "money" | "choice" | "yesno";

export interface Question {
  id: string;
  label: string;
  help?: string;
  example?: string;
  kind: QuestionKind;
  options?: readonly string[];
  required: boolean;
  /** «Мэдэхгүй» гэж хариулж болох эсэх */
  unknownAllowed: boolean;
  /** Өөр асуултын хариу эдгээрийн нэг байвал л асууна */
  showIf?: { id: string; is: readonly string[] };
  /** Энэ хаалганд асуухгүй (жишээ нь гэрээгээ оруулсан бол «бичгээр гэрээ байгуулсан уу») */
  hideIn?: Door;
}

export const UNKNOWN = "Мэдэхгүй";
export const YES = "Тийм";
export const NO = "Үгүй";
export const YES_NO = [YES, NO] as const;

export const LIMITS_V2 = { text: 300, long: 1500 } as const;

const q = (id: string, label: string, kind: QuestionKind, o: Partial<Omit<Question, "id" | "label" | "kind">> = {}): Question => ({
  id,
  label,
  kind,
  required: false,
  unknownAllowed: kind === "date" || kind === "money",
  ...o,
});

/** Бүх төрлийн төгсгөл — эсрэг талд хандсан эсэх (шаардлага, тайланд) */
const CONTACTED: Question[] = [
  q("contacted", "Энэ асуудлаар тэдэнд хандсан уу?", "yesno", { required: true, unknownAllowed: false, options: YES_NO, help: "Биечлэн, утсаар, чатаар эсвэл бичгээр" }),
  q("contactedHow", "Яаж хандсан бэ?", "choice", {
    options: ["Биечлэн", "Утсаар", "Чат, мессежээр", "Бичгээр (албан бичиг, и-мэйл)"],
    showIf: { id: "contacted", is: [YES] },
  }),
  q("contactedDate", "Хэзээ хандсан бэ?", "date", { showIf: { id: "contacted", is: [YES] } }),
  q("contactedAnswer", "Тэд юу гэж хариулсан бэ?", "long", {
    showIf: { id: "contacted", is: [YES] },
    example: "Засварт өгөөрэй, мөнгө буцаахгүй гэсэн",
  }),
];

const PROBLEM = (example: string, label = "Юу болсон бэ?") =>
  q("problem", label, "long", { required: true, unknownAllowed: false, example, help: "Болсон явдлаа дарааллаар нь, энгийн үгээр бичнэ үү" });

export const QUESTIONS: Record<ComplaintType, Question[]> = {
  shop: [
    q("item", "Юу худалдаж авсан бэ?", "text", { required: true, unknownAllowed: false, example: "Угаалгын машин, 7 кг" }),
    q("branch", "Аль дэлгүүр, салбараас авсан бэ?", "text", { example: "Төв салбар, 2 давхар" }),
    q("purchaseDate", "Хэзээ худалдаж авсан бэ?", "date", { required: true }),
    q("price", "Хэдэн төгрөг төлсөн бэ?", "money", { required: true }),
    q("payment", "Яаж төлсөн бэ?", "choice", { options: ["Бэлнээр", "Картаар", "Дансаар, апп-аар", "Зээлээр, хуваан төлөлтөөр", "Бусад"] }),
    PROBLEM("Хоёр долоо хоногийн дараа ус гоожиж эхэлсэн", "Ямар доголдол, асуудал гарсан бэ?"),
    q("noticedDate", "Доголдлыг хэзээ анзаарсан бэ?", "date"),
    q("warranty", "Баталгаат хугацаатай юу?", "choice", { options: ["Баталгаат хугацаатай", "Баталгаагүй", UNKNOWN] }),
    q("warrantyUntil", "Баталгаат хугацаа хэзээ дуусах вэ?", "date", { showIf: { id: "warranty", is: ["Баталгаат хугацаатай"] } }),
    ...CONTACTED,
  ],
  service: [
    q("service", "Ямар үйлчилгээ авсан бэ?", "text", { required: true, unknownAllowed: false, example: "Англи хэлний 3 сарын сургалт" }),
    q("promised", "Юу хийж өгөхөөр тохирсон, амласан бэ?", "long", {
      required: true,
      unknownAllowed: false,
      help: "Зар, танилцуулга, яриагаар юу амласан",
      example: "Долоо хоногт 3 удаа, багштай хичээллэнэ",
    }),
    q("startDate", "Хэзээ эхэлсэн бэ?", "date"),
    q("price", "Нийт үнэ хэд байсан бэ?", "money", { required: true }),
    q("paid", "Та хэдийг төлсөн бэ?", "money", { required: true }),
    PROBLEM("Сүүлийн сард ердөө 2 удаа хичээл орсон", "Юу нь тохирсноор болоогүй вэ?"),
    ...CONTACTED,
  ],
  work: [
    q("work", "Ямар ажил хийлгэсэн бэ?", "text", { required: true, unknownAllowed: false, example: "Гал тогооны тавилга хийлгэсэн" }),
    q("agreedDate", "Хэзээ тохирсон бэ?", "date"),
    q("deadline", "Хэзээ дуусгахаар тохирсон бэ?", "date"),
    q("price", "Нийт үнэ хэд байсан бэ?", "money", { required: true }),
    q("paid", "Та хэдийг төлсөн бэ?", "money", { required: true }),
    PROBLEM("Хугацаандаа дуусаагүй, хаалганууд хаагддаггүй", "Юу нь буруу болсон бэ?"),
    ...CONTACTED,
  ],
  employment: [
    q("position", "Ямар албан тушаалтай ажилласан бэ?", "text", { required: true, unknownAllowed: false, example: "Нягтлан бодогч" }),
    q("startDate", "Хэзээнээс ажилласан бэ?", "date", { required: true }),
    q("salary", "Сарын цалин хэд байсан бэ?", "money", { required: true, help: "Гэрээнд заасан, суутгалаас өмнөх дүн" }),
    q("contract", "Хөдөлмөрийн гэрээ бичгээр байгуулсан уу?", "choice", {
      required: true,
      unknownAllowed: false,
      hideIn: "signed",
      options: ["Бичгээр байгуулсан", "Бичгээр байгуулаагүй", UNKNOWN],
    }),
    q("status", "Одоо ажиллаж байгаа юу?", "choice", {
      required: true,
      unknownAllowed: false,
      options: ["Ажиллаж байгаа", "Халагдсан", "Өөрөө гарсан", "Гэрээ дууссан"],
    }),
    q("endDate", "Хэзээ ажлаас гарсан бэ?", "date", { showIf: { id: "status", is: ["Халагдсан", "Өөрөө гарсан", "Гэрээ дууссан"] } }),
    q("decisionDate", "Халах шийдвэрийг хэзээ хүлээж авсан бэ?", "date", {
      required: true,
      showIf: { id: "status", is: ["Халагдсан"] },
      help: "Маргаанд хандах 30 хоногийн хугацаа энэ өдрөөс тоологдоно",
    }),
    PROBLEM("3 сарын цалин олгоогүй, ярихаар дараа өгнө гэдэг"),
    q("unpaid", "Нийт хэдэн төгрөг авах ёстой вэ?", "money", { help: "Олгоогүй цалин, тэтгэмж зэрэг" }),
    q("commission", "Ажлын байранд хөдөлмөрийн эрхийн маргаан таслах комисс байдаг уу?", "choice", {
      required: true,
      unknownAllowed: false,
      options: ["Байгаа", "Байхгүй", UNKNOWN],
      help: "Байхгүй бол дүүргийн гурван талт хороонд хандана",
    }),
    ...CONTACTED,
  ],
  rental: [
    q("what", "Юу түрээсэлсэн бэ?", "text", { required: true, unknownAllowed: false, example: "2 өрөө байр" }),
    q("rent", "Сарын түрээс хэд байсан бэ?", "money", { required: true }),
    q("deposit", "Барьцаа хэд өгсөн бэ?", "money"),
    q("moveIn", "Хэзээ орсон бэ?", "date"),
    q("moveOut", "Хэзээ гарсан (гарах) вэ?", "date"),
    PROBLEM("Гарахад барьцааг буцааж өгөхгүй байна"),
    ...CONTACTED,
  ],
  loan: [
    q("loanDate", "Зээлийг хэзээ авсан бэ?", "date", { required: true }),
    q("amount", "Хэдэн төгрөгийн зээл авсан бэ?", "money", { required: true }),
    q("paidSoFar", "Одоогоор хэдийг төлсөн бэ?", "money"),
    q("contractNo", "Зээлийн гэрээний дугаар", "text", { example: "Гэрээн дээрх дугаар" }),
    PROBLEM("Гэрээнд байхгүй шимтгэл суутгасан"),
    ...CONTACTED,
  ],
  insurance: [
    q("kind", "Ямар даатгал вэ?", "text", { required: true, unknownAllowed: false, example: "Автомашины даатгал" }),
    q("policyNo", "Даатгалын гэрээ, полисийн дугаар", "text"),
    q("eventDate", "Даатгалын тохиолдол хэзээ болсон бэ?", "date", { required: true }),
    q("eventWhat", "Юу болсон бэ?", "long", { required: true, unknownAllowed: false, example: "Машин зогсоол дээр мөргүүлсэн" }),
    q("claimDate", "Нөхөн төлбөрийг хэзээ хүссэн бэ?", "date"),
    q("claimed", "Хэдэн төгрөгийн нөхөн төлбөр хүссэн бэ?", "money"),
    PROBLEM("Нөхөн төлбөр олгохоос татгалзсан", "Даатгагч юу гэж хариулсан, юу нь буруу вэ?"),
    ...CONTACTED,
  ],
  telecom: [
    q("service", "Ямар үйлчилгээ вэ?", "text", { required: true, unknownAllowed: false, example: "Гэрийн интернэт" }),
    q("account", "Хэрэглэгчийн эсвэл гэрээний дугаар", "text"),
    q("since", "Асуудал хэзээнээс эхэлсэн бэ?", "date"),
    PROBLEM("2 долоо хоног интернэт тасарсаар байгаа ч сарын төлбөрийг бүтнээр нь авсан"),
    q("charged", "Хэдэн төгрөг илүү, буруу төлүүлсэн бэ?", "money"),
    ...CONTACTED,
  ],
  other: [
    PROBLEM("Хэн, хэзээ, юу хийсэн эсвэл хийгээгүй"),
    q("date", "Хэзээ болсон бэ?", "date", { required: true }),
    q("amount", "Холбогдох мөнгөн дүн", "money"),
    ...CONTACTED,
  ],
  purchase: [
    q("object", "Юу худалдан авсан бэ?", "choice", {
      required: true,
      unknownAllowed: false,
      options: ["Захиалгат орон сууц", "Бэлэн орон сууц, байшин", "Газар", "Машин", "Бусад"],
    }),
    q("price", "Гэрээний нийт үнэ хэд вэ?", "money", { required: true }),
    q("paid", "Одоогоор хэдэн төгрөг төлсөн бэ?", "money", { required: true }),
    q("dueDate", "Гэрээгээр хэзээ хүлээлгэж өгөх ёстой байсан бэ?", "date", { help: "Гэрээнд заасан огноо" }),
    q("handed", "Хүлээж авсан уу?", "choice", { required: true, unknownAllowed: false, options: ["Хүлээж аваагүй", "Хүлээж авсан", "Хэсэгчлэн"] }),
    PROBLEM("Гэрээнд 2026 оны 6 дугаар сард хүлээлгэж өгнө гэсэн ч одоог хүртэл өгөөгүй, мөнгөө буцааж өгөхгүй байна"),
    ...CONTACTED,
  ],
};

/**
 * Гэрээ хийсэн хаалгад (signed) төрлийн асуултын өмнө. Заалтын дугаарыг мэдэхгүй бол хоосон — AI гэрээнээс өөрөө
 * хайна (ишлэл бүр гэрээний тексттэй тулгагдана).
 */
export const CONTRACT_QUESTIONS: Question[] = [
  q("contractDate", "Гэрээг хэзээ байгуулсан бэ?", "date", { required: true, help: "Гэрээн дээрх огноо" }),
  q("contractClause", "Асуудал гэрээний аль заалттай холбоотой вэ?", "text", {
    example: "4.2, 7.1 эсвэл «хүлээлгэж өгөх хугацаа»",
    help: "Мэдэхгүй бол хоосон орхиорой — AI гэрээнээс өөрөө хайна",
  }),
];

/** Төрөл бүрийн нотлох баримтын жагсаалт (сонгоход нэхэмжлэлийн хавсралт болно) */
export const EVIDENCE: Record<ComplaintType, string[]> = {
  shop: ["Төлбөрийн баримт (е-баримт)", "Баталгаат хуудас", "Дансны хуулга, гүйлгээний баримт", "Барааны зураг, видео", "Худалдагчтай бичсэн чат, мессеж", "Гэрч"],
  service: ["Төлбөрийн баримт", "Дансны хуулга, гүйлгээний баримт", "Зар, танилцуулга, амласан зүйлийн зураг", "Чат, мессеж", "Гэрч"],
  work: ["Төлбөрийн баримт", "Дансны хуулга, гүйлгээний баримт", "Хийсэн ажлын зураг, видео", "Тохирсон зүйлийн чат, мессеж", "Гэрч"],
  employment: ["Хөдөлмөрийн гэрээ", "Цалингийн хуудас, дансны хуулга", "Халах тушаал, шийдвэр", "Нийгмийн даатгалын лавлагаа", "Чат, и-мэйл", "Гэрч"],
  rental: ["Түрээс, барьцаа төлсөн баримт", "Дансны хуулга, гүйлгээний баримт", "Орох, гарах үеийн зураг, видео", "Чат, мессеж", "Гэрч"],
  loan: ["Зээлийн гэрээ", "Төлбөрийн хуваарь", "Дансны хуулга", "Чат, мессеж, дуудлагын бичлэг"],
  insurance: ["Даатгалын гэрээ, полис", "Нөхөн төлбөрийн хүсэлт", "Даатгагчийн хариу", "Хохирлын зураг, акт", "Хохирлын үнэлгээ"],
  telecom: ["Төлбөрийн баримт, нэхэмжлэх", "Үйлчилгээний гэрээ", "Тасалдлын дэлгэцийн зураг", "Чат, дуудлагын бүртгэл"],
  other: ["Төлбөрийн баримт", "Дансны хуулга, гүйлгээний баримт", "Зураг, видео", "Чат, мессеж", "Гэрч"],
  purchase: ["Төлбөрийн баримт, дансны хуулга", "Хүлээлгэн өгөх акт", "Зураг, видео", "Чат, захидал, и-мэйл", "Гэрч"],
};

/** Гэрээтэй хаалгад гэрээ өөрөө хавсралт болно — жагсаалтаас «… гэрээ» мөрүүдийг хасна */
export function evidenceFor(type: ComplaintType, door: Door = "none"): string[] {
  return door === "signed" ? EVIDENCE[type].filter((e) => !/гэрээ/iu.test(e)) : EVIDENCE[type];
}

/** Хаалганд хамаарах бүх асуулт — нөхцөлтийг (showIf) оруулаад */
export function allQuestions(type: ComplaintType, door: Door = "none"): Question[] {
  const all = door === "signed" ? [...CONTRACT_QUESTIONS, ...QUESTIONS[type]] : QUESTIONS[type];
  return all.filter((x) => x.hideIn !== door);
}

export function visibleQuestions(type: ComplaintType, answers: Record<string, string>, door: Door = "none"): Question[] {
  return allQuestions(type, door).filter((x) => !x.showIf || x.showIf.is.includes(answers[x.showIf.id] ?? ""));
}
