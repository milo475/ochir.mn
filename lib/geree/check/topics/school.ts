import { CHANGE, END, LIABILITY, PRICE, STANDARD } from "@/lib/geree/check/topics/general";
import { HELD, image, reader } from "@/lib/geree/check/topics/shared-c-learn";
import type { CheckCtx, CheckDef, Rule, Topic } from "@/lib/geree/check/types";
import { mnt, percent } from "@/lib/bichuuleh/text";

/**
 * Цэцэрлэг, сургууль, коллеж, их дээд сургууль, курсийн гэрээ. `a` — суралцагч, эсвэл эцэг эх, `b` — сургалтын байгууллага.
 * Иргэний хуульд хөлсөөр ажиллах гэрээ (359–367). Албан боловсролын хуулиуд зөвхөн цэцэрлэг, сургууль, коллеж, их дээд сургуульд
 * хамаарах тул тэдгээрийг `kind`-аар ялгаж, эсвэл өгүүлбэрт нэрлэж хэлнэ: курс, дамжаанд тэр хууль үйлчлэхгүй.
 * Хууль чимээгүй зүйл: тасалсан өдрийн төлбөр, өрөөс болж баримт бичиг барих, хөнгөлөлтийг буцаан нэхэх. Тэнд «care».
 */
const kind = (c: CheckCtx, ...kinds: string[]) => c.found("program").some((f) => f.is("kind", ...kinds));
const formal = (c: CheckCtx) => kind(c, "kinder", "school", "higher");
const PERMITS = ["L16530780109311-8.1#7.2", "L16530780109311-8.1#7.4", "L16530780109311-8.1#7.6", "L16530780109311-8.1#7.7", "L16759958962301-19.2"];
/** 221.1, 221.2, 367.1, 367.3 */
const REASON = "Хуулиар урт хугацаатай гэрээг үргэлжлүүлэх боломжгүй болсон хүндэтгэх шалтгаанаар хугацаанаас нь өмнө цуцалж болно. Тэгвэл сургалтын байгууллага зөвхөн тэр хүртэл үзүүлсэн үйлчилгээнийхээ хөлсийг авч, урьдчилж авсан бусад хөлсийг буцаана. Хүнд өвдсөн, өөр газар нүүсэн зэрэг нь ийм шалтгаанд тооцогдож болно.";
const leaves = (c: CheckCtx) => `${c.A.N} сургалтаас хугацаанаас нь өмнө гарах бол ____ хоногийн өмнө бичгээр мэдэгдэнэ. ${c.B.N} үлдсэн хугацаанд ногдох, урьдчилж төлсөн төлбөрийг 10 хоногийн дотор буцаан төлнө.`;

const PROGRAM: Topic = {
  id: "program",
  label: "Юуг, яаж заах",
  find: "What is taught and how: the class, course, programme or major, hours per week, timetable, teacher, size of the group, place, classroom or online. One entry for the whole description. The dates of the contract belong to term.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Ямар сургалт",
      ask: "what kind of teaching it is",
      options: [
        { id: "kinder", label: "Цэцэрлэг", ask: "a kindergarten (цэцэрлэг)" },
        { id: "school", label: "Ерөнхий боловсролын сургууль", ask: "a general school, grades 1 to 12 (ерөнхий боловсролын сургууль, анги)" },
        { id: "higher", label: "Мэргэжлийн сургууль, коллеж, их дээд сургууль", ask: "a vocational school, college, institute or university" },
        { id: "course", label: "Курс, дамжаа, давтлага, дугуйлан", ask: "a course, training centre, private lessons, club or driving lessons" },
      ],
    },
    {
      id: "detail",
      kind: "choice",
      label: "Хэр тодорхой",
      ask: "how the teaching is described",
      options: [
        { id: "named", label: "Цаг, хөтөлбөр нь бичигдсэн, эсвэл хавсралттай", ask: "the number of hours or lessons, a timetable or a programme is given in the clause or in an annex" },
        { id: "loose", label: "Зөвхөн ерөнхий үгээр", ask: "only the name of the class, course or school, with no hours, timetable or programme" },
      ],
    },
  ],
  note: "Сургууль, цэцэрлэгт хүүхдээ өгсөн эцэг, эх, асран хамгаалагч зөвшөөрөл, сургалтын хөтөлбөрийн хэрэгжилт, орчинтой нь танилцах эрхтэй гэж хуульд заасан.",
  law: ["L16759958962301-40.1.5"],
  also: "хичээл хөтөлбөр хуваарь цаг багш анги бүлэг",
  rules: [
    {
      id: "loose",
      level: "care",
      when: (f, c) => reader(c) && f.is("detail", "loose"),
      title: "Хэдэн цаг, юу заах нь тодорхой бичигдээгүй",
      explain: "Хичээл цөөн орсон, амласан агуулгаа заагаагүй гэж гомдоллоход гэрээнд баримтлах зүйл байхгүй болно.",
      advice: "Долоо хоногт орох цаг, нийт хичээлийн тоо, хөтөлбөр, хуваарийг гэрээндээ бичүүлэх, эсвэл хавсаргуулаарай. Багш, бүлгийн хүний тоо чухал бол тэрийг ч бичүүлээрэй.",
      text: "Сургалтын хөтөлбөр, долоо хоногт орох цаг, нийт хичээлийн тоо, хуваарь, нэг бүлэгт суралцах хүний тооны дээд хэмжээг хавсралтад заасан бөгөөд хавсралт нь энэ гэрээний салшгүй хэсэг болно.",
    },
  ],
  missing: {
    title: "Юуг, хэдэн цагаар заах нь бичигдээгүй",
    why: "Ямар хөтөлбөрөөр, хэдэн цаг, хэдэн хүнтэй бүлэгт заахыг бичээгүй бол сургалт амласнаас дутуу болсныг нотлох хэцүү.",
    text: (c) => `${c.B.N} дараах сургалтыг явуулна: ____________________. Нийт ____ цаг, долоо хоногт ____ цаг. Хичээл орох газар: ____________________. Хөтөлбөр, хуваарийг хавсралтад заасан бөгөөд хавсралт нь энэ гэрээний салшгүй хэсэг болно.`,
    words: ["хөтөлбөр", "хуваарь", "хичээл", "сургалт"],
  },
};

const LICENCE: Topic = {
  id: "licence",
  label: "Сургалтын зөвшөөрөл",
  find: "The permit to teach (зөвшөөрөл, лиценз) or the accreditation (магадлан итгэмжлэл) of the school or the programme: its number or date, or a statement that it is missing, expired or applied for. The company name and its state registration number belong to parties. One entry.",
  fields: [
    {
      id: "state",
      kind: "choice",
      label: "Байдал",
      ask: "what the clause says about the permit",
      options: [
        { id: "has", label: "Зөвшөөрөлтэй", ask: "the school has a permit, with or without a number" },
        { id: "none", label: "Байхгүй, хүлээгдэж байгаа", ask: "there is no permit, it has expired, or it has only been applied for" },
      ],
    },
  ],
  note: "Цэцэрлэг, ерөнхий боловсролын сургууль, мэргэжлийн сургууль, коллеж, их дээд сургууль зөвшөөрөлтэйгөөр ажиллана гэж хуульд заасан.",
  law: PERMITS,
  also: "зөвшөөрөл лиценз магадлан итгэмжлэл хуурамч",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => formal(c) && f.is("state", "none"),
      title: "Сургалтын зөвшөөрөл нь байхгүй, эсвэл хүлээгдэж байгаа гэжээ",
      explain: "Цэцэрлэг, сургууль, коллеж, их дээд сургууль зөвшөөрөлтэйгөөр ажиллана гэж хуульд заасан. Зөвшөөрөлгүй сургалт явуулбал төлбөрийг суралцагчид буцаан олгож, торгохоор байдаг.",
      advice: (_, c) => (reader(c) ? "Зөвшөөрлийг нь гартаа авч үзэх хүртлээ мөнгө төлөхгүй байх нь дээр." : "Зөвшөөрлөө авсны дараа элсэлт, төлбөрөө аваарай."),
      law: [...PERMITS, "L12695-9.1#5"],
    },
  ],
  missing: {
    title: "Сургалтын зөвшөөрөл нь бичигдээгүй",
    why: (c) =>
      reader(c)
        ? "Цэцэрлэг, сургууль, коллеж, их дээд сургууль зөвшөөрөлтэйгөөр ажиллана гэж хуульд заасан. Мөнгө төлөхөөсөө өмнө зөвшөөрлийг нь үзүүлэхийг хүсээрэй."
        : "Цэцэрлэг, сургууль, коллеж, их дээд сургууль зөвшөөрөлтэйгөөр ажиллана гэж хуульд заасан. Дугаараа бичвэл нөгөө тал эргэлзэхгүй.",
    text: (c) => `${c.B.N} нь сургалт эрхлэх зөвшөөрөлтэй бөгөөд зөвшөөрлийн дугаар нь ____________________, хүчинтэй хугацаа нь 20___ оны ___ сарын ___-ны өдөр хүртэл байна.`,
    law: PERMITS,
    words: ["зөвшөөрөлтэй", "зөвшөөрлийн", "лиценз", "магадлан"],
    when: formal,
  },
};

const FEE: Topic = {
  ...PRICE,
  label: "Сургалтын төлбөр",
  find: "The fee for the teaching and when it is paid. One entry. What it covers and costs on top of it belong to extras, a later rise to raise, a payment for registration or for holding a place to seat.",
  fields: [
    { id: "sum", kind: "money", label: "Дүн", ask: "the fee in төгрөг, for the period that the clause names" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when it is paid",
      options: [
        { id: "now", label: "Бүгдийг эхлэхээс өмнө", ask: "the whole fee for the year or the course at once, before the teaching begins or at signing" },
        { id: "parts", label: "Хэсэгчлэн", ask: "in two or more parts, or for each term" },
        { id: "month", label: "Сар бүр", ask: "every month" },
        { id: "later", label: "Сургалтын дараа", ask: "after the teaching" },
      ],
    },
    {
      id: "via",
      kind: "choice",
      label: "Хэнд төлөх",
      ask: "through whom it is paid",
      options: [{ id: "teacher", label: "Багш, суралцагчаар дамжуулна", ask: "the teacher collects it, or the learner brings it" }],
    },
  ],
  note: "Гэрээнд өөрөөр заагаагүй бол хөлсийг үйлчилгээ үзүүлсний дараа төлнө, харин хэсэгчлэн төлөхөөр тохирч болно гэж хуульд заасан.",
  law: ["360.1", "360.2"],
  also: "төлбөр сургалтын хөлс үнэ урьдчилж төлөх",
  rules: [
    {
      id: "now",
      level: "care",
      when: (f, c) => reader(c) && f.is("when", "now"),
      title: "Бүх төлбөрийг сургалт эхлэхээс өмнө төлөхөөр байна",
      explain: "Дундаас нь гарах, сургалт зогсоход мөнгөө эргүүлж авах гэж хөөцөлдөхөд хүрч болзошгүй. Хэсэгчлэн төлбөл танд үлдэх эрсдэл бага. Хуульд хөлсийг хэсэгчлэн төлөхөөр тохирч болно гэж заасан.",
      advice: "Улирал, сараар хувааж төлөхийг хүсээрэй. Болохгүй бол дундаас нь гарвал ороогүй хичээлийн төлбөрийг буцаана гэж заавал бичүүлээрэй.",
      text: (_, c) => `${c.A.N} сургалтын төлбөрийг ____ хэсэгт хувааж, хэсэг бүрийг дараах өдөр төлнө: ____________________.`,
      law: ["360.2"],
    },
    {
      id: "teacher",
      level: "limit",
      when: (f, c) => kind(c, "kinder", "school") && f.is("via", "teacher"),
      title: "Төлбөрийг багш, суралцагчаар дамжуулахаар байна",
      explain: "Цэцэрлэг, ерөнхий боловсролын сургууль эцэг, эхтэй хийсэн гэрээний төлбөр, хураамж авахад багш, суралцагчийг оролцуулахыг хуулиар хориглосон.",
      advice: (_, c) => (reader(c) ? "Сургуулийн дансанд шууд шилжүүлэхээр засуулж, баримтаа хадгалаарай." : "Төлбөрийг байгууллагын дансанд шууд авахаар засаарай."),
      text: (_, c) => `${c.A.N} сургалтын төлбөрийг ${c.B.G} ____________________ дансанд шууд шилжүүлнэ. Төлбөр авахад багш, суралцагчийг оролцуулахгүй.`,
      law: ["L16759959012931-17.7", "L16759958962301-40.3"],
    },
  ],
};

const FORCED = "Цэцэрлэг, сургууль, коллеж, их дээд сургууль суралцагчаас мөнгө өгөх, ном, бүтээгдэхүүн худалдаж авахыг тулгавал торгуультай гэж хуульд заасан.";
const BUY: Omit<Rule, "id" | "when" | "explain"> = {
  level: "care",
  title: "Заавал сургуулиас худалдаж авах, эсвэл хандив өгөхөөр байна",
  advice: "Хандив сайн дурынх гэдгийг, ном, хэрэгслээ өөр газраас авч болохыг бичүүлээрэй.",
  text: (_, c) => `${c.A.N} ном, хувцас, хэрэгслийг хаанаас худалдан авахаа өөрөө сонгоно. Хандив сайн дурынх бөгөөд өгөөгүй нь суралцахад нөлөөлөхгүй.`,
};

const EXTRAS: Topic = {
  id: "extras",
  label: "Төлбөрт багтсан, нэмж төлөх зүйл",
  find: "What the fee covers, and costs on top of it: food, bus, books, uniform, materials, exams, events, donations. One entry for the list of what is covered, one for each further cost. Registration, entrance and deposit money belongs to seat; costs for late collection of a child to pickup. Leave out a fee that the learner pays straight to another organisation that is not the seller of the school, for example to an exam centre, a bank or the police.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Аль нь",
      ask: "what the clause is",
      options: [
        { id: "in", label: "Төлбөрт багтсан зүйл", ask: "a list of what the fee covers" },
        { id: "sum", label: "Дүнтэй нэмэлт төлбөр", ask: "a further cost with its amount or rate" },
        { id: "open", label: "Дүнгүй нэмэлт төлбөр", ask: "further costs without an amount or rate, or to be told later" },
        { id: "buy", label: "Заавал сургуулиас авах, хандив өгөх", ask: "things must be bought from the school or from a seller that it names, or a donation must be paid" },
      ],
    },
  ],
  note: "Сургууль суралцагчаас мөнгө өгөх, ном, бүтээгдэхүүн худалдаж авахыг тулгах, хуульд заагаагүй төлбөр, хураамж авах нь торгуультай зөрчил гэж хуульд заасан.",
  law: ["L12695-9.1#1"],
  also: "нэмэлт төлбөр хоол автобус ном дүрэмт хувцас хандив хураамж",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f, c) => reader(c) && f.is("kind", "open"),
      title: "Хэдэн төгрөг болох нь бичигдээгүй нэмэлт төлбөр байна",
      explain: "Сургалтын жинхэнэ зардал гэрээнд бичсэн төлбөрөөс их гарч болзошгүй.",
      advice: "Юунд, хэдийг, хэзээ нэмж төлөхийг дүнтэй нь жагсааж бичүүлээрэй. Өнгөрсөн жил нийт хэд гарсныг асуугаарай.",
      text: (_, c) => `Сургалтын төлбөрөөс гадна ${c.A.n} зөвхөн дараах зардлыг төлнө: ____________________, нийт ____________________ төгрөг. Үүнээс өөр төлбөр, хураамж авахгүй.`,
    },
    {
      ...BUY,
      id: "buy",
      when: (f, c) => reader(c) && !kind(c, "school") && f.is("kind", "buy"),
      explain: FORCED,
      law: ["L12695-9.1#1"],
    },
    {
      ...BUY,
      id: "books",
      when: (f, c) => reader(c) && kind(c, "school") && f.is("kind", "buy"),
      explain: `${FORCED} Ерөнхий боловсролын сургуулийн сурах бичгийг бага ангийнханд үнэгүй, дунд, ахлах ангийнханд номын сангаар дамжуулж төлбөртэй ашиглуулна, эцэг, эх хүсвэл худалдаж авч болно гэж хуульд бий.`,
      law: ["L12695-9.1#1", "L16759959012931-11.7"],
    },
  ],
  missing: {
    title: "Төлбөрт юу багтсан нь бичигдээгүй",
    why: "Хоол, унаа, ном, дүрэмт хувцас, шалгалтын хураамжийн аль нь орсон нь тодорхойгүй бол дундаас нь нэмэлт төлбөр гарч ирдэг.",
    text: (c) => `Сургалтын төлбөрт дараах зүйл багтсан: ____________________. ${c.A.N} дараах зардлыг тусад нь төлнө: ____________________, нийт ____________________ төгрөг.`,
    words: ["багт", "нэмэлт", "орсон", "хоол", "хураамж"],
  },
};

const SEAT: Topic = {
  id: "seat",
  label: "Бүртгэлийн хураамж, дэнчин",
  find: "Money for registration, entrance or holding a place, or a deposit (бүртгэлийн хураамж, элсэлтийн хураамж, суудал баталгаажуулах төлбөр, дэнчин, барьцаа): its amount and whether it is counted towards the fee or given back. One entry.",
  fields: [
    { id: "sum", kind: "money", label: "Дүн", ask: "the amount in төгрөг" },
    {
      id: "back",
      kind: "choice",
      label: "Яах вэ",
      ask: "what happens to this money",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "it is not given back" },
        { id: "fee", label: "Төлбөрт тооцно", ask: "it is counted towards the fee" },
        { id: "full", label: "Буцаана", ask: "it is given back, at the end or if the person withdraws" },
      ],
    },
  ],
  note: "Гэрээ хийснийг нотолж, төлбөрт тооцохоор урьдчилж өгсөн мөнгийг дэнчин гэнэ. Гэрээ цуцлагдвал дэнчинг буцаана, харин өгсөн тал нь үүргээ биелүүлээгүй бол авсан талд үлдэнэ гэж хуульд заасан.",
  law: ["233.1", "233.2", "233.3"],
  also: "бүртгэл элсэлт хураамж суудал барьцаа дэнчин",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "never"),
      title: (f) => (f.num("sum") ? `Бүртгэл, элсэлтийн ${mnt(f.num("sum")!)}ийг буцаахгүй гэжээ` : "Бүртгэл, элсэлтийн мөнгийг буцаахгүй гэжээ"),
      explain: "Сургалт эхлэхгүй, эсвэл та эхлэхээс өмнө болихоор бол энэ мөнгөө авч чадахгүй болж болзошгүй. Хуулиар сургуулийн буруугаас гэрээ биелээгүй бол төлбөрт тооцохоор урьдчилж өгсөн мөнгийг буцаана.",
      advice: "Энэ мөнгийг сургалтын төлбөрт тооцохоор, сургалт эхлэхгүй бол бүтнээр нь буцаахаар засуулаарай.",
      text: (_, c) => `Бүртгэлийн хураамжийг сургалтын төлбөрт тооцно. Сургалт товлосон өдөр эхлээгүй, эсхүл ${c.B.G} буруугаас болж гэрээ цуцлагдсан бол ${c.B.n} энэ хураамжийг 10 хоногийн дотор бүтнээр нь буцаан төлнө.`,
      law: ["233.1", "233.4"],
    },
  ],
};

const RAISE: Topic = {
  id: "raise",
  label: "Төлбөр нэмэх",
  find: "Whether and how the fee may go up later: during the year or course, or for the next year. Changes of the teacher, timetable or other terms belong to change.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж нэмэх",
      ask: "how the fee goes up",
      options: [
        { id: "alone", label: "Сургалтын байгууллага дангаараа", ask: "the school decides alone, at any time or during the year or course; telling the other side is not consent" },
        { id: "next", label: "Дараа жилээс", ask: "the school may set a new fee only for the next year or the next course" },
        { id: "agree", label: "Тохиролцоно, эсвэл нэмэхгүй", ask: "only by agreement of both parties, or it does not go up" },
      ],
    },
  ],
  also: "төлбөр нэмэх нэмэгдэх өсөх дараа жил",
  rules: [
    {
      id: "alone",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "alone"),
      title: "Сургалтын байгууллага төлбөрийг дангаараа нэмж болохоор байна",
      explain: `Хичээлийн жилийн дундуур төлбөр нэмэгдвэл төлөх, эсвэл сургуулиа солихоос өөр сонголтгүй үлдэж болзошгүй. ${STANDARD}`,
      advice: "Энэ жилийн төлбөр өөрчлөгдөхгүй гэж бичүүлээрэй. Дараа жилийн төлбөрийг хэдэн сарын өмнө мэдэгдэхийг ч тохироорой.",
      text: (_, c) => `Энэ гэрээний хугацаанд сургалтын төлбөр өөрчлөгдөхгүй. ${c.B.N} дараагийн хичээлийн жилийн төлбөрийг шинэ хичээлийн жил эхлэхээс ____ сарын өмнө ${c.A.d} бичгээр мэдэгдэнэ.`,
      law: ["202.2.4", "202.2.7"],
    },
  ],
};

const OFF: Topic = {
  id: "off",
  label: "Хичээл орохгүй, хойшлох үед",
  find: "What happens to the fee or the lessons when the school itself does not teach as planned: the start is put off because the group is not full, a teacher is absent, a quarantine, repairs or a holiday closure, or the lessons move online. One entry per case; if one sentence treats several cases alike, one entry with the first case that it names. Absence of the learner belongs to missed.",
  fields: [
    {
      id: "case",
      kind: "choice",
      label: "Ямар үед",
      ask: "which case the clause is about",
      options: [
        { id: "start", label: "Эхлэх өдөр хойшлох", ask: "the start is put off or depends on enough people signing up" },
        { id: "closed", label: "Хичээл завсарлах, хаагдах", ask: "lessons or days are dropped: teacher absent, quarantine, repairs, holidays, emergency" },
        { id: "online", label: "Цахим хэлбэрт шилжих", ask: "the lessons move online" },
      ],
    },
    {
      id: "then",
      kind: "choice",
      label: "Төлбөр, хичээл нь",
      ask: "what follows for the money or the lessons",
      options: [
        { id: "keep", label: "Төлбөрийг хасахгүй", ask: "the clause says that the fee stays the same or is not given back, and it does not say that the lessons are made up" },
        { id: "again", label: "Хичээлийг нөхнө", ask: "the lessons are made up later" },
        { id: "money", label: "Төлбөрөөс хасна, буцаана", ask: "the fee is reduced or given back" },
      ],
    },
  ],
  note: "Цэцэрлэг, ерөнхий боловсролын сургууль хичээлийн жилийн дундуур сургалтаа хуульд зааснаас бусад тохиолдолд түр зогсоохыг хориглоно гэж хуульд заасан.",
  law: ["L16759959012931-5.8"],
  also: "хорио цээр карантин цахим онлайн хойшлох эхлэхгүй амралт",
  rules: [
    {
      id: "start",
      level: "care",
      when: (f, c) => reader(c) && f.is("case", "start") && !f.is("then", "money"),
      title: "Сургалт эхлэх өдөр хойшилж болохоор байна",
      explain: "Мөнгөө төлчихөөд удаан хүлээх эрсдэлтэй. Хуулиар нөгөө тал үүргээ хугацаанд нь гүйцэтгээгүй, нэмж өгсөн хугацаанд ч гүйцэтгээгүй бол та гэрээнээс татгалзаж, төлсөн мөнгөө буцааж авч болно.",
      advice: "Хамгийн сүүлд хэдэнд эхлэх, эхлэхгүй бол мөнгөө хэзээ буцааж авахыг бичүүлээрэй.",
      text: (_, c) => `Сургалт товлосон өдрөөс 14-өөс дээш хоногоор хойшилбол ${c.A.n} гэрээнээс татгалзаж болно. Энэ тохиолдолд ${c.B.n} төлсөн төлбөрийг 10 хоногийн дотор бүтнээр нь буцаан төлнө.`,
      law: ["225.1", "205.1"],
    },
    {
      id: "keep",
      level: "care",
      when: (f, c) => reader(c) && !f.is("case", "start") && f.is("then", "keep"),
      title: (f) => (f.is("case", "online") ? "Хичээл цахимд шилжсэн ч төлбөр хэвээр байхаар байна" : "Хичээл ороогүй ч төлбөрийг хасахгүй гэжээ"),
      explain: (f) =>
        `${f.is("case", "online") ? "Танхимын сургалтад зориулсан хоол, байрны зардлыг ч та төлсөөр байхад хүрч болзошгүй." : "Сургалтын байгууллага заагаагүй хичээлийнхээ хөлсийг ч авахаар байна."} Хувийн хэрэгцээндээ үйлчилгээ авсан хүн байгууллагаас гэрээнд зааснаас дутуу үйлчилгээ авч хохирвол тэр хэмжээгээр үнийг нь багасгаж төлнө гэж хуульд заасан.`,
      advice: (f) => (f.is("case", "online") ? "Цахимд шилжсэн үед төлбөрийг хэдэн хувиар бууруулахыг тохироорой." : "Ороогүй хичээлийг нөхөх, эсвэл төлбөрийг нь хасахаар засуулаарай."),
      text: (f, c) =>
        f.is("case", "online")
          ? `Сургалт цахим хэлбэрт шилжсэн хугацаанд ${c.B.n} сургалтын төлбөрийг ____ хувиар бууруулж, хоол, унааны төлбөр авахгүй.`
          : `${c.B.N} ямар ч шалтгаанаар ороогүй хичээлийг нэмэлт төлбөргүй нөхөж орно. Нөхөж ороогүй бол тэр хичээлд ногдох төлбөрийг дараагийн төлбөрөөс хасах, эсхүл буцаан төлнө.`,
      law: ["HEHT-6.4.1"],
    },
  ],
};

const MISSED: Topic = {
  id: "missed",
  label: "Суралцагч тасалсан үед",
  find: "What happens to the fee, the food money or the lessons when the learner does not come: illness, holiday, leave, other reasons. One entry per separate rule. Leaving the school for good belongs to refund.",
  fields: [
    {
      id: "then",
      kind: "choice",
      label: "Төлбөр, хичээл нь",
      ask: "what follows for the money or the lessons",
      options: [
        { id: "keep", label: "Хасахгүй, нөхөхгүй", ask: "the fee is not reduced and the lessons are not made up" },
        { id: "again", label: "Хичээлийг нөхнө", ask: "the lessons are made up" },
        { id: "money", label: "Төлбөрөөс хасна", ask: "the fee or the food money for these days is reduced" },
      ],
    },
    {
      id: "why",
      kind: "choice",
      label: "Ямар шалтгаанаар",
      ask: "for which absence the rule is written",
      options: [
        { id: "any", label: "Өвдсөн ч хамаатай", ask: "also for illness or another good reason, or no difference is made between reasons" },
        { id: "own", label: "Зөвхөн шалтгаангүй тасалсан", ask: "only for absence without a good reason or without telling the school" },
      ],
    },
  ],
  note: "Захиалсан хүн үйлчилгээг авахаас татгалзвал үйлчилгээ үзүүлэгч цаашид үзүүлэхээс татгалзаж, тохирсон хөлсөө шаардах эрхтэй гэж хуульд заасан. Өвдсөн үед хасах, нөхөх эсэхийг гэрээгээр тохирно.",
  law: ["362.1"],
  also: "өвдөх тасалсан чөлөө ирээгүй хоолны мөнгө",
  rules: [
    {
      id: "keep",
      level: "care",
      when: (f, c) => reader(c) && f.is("then", "keep") && !f.is("why", "own"),
      title: "Өвдөж тасалсан өдрийн төлбөрийг ч хасахгүй, нөхөхгүй гэжээ",
      explain: "Олон хоног өвдөхөд хоолны мөнгө хүртэл дэмий төлөгдөнө. Хуулиар захиалсан хүн үйлчилгээг авахаас татгалзвал үйлчилгээ үзүүлэгч тохирсон хөлсөө шаардаж болдог. Тиймээс өвдсөн өдрийг хасах эсэхийг одоо тохирохгүй бол дараа нь нэхэхэд хэцүү.",
      advice: "Өмнөх өдөр нь мэдэгдсэн, эсвэл эмчийн магадалгаатай бол хоолны мөнгийг хасах, хичээлийг нөхөхөөр тохироорой.",
      text: (_, c) => `Суралцагч өвдсөн, эсхүл өмнөх өдөр нь мэдэгдсэн бол ${c.B.n} хичээлийг нөхөж орох, эсхүл тухайн өдрийн хоол, сургалтын төлбөрийг дараагийн төлбөрөөс хасна.`,
      law: ["362.1"],
    },
  ],
};

const LEAVE: Topic = {
  id: "refund",
  label: "Дундаас нь гарах, мөнгөө буцааж авах",
  find: "What happens to the fee if the learner leaves before the end, or is excluded by the school: nothing or a part is given back, the whole fee is still due, or the learner may not leave at all. One entry per case. Registration money belongs to seat, a discount that has to be paid back to discount.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Мөнгө",
      ask: "what happens to the fee for the time that is left",
      options: [
        { id: "never", label: "Буцаахгүй, бүгдийг төлнө", ask: "nothing is given back, or the fee for the whole term must still be paid" },
        { id: "part", label: "Хэсгийг нь суутгана", ask: "a fixed percentage or sum is kept or has to be paid, or the part that is kept grows in steps the later the learner leaves" },
        { id: "cause", label: "Хүндэтгэх шалтгаантай бол л буцаана", ask: "nothing is given back in general, but the same clause or the next one gives the fee for the unused time back for good reasons such as illness, moving house or a fault of the school" },
        { id: "rest", label: "Ороогүй хичээлийнхийг буцаана", ask: "the fee for the lessons or months that were not used is given back, or only the time used is paid" },
        { id: "all", label: "Бүгдийг буцаана", ask: "the whole fee is given back, also for lessons already given" },
        { id: "banned", label: "Дундаас нь гарах эрхгүй", ask: "the learner has no right to leave before the end" },
      ],
    },
    { id: "keep", kind: "percent", max: 100, label: "Суутгах хувь", ask: "the percentage of the fee that is kept or has to be paid; empty if no percentage is written, only the percentage given back is written, or several percentages are named for different days" },
    {
      id: "case",
      kind: "choice",
      label: "Ямар үед",
      ask: "who ends it",
      options: [
        { id: "leave", label: "Суралцагч өөрөө гарах", ask: "the learner or parent leaves, or the clause does not say who ends it" },
        { id: "out", label: "Сургуулиас хасагдах", ask: "only when the school excludes the learner" },
      ],
    },
  ],
  note: "Гэрээ цуцлагдвал урьдчилж авсан хөлсийг буцаана. Хүндэтгэх шалтгаанаар цуцалсан бол тэр хүртэл үзүүлсэн үйлчилгээний хөлсийг төлнө гэж хуульд заасан.",
  law: ["367.1", "367.3"],
  also: "гарах болих буцаах хасагдах сургууль солих шилжих",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "never") && !f.is("case", "out"),
      title: "Дундаас нь гарвал төлбөрийг буцаахгүй, эсвэл бүтнээр нь төлөхөөр байна",
      explain: `${REASON} ${STANDARD}`,
      advice: "Ороогүй хичээлийн төлбөрийг буцаахаар засуулаарай. Ядаж өвдсөн, нүүсэн, сургуулийн буруугаас гарсан үед буцаана гэж бичүүлээрэй.",
      text: (_, c) => leaves(c),
      law: ["221.1", "221.2", "367.1", "367.3", "202.2.10"],
    },
    {
      id: "part",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "part") && !f.is("case", "out"),
      title: (f) => (f.num("keep") ? `Дундаас нь гарвал төлбөрийн ${percent(String(f.num("keep")))} хувийг алдахаар байна` : "Дундаас нь гарвал төлбөрөөс тогтсон хэмжээгээр суутгахаар байна"),
      explain: (f) => `${f.num("keep") ? `Жишээ нь 2 000 000 төгрөгийн төлбөрөөс ${mnt(Math.round(f.num("keep")! * 20_000))} буцахгүй. ` : ""}${REASON}`,
      advice: "Хүндэтгэх шалтгаантай, эсвэл сургуулийн буруугаас гарсан үед суутгахгүй гэж бичүүлээрэй.",
      text: (_, c) => `Суралцагч өвдсөн, оршин суух газраа өөрчилсөн зэрэг хүндэтгэх шалтгаанаар, эсхүл ${c.B.G} буруугаас болж сургалтаас гарсан бол ${c.B.n} суутгал хийхгүй бөгөөд ороогүй хичээлийн төлбөрийг 10 хоногийн дотор буцаан төлнө.`,
      law: ["221.1", "221.2", "367.1", "367.3"],
    },
    {
      id: "banned",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "banned"),
      title: "Дундаас нь гарах эрхгүй гэжээ",
      explain: `${REASON} ${STANDARD}`,
      advice: "Урьдчилж мэдэгдээд гарах эрхээ, тэр үед ороогүй хичээлийн төлбөрийг буцаахыг бичүүлээрэй.",
      text: (_, c) => leaves(c),
      law: ["221.1", "221.2", "367.1", "367.3", "202.2.8"],
    },
    {
      id: "out",
      level: "care",
      when: (f, c) => reader(c) && f.is("case", "out") && f.is("back", "never", "part"),
      title: "Сургуулиас хасагдвал төлбөрийг буцаахгүй, эсвэл суутгахаар байна",
      explain: "Хуулиар гэрээ цуцлагдвал урьдчилж авсан хөлсийг буцаана. Харин суралцагчийн талын буруугаас болж цуцалсан бол сургалтын байгууллага учирсан хохирлоо тэр талаас нэхэж болно.",
      advice: "Ороогүй хичээлийн төлбөрөөс зөвхөн баримттай хохирлыг хасаад, үлдсэнийг буцаахаар засуулаарай.",
      text: (_, c) => `Суралцагчийг хассан бол ${c.B.n} баримтаар нотолсон хохирлоо суутгаж, ороогүй хичээлийн төлбөрийн үлдсэн хэсгийг 10 хоногийн дотор ${c.A.d} буцаан төлнө.`,
      law: ["367.3", "367.4"],
    },
    {
      id: "all",
      level: "care",
      when: (f, c) => !reader(c) && f.is("back", "all"),
      title: "Орсон хичээлийн төлбөрийг ч буцаахаар байна",
      explain: "Хуулиар хүндэтгэх шалтгаанаар гэрээ цуцлагдсан ч та тэр хүртэл үзүүлсэн үйлчилгээнийхээ хөлсийг авах эрхтэй.",
      advice: "Зөвхөн ороогүй хичээлийн төлбөрийг буцаахаар засаарай.",
      text: (_, c) => leaves(c),
      law: ["367.1"],
    },
  ],
  missing: {
    title: "Дундаас нь гарвал төлбөр яах нь бичигдээгүй",
    why: (c) => (reader(c) ? REASON : "Суралцагч дундаас нь гарах нь олонтаа гардаг. Буцаах дүн, хугацаа, мэдэгдэх хоногийг бичвэл маргаангүй. Хуулиар гэрээ цуцлагдвал урьдчилж авсан хөлсийг буцаана."),
    text: leaves,
    law: ["221.1", "221.2", "367.1", "367.3"],
    words: ["буцаа", "гарах", "шилжих", "цуцл", "суутга"],
  },
};

const UNPAID: Topic = {
  id: "unpaid",
  label: "Төлбөр хоцорсон үед",
  find: "What the school does to the learner if the fee is not paid in time: no entry to class, the exam or the online system, or grades, certificates and other papers are held back. One entry per measure. A penalty in money (алданги, торгууль) belongs to penalty, ending the contract to end.",
  fields: [
    {
      id: "do",
      kind: "choice",
      label: "Юу хийх",
      ask: "what the school does",
      options: [
        { id: "ban", label: "Хичээл, шалгалтад оруулахгүй", ask: "the learner is not let into class, the kindergarten, the exam or the online system" },
        { id: "papers", label: "Дүн, гэрчилгээ, бичиг баримтыг өгөхгүй", ask: "grades, a certificate, a diploma, a transcript or other papers are held back" },
      ],
    },
  ],
  note: "Төлбөр, хураамж төлөөгүй гэсэн шалтгаанаар хүүхдийн сурч боловсрох эрхийг хууль бусаар хязгаарлавал торгуультай гэж хуульд заасан.",
  law: ["L12695-6.20#3.1"],
  also: "төлбөр хоцрох өр хичээлд оруулахгүй гэрчилгээ өгөхгүй",
  rules: [
    {
      id: "ban",
      level: "care",
      when: (f) => f.is("do", "ban"),
      title: "Төлбөр хоцорвол хичээл, шалгалтад оруулахгүй гэжээ",
      explain: "Төлбөр, хураамж төлөөгүй гэсэн шалтгаанаар хүүхдийн сурч боловсрох эрхийг хууль бусаар хязгаарлавал торгуультай гэж хуульд заасан. Энэ нь 18 нас хүрээгүй суралцагчид хамаатай.",
      advice: (_, c) =>
        reader(c)
          ? "Хоцорвол эхлээд танд бичгээр мэдэгдэж, хугацаа өгөхөөр, хүүхдийг хичээлээс нь хөндийрүүлэхгүй байхаар засуулаарай. Хоцрохоо мэдвэл урьдчилж бичгээр хугацаа хүсээрэй."
          : "Өрийг эцэг, эхээс нь нэхэхээр, хүүхдийг хичээлд нь суулгасаар байхаар засаарай.",
      text: (_, c) => `Төлбөр хоцорвол ${c.B.n} энэ тухай ${c.A.d} бичгээр мэдэгдэж, төлөх 14 хоногийн хугацаа өгнө. 18 нас хүрээгүй суралцагчийг төлбөрийн маргаанаас үл хамааран хичээл, шалгалтад оруулна.`,
      law: ["L12695-6.20#3.1"],
    },
    {
      id: "papers",
      level: "care",
      when: (f, c) => reader(c) && f.is("do", "papers"),
      title: "Өртэй бол дүн, гэрчилгээ, бичиг баримтыг өгөхгүй гэжээ",
      explain: "Сургууль солих, ажилд ороход саад болж болзошгүй. Сургууль, коллеж, их дээд сургууль төгсөгчид гэрчилгээ, диплом олгоно, харин агуулгыг нь бүрэн эзэмшээгүй бол олгохгүй гэж хуульд заасан. Төлбөрийн өрийг энэ заалтад дурдаагүй.",
      advice: "Энэ заалтыг хасуулж, өрийг тусад нь шийдэхээр тохироорой. Ядаж дүнгийн тодорхойлолтоо хэдийд ч авч болохоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} суралцагчийн дүнгийн тодорхойлолт, гэрчилгээ, бичиг баримтыг төлбөрийн маргаанаас үл хамааран олгоно. Төлбөрийн өрийг талууд тусад нь шийдвэрлэнэ.`,
      law: ["L16759958962301-9.2", "L16759958962301-9.7"],
    },
  ],
};

const OUT: Topic = {
  ...END,
  label: "Гэрээг цуцлах, сургуулиас хасах",
  find: "Who may end the contract (цуцлах, татгалзах) or exclude the learner (хасах, гаргах) before the end, for what reason and with how much notice. Make one entry for each party and each reason. A clause that only says what happens to the money after the learner has left or was excluded belongs to refund alone; if one clause gives the right to end the contract and also settles the money, enter it under both.",
  note: "Нэг тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол нөгөө тал гэрээнээс татгалзаж болно. Ерөнхий боловсролын сургуулийн дүрмийг биелүүлээгүй бол захирал суралцагч, эцэг, эхэд бичгээр сануулга өгч, үндэслэлээ тайлбарлана гэж хуульд заасан.",
  law: ["225.1", "225.2", "L16759959012931-13.2"],
  also: "цуцлах хасах гаргах зогсоох татгалзах",
};

/** 219.1, 219.4 */
const INTENT = "Санаатай зөрчсөний хариуцлагаас урьдчилж чөлөөлөхөөр тохиролцож болохгүй гэж хуульд заасан.";
/** 497.1, 497.2 */
const FAULT = "Хүний эрүүл мэнд, эд хөрөнгөд хууль бусаар, санаатай, эсвэл болгоомжгүй хохирол учруулсан тал түүнийгээ арилгана, буруугүй гэдгээ нотолбол хуульд зааснаас бусад үед чөлөөлөгдөнө.";
const answers = (c: CheckCtx) => `${c.B.N} сургалтын үеэр суралцагчийн эрүүл мэнд, аюулгүй байдлыг хангана. ${c.B.G}, эсхүл түүний багш, ажилтны буруугаас учирсан хохирлыг ${c.B.n} нөхөн төлнө.`;

const HARM: Topic = {
  ...LIABILITY,
  label: "Осол, гэмтэл, алдагдсан зүйл",
  find: "Whether and how far the school answers if the learner is hurt, falls ill or loses things during the lessons, on the way or on a trip, or for other damage: excluded, limited or accepted. Damage that the learner causes belongs to damage, handing a child over at the end of the day to pickup.",
  fields: [
    { id: "who", kind: "who", label: "Хэнийг чөлөөлсөн", ask: "the party that is freed or protected; for \"yes\" the party that answers" },
    {
      id: "scope",
      kind: "choice",
      label: "Ямар хэмжээнд",
      ask: "how far it goes",
      options: [
        { id: "all", label: "Осол, хохирлыг хариуцахгүй", ask: "that party does not answer for accidents, injuries or damage, and no exception is made for its own fault" },
        { id: "things", label: "Зөвхөн алдагдсан эд зүйлийг хариуцахгүй", ask: "that party does not answer for lost or broken things of the learner: telephone, clothes, money" },
        { id: "cap", label: "Дээд дүнгээр хязгаарласан", ask: "that party pays only up to a limit" },
        { id: "some", label: "Буруугүй үедээ хариуцахгүй", ask: "that party is free only when it is not at fault, or in named cases outside its control" },
        { id: "yes", label: "Хариуцна", ask: "that party answers for safety or pays for the harm" },
      ],
    },
  ],
  note: `${FAULT} Хүүхдэд үйлчилдэг байгууллага хүүхдэд аюулгүй орчин бүрдүүлэх үүрэгтэй гэж хуульд заасан.`,
  law: ["497.1", "497.2", "L12695-6.20#5"],
  also: "осол бэртэл гэмтэл хариуцахгүй алдагдсан утас аюулгүй",
  rules: [
    {
      id: "all",
      level: "limit",
      when: (f) => f.is("who", "b") && f.is("scope", "all"),
      title: "Сургалтын байгууллага осол, хохирлыг хариуцахгүй гэжээ",
      explain: (_, c) => `Ийм өргөн заалт санаатай учруулсан хохирлыг ч хамарна. ${INTENT} ${FAULT}${reader(c) ? ` ${STANDARD}` : ""}`,
      advice: (_, c) => (reader(c) ? "Энэ заалтыг хасуулах, эсвэл байгууллагын буруугүй үед л хамаарахаар засуулаарай." : "Энэ заалтыг хасах, эсвэл зөвхөн буруугүй үедээ хариуцахгүй гэж засаарай."),
      text: (_, c) => answers(c),
      law: ["219.4", "497.1", "497.2", "202.2.11"],
    },
    {
      id: "cap",
      level: "care",
      when: (f, c) => reader(c) && f.is("who", "b") && f.is("scope", "cap"),
      title: "Сургалтын байгууллагын төлөх хохирлыг хязгаарлажээ",
      explain: `Суралцагчид илүү их хохирол учирсан ч тэр дүнгээс хэтрэхгүй мэт бичигджээ. ${INTENT} ${STANDARD}`,
      advice: "Хязгаарыг хасуулаарай. Ядаж эрүүл мэндэд учирсан хохиролд хамаарахгүй гэж бичүүлээрэй.",
      text: (_, c) => answers(c),
      law: ["219.4", "202.2.11", "202.2.12"],
    },
    {
      id: "things",
      level: "care",
      when: (f, c) => reader(c) && f.is("who", "b") && f.is("scope", "things"),
      title: "Алдагдсан, эвдэрсэн эд зүйлийг хариуцахгүй гэжээ",
      explain: `${FAULT} Тиймээс сургуулийн хүлээж авч хадгалсан эд зүйл тэдний буруугаас алдагдсан бол энэ заалт хангалттай шалтаг болохгүй байж болно.`,
      advice: "Хаана, хэнд хадгалуулахыг асуугаарай. Үнэтэй утас, мөнгө, үнэт эдлэлийг авч явуулахгүй байх нь дээр.",
      text: (_, c) => `${c.B.N} өөрт нь хүлээлгэн өгсөн эд зүйлийг хадгалах бөгөөд ${c.B.G} буруугаас алдагдсан, гэмтсэн бол хохирлыг нөхөн төлнө.`,
      law: ["497.1", "497.2"],
    },
  ],
};

const DAMAGE: Topic = {
  id: "damage",
  label: "Суралцагч эд зүйл эвдсэн бол",
  find: "What the learner or the parents pay if the learner breaks or loses property of the school or hurts somebody. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when they have to pay",
      options: [
        { id: "any", label: "Буруугаас үл хамааран, хамтаараа, илүү үнээр", ask: "whoever is at fault, the whole class or group shares it, or more than the real damage is paid" },
        { id: "fault", label: "Өөрийн учруулсан хохирлыг", ask: "the damage that this learner caused is paid" },
      ],
    },
  ],
  note: FAULT,
  law: ["497.1", "497.2"],
  also: "эвдсэн хагалсан гэмтээсэн төлөх цонх",
  rules: [
    {
      id: "any",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "any"),
      title: "Суралцагчийн буруугүй, эсвэл илүү хохирлыг ч төлөхөөр байна",
      explain: `${FAULT} Гэрээгээр үүнээс илүү үүрэг хүлээвэл бусдын эвдсэнийг ч та төлөхөд хүрч болзошгүй.`,
      advice: "Зөвхөн суралцагчийн буруугаас учирсан, баримттай хохирлыг төлөхөөр засуулаарай.",
      text: (_, c) => `Зөвхөн суралцагчийн буруугаас ${c.B.d} учирсан, баримтаар нотолсон бодит хохирлыг ${c.A.n} төлнө.`,
      law: ["497.1", "497.2"],
    },
  ],
};

const PICKUP: Topic = {
  id: "pickup",
  label: "Хүүхдийг хүлээлгэж өгөх",
  find: "Who brings and collects the child, to whom the child may be given, until what time, what a late collection costs and who answers for the child after that. One entry per separate rule.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Юу гэж бичсэн",
      ask: "what the clause says",
      options: [
        { id: "named", label: "Зөвхөн нэрлэсэн хүнд өгнө", ask: "the child is given only to the parents or to persons named by them" },
        { id: "late", label: "Хоцорвол төлбөртэй", ask: "a payment is due if the child is collected late" },
        { id: "free", label: "Тодорхой цагаас хойш хариуцахгүй", ask: "the school does not answer for the child after a certain hour or if the child goes home alone" },
      ],
    },
  ],
  also: "хүүхэд авах хүргэх хоцрох орой тарах",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "free"),
      title: "Тодорхой цагаас хойш хүүхдийг хариуцахгүй гэжээ",
      explain: "Таныг хоцорсон үед хүүхэд тань харгалзах хүнгүй үлдэх эрсдэлтэй.",
      advice: "Хүүхдийг танд, эсвэл таны нэрлэсэн хүнд өгөх хүртэл нэг ажилтан харж байхаар, хоцорвол утсаар ярихаар засуулаарай.",
      text: (_, c) => `${c.B.N} хүүхдийг зөвхөн эцэг, эх, асран хамгаалагчид нь, эсхүл тэдний бичгээр нэрлэсэн хүнд хүлээлгэн өгнө. Хүлээлгэн өгөх хүртэл хүүхдийг ажилтан харгалзаж, хоцорвол утсаар мэдэгдэнэ.`,
    },
  ],
  missing: {
    title: "Хүүхдийг хэнд хүлээлгэж өгөх нь бичигдээгүй",
    why: "Хүүхдийг танихгүй хүн аваад явах, эцэг, эх хоцорсон үед хариуцах хүнгүй үлдэхээс сэргийлж, хэнд, хэдэн цагт өгөхийг бичих хэрэгтэй.",
    text: (c) => `${c.B.N} хүүхдийг зөвхөн эцэг, эх, асран хамгаалагчид нь, эсхүл дараах хүнд хүлээлгэн өгнө: ____________________, утас ____________________. Хүлээлгэн өгөх хүртэл хүүхдийг ажилтан харгалзана.`,
    words: ["хүлээлгэ", "авах", "тарах"],
    when: (c) => kind(c, "kinder"),
  },
};

const CERT: Topic = {
  id: "cert",
  label: "Гэрчилгээ, амласан үр дүн",
  find: "Which paper the learner gets at the end (гэрчилгээ, диплом, мэргэжлийн үнэмлэх, сертификат), and results that the school promises: an exam score, admission to a university, a job, a driving licence. One entry for the paper, one for each promise. Papers held back because of a debt belong to unpaid.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу",
      ask: "what the clause is about",
      options: [
        { id: "state", label: "Диплом, мэргэжлийн үнэмлэх, боловсролын гэрчилгээ", ask: "a diploma, a vocational qualification or a school-leaving certificate" },
        { id: "own", label: "Тухайн төвийн сертификат", ask: "a certificate of the centre that the person took part" },
        { id: "result", label: "Амласан үр дүн", ask: "a promised result: a score, admission, a job, a driving licence" },
      ],
    },
    {
      id: "fail",
      kind: "choice",
      label: "Үр дүн гарахгүй бол",
      ask: "what the school does if the promised result is not reached",
      options: [
        { id: "money", label: "Мөнгө буцаана", ask: "money is given back" },
        { id: "again", label: "Дахин үнэгүй заана", ask: "it teaches again without a fee" },
        { id: "no", label: "Хариуцахгүй, амлахгүй", ask: "it says that it does not promise or answer for the result" },
      ],
    },
  ],
  note: "Боловсролын баримт бичиг нь боловсрол, мэргэжлийн түвшнийг гэрчилсэн албан ёсны баталгаа. Суурь, бүрэн дунд боловсрол эзэмшвэл гэрчилгээ, мэргэжлийн боловсрол эзэмшвэл гэрчилгээ, үнэмлэх, техникийн болон дээд боловсрол эзэмшвэл диплом олгоно гэж хуульд заасан.",
  law: ["L16759958962301-9.1", "L16759958962301-9.2"],
  also: "диплом гэрчилгээ сертификат оноо баталгаа тэнцэх",
  rules: [
    {
      id: "state",
      level: "care",
      when: (f, c) => reader(c) && kind(c, "course") && f.is("what", "state"),
      title: "Курс, дамжаа диплом, мэргэжлийн үнэмлэх өгөхөөр бичжээ",
      explain: "Мэргэжлийн болон дээд боловсролын сургалтыг зөвшөөрөлтэйгөөр явуулна гэж хуульд заасан. Зөвшөөрөлгүй газрын өгсөн бичгийг ажил олгогч, сургууль хүлээж авахгүй байж болзошгүй.",
      advice: "Зөвшөөрлийг нь үзээрэй. Ямар бичиг, хэний нэрээр гарахыг асууж, өмнөх төгсөгчийнхийг үзээрэй.",
      text: (_, c) => `Сургалтыг дүүргэсэн суралцагчид ${c.B.n} ____________________ (баримт бичгийн нэр) олгоно. Сургалт эрхлэх зөвшөөрлийн дугаар: ____________________.`,
      law: ["L16530780109311-8.1#7.2", "L16530780109311-8.1#7.4"],
    },
    {
      id: "result",
      level: "care",
      when: (f, c) => reader(c) && f.is("what", "result") && f.none("fail"),
      title: "Үр дүн амласан ч гарахгүй бол яах нь бичигдээгүй",
      explain: "Оноо, элсэлт, ажлын байр амлах нь зар төдий үлдэж болзошгүй. Юу өгөхийг бичээгүй бол нэхэхэд хэцүү.",
      advice: "Амласан үр дүн гарахгүй бол мөнгөө буцааж авах, эсвэл үнэгүй дахин суралцахаа бичүүлээрэй.",
      text: (_, c) => `Суралцагч ирцийн ____ хувийг хангасан боловч амласан үр дүн (____________________) гараагүй бол ${c.B.n} нэмэлт төлбөргүй дахин сургах, эсхүл сургалтын төлбөрийн ____ хувийг буцаан төлнө.`,
    },
    {
      id: "promise",
      level: "care",
      when: (f, c) => !reader(c) && f.is("what", "result") && f.is("fail", "money"),
      title: "Үр дүн гарахгүй бол мөнгө буцаахаар байна",
      explain: "Үр дүн суралцагчийн ирц, хичээл зүтгэлээс ч хамаардаг. Нөхцөлгүй амласан бол та бүх мөнгийг буцаахад хүрч болзошгүй.",
      advice: "Ирцийн хувь, даалгавар хийсэн байх зэрэг нөхцөлийг нэмээрэй.",
      text: () => "Энэ амлалт суралцагч хичээлийн ____-аас доошгүй хувьд суусан, өгсөн даалгаврыг хийсэн тохиолдолд хамаарна.",
    },
  ],
  missing: {
    title: "Сургалтын дараа ямар бичиг өгөх нь бичигдээгүй",
    why: "Диплом, мэргэжлийн үнэмлэх, эсвэл зүгээр нэг сертификат өгөх эсэх нь тодорхойгүй бол дараа нь хэрэг болохгүй бичигтэй үлдэж болзошгүй. Хуулиар мэргэжлийн боловсрол эзэмшвэл гэрчилгээ, үнэмлэх, техникийн болон дээд боловсрол эзэмшвэл диплом олгодог.",
    text: (c) => `Сургалтыг дүүргэсэн суралцагчид ${c.B.n} ____________________ (баримт бичгийн нэр)-ийг ____ хоногийн дотор олгоно.`,
    law: ["L16759958962301-9.2"],
    words: ["гэрчилгээ", "диплом", "сертификат", "үнэмлэх"],
    when: (c) => kind(c, "higher", "course"),
  },
};

const DISCOUNT: Topic = {
  id: "discount",
  label: "Хөнгөлөлт, тэтгэлэг",
  find: "A discount or scholarship given by the school, its conditions, and whether it ends or has to be paid back. One entry per separate rule.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Болзол зөрчвөл",
      ask: "what happens if the conditions are not met or the learner leaves",
      options: [
        { id: "repay", label: "Өмнөх хөнгөлөлтийг буцааж төлнө", ask: "the discount or scholarship already received has to be paid back" },
        { id: "stop", label: "Цаашид олгохгүй", ask: "it only ends for the time to come" },
      ],
    },
  ],
  also: "хөнгөлөлт тэтгэлэг голч дүн буцаан төлөх",
  rules: [
    {
      id: "repay",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "repay"),
      title: "Өмнө авсан хөнгөлөлт, тэтгэлгийг буцааж төлөхөөр байна",
      explain: "Голч дүн буурах, дундаас нь гарахад хэдэн жилийн хөнгөлөлт нэг дор өр болж болзошгүй.",
      advice: "Болзол биелээгүй бол зөвхөн цаашдын хөнгөлөлт зогсохоор засуулаарай. Буцаах дүнд хязгаар тавьж, өвдсөн үед хамаарахгүй гэж бичүүлбэл сайн.",
      text: "Хөнгөлөлтийн болзол хангагдаагүй бол хөнгөлөлтийг зөвхөн дараагийн улирлаас зогсооно. Өмнө олгосон хөнгөлөлтийг буцаан төлүүлэхгүй.",
    },
  ],
};

const IMAGE: Topic = (() => {
  const base = image("таны, хүүхдийн");
  return {
    ...base,
    note: "Хүүхдийн зураг, бичлэгийг эцэг, эх, асран хамгаалагч, харгалзан дэмжигчийн зөвшөөрөлгүй олон нийтэд түгээхийг хориглоно гэж хуульд заасан.",
    law: ["L17140463602711-25.4"],
    rules: [
      ...(base.rules ?? []),
      {
        id: "school",
        level: "care",
        when: (f, c) => !reader(c) && f.is("how", "free"),
        title: "Зураг, бичлэгийн зөвшөөрлийг гэрээнд ерөнхийд нь авчээ",
        explain: "Хүүхдийн зураг, бичлэгийг сурталчилгаанд ашиглахад өөрийнх нь ч, эцэг, эх, асран хамгаалагч, харгалзан дэмжигчийнх нь ч зөвшөөрөл хэрэгтэй, үгүй бол торгуультай гэж хуульд заасан. Зорилго, хугацаагаа хэлээгүй ерөнхий зөвшөөрөл хангалтгүй байж болно.",
        advice: "Хаана, ямар зорилгоор, хэр удаан ашиглахаа бичсэн тусдаа зөвшөөрөл аваарай.",
        text: (_, c) => `${c.B.N} суралцагчийн зураг, бичлэгийг зөвхөн тухай бүр бичгээр авсан зөвшөөрлийн дагуу ашиглана. Зөвшөөрлөө цуцалбал цаашид ашиглахгүй.`,
        law: ["L12695-6.20#3.2", "L16390288615991-8.2.1", "L16390288615991-8.2.4"],
      },
    ],
  };
})();

const SWITCH: Topic = {
  ...CHANGE,
  label: "Багш, хуваарь, нөхцөл өөрчлөх",
  find: "Who may change the teacher, timetable, place, group, programme, form of teaching or any other term after signing, and how. A rise of the fee belongs to raise; lessons that are dropped, put off or moved online because of an outside event to off.",
  note: undefined,
  law: undefined,
  also: "багш солих хуваарь байр анги нийлүүлэх өөрчлөх",
  rules: [
    {
      id: "alone",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "alone") && f.theirs() && !f.mine(),
      title: "Багш, хуваарь, нөхцөлийг дангаараа өөрчилж болохоор байна",
      explain: `Таны сонгосон багш, цаг, бүлэг өөр болсон ч та зөвшөөрсөн мэт болно. ${STANDARD}`,
      advice: "Чухал зүйлсээ (багш, цаг, байр, бүлгийн хүний тоо) нэрлээд, солих бол таны зөвшөөрлийг авахаар засуулаарай.",
      text: (_, c) => `${c.B.N} багш, хуваарь, хичээл орох байр, бүлгийг өөрчлөх бол ${c.A.d} ____ хоногийн өмнө мэдэгдэж, зөвшөөрлийг нь авна. ${c.A.N} зөвшөөрөөгүй бол сургалтаас гарч, ороогүй хичээлийн төлбөрийг буцаан авч болно.`,
      law: ["202.2.4"],
    },
  ],
};

export const SCHOOL: CheckDef = {
  key: "school",
  what: "A kindergarten, school, college, university, training centre, driving school or private teacher teaches a person for a fee; also the contract of a school with the parents.",
  topics: [PROGRAM, FEE, LEAVE, OFF, MISSED, UNPAID, RAISE, EXTRAS, SEAT, HARM, DAMAGE, PICKUP, CERT, DISCOUNT, LICENCE, SWITCH, OUT, HELD, IMAGE],
  without: ["locked", "assign"],
  before: [
    { text: "Цэцэрлэг, сургууль, коллеж, их дээд сургууль бол сургалтын зөвшөөрлийг нь үзээрэй. Хуулиар эцэг, эх, асран хамгаалагч үүнтэй танилцах эрхтэй.", law: ["L16759958962301-40.1.5", "L16759958962301-19.2"], only: "a" },
    { text: "Хичээл орох байр, хоолны газар, ариун цэврийн өрөөг өөрөө очиж үзээд, багштай нь уулзаарай. Боломжтой бол туршилтын хичээлд суугаарай.", only: "a" },
    { text: "Цэцэрлэг, сургуулийн эцэг, эхтэй хийх гэрээний загварыг төрийн байгууллага баталдаг. Танд өгсөн гэрээ тэр загвараас юугаараа өөр болохыг асуугаарай.", law: ["L16759958962301-40.3"], only: "a" },
    { text: "Суралцагч 14 нас хүрээгүй бол эцэг, эх, асран хамгаалагч нь түүний нэрийн өмнөөс гэрээ хийнэ. 14-өөс 18 хүртэлх насны суралцагч өөрөө зурах бол эцэг, эх, харгалзан дэмжигчийнх нь бичгээр өгсөн зөвшөөрөл хэрэгтэй.", law: ["16.2", "17.2", "18.3"] },
  ],
};
