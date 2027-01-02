import { percent } from "@/lib/bichuuleh/text";
import { ASSIGN, CHANGE, END, LIABILITY, LOCKED, PRICE, REFUND, SILENCE, STANDARD, TERM } from "@/lib/geree/check/topics/general";
import type { CheckCtx, CheckDef, Facts, Topic } from "@/lib/geree/check/types";

/**
 * Үйлчилгээ үзүүлэх гэрээ: хуулиар «хөлсөөр ажиллах гэрээ» (Иргэний хууль 359–368). `a` — үйлчлүүлэгч, `b` — үйлчилгээ үзүүлэгч.
 * Фитнесс, клубын гишүүнчлэл, зураг авалт, арга хэмжээ, сурталчилгаа, зөвлөх, цэвэрлэгээ, харуул хамгаалалт энд орно. Ямар
 * үйлчилгээ болохыг `scope` сэдвээс уншина.
 *
 * Хэрэглэгчийн эрхийг хамгаалах тухай хууль зөвхөн хувийн хэрэгцээнд авсан үйлчилгээнд хамаарна. Үүнийг гэрээнээс баттай мэдэх
 * боломжгүй тул тайлбар бүрт нөхцөлийг нь хэлнэ.
 */
const cust = (c: CheckCtx) => c.me === "a";
const kind = (c: CheckCtx, ...v: string[]) => c.found("scope").some((f) => f.is("kind", ...v));
const PRIVATE = "Үйлчилгээг хувийн хэрэгцээндээ авч байгаа бол";

/** Урьдчилгаа нийт хөлсний хэдэн хувь вэ. Сарын хөлстэй бол дүнгээр нь бодохгүй */
const share = (f: Facts, c: CheckCtx): number | null => {
  const total = c.found("price").filter((p) => p.is("how", "once")).map((p) => p.num("sum")).find((n) => n !== null && n > 0) ?? null;
  const sum = f.num("sum");
  return f.num("share") ?? (sum !== null && total !== null ? Math.round((sum / total) * 100) : null);
};

/** Үйлчилгээ эхлэхээс өмнө төлөх бүх хэсэг */
const early = (c: CheckCtx) => {
  const list = c.found("pay").filter((f) => f.is("stage", "ahead", "part"));
  return { list, all: list.some((f) => f.is("stage", "ahead")), total: list.reduce((n, f) => n + (share(f, c) ?? 0), 0) };
};

const SCOPE: Topic = {
  id: "scope",
  label: "Үзүүлэх үйлчилгээ",
  find: "What service is to be given: the clause that names the service, and any list, programme, package or attachment that says how much, how often and where. One entry.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Ямар үйлчилгээ",
      ask: "what kind of service it is",
      options: [
        { id: "member", label: "Фитнесс, клубын гишүүнчлэл", ask: "membership of a gym, sports or other club, or a package of visits or classes" },
        { id: "photo", label: "Зураг, бичлэг хийх", ask: "photo or video shooting, also at a wedding or another event" },
        { id: "event", label: "Арга хэмжээ", ask: "a host, music, decoration, a hall or organising of an event" },
        { id: "ad", label: "Зар сурталчилгаа", ask: "advertising: making or publishing advertisements, influencer posts, running a page" },
        { id: "consult", label: "Зөвлөх, бүртгэл", ask: "consulting, advice, accounting or another office service" },
        { id: "clean", label: "Цэвэрлэгээ, гэр ахуй", ask: "cleaning or another service in the customer's home or office" },
        { id: "guard", label: "Харуул хамгаалалт", ask: "guarding of a building or property, or protection of a person or an event" },
        { id: "other", label: "Бусад", ask: "any other service" },
      ],
    },
    {
      id: "list",
      kind: "choice",
      label: "Хэр тодорхой бичсэн",
      ask: "whether the contents of the service are written out",
      options: [
        { id: "listed", label: "Нэг бүрчлэн, эсвэл хавсралтаар", ask: "the contract says what is included, how many times, hours, posts or visits, or names an attached list, programme or package" },
        { id: "general", label: "Ерөнхий нэрээр", ask: "only a general name of the service, with no amount, no list and no attachment" },
      ],
    },
  ],
  also: "жагсаалт багц хөтөлбөр хэдэн удаа",
  rules: [
    {
      id: "general",
      level: "care",
      when: (f) => f.is("list", "general"),
      title: "Юу хийхийг ерөнхий нэрээр бичжээ",
      explain: (_, c) =>
        cust(c)
          ? "Юуг, хэдэн удаа, хаана үзүүлэхийг бичээгүй бол дутуу хийснийг нотлоход хэцүү. «Энэ үнэд ороогүй» гэж нэмэлт мөнгө нэхэх шалтаг ч болж болзошгүй."
          : "Хөлсөнд юу орсныг бичээгүй бол үйлчлүүлэгч нэмэлт ажил үнэгүй хийлгэхийг хүсэж, төлбөрөө саатуулж болзошгүй.",
      advice: "Үйлчилгээг нэг бүрчлэн, тоо, давтамж, газар, цагтай нь жагсааж, гэрээнд хавсаргаарай.",
      text: (_, c) => `${c.B.N} хавсралтад нэр, тоо, давтамж, газар, цагаар нь жагсаасан үйлчилгээг үзүүлнэ. Жагсаалтад ороогүй үйлчилгээг талууд хөлсийг нь урьдчилан бичгээр тохиролцсоны дараа үзүүлнэ.`,
    },
    {
      id: "guard",
      level: "care",
      when: (f) => f.is("kind", "guard"),
      title: "Хамгаалалтын гэрээнд хуулиар заавал бичих зүйлс бий",
      explain:
        "Харуул хамгаалалтын байгууллагатай байгуулах гэрээнд бүртгэлийн дугаар, хамгаалалтын төрөл, ашиглах хэрэгсэл, харуулын тоо, ажиллах нөхцөл, объектод нэвтрэх, гарах журам, хугацаа, хөлс, талуудын эрх, үүрэг, хариуцлага, цуцлах нөхцөл, байгуулсан өдрийг бичнэ. Хүн, арга хэмжээг хамгаалуулах гэрээг бичгээр, эсвэл цахимаар хийж, тусгай зөвшөөрлийн дугаар, огноо, хамгаалалтын төрөл, хийх ажил, хэрэгсэл, хамгаалагчийн тоо, ажиллах нөхцөл, хамгаалалтын журам, хамгаалагч өөрөө гэмтвэл яахыг бичнэ. Эдгээр нь дутуу гэрээг хүчин төгөлдөр бус гэж тооцно гэж хуульд заасан.",
      advice: (_, c) => `Эдгээрийг нэг бүрчлэн тулгаж, дутууг нь нэмүүлээрэй.${cust(c) ? " Хамгаалалт эрхлэх тусгай зөвшөөрлийг нь бас үзээрэй." : ""}`,
      law: ["L228-5.1", "L228-8.2", "L228-8.3", "L535-5.1", "L535-8.1", "L535-8.2", "L535-8.3"],
    },
  ],
  missing: {
    title: "Ямар үйлчилгээ үзүүлэх нь тодорхой бичигдээгүй",
    why: "Юуг, хэдэн удаа, хаана, хэзээ үзүүлэх нь бичигдээгүй бол үйлчилгээ бүрэн үзүүлсэн эсэх, хөлс нь зөв эсэхийг шалгах боломжгүй болно.",
    text: (c) => `${c.B.N} хавсралтад нэр, тоо, давтамж, газар, цагаар нь жагсаасан үйлчилгээг ${c.A.d} үзүүлнэ.`,
    words: ["жагсаалт", "багц", "хөтөлбөр"],
  },
};

const FEE: Topic = {
  ...PRICE,
  label: "Үйлчилгээний хөлс",
  find: "The main fee for the service and how it is counted. One entry. When it is paid belongs to «pay», other charges to «extra», a later rise of the fee to «change».",
  fields: [
    { id: "sum", kind: "money", label: "Хөлс", ask: "the main fee in төгрөг (for one month if it is a monthly fee)" },
    {
      id: "how",
      kind: "choice",
      label: "Яаж тогтоосон",
      ask: "how the fee is fixed",
      options: [
        { id: "once", label: "Нийт дүнгээр", ask: "one sum for the whole service or the whole term" },
        { id: "month", label: "Сараар", ask: "a sum for each month" },
        { id: "unit", label: "Удаа, цаг, хүнээр", ask: "a sum for each visit, hour, post, person or other unit" },
        { id: "open", label: "Тохироогүй", ask: "no fee is set: it is to be agreed or counted later" },
      ],
    },
  ],
  rules: [
    {
      id: "open",
      level: "care",
      when: (f) => f.is("how", "open"),
      title: "Үйлчилгээний хөлсийг тохироогүй байна",
      explain: (_, c) => (cust(c) ? "Үйлчилгээг авсны дараа танаас хэдийг нэхэхийг одоо мэдэхгүй байна. Тэр үед тохиролцоход танд хэцүү байх болно." : "Ажлаа хийсний дараа хөлсөн дээрээ маргалдаж болзошгүй. Тохирсон дүнгүй бол хэдийг нэхэхээ нотлоход хэцүү."),
      advice: "Нийт дүн, эсвэл нэг удаа, нэг цагийн хөлсийг үйлчилгээ эхлэхээс өмнө тохирч бичээрэй.",
      text: "Үйлчилгээний хөлс нийт (сард, нэг удаад) ____________________ төгрөг байна. Үүнээс өөр төлбөр авахгүй.",
    },
  ],
  missing: {
    title: "Үйлчилгээний хөлс бичигдээгүй",
    why: "Хэдэн төгрөг төлөх нь бичигдээгүй бол хамгийн их маргаан дагуулдаг. Амаар тохирсон үнийг дараа нь нотлоход хэцүү.",
    text: "Үйлчилгээний хөлс нийт (сард, нэг удаад) ____________________ төгрөг байна. Үүнээс өөр төлбөр авахгүй.",
    words: ["төгрөг", "₮", "хөлс", "үнэ", "хураамж"],
  },
};

const PAY: Topic = {
  id: "pay",
  label: "Хөлс төлөх хугацаа",
  find: "When the fee is paid: before the service, each month, after it, or on some other condition; also a right of the customer to cut the fee. Make one entry for each payment.",
  fields: [
    {
      id: "stage",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when or on what condition this payment is made",
      options: [
        { id: "ahead", label: "Бүгдийг урьдчилж", ask: "the whole fee, or the fee for the whole term, is paid before the service begins" },
        { id: "part", label: "Хэсгийг урьдчилж", ask: "only a part of the whole fee (an advance) is paid before the service begins" },
        { id: "period", label: "Сар, улирал бүр", ask: "again and again during the contract, for each month or other period" },
        { id: "after", label: "Үйлчилгээний дараа", ask: "after the service, or after a part of it, has been given or accepted" },
        { id: "third", label: "Үйлчлүүлэгч өөрөө мөнгөө авсны дараа", ask: "only after the customer has been paid by somebody else" },
        { id: "cut", label: "Үйлчлүүлэгч өөрөө суутгана", ask: "the customer alone may reduce the fee or refuse to pay if it is not satisfied (not a deduction for delay, which belongs to «penalty», and not if both parties or an expert first establish the defect)" },
      ],
    },
    { id: "share", kind: "percent", label: "Нийт хөлсний хэдэн хувь", ask: "this payment as a percentage of the whole fee" },
    { id: "sum", kind: "money", label: "Дүн", ask: "this payment in төгрөг" },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which it is paid after that event (a month is 30; 0 if at once)" },
  ],
  note: "Өөрөөр тохироогүй бол хөлсийг үйлчилгээг үзүүлсний дараа төлнө. Хэсэгчлэн, тодорхой хугацаанд төлөхөөр тохирч болно гэж хуульд заасан.",
  law: ["360.1", "360.2"],
  also: "урьдчилгаа үлдэгдэл төлөх хувь сар бүр",
  rules: [
    {
      id: "third",
      level: "care",
      when: (f, c) => !cust(c) && f.is("stage", "third"),
      title: "Таны хөлс өөр хүний төлбөрөөс хамаарахаар байна",
      explain: (_, c) => `${c.You.N} өөрөө мөнгөө авч чадахгүй бол танд ч төлөхгүй мэт бичигджээ. Ажлаа хийчихээд хөлсгүй үлдэж болзошгүй. Өөрөөр тохироогүй бол хөлсийг үйлчилгээг үзүүлсний дараа төлнө гэж хуульд заасан.`,
      advice: "Үйлчилгээ дууссанаас хойш хэд хоногийн дотор төлөхийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.A.N} хөлсийг үйлчилгээ дууссанаас хойш 10 хоногийн дотор бүрэн төлнө. Гуравдагч этгээд ${c.A.d} төлбөрөө төлөөгүй нь энэ хугацааг хойшлуулах үндэслэл болохгүй.`,
      law: ["360.1"],
    },
    {
      id: "cut",
      level: "care",
      when: (f, c) => !cust(c) && f.is("stage", "cut"),
      title: "Нөгөө тал хөлснөөс тань өөрөө суутгаж болохоор байна",
      explain: "Үйлчилгээ муу болсон эсэх, хэдийг суутгахыг нөгөө тал дангаараа шийдэхээр бичигджээ. Шалгуургүй бол хөлсөө бүтэн авах эсэх тань тодорхойгүй үлдэнэ.",
      advice: "Дутагдлыг бичгээр мэдэгдэж, эхлээд засах хугацаа өгөхөөр, суутгах хэмжээг урьдчилж тохирохоор болгуулаарай.",
      text: (_, c) => `${c.A.N} дутагдлыг ${c.B.d} бичгээр мэдэгдэж, засах 5 хоногийн хугацаа өгнө. Энэ хугацаанд засаагүй бол зөвхөн дутагдалтай хэсэгт ногдох хөлсийг багасгаж төлнө.`,
    },
    {
      id: "slow",
      level: "care",
      when: (f, c) => !cust(c) && f.is("stage", "after") && (f.num("days") ?? 0) > 30,
      title: (f) => `Хөлсөө үйлчилгээ дууссанаас хойш ${f.num("days")} хоногийн дотор авахаар байна`,
      explain: "Энэ хугацаанд бүх зардлаа та өөрөө даана. Өөрөөр тохироогүй бол хөлсийг үйлчилгээг үзүүлсний дараа төлнө гэж хуульд заасан.",
      advice: "Хугацааг богиносгох, эсвэл урьдчилгаа авахыг санал болгоорой.",
      text: (_, c) => `${c.A.N} хөлсийг үйлчилгээ дууссанаас хойш 5 хоногийн дотор төлнө.`,
      law: ["360.1"],
    },
    {
      id: "noDay",
      level: "care",
      when: (f, c) => !cust(c) && f.is("stage", "after") && f.none("days"),
      title: "Үйлчилгээний дараа хэд хоногт төлөх нь бичигдээгүй",
      explain: "Хоног нь тодорхой биш бол төлбөр хойшлоход хоцорсон эсэхийг нотлох, алданги тооцоход хэцүү.",
      advice: "Үйлчилгээ дууссанаас хойш хэд хоногийн дотор төлөхийг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} хөлсийг үйлчилгээ дууссанаас хойш 5 хоногийн дотор төлнө.`,
    },
  ],
  whole: [
    {
      id: "ahead",
      level: "care",
      // Урьдчилгааг хэд хэд хувааж бичсэн ч нийлбэрээр нь
      when: (_, c) => (cust(c) && (early(c).all || early(c).total >= 50) ? early(c).list : []),
      title: (_, c) => (early(c).all || early(c).total >= 100 ? "Бүх хөлсийг урьдчилж төлөхөөр байна" : `Урьдчилгаа нь нийт хөлсний ${percent(String(early(c).total))} хувь байна`),
      explain: "Үйлчилгээ зогсвол, эсвэл газар нь хаагдвал та мөнгөө буцааж нэхэхээс өөр аргагүй болно. Өөрөөр тохироогүй бол хөлсийг үйлчилгээний дараа төлнө, хөлсийг урьдчилж авсан байхад гэрээ цуцлагдвал түүнийг буцаан төлүүлнэ гэж хуульд заасан.",
      advice: "Сараар, эсвэл хэсэг хэсгээр төлөхийг санал болгоорой. Хөнгөлөлт авахын тулд бүгдийг нь урьдчилж төлөх бол цуцлахад хэдийг, хэзээ буцаахыг гэрээнд бичүүлээрэй.",
      text: (_, c) => `${c.A.N} хөлсийг сар бүр (хэсэг бүрийн үйлчилгээ дууссаны дараа) төлнө. Гэрээ цуцлагдвал ${c.B.n} үзүүлээгүй үйлчилгээнд ногдох хөлсийг 10 хоногийн дотор ${c.A.d} буцаан төлнө.`,
      law: ["360.1", "367.3"],
    },
  ],
  missing: {
    title: "Хөлсийг хэзээ төлөх нь бичигдээгүй",
    why: "Өөрөөр тохироогүй бол хөлсийг үйлчилгээг үзүүлсний дараа төлнө гэж хуульд заасан. Урьдчилгаа, сарын төлбөрийг зөвхөн амаар ярьсан бол маргаан гарна.",
    text: (c) => `${c.A.N} хөлсийг ____________________ (сар бүрийн ___-ны дотор, үйлчилгээ дууссанаас хойш ___ хоногийн дотор) ____________________ дансанд төлнө.`,
    law: ["360.1"],
    words: ["урьдчилгаа", "урьдчилж", "төлнө", "төлбөр"],
  },
};

const EXTRA: Topic = {
  id: "extra",
  label: "Нэмэлт төлбөр",
  find: "A charge besides the main fee: joining or card fee, overtime, travel, materials, equipment, paid boosting of posts, a fee for freezing or transfer. Make one entry for each charge, or for a clause that leaves such costs open.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Дүн нь тодорхой юу",
      ask: "whether the amount is known from the contract",
      options: [
        { id: "fixed", label: "Дүн, хувь, тариф нь бичигдсэн", ask: "a sum, a percentage or a named price list is given" },
        { id: "open", label: "Дүнгүй", ask: "the contract says that it is paid but not how much" },
        { id: "none", label: "Нэмэлт төлбөр авахгүй", ask: "the contract says that nothing more is to be paid, that it is included in the fee, or that the provider bears it" },
      ],
    },
    { id: "sum", kind: "money", label: "Дүн", ask: "the charge in төгрөг" },
  ],
  note: "Нэмэлт төлбөр бүрийг үндсэн хөлс дээр нэмж, нийт хэдийг төлөхөө урьдчилж бодоорой.",
  also: "элсэлт карт илүү цаг зам материал зардал",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f) => f.is("what", "open"),
      title: "Нэмэлт төлбөр нь хэдэн төгрөг болохыг бичээгүй",
      explain: (_, c) => (cust(c) ? "Дараа нь хэдийг ч нэхэж болзошгүй, та татгалзахад хэцүү болно." : "Дүнг нь урьдчилж хэлээгүй бол үйлчлүүлэгч төлөхөөс татгалзаж, маргаан гарч болзошгүй."),
      advice: "Дүн, эсвэл дээд хэмжээг нь бичүүлж, түүнээс хэтрэх бол урьдчилж бичгээр тохирдог болгоорой.",
      text: (_, c) => `Үндсэн хөлснөөс гадуурх зардал нийт ____________________ төгрөгөөс хэтрэхгүй. Хэтрэх бол ${c.B.n} урьдчилан ${c.A.abl} бичгээр зөвшөөрөл авна. Зөвшөөрөл аваагүй зардлыг ${c.A.n} төлөхгүй.`,
    },
  ],
  missing: {
    title: "Нэмэлт төлбөр гарах эсэх бичигдээгүй",
    why: (c) => (cust(c) ? "Зам, материал, илүү цаг, карт зэргийн мөнгийг дараа нь тусад нь нэхэх нь элбэг. Үндсэн хөлсөнд бүгд орсон эсэхийг асуугаарай." : "Зам, материал, илүү цагийн зардлыг хэн даахыг бичээгүй бол та өөрөө даахаар болж болзошгүй."),
    text: (c) => (cust(c) ? "Үйлчилгээний хөлсөнд зам, материал, илүү цаг зэрэг бүх зардал орсон байна. Үүнээс өөр төлбөр авахгүй." : `Зам, материал, илүү цагийн зардлыг ${c.A.n} баримтаар тусад нь төлнө. Зардлын дүнг талууд урьдчилан тохиролцоно.`),
    words: ["нэмэлт", "тусад", "элсэлт", "зардал", "илүү"],
  },
};

const SPAN: Topic = {
  ...TERM,
  label: "Үйлчилгээний хугацаа",
  find: "When the service or the membership starts and ends, or the day on which it is given. One entry. An extension by itself belongs to «renew».",
  fields: [{ id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "the length of the contract in months (a year is 12); empty if only a day or days are named" }],
  note: "Үйлчилгээний гэрээ тохирсон хугацаа дуусахад дуусгавар болно. Хугацаагүй бол талууд тохиролцож хэдийд ч дуусгаж болно гэж хуульд заасан.",
  law: ["364.1", "364.2"],
  rules: [
    {
      id: "long",
      level: "care",
      when: (f) => (f.num("months") ?? 0) > 24,
      title: "Гэрээ хоёр жилээс урт хугацаатай байна",
      explain: "Үйлчилгээг тогтмол үзүүлэх бэлэн гэрээгээр нөгөө талдаа хоёр жилээс урт хугацаагаар үүрэг хүлээлгэсэн нөхцөл хүчин төгөлдөр бус гэж хуульд заасан. Талууд тусад нь ярилцаж тохирсон нөхцөлд энэ хамаарахгүй.",
      advice: "Хугацааг нэг жил болгож, дараа нь тохиролцож сунгахаар бичүүлээрэй.",
      text: "Гэрээ 20___ оны ___ сарын ___-ны өдрөөс эхлэн 12 сар хүчинтэй. Хугацааг зөвхөн талууд бичгээр тохиролцож сунгана.",
      law: ["200.2", "202.3.1"],
    },
  ],
  missing: {
    title: "Үйлчилгээний хугацаа, өдөр бичигдээгүй",
    why: "Хэзээ эхэлж, хэзээ дуусах, аль өдөр үйлчлэх нь тодорхойгүй бол хоцорсон, дутуу үйлчилсэн эсэхийг тогтооход хэцүү.",
    text: "Үйлчилгээг 20___ оны ___ сарын ___-ны өдрөөс 20___ оны ___ сарын ___-ны өдрийг дуустал үзүүлнэ.",
    words: ["хугацаа", "өдөр", "сарын", "хүчинтэй"],
  },
};

const unused = (c: CheckCtx) => `${c.B.n} үзүүлээгүй үйлчилгээнд ногдох хөлсийг 10 хоногийн дотор ${c.A.d} буцаан төлнө`;

const BACK: Topic = {
  ...REFUND,
  find: "Whether, how much and when a fee or an advance already paid is given back if the customer stops, the contract ends or the service is not given. One missed session belongs to «missed».",
  fields: [
    { id: "who", kind: "who", label: "Хэний мөнгө", ask: "the party that paid the money" },
    {
      id: "back",
      kind: "choice",
      label: "Буцаах эсэх",
      ask: "what is given back",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "nothing is given back" },
        { id: "cut", label: "Суутгаад буцаана", ask: "less a fine, a charge or a percentage that the provider keeps" },
        { id: "rest", label: "Үлдсэн хэсгийг нь буцаана", ask: "the whole part for the time or service not yet used" },
        { id: "full", label: "Бүтнээр нь буцаана", ask: "everything that was paid" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which it is given back (a month is 30)" },
  ],
  note: "Хөлсийг урьдчилж авсан байхад гэрээ цуцлагдвал түүнийг буцаан төлүүлнэ. Хүндэтгэх шалтгаанаар цуцалсан бол үйлчилгээ үзүүлэгч цуцлах хүртэл хийсэн ажлынхаа хөлсийг авна гэж хуульд заасан.",
  law: ["367.1", "367.3"],
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => cust(c) && f.mine() && f.is("back", "never"),
      title: "Төлсөн мөнгийг буцаахгүй гэжээ",
      explain: `Хуульд үйлчилгээний хөлсийг урьдчилж авсан байхад гэрээ цуцлагдвал түүнийг буцаан төлүүлэхээр заасан. Хүндэтгэх шалтгаанаар цуцалсан бол үйлчилгээ үзүүлэгч зөвхөн тэр хүртэл хийсэн ажлынхаа хөлсийг авна. ${PRIVATE} хуулиар олгосон эрхийг дордуулсан нөхцөл хүчин төгөлдөр бус. Харин та шалтгаангүйгээр үйлчилгээг авахаас татгалзвал үйлчилгээ үзүүлэгч тохирсон хөлсөө нэхэж болох тул буцаах нөхцөлөө одоо тохирох нь чухал.`,
      advice: "Аваагүй үйлчилгээнд ногдох мөнгийг хэд хоногийн дотор буцаахыг бичүүлээрэй. Зөвшөөрөхгүй бол бүгдийг нь урьдчилж төлөхгүй байхыг бодоорой.",
      text: (_, c) => `Гэрээ цуцлагдвал ${unused(c)}.`,
      law: ["362.1", "367.1", "367.3", "HEHT-11.2"],
    },
    {
      id: "cut",
      level: "care",
      when: (f, c) => cust(c) && f.mine() && f.is("back", "cut"),
      title: "Цуцалбал төлсөн мөнгөнөөс тань суутгаж буцаахаар байна",
      explain: "Хэдийг, ямар үед суутгахыг нь шалгаарай. Хуулиар хүндэтгэх шалтгаанаар цуцалсан бол үйлчилгээ үзүүлэгч тэр хүртэл хийсэн ажлынхаа хөлсийг авна. Үйлчилгээ үзүүлэгч үүргээ биелүүлээгүйгээс болж цуцалсан, та өөрөө гэрээгээ зөрчөөгүй бол тэр хөлс нэхэх эрхээ алдана.",
      advice: "Нөгөө талын буруугаас болж цуцалбал суутгалгүй буцаахаар, бусад үед зөвхөн баримттай зардлыг суутгахаар засуулаарай.",
      text: (_, c) => `Гэрээ цуцлагдвал ${unused(c)}. ${c.B.N} үүргээ зөрчсөнөөс болж цуцлагдсан бол суутгал хийхгүй.`,
      law: ["367.1", "367.2"],
    },
    {
      id: "noTerm",
      level: "care",
      when: (f, c) => cust(c) && f.mine() && f.is("back", "cut", "rest", "full") && f.none("days"),
      title: "Мөнгийг хэзээ буцаах нь бичигдээгүй",
      explain: "Хугацаа бичээгүй бол та шаардсанаас хойш 10 хоногийн дотор буцаахаар хуульд заасан. Гэрээндээ бичүүлбэл илүү баттай.",
      advice: "Буцаах хоногийг тоогоор бичүүлээрэй.",
      text: (_, c) => `Гэрээ цуцлагдвал ${c.B.n} буцаах мөнгийг 10 хоногийн дотор ${c.A.d} шилжүүлнэ.`,
      law: ["208.3"],
    },
  ],
  missing: {
    title: "Урьдчилж төлсөн мөнгийг буцаах журам бичигдээгүй",
    why: "Хөлсийг урьдчилж авсан байхад гэрээ цуцлагдвал түүнийг буцаан төлүүлнэ гэж хуульд заасан. Гэрээнд хэдийг, хэзээ буцаахыг бичвэл маргаан гарахгүй.",
    text: (c) => `Гэрээ цуцлагдвал ${unused(c)}.`,
    law: ["367.3"],
    words: ["буцаа", "буцаж", "буцах"],
    when: cust,
  },
};

const PAUSE: Topic = {
  id: "pause",
  label: "Түр зогсоох, өөр хүнд шилжүүлэх",
  find: "The customer may freeze the membership or package for a time (illness, travel), or give it to another person; or this is forbidden. One entry for each.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Болох эсэх",
      ask: "what the contract says",
      options: [
        { id: "yes", label: "Болно", ask: "it is possible, with or without a charge" },
        { id: "no", label: "Болохгүй", ask: "it is not possible" },
      ],
    },
    {
      id: "what",
      kind: "choice",
      label: "Юуны тухай",
      ask: "what is possible or not",
      options: [
        { id: "freeze", label: "Түр зогсоох", ask: "only freezing for a time" },
        { id: "give", label: "Өөр хүнд өгөх", ask: "only giving it to another person" },
        { id: "both", label: "Хоёулаа", ask: "both freezing and giving it to another person, with the same answer" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоног", ask: "the longest time in days for which it may be frozen (a month is 30)" },
  ],
  note: "Түр зогсоох бол хэзээ, яаж мэдэгдэхийг асуугаад, хүсэлтээ мессеж, бичгээр өгч байгаарай.",
  also: "өвдсөн аялал царцаах хөлдөөх чөлөө",
  rules: [
    {
      id: "no",
      level: "care",
      when: (f, c) => cust(c) && f.is("how", "no") && !f.is("what", "give"),
      title: (f) => (f.is("what", "both") ? "Эрхээ түр зогсоох, өөр хүнд өгөх боломжгүй гэжээ" : "Эрхээ түр зогсоох боломжгүй гэжээ"),
      explain: "Өвдсөн, хол явсан үед ч хугацаа тань гүйж, төлсөн мөнгөө ашиглаж чадахгүй үлдэнэ.",
      advice: "Өвдсөн, жирэмсэлсэн, гадагш явсан үед хугацааг түр зогсоохоор засуулаарай. Үгүй бол богино хугацаагаар авахыг бодоорой.",
      text: (_, c) => `${c.A.N} өвдсөн, эсхүл өөр хүндэтгэх шалтгаантай бол гэрээний хугацааг ____ хоног хүртэл түр зогсоож болно. Зогсоосон хоногоор гэрээний хугацааг сунгана.`,
    },
    {
      id: "give",
      level: "care",
      when: (f, c) => cust(c) && f.is("how", "no") && f.is("what", "give"),
      title: "Эрхээ өөр хүнд өгөх боломжгүй гэжээ",
      explain: "Нүүх, завгүй болох зэргээр цаашид явж чадахаа больсон ч үлдсэн хугацаагаа өөр хүнд өгч чадахгүй. Тэр үед цуцалж, үлдсэн мөнгөө авах нөхцөл гэрээнд байгаа эсэхийг хараарай.",
      advice: "Үлдсэн хугацаагаа өөр хүнд нэг удаа шилжүүлж болохоор бичүүлэхийг хүсээрэй.",
      text: (_, c) => `${c.A.N} гэрээний үлдсэн хугацааг өөр хүнд нэг удаа нэмэлт төлбөргүй шилжүүлж болно. Шилжүүлэх хүнийхээ нэр, утсыг ${c.B.d} бичгээр мэдэгдэнэ.`,
    },
  ],
  missing: {
    title: "Өвдөх, явах үед эрхээ түр зогсоож болох эсэх бичигдээгүй",
    why: "Урт хугацааны эрх авсан хүн дундуур нь өвдөх, явах нь элбэг. Бичээгүй бол ашиглаагүй хугацаагаа нөхөж авахад хэцүү.",
    text: (c) => `${c.A.N} өвдсөн, эсхүл өөр хүндэтгэх шалтгаантай бол гэрээний хугацааг ____ хоног хүртэл түр зогсоож болно. Зогсоосон хоногоор гэрээний хугацааг сунгана.`,
    words: ["түр зогсоо", "царцаа", "хөлдөө", "чөлөө"],
    when: (c) => cust(c) && kind(c, "member"),
  },
};

const ALTER: Topic = {
  ...CHANGE,
  label: "Үнэ, нөхцөлийг өөрчлөх",
  find: "A party may change the fee, the timetable, the place, the contents or another term after signing, or the contract says how it may be changed. Moving or cancelling one appointment, or the day of one post, belongs to «missed», another person doing the work to «staff». A new fee that applies only to a new or extended contract is not a change.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг өөрчлөх",
      ask: "what may be changed",
      options: [
        { id: "price", label: "Үнэ, хөлс", ask: "the fee or price" },
        { id: "service", label: "Үйлчилгээ, цаг, газар", ask: "the contents, amount, timetable or place of the service" },
        { id: "other", label: "Бусад нөхцөл, дүрэм", ask: "other terms, the rules, or the contract in general" },
      ],
    },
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
  rules: [
    {
      id: "price",
      level: "care",
      when: (f, c) => cust(c) && f.is("how", "alone") && f.is("what", "price") && f.theirs() && !f.mine(),
      title: "Нөгөө тал үнээ дангаараа нэмж болохоор байна",
      explain: `Гэрээний дундуур үнэ нэмэгдсэн ч та төлсөөр байхаар бичигджээ. ${STANDARD}`,
      advice: "Гэрээний хугацаанд үнэ тогтмол байхаар, эсвэл үнэ нэмбэл та торгуульгүй цуцалж болохоор засуулаарай.",
      text: (_, c) => `Үйлчилгээний хөлс гэрээний хугацаанд өөрчлөгдөхгүй. ${c.B.N} хөлсийг нэмэх саналтай бол 30 хоногийн өмнө мэдэгдэх бөгөөд зөвшөөрөхгүй бол ${c.A.n} анз төлөхгүйгээр гэрээг цуцалж, үзүүлээгүй үйлчилгээнд ногдох хөлсөө буцаан авна.`,
      law: ["202.2.7"],
    },
    {
      id: "alone",
      level: "care",
      when: (f, c) => cust(c) && f.is("how", "alone") && !f.is("what", "price") && f.theirs() && !f.mine(),
      title: "Нөгөө тал үйлчилгээ, нөхцөлөө дангаараа өөрчилж болохоор байна",
      explain: `Таны төлсөн цагийн хуваарь, газар, үйлчилгээ өөр болж болзошгүй. ${STANDARD}`,
      advice: "Өөрчлөлт танд тохирохгүй бол та торгуульгүй цуцалж, үлдсэн мөнгөө авахаар бичүүлээрэй.",
      text: (_, c) => `${c.B.N} үйлчилгээний агуулга, цаг, газар, дүрмээ өөрчлөх бол 14 хоногийн өмнө мэдэгдэнэ. Зөвшөөрөхгүй бол ${c.A.n} анз төлөхгүйгээр гэрээг цуцалж, үзүүлээгүй үйлчилгээнд ногдох хөлсөө буцаан авна.`,
      law: ["202.2.4"],
    },
    {
      id: "order",
      level: "care",
      when: (f, c) => !cust(c) && f.is("how", "alone") && f.theirs() && !f.mine(),
      title: "Нөгөө тал захиалга, нөхцөлийг дангаараа өөрчилж болохоор байна",
      explain: "Ажил нэмэгдсэн ч хөлс, хугацаа хэвээр үлдэж, та алдагдал хүлээж болзошгүй.",
      advice: "Өөрчлөлт бүрийн нэмэлт хөлс, хугацааг бичгээр тохирсны дараа л эхлэхээр засуулаарай.",
      text: (_, c) => `${c.A.N} захиалгаа өөрчлөх, нэмэх бол талууд нэмэлт хөлс, хугацааг урьдчилан бичгээр тохиролцоно. Тохиролцох хүртэл ${c.B.n} нэмэлт ажлыг эхлэхгүй.`,
    },
  ],
};

const MISSED: Topic = {
  id: "missed",
  label: "Товлосон цаг, өдрийг цуцлах, хойшлуулах",
  find: "What happens when one appointment, class, shooting day or event (also the day on which a post is published) is missed, cancelled or moved by a party: is the money lost, is another time given. Make one entry for each party. Ending the whole contract belongs to «end» or «locked».",
  fields: [
    { id: "who", kind: "who", label: "Хэн цуцалбал", ask: "the party that misses, cancels or moves it" },
    {
      id: "effect",
      kind: "choice",
      label: "Юу болох",
      ask: "what follows",
      options: [
        { id: "lost", label: "Мөнгө буцахгүй, бүтэн төлнө", ask: "the visit or the money for it is lost, or the full fee is still due" },
        { id: "part", label: "Хэсгийг нь төлнө", ask: "only a part of the fee is lost or due" },
        { id: "again", label: "Өөр цаг өгнө, мөнгийг нь буцаана", ask: "another time is given without extra pay, or the money for it is given back" },
        { id: "free", label: "Үр дагаврыг бичээгүй", ask: "the party may cancel or move it, and nothing is said about another time or money" },
      ],
    },
    {
      id: "early",
      kind: "choice",
      label: "Урьдчилж мэдэгдвэл",
      ask: "whether telling the other party in time avoids the consequence",
      options: [
        { id: "ok", label: "Алдагдалгүй цуцална", ask: "the clause names a time (hours or days before) until which the party may cancel or move it without losing anything" },
        { id: "no", label: "Ялгаагүй", ask: "the consequence is the same even with notice" },
      ],
    },
  ],
  note: "Үйлчлүүлэгч үйлчилгээг хүлээн авах хугацааг хойшлуулсан, эсвэл хүлээн авахаас татгалзсан бол үйлчилгээ үзүүлэгч цаашдын ажлаа хийхээс татгалзаж, тохирсон хөлсөө нэхэж болно гэж хуульд заасан.",
  law: ["362.1"],
  also: "ирэхгүй хоцрох хойшлуулах товлох цаг захиалга",
  rules: [
    {
      id: "lost",
      level: "care",
      when: (f, c) => cust(c) && f.mine() && f.is("effect", "lost") && (f.none("early") || f.is("early", "no")),
      title: "Ирж чадаагүй цагийнхаа мөнгийг алдахаар байна",
      explain: "Өвдсөн, гэнэтийн хэрэг гарсан үед ч мөнгөө алдахаар байна. Үйлчлүүлэгч үйлчилгээг хүлээж авах хугацааг хойшлуулсан, татгалзсан бол үйлчилгээ үзүүлэгч тохирсон хөлсөө нэхэх эрхтэй гэж хуульд заасан. Тиймээс чөлөө авах, цаг солих нөхцөлөө гэрээндээ урьдчилж бичүүлэх нь чухал.",
      advice: "24 цагийн өмнө мэдэгдсэн, эсвэл өвдсөн бол цагаа үнэгүй шилжүүлэхээр бичүүлээрэй.",
      text: (_, c) => `${c.A.N} товлосон цагаас 24 цагийн өмнө мэдэгдсэн, эсхүл өвдсөн нь баримтаар тогтоогдсон бол ${c.B.n} өөр цагийг нэмэлт төлбөргүй олгоно.`,
      law: ["362.1"],
    },
    {
      id: "host",
      level: "care",
      when: (f, c) => cust(c) && f.theirs() && f.is("effect", "free", "lost", "part"),
      title: "Нөгөө тал товлосон өдөр, цагийг өөрөө цуцалж, өөрчилж болохоор байна",
      explain: "Оронд нь өөр цаг өгөх, мөнгийг нь буцаах талаар бичээгүй байна. Үүргийг тогтоосон хугацаанд нь, зохих ёсоор гүйцэтгэнэ, зөрчвөл учирсан хохирлыг нэхэж болно гэж хуульд заасан.",
      advice: "Нөгөө тал цуцалбал өөр цаг өгөх, эсвэл мөнгийг нь буцаахыг аль нь танд тохирохоор сонгодог болгуулаарай.",
      text: (_, c) => `${c.B.N} товлосон өдөр, цагийг цуцалбал ${c.A.G} сонголтоор өөр цаг олгох, эсхүл тухайн үйлчилгээнд ногдох хөлсийг 5 хоногийн дотор буцаан төлнө.`,
      law: ["206.1", "219.1"],
    },
    {
      id: "late",
      level: "care",
      when: (f, c) => !cust(c) && f.theirs() && f.is("effect", "free"),
      title: "Нөгөө тал товлосон өдөр, цагийг өөрөө цуцалж, өөрчилж болохоор байна",
      explain: "Та бэлтгэлээ хийж, бусад захиалгаас татгалзсан байж магадгүй. Үйлчлүүлэгч үйлчилгээг хүлээж авахаас татгалзвал үйлчилгээ үзүүлэгч тохирсон хөлсөө нэхэж болно гэж хуульд заасан ч гэрээнд тодорхой бичвэл маргаангүй.",
      advice: "Хэд хоногийн өмнө цуцалбал хэдэн хувийг төлөхийг шаталж бичүүлээрэй.",
      text: (_, c) => `${c.A.N} товлосон өдрөөс ____ хоногийн дотор цуцалбал хөлсний ____ хувийг ${c.B.d} төлнө. Түүнээс өмнө цуцалсан бол зөвхөн ${c.B.G} баримтаар нотолсон зардлыг төлнө.`,
      law: ["362.1"],
    },
  ],
  missing: {
    title: "Товлосон өдөр, цаг өөрчлөгдвөл яах нь бичигдээгүй",
    why: (c) =>
      cust(c)
        ? "Та ирж чадахгүй, эсвэл нөгөө тал цуцалбал өөр цаг өгөх үү, мөнгө буцах уу гэдэг нь тодорхойгүй байна. Үйлчлүүлэгч өөрөө хүлээж авахаас татгалзвал үйлчилгээ үзүүлэгч тохирсон хөлсөө нэхэж болно гэж хуульд заасан."
        : "Үйлчлүүлэгч сүүлийн мөчид цуцлах нь элбэг. Үйлчилгээг хүлээж авахаас татгалзсан бол тохирсон хөлсөө нэхэж болно гэж хуульд заасан ч хэдийг төлөхийг урьдчилж тохирвол маргаангүй.",
    text: (c) => `Товлосон өдөр, цагийг өөрчлөх тал ____ цагийн өмнө нөгөө талдаа мэдэгдэнэ. ${c.B.N} цуцалсан бол өөр цаг олгох, эсхүл тухайн үйлчилгээнд ногдох хөлсийг буцаан төлнө. ${c.A.N} хугацаанд нь мэдэгдээгүй бол тухайн үйлчилгээний хөлсний ____ хувийг төлнө.`,
    law: ["362.1"],
    words: ["товло", "хойшл", "ирээгүй", "ирэхгүй", "цагийн өмнө"],
  },
};

const RESULT: Topic = {
  id: "result",
  label: "Амласан үр дүн",
  find: "What the contract says about a result of the service: lost weight, sales, followers, views, a won tender, and so on; that it is promised, or that no result is promised.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Юу гэж бичсэн",
      ask: "what is said about the result",
      options: [
        { id: "promised", label: "Тодорхой үр дүн амласан", ask: "a named result or number is promised" },
        { id: "denied", label: "Үр дүн амлахгүй", ask: "the provider says that it does not answer for any result" },
      ],
    },
  ],
  note: "Амласан үр дүнг яаж хэмжихийг, хүрээгүй бол хөлс яах болохыг тохироод авбал маргаан гарахгүй.",
  also: "жин борлуулалт дагагч үзэлт амлалт",
  rules: [
    {
      id: "denied",
      level: "care",
      when: (f, c) => cust(c) && f.is("how", "denied"),
      title: "Үр дүнг хариуцахгүй гэж бичжээ",
      explain: `Үр дүн хүнээс, зах зээлээс ч хамаардаг тул ийм заалт өөрөө буруу биш. Харин амаар, зар дээрээ үр дүн амласан бол гэрээнээс тэр амлалт харагдахгүй болно. ${PRIVATE} үйлчилгээний талаар танд худал мэдээлэл өгөхийг хуулиар хориглосон.`,
      advice: "Танд амласан зүйлээс юуг нь, хэдэн удаа, хэзээ хийхийг гэрээнд бичүүлээрэй. Амласан зар, мессежийг нь хадгалаарай.",
      text: (_, c) => `${c.B.N} ____________________ ажлыг ____ удаа, 20___ оны ___ сарын ___-ны дотор хийж, явцын тайланг сар бүр ${c.A.d} өгнө.`,
      law: ["HEHT-12.8"],
    },
    {
      id: "promised",
      level: "care",
      when: (f, c) => !cust(c) && f.is("how", "promised"),
      title: "Та тодорхой үр дүн гаргахаар үүрэг хүлээжээ",
      explain: "Үр дүн таны ажлаас гадна үйлчлүүлэгч, зах зээлээс ч хамаардаг. Хүрэхгүй бол та үүргээ зөрчсөнд тооцогдож, хөлсөө авч чадахгүй, хохирол нэхэгдэж болзошгүй. Үүргээ зөрчсөн тал учруулсан хохирлоо хариуцна гэж хуульд заасан.",
      advice: "Үр дүнгийн оронд өөрийн хийх ажил, тоо, хугацаагаа бичүүлээрэй.",
      text: (_, c) => `${c.B.N} хавсралтад заасан ажлыг мэргэжлийн түвшинд, хугацаанд нь хийнэ. Борлуулалт, үзэлт зэрэг үр дүн нь ${c.B.G} үүрэгт хамаарахгүй.`,
      law: ["219.1"],
    },
  ],
};

const redo = (c: CheckCtx) =>
  `${c.A.N} дутагдлыг ${c.B.d} бичгээр мэдэгдэнэ. ${c.B.N} мэдэгдсэнээс хойш ____ хоногийн дотор дутагдлыг үнэгүй засах, эсхүл үйлчилгээг дахин үзүүлнэ. Энэ хугацаанд засаагүй бол ${c.B.n} хоцорсон хоног тутамд үйлчилгээний үнийн дүнгийн 0,1 хувийн алданги төлж, ${c.A.n} хөлсийг учирсан хохирлын хэмжээгээр багасгаж төлнө.`;

const QUALITY: Topic = {
  id: "quality",
  label: "Чанаргүй үйлчилгээг засах",
  find: "What happens if the service is bad or incomplete: done again, price lowered, or no complaint accepted; within how many days a complaint is made and answered. Injury and lost things belong to «harm».",
  fields: [
    {
      id: "fix",
      kind: "choice",
      label: "Муу болбол",
      ask: "what the customer gets",
      options: [
        { id: "again", label: "Үнэгүй засна, эсвэл үнийг бууруулна", ask: "it is put right or done again free of charge, or the price is lowered or given back" },
        { id: "endless", label: "Сэтгэл ханах хүртэл дахин хийнэ", ask: "it is done again without a limit, until the customer is satisfied" },
        { id: "none", label: "Гомдол хүлээж авахгүй", ask: "complaints about a bad service are not accepted at all, or nothing is done or paid for it (not if only one cause, such as breaking the rules, is left out)" },
      ],
    },
    { id: "claim", kind: "count", unit: "хоног", label: "Гомдол гаргах хугацаа", ask: "days within which the customer must complain after the service (a month is 30)" },
    { id: "days", kind: "count", unit: "хоног", label: "Засах хугацаа", ask: "days within which the provider puts it right (a month is 30)" },
  ],
  note: "Үйлчилгээг хувийн хэрэгцээндээ авсан хүн чанаргүй үйлчилгээний үнийг учирсан хохирлынхоо хэмжээгээр багасгаж төлж болно. Дутагдлыг засах хугацаа, хоцорвол төлөх анзын хэмжээг гэрээнд бичнэ гэж хуульд заасан.",
  law: ["HEHT-6.4.1", "HEHT-10.4"],
  also: "муу чанаргүй гомдол засах дутуу",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => cust(c) && f.is("fix", "none"),
      title: "Үйлчилгээ муу байсан ч гомдол хүлээж авахгүй гэжээ",
      explain: `Хуулиар үүргээ зөрчсөн тал учруулсан хохирлоо хариуцна. ${PRIVATE} чанаргүй үйлчилгээний үнийг учирсан хохирлынхоо хэмжээгээр багасгаж төлж болох бөгөөд энэ эрхийг дордуулсан нөхцөл хүчин төгөлдөр бус.`,
      advice: "Энэ заалтыг хасуулж, дутагдлыг хэд хоногт засахыг бичүүлээрэй.",
      text: (_, c) => redo(c),
      law: ["219.1", "HEHT-6.4.1", "HEHT-10.4", "HEHT-11.2", "HEHT-15.2"],
    },
    {
      id: "short",
      level: "care",
      when: (f, c) => cust(c) && !f.is("fix", "none") && f.num("claim") !== null && f.num("claim")! < 7,
      title: (f) => (f.num("claim") === 0 ? "Гомдлоо тэр даруй нь гаргахаар байна" : `Гомдлоо ${f.num("claim")} хоногийн дотор гаргахаар байна`),
      explain: `Зарим дутагдал дараа нь л мэдэгддэг. ${PRIVATE} хууль, гэрээнд өөрөөр заагаагүй үед гомдлоо зургаан сарын дотор, шууд харагдахгүй дутагдлынхыг нэг жилийн дотор гаргаж болно.`,
      advice: "Хугацааг уртасгуулах, эсвэл шууд харагдахгүй дутагдалд хамаарахгүй гэж бичүүлээрэй. Үйлчилгээг аваад л сайтар шалгаарай.",
      text: (_, c) => `${c.A.N} дутагдлын талаарх гомдлоо үйлчилгээг хүлээн авснаас хойш зургаан сарын дотор, хүлээн авах үед илрүүлэх боломжгүй байсан дутагдлын гомдлыг нэг жилийн дотор гаргана.`,
      law: ["HEHT-10.1", "349.1"],
    },
    {
      id: "noTerm",
      level: "care",
      when: (f, c) => cust(c) && f.is("fix", "again") && f.none("days"),
      title: "Дутагдлыг хэд хоногт засах нь бичигдээгүй",
      explain: `${PRIVATE} засах хугацаа, хоцорвол төлөх анзын хэмжээг гэрээнд бичнэ гэж хуульд заасан. Засах хугацаа хүндэтгэх шалтгаангүй хэтэрвэл хоног тутамд үйлчилгээний үнийн 0,1 хувийн алданги төлнө.`,
      advice: "Засах хоногийг тоогоор бичүүлээрэй.",
      text: (_, c) => redo(c),
      law: ["HEHT-6.4.1", "HEHT-10.4", "HEHT-15.2"],
    },
    {
      id: "endless",
      level: "care",
      when: (f, c) => !cust(c) && f.is("fix", "endless"),
      title: "Үйлчлүүлэгч сэтгэл ханах хүртэл үнэгүй дахин хийхээр байна",
      explain: "Хэдэн удаа засахыг хязгаарлаагүй тул ажил дуусахгүй, хөлсөө ч авч чадахгүй удаж болзошгүй.",
      advice: "Үнэгүй засах тоо, хугацааг бичүүлж, гэрээнд заасан шаардлагыг хангасан бол хүлээж авахаар болгуулаарай.",
      text: (_, c) => `${c.B.N} ${c.A.G} санал хүсэлтээр ____ удаа хүртэл үнэгүй засна. Үйлчилгээ хавсралтад заасан шаардлагыг хангасан бол ${c.A.n} хүлээн авч, хөлсийг бүрэн төлнө. Нэмэлт засварыг тусдаа хөлсөөр хийнэ.`,
    },
  ],
  missing: {
    title: "Чанаргүй, дутуу үйлчилгээг яаж засах нь бичигдээгүй",
    why: `${PRIVATE} дутагдлыг засах хугацаа, хоцорвол төлөх анзын хэмжээг гэрээнд бичнэ гэж хуульд заасан. Бичээгүй бол «боломжтой хугацаанд» засах үүрэгтэй гэсэн ерөнхий журмаар маргалдана.`,
    text: (c) => redo(c),
    law: ["HEHT-6.4.1", "HEHT-10.4", "HEHT-15.2"],
    words: ["чанар", "гомдол", "дутагдал", "доголдол", "дахин"],
    when: cust,
  },
};

const HARM: Topic = {
  id: "harm",
  label: "Гэмтэл, эд зүйл алдагдах, эвдрэх",
  find: "Who answers for injury during the service, or for things lost, stolen or broken (lockers, cloakroom, the customer's home, equipment). Make one entry for each. Freedom from liability for breaking the contract in general belongs to «liability».",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуны тухай",
      ask: "what the clause is about",
      options: [
        { id: "body", label: "Бэртэл, эрүүл мэнд", ask: "injury, illness or health" },
        { id: "things", label: "Эд зүйл", ask: "things lost, stolen, broken or damaged" },
        { id: "both", label: "Хоёулаа", ask: "both, or every kind of damage" },
      ],
    },
    { id: "who", kind: "who", label: "Хэн хариуцах", ask: "the party that bears the damage; if the clause only says that one party is not responsible, then the other party" },
    {
      id: "how",
      kind: "choice",
      label: "Ямар үед",
      ask: "in which cases",
      options: [
        { id: "any", label: "Ямар ч шалтгаанаар", ask: "whatever the cause is; no exception is made for the fault of the other party" },
        { id: "fault", label: "Өөрийнх нь буруугаас болсон бол", ask: "only if that party caused it, for example by breaking the rules" },
      ],
    },
  ],
  note: "Бусдын эрүүл мэнд, эд хөрөнгөд буруутай үйлдлээрээ хохирол учруулсан нь түүнийгээ арилгана. Компанийн ажилтан ажлаа хийж байхдаа учруулсан бол ажил олгогч нь хариуцна гэж хуульд заасан.",
  law: ["497.1", "498.1"],
  also: "бэртэл гэмтэл осол хулгай алдах эвдрэх шүүгээ",
  rules: [
    {
      id: "body",
      level: "care",
      when: (f, c) => cust(c) && f.mine() && f.is("how", "any") && f.is("what", "body", "both"),
      title: "Бэртэл гэмтлийг шалтгаанаас үл хамааран та хариуцахаар байна",
      explain: (_, c) =>
        `Тоног төхөөрөмж эвдэрхий, ажилтны заавар буруу байсан ч хохирол танд үлдэх мэт бичигджээ. ${kind(c, "member") ? "Спортын заал, тоног төхөөрөмж аюулгүй байдлын шаардлага хангасан байна гэж хуульд заасан. " : ""}Хуулиар бусдын эрүүл мэнд, эд хөрөнгөд буруутай үйлдлээрээ хохирол учруулсан нь түүнийгээ арилгана. ${PRIVATE} энэ эрхийг дордуулсан нөхцөл хүчин төгөлдөр бус.`,
      advice: "Нөгөө талын байр, тоног төхөөрөмж, ажилтны буруугаас болсон гэмтлийг нөгөө тал хариуцахаар засуулаарай. Осол гарвал зураг, эмнэлгийн баримтаа аваарай.",
      text: (_, c) => `${c.B.N} байр, тоног төхөөрөмж, ажилтныхаа буруугаас ${c.A.G} эрүүл мэнд, эд хөрөнгөд учирсан хохирлыг хариуцна. ${c.A.N} дүрэм, зааврыг зөрчсөнөөс өөрөө гэмтсэн бол энэ хамаарахгүй.`,
      law: ["497.1", "498.1", "HEHT-5.4", "HEHT-11.2", "L17140722827531-36.1"],
    },
    {
      id: "things",
      level: "care",
      when: (f, c) => cust(c) && f.mine() && f.is("how", "any") && f.is("what", "things"),
      title: "Эд зүйл тань алдагдсан, эвдэрсэн ч нөгөө тал хариуцахгүй гэжээ",
      explain: `Нөгөө талын цоож эвдэрхий, ажилтан нь болгоомжгүй байснаас болсон ч танд үлдэх мэт бичигджээ. Хуулиар бусдын эд хөрөнгөд буруутай үйлдлээрээ хохирол учруулсан нь түүнийгээ арилгана. ${PRIVATE} энэ эрхийг дордуулсан нөхцөл хүчин төгөлдөр бус.`,
      advice: "Нөгөө талын буруугаас алдагдсан, эвдэрсэн зүйлийг нөгөө тал төлөхөөр засуулаарай. Үнэтэй зүйлээ авч явахгүй, үлдээхгүй байх нь дээр.",
      text: (_, c) => `${c.B.N} өөрийн, эсхүл ажилтныхаа буруугаас ${c.A.G} эд зүйл алдагдсан, эвдэрсэн бол хохирлыг нөхөн төлнө.`,
      law: ["497.1", "498.1", "HEHT-5.4", "HEHT-11.2"],
    },
    {
      id: "host",
      level: "care",
      when: (f, c) => !cust(c) && f.mine() && f.is("how", "any"),
      title: "Ямар ч гэмтэл, алдагдлыг та хариуцахаар байна",
      explain: "Үйлчлүүлэгч өөрөө, эсвэл өөр хүн буруутай байсан ч та төлөх мэт бичигджээ. Хохирол өөрийнх нь буруугаас болоогүйг нотолсон хүн, хуульд заасан тусгай тохиолдлоос бусад үед, хариуцлагаас чөлөөлөгдөнө гэж хуульд заасан.",
      advice: "Зөвхөн таны, эсвэл ажилтны тань буруугаас болсон хохирлыг хариуцахаар засуулаарай.",
      text: (_, c) => `${c.B.N} зөвхөн өөрийн, эсхүл ажилтныхаа буруугаас учирсан хохирлыг хариуцна.`,
      law: ["497.2"],
    },
  ],
  missing: {
    title: "Гэмтэл, эвдрэл, алдагдлыг хэн хариуцах нь бичигдээгүй",
    why: "Бичээгүй ч бусдын эрүүл мэнд, эд хөрөнгөд буруутай үйлдлээрээ хохирол учруулсан нь түүнийгээ арилгана гэж хуульд заасан. Хэрхэн мэдэгдэж, хэд хоногт төлөхийг тохирвол маргаан багасна.",
    text: (c) => `${c.B.N} өөрийн, эсхүл ажилтныхаа буруугаас ${c.A.G} эрүүл мэнд, эд хөрөнгөд учирсан хохирлыг 10 хоногийн дотор нөхөн төлнө. Осол, эвдрэл гарвал талууд тэр даруй хамтран акт үйлдэнэ.`,
    law: ["497.1"],
    words: ["гэмт", "бэрт", "осол", "эвдэр", "алдагд", "хохирол"],
    when: (c) => kind(c, "member", "clean", "guard"),
  },
};

const STAFF: Topic = {
  id: "staff",
  label: "Хэн үйлчлэх",
  find: "Who personally gives the service (a named trainer, photographer, consultant, influencer) and whether the provider may send another person or company instead.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Өөр хүн орж болох уу",
      ask: "whether somebody else may do it",
      options: [
        { id: "free", label: "Асуухгүйгээр сольж болно", ask: "the provider may replace the person or use others without asking the customer" },
        { id: "ask", label: "Зөвшөөрлөөр солино", ask: "only with the customer's consent" },
        { id: "self", label: "Заасан хүн өөрөө", ask: "only the named person or the provider itself" },
      ],
    },
  ],
  note: "Өөрөөр тохироогүй бол үйлчилгээ үзүүлэгч ажлаа өөрөө биечлэн гүйцэтгэж, бусдад шилжүүлэхгүй. Бусдаар гүйцэтгүүлсэн бол тэр хүний учруулсан хохирлыг бүрэн хариуцна гэж хуульд заасан.",
  law: ["219.5", "361.1"],
  also: "багш зурагчин ажилтан солих туслан",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => cust(c) && f.is("how", "free"),
      title: "Үйлчлэх хүнийг танаас асуухгүйгээр сольж болохоор байна",
      explain: "Таны сонгосон багш, зурагчин зэрэг хүний оронд өөр хүн ирж болзошгүй. Өөрөөр тохироогүй бол үйлчилгээ үзүүлэгч ажлаа биечлэн гүйцэтгэнэ. Бусдаар гүйцэтгүүлсэн ч тэр хүний учруулсан хохирлыг үйлчилгээ үзүүлэгч бүрэн хариуцна гэж хуульд заасан.",
      advice: "Танд хэн үйлчлэх нь чухал бол нэрийг нь бичүүлж, солих бол таны зөвшөөрлийг авахаар засуулаарай.",
      text: (_, c) => `Үйлчилгээг ____________________ (овог, нэр) өөрөө үзүүлнэ. ${c.B.N} түүнийг солих бол урьдчилан ${c.A.abl} зөвшөөрөл авна. ${c.A.N} зөвшөөрөөгүй бол анз төлөхгүйгээр гэрээг цуцалж, үзүүлээгүй үйлчилгээнд ногдох хөлсөө буцаан авна.`,
      law: ["219.5", "361.1"],
    },
  ],
};

const IMAGE: Topic = {
  id: "image",
  label: "Хүний зураг, бичлэгийг ашиглах",
  find: "Use of a party's own face, name, voice, photos or video in advertising or on social media. Who owns the finished photos or posts belongs to «rights».",
  fields: [
    { id: "who", kind: "who", label: "Хэний зураг", ask: "the party whose face, name or video it is" },
    {
      id: "consent",
      kind: "choice",
      label: "Зөвшөөрөл",
      ask: "what the clause says about consent",
      options: [
        { id: "free", label: "Дахин асуухгүй ашиглана", ask: "it may be used, with no further question, by signing this contract" },
        { id: "ask", label: "Тухай бүр зөвшөөрөл авна, хориглоно", ask: "only with separate consent each time, or not at all" },
      ],
    },
  ],
  note: "Хүний дүрсийг зөвшөөрөлгүй нийтэлснээс хохирсон бол арилгуулахаар шаардаж болно. Сурталчилгаанд хүнийг харуулах бол зөвшөөрлийг нь урьдчилж авна гэж хуульд заасан.",
  law: ["21.5", "L259-23.1"],
  also: "зураг бичлэг нүүр нэр постер",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f) => f.mine() && f.is("consent", "free"),
      title: "Таны зураг, бичлэгийг дахин асуухгүйгээр ашиглахыг зөвшөөрүүлж байна",
      explain: (_, c) =>
        `Гарын үсэг зурснаар та зөвшөөрсөн болно. Сурталчилгаанд хүнийг харуулахад урьдчилж зөвшөөрөл авна, хувийн мэдээллээ ашиглуулах зөвшөөрлөө хэдийд ч цуцалж болно гэж хуульд заасан.${cust(c) ? "" : " Харин өөрийгөө дүрслүүлсний төлөө хөлс авсан хүний зөвшөөрөл шаардагдахгүй гэж иргэний хуульд бий. Тиймээс хаана, хэдий хугацаанд ашиглахыг гэрээндээ хязгаарлах нь чухал."}`,
      advice: "Хаана, хэр удаан, ямар зургийг ашиглахыг нэрлүүлж бичүүлээрэй. Хүсэхгүй бол энэ заалтыг хасуулахыг хүсээрэй.",
      text: (_, c) => `${c.You.N} ${c.Me.G} зураг, бичлэг, нэрийг сурталчилгаанд ашиглах бол тухай бүр хаана, хэдий хугацаанд ашиглахаа хэлж, ${c.Me.abl} бичгээр зөвшөөрөл авна. ${c.Me.N} зөвшөөрлөө хэдийд ч цуцалж болно.`,
      law: ["21.6", "L259-23.1", "L16390288615991-4.1.11", "L16390288615991-8.7"],
    },
  ],
};

const made = (c: CheckCtx) => kind(c, "photo", "ad");
const RIGHTS: Topic = {
  id: "rights",
  label: "Зураг, бичлэг, контентын эрх",
  find: "Who owns or may use the photos, videos, texts, designs or posts made under the contract, and whether the maker may show them as examples of work.",
  fields: [
    { id: "who", kind: "who", label: "Эрх хэнд байх", ask: "the party that gets the rights or may use the works freely" },
    {
      id: "show",
      kind: "choice",
      label: "Хийсэн хүн нь үзүүлж болох уу",
      ask: "whether the maker may show the works as examples",
      options: [
        { id: "yes", label: "Болно", ask: "yes" },
        { id: "no", label: "Болохгүй", ask: "no" },
      ],
    },
  ],
  note: "Захиалгаар хийсэн бүтээлийг ашиглах эрх захиалагчид байхаар гэрээнд заагаагүй бол зохиогчид нь үлдэнэ гэж хуульд заасан.",
  law: ["L16230812154721-20.3"],
  also: "зохиогчийн эрх түүхий файл ашиглах контент",
  rules: [
    {
      id: "maker",
      level: "care",
      when: (f, c) => cust(c) && f.is("who", "b"),
      title: "Бэлтгэсэн зураг, бичлэг, контентын эрх нөгөө талд үлдэхээр байна",
      explain: "Мөнгийг нь та төлсөн ч хэвлэх, засах, сурталчилгаанд ашиглах бүрдээ зөвшөөрөл авах хэрэг гарч болзошгүй. Зохиогчийн эрх эзэмшигчийн зөвшөөрөлгүйгээр бүтээлийг хуулбарлах, нийтэд түгээхийг хуулиар хориглосон.",
      advice: "Танд хэрэгтэй бүх хэлбэрээр нэмэлт төлбөргүй ашиглах эрхээ бичүүлээрэй.",
      text: (_, c) => `Хөлсийг бүрэн төлснөөр бүтээлийг хуулбарлах, нийтэд түгээх, дамжуулах, өөрчлөх зэргээр ашиглах онцгой эрх ${c.A.d} шилжинэ.`,
      law: ["L16230812154721-13.2", "L16230812154721-13.3", "L16230812154721-20.3"],
    },
    {
      id: "buyer",
      level: "care",
      when: (f, c) => !cust(c) && (f.is("who", "a") || f.is("show", "no")),
      title: (f) => (f.is("show", "no") ? "Хийсэн бүтээлээ өөрөө үзүүлж, ашиглах боломжгүй болохоор байна" : "Бүтээлийн эрх нөгөө талд шилжихээр байна"),
      explain: "Тохирсон бол үүнд буруу зүйл алга. Харин аль эрх шилжихийг нарийн бичээрэй: эрх шилжүүлэх гэрээнд тусгайлан заагаагүй эрх зохиогчид хэвээр үлдэнэ гэж хуульд заасан.",
      advice: "Эрх нь хөлсөө бүрэн авсны дараа шилжихээр, мөн ажлынхаа жишээгээр үзүүлж болохоор бичүүлээрэй.",
      text: (_, c) => `Бүтээлийг ашиглах онцгой эрх хөлсийг бүрэн төлснөөр ${c.A.d} шилжинэ. ${c.B.N} бүтээлийг өөрийн ажлын жишээ болгон үзүүлж болно.`,
      law: ["L16230812154721-36.1", "L16230812154721-36.3"],
    },
  ],
  missing: {
    title: "Зураг, бичлэг, контентыг хэн ашиглах эрхтэй нь бичигдээгүй",
    why: "Захиалгаар хийсэн бүтээлийг ашиглах эрх захиалагчид байхаар гэрээнд заагаагүй бол зохиогчид нь үлдэнэ гэж хуульд заасан. Захиалсан хүн сурталчилгаандаа ашиглах, засварлах гэхэд маргаан гарч болзошгүй.",
    text: (c) => `Бүтээлийг ашиглах онцгой эрх хөлсийг бүрэн төлснөөр ${c.A.d} шилжинэ. ${c.B.N} бүтээлийг өөрийн ажлын жишээ болгон үзүүлж болно.`,
    law: ["L16230812154721-20.3"],
    words: ["зохиогч", "оюуны", "эрх нь", "ашиглах эрх"],
    when: made,
  },
};

const POST: Topic = {
  id: "post",
  label: "Сурталчилгаа нийтлэх нөхцөл",
  find: "Rules for the advertisement or post itself: whether it is marked as advertising, how long it must stay, who answers for the truth of what it says. One entry for each rule.",
  fields: [
    {
      id: "mark",
      kind: "choice",
      label: "Сурталчилгаа гэж тэмдэглэх үү",
      ask: "what the contract says about showing that it is advertising",
      options: [
        { id: "shown", label: "Тэмдэглэнэ", ask: "it is marked as advertising or paid cooperation" },
        { id: "hidden", label: "Нууна, өөрийн сэтгэгдэл мэт бичнэ", ask: "it must not be said that it is paid, or it must look like the person's own opinion or experience and nothing says that it is marked" },
      ],
    },
    {
      id: "stay",
      kind: "choice",
      label: "Хэр удаан байх",
      ask: "how long it must stay online",
      options: [
        { id: "ever", label: "Устгахгүй, хугацаагүй", ask: "it may never be deleted or hidden, or not without permission, and no end is named" },
        { id: "days", label: "Тодорхой хугацаанд", ask: "for a named time" },
      ],
    },
    { id: "truth", kind: "who", label: "Үнэн зөвийг хэн хариуцах", ask: "the party that answers for the truth of the information in it" },
  ],
  note: "Сурталчилгаа нь сурталчилгаа гэдэг нь ойлгогдохоор, үнэн зөв байна. Интернэтийн сурталчилгаанд түгээсэн талын нэр, хаяг, утсыг бичнэ гэж хуульд заасан.",
  law: ["L259-6.1", "L259-12.2"],
  also: "пост нийтлэл устгах сурталчилгаа хаштаг",
  rules: [
    {
      id: "hidden",
      level: "limit",
      when: (f) => f.is("mark", "hidden"),
      title: "Төлбөртэй сурталчилгаа гэдгийг нуухаар бичжээ",
      explain: (_, c) =>
        `Сурталчилгаа нь сурталчилгаа гэж ойлгогдохоор байх шаардлагатай гэж хуульд заасан. Үүнийг нуусан далд сурталчилгааг захиалах, бүтээх, түгээхийг хориглодог, зөрчсөн хүн, байгууллагыг торгоно.${cust(c) ? "" : " Захиалга хууль зөрчиж байвал та захиалагчид урьдчилан мэдэгдэж, өөрчлөхгүй бол бэлтгэхээс татгалзах үүрэгтэй."}`,
      advice: "Энэ заалтыг хасуулж, нийтлэл бүрд «Сурталчилгаа» гэж тодорхой бичихээр солиулаарай.",
      text: (_, c) => `${c.B.N} нийтлэл бүрд «Сурталчилгаа» гэж тодорхой тэмдэглэж, өөрийн нэр, холбоо барих мэдээллийг бичнэ.`,
      law: ["L259-6.1", "L259-7.1", "L259-7.5", "L259-7.7", "L259-12.2", "L259-22.1", "L259-22.2", "L12695-10.1#1"],
    },
    {
      id: "ever",
      level: "care",
      when: (f, c) => !cust(c) && f.is("stay", "ever"),
      title: "Нийтлэлийг хугацаагүй устгахгүй байхаар байна",
      explain: "Нэг удаагийн хөлсөөр таны хуудсанд олон жил сурталчилгаа байх болно. Бараа нь муу болж, эсвэл компанийн нэр хүнд унасан ч та устгаж чадахгүй.",
      advice: "Хэд хоног байхыг тоогоор бичүүлж, бараа, үйлчилгээ нь муу, аюултай нь мэдэгдвэл шууд устгаж болохоор болгуулаарай.",
      text: (_, c) => `${c.B.N} сурталчилгааг нийтэлснээс хойш ____ хоног байлгана. Сурталчилсан бараа, үйлчилгээ, эсхүл мэдээлэл хууль зөрчсөн бол ${c.B.n} энэ хугацаанаас өмнө устгаж болно.`,
    },
    {
      id: "truth",
      level: "care",
      when: (f, c) => !cust(c) && f.mine("truth"),
      title: "Сурталчилгааны мэдээлэл үнэн эсэхийг та хариуцахаар байна",
      explain: "Бараа, үйлчилгээний мэдээллийг захиалагч мэддэг. Хуулиар та сурталчилгаа үнэн зөв болохыг нотлох баримтыг захиалагчаас шаардаж болно. Өгөхгүй бол гэрээг цуцалж, хохирлоо нэхэж болно.",
      advice: "Мэдээллийг захиалагч хариуцахаар засуулж, нийтлэхээсээ өмнө нотлох баримтыг нь аваарай.",
      text: (_, c) => `${c.A.N} сурталчилгаанд орох мэдээллийн үнэн зөвийг хариуцаж, ${c.B.G} шаардсан нотлох баримтыг гаргаж өгнө. Буруу мэдээллээс учирсан хохирлыг ${c.A.n} хариуцна.`,
      law: ["L259-21.1", "L259-21.6"],
    },
  ],
  missing: {
    title: "Сурталчилгаа гэж тэмдэглэх эсэх бичигдээгүй",
    why: "Сурталчилгаа нь сурталчилгаа гэж ойлгогдохоор байх шаардлагатай гэж хуульд заасан. Үүнийг нуусан далд сурталчилгааг захиалах, бүтээх, түгээхийг хориглодог.",
    text: (c) => `${c.B.N} нийтлэл бүрд «Сурталчилгаа» гэж тодорхой тэмдэглэнэ. ${c.A.N} мэдээллийн үнэн зөвийг хариуцна. Нийтлэлийг нийтэлснээс хойш ____ хоног байлгана.`,
    law: ["L259-6.1", "L259-7.5", "L259-7.7"],
    words: ["тэмдэглэ", "хаштаг", "#"],
    when: (c) => kind(c, "ad"),
  },
};

const ONLY: Topic = {
  id: "only",
  label: "Зөвхөн нэг талтай ажиллах",
  find: "A party may not work with, advertise for, or buy the same service from anybody else for a time (онцгой, зөвхөн, өрсөлдөгч).",
  fields: [
    { id: "who", kind: "who", label: "Хэнд хориглосон", ask: "the party that is bound" },
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "the number of months named in the clause (a year is 12); empty if it lasts only as long as the contract" },
    {
      id: "from",
      kind: "choice",
      label: "Хэзээнээс",
      ask: "from when these months are counted",
      options: [
        { id: "start", label: "Гэрээний хугацаанд", ask: "during the contract, or from a named day" },
        { id: "end", label: "Гэрээ дууссанаас хойш", ask: "after the contract has ended, alone or besides the time of the contract" },
      ],
    },
  ],
  note: "Ийм хориг хэдий хугацаанд, яг аль компани, ямар үйлчилгээнд хамаарахыг нэрлэж бичвэл маргаан гарахгүй.",
  also: "өрсөлдөгч онцгой бусадтай ажиллах",
  rules: [
    {
      id: "bound",
      level: "care",
      when: (f) => f.mine(),
      title: (f, c) => (cust(c) ? "Та энэ үйлчилгээг өөр газраас авч болохгүй гэжээ" : f.is("from", "end") ? `Гэрээ дууссаны дараа ч та ${f.num("months") ? `${f.num("months")} сар ` : ""}бусадтай ажиллахгүй байхаар байна` : `Та ${f.num("months") ? `${f.num("months")} сарын турш ` : ""}бусадтай ажиллахгүй байхаар байна`),
      explain: (f, c) =>
        `${cust(c) ? "Үйлчилгээ муу, үнэтэй байсан ч өөр газарт хандвал танаас мөнгө нэхэж болзошгүй." : "Энэ хугацаанд татгалзах захиалга бүр таны алдсан орлого болно. Хөлс нь үүнийг нөхөж байгаа эсэхийг бодоорой."}${f.is("from", "end") && !f.num("months") ? " Хэдий хугацаанд үргэлжлэхийг бас бичээгүй байна." : ""}`,
      advice: (_, c) => (cust(c) ? "Энэ заалтыг хасуулахыг хүсээрэй." : "Хугацааг богино, хориглох компани, барааг нэрээр нь бичүүлж, хориотой хугацаанд тусдаа хөлс авахаар ярилцаарай."),
      text: (_, c) =>
        cust(c)
          ? `${c.A.N} ижил төрлийн үйлчилгээг бусдаас авч болно.`
          : `${c.B.N} гэрээний хугацаанд дараах компани, барааны захиалга авахгүй: ____________________. Бусад захиалгыг чөлөөтэй авч болно. Үүний төлөө ${c.A.n} сард ____________________ төгрөг нэмж төлнө. Гэрээ дууссаны дараа энэ хориг үйлчлэхгүй.`,
    },
  ],
};

const HOURS: Topic = {
  id: "hours",
  label: "Ажлын цаг, дотоод журам дагах",
  find: "The person who gives the service must work like an employee: be at a set workplace during daily working hours, follow the customer's orders and internal rules, ask for leave.",
  fields: [
    {
      id: "under",
      kind: "choice",
      label: "Хэний зааврын дагуу",
      ask: "how the person works",
      options: [
        { id: "yes", label: "Нөгөө талын цаг, журам, зааврын дагуу", ask: "under the customer's daily direction, working hours or internal rules" },
        { id: "no", label: "Өөрөө цагаа зохицуулна", ask: "the person decides alone when and how to work" },
      ],
    },
  ],
  note: "Удирдлага, заавар, хяналтын доор, заасан ажлын байранд биечлэн ажиллаж, цалин хөлс авдаг харилцаанд хөдөлмөрийн гэрээ байгуулна гэж хуульд заасан.",
  law: ["HT-4.1.15", "HT-41.3"],
  also: "цагаар ажиллах ирц чөлөө хөдөлмөрийн гэрээ",
  rules: [
    {
      id: "job",
      level: "care",
      when: (f) => f.is("under", "yes"),
      title: "Гэрээ нь хөдөлмөрийн гэрээтэй төстэй байна",
      explain: (_, c) =>
        `${cust(c) ? "Үйлчилгээ үзүүлэгч хувь хүн бол" : "Та хувь хүн бол"} энэ нь чухал. Удирдлага, заавар, хяналтын доор, заасан ажлын байранд биечлэн ажиллаж, цалин хөлс авдаг бол гэрээний нэр нь өөр байсан ч хөдөлмөрийн гэрээ байгуулсанд тооцно, өөр төрлийн гэрээ байгуулахыг хориглоно гэж хуульд заасан.`,
      advice: (_, c) => (cust(c) ? "Ажилтан шиг ажиллуулах бол хөдөлмөрийн гэрээ байгуулаарай. Үйлчилгээ авах бол зөвхөн үр дүн, хугацааг тохирч, ажлын цаг, дотоод журмын заалтыг хасаарай." : "Ажилтан шиг ажиллах бол хөдөлмөрийн гэрээ байгуулахыг хүсээрэй. Тэгвэл амралт, илүү цаг, даатгалын талаарх хөдөлмөрийн хуулийн журам танд үйлчилнэ."),
      law: ["HT-4.1.15", "HT-41.3"],
    },
  ],
};

const LEAVE: Topic = {
  ...LOCKED,
  label: "Хугацаанаас өмнө болих",
  find: "A clause that forbids a party to leave the contract early, or makes that party pay or lose money for it (a fine, a fee, the rest of the term). That a fee already paid is not given back belongs to «refund».",
  fields: [
    { id: "who", kind: "who", label: "Хэнд хамаатай", ask: "the party that may not leave or must pay" },
    {
      id: "how",
      kind: "choice",
      label: "Ямар үр дагавартай",
      ask: "what the clause says",
      options: [
        { id: "banned", label: "Болих эрхгүй", ask: "the party has no right to leave early" },
        { id: "rest", label: "Үлдсэн хугацааны хөлсийг төлнө", ask: "the party must still pay the whole fee, or the fee for all the remaining time" },
        { id: "pay", label: "Торгууль, тодорхой мөнгө төлнө", ask: "the party may leave but pays a fine, a fee or a percentage, or money without saying for what" },
        { id: "real", label: "Авсан үйлчилгээ, бодит зардлыг төлнө", ask: "the party may leave and pays only for the service given so far, the costs or the damage really caused" },
      ],
    },
    { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the percentage to be paid for leaving early" },
  ],
  rules: [
    LOCKED.rules!.find((r) => r.id === "banned")!,
    {
      id: "rest",
      level: "care",
      when: (f, c) => cust(c) && f.mine() && f.is("how", "rest"),
      title: "Эрт боливол үлдсэн хугацааны хөлсийг бүтэн төлөхөөр байна",
      explain: `Үйлчлүүлэгч үйлчилгээг хүлээж авахаас татгалзвал үйлчилгээ үзүүлэгч тохирсон хөлсөө нэхэж болно гэж хуульд заасан. Харин гэнэтийн онцгой байдал үүссэн, эсвэл үргэлжлүүлэхийг шаардах боломжгүй болсон зэрэг хүндэтгэх шалтгаанаар цуцалбал зөвхөн цуцлах хүртэл хийсэн ажлын хөлсийг авна. ${STANDARD}`,
      advice: "Хүндэтгэх шалтгаантай, эсвэл нөгөө талын буруугаас болж цуцалбал энэ заалт хамаарахгүй гэж бичүүлээрэй. Бусад үед нэг сарын хөлснөөс ихгүй байхыг санал болгоорой.",
      text: (_, c) => `${c.A.N} гэрээг хугацаанаас өмнө цуцалбал нэг сарын хөлстэй тэнцэх төлбөр төлнө. Хүндэтгэн үзэх шалтгаанаар, эсхүл ${c.B.n} үүргээ зөрчсөнөөс болж цуцалсан бол ${c.A.n} зөвхөн авсан үйлчилгээний хөлсийг төлнө.`,
      law: ["202.2.10", "202.2.15", "221.1", "221.2", "362.1", "367.1"],
    },
    {
      id: "pay",
      level: "care",
      when: (f, c) => f.mine() && (f.is("how", "pay") || (!cust(c) && f.is("how", "rest"))),
      title: (f) => `Хугацаанаас өмнө боливол та ${f.num("rate") ? `${percent(String(f.num("rate")))} хувийн төлбөр` : "нэмж мөнгө"} төлөхөөр байна`,
      explain: (_, c) =>
        cust(c)
          ? `Хэдэн төгрөг болохыг урьдчилж тооцоолоорой. Нөгөө тал үүргээ зөрчсөнөөс болж цуцалсан үед ч төлөхөөр ойлгогдож болзошгүй. Хүндэтгэх шалтгаанаар цуцалбал үйлчилгээ үзүүлэгч цуцлах хүртэл хийсэн ажлынхаа хөлсийг авна гэж хуульд заасан. ${STANDARD}`
          : "Хэдэн төгрөг болохыг урьдчилж тооцоолоорой. Нөгөө тал үүргээ зөрчсөнөөс болж цуцалсан үед ч төлөхөөр ойлгогдож болзошгүй. Хуулиар хүндэтгэх шалтгаанаар цуцалсан бол та тэр хүртэл хийсэн ажлынхаа хөлсийг нэхэж болно.",
      advice: "Хүндэтгэх шалтгаантай, эсвэл нөгөө талын буруугаас болж цуцалбал энэ заалт хамаарахгүй гэдгийг бичүүлээрэй.",
      text: (_, c) => `Хүндэтгэн үзэх шалтгаанаар, эсхүл ${c.You.n} үүргээ зөрчсөнөөс болж ${c.Me.n} гэрээг цуцалсан бол ${c.Me.n} анз, торгууль төлөхгүй.`,
      law: ["202.2.10", "202.2.15", "221.1", "367.1"],
    },
  ],
};

const CLOSE: Topic = {
  ...END,
  note: "Хөлсийг сараар төлдөг бол хөлс төлсөн сарынхаа 15-ны дотор, хөлс төлөх хугацаа тохироогүй бол 14 хоногийн өмнө хөлсийг төлж цуцална гэж хуульд заасан. Нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол гэрээнээс татгалзаж болно.",
  law: ["225.1", "365.1.3", "365.1.5"],
  rules: [
    ...END.rules!,
    {
      id: "long",
      level: "care",
      when: (f) => f.mine() && f.is("ground", "free") && (f.num("notice") ?? 0) > 30,
      title: (f) => `Цуцлахаа ${f.num("notice")} хоногийн өмнө мэдэгдэхээр байна`,
      explain: (_, c) => `${cust(c) ? "Болихоор шийдсэн ч энэ хугацааны хөлсийг төлсөөр байх болно." : "Болихоор шийдсэн ч энэ хугацаанд үйлчилсээр байх болно."} Харьцуулахад, хөлсийг сараар төлдөг бол хөлс төлсөн сарынхаа 15-ны дотор цуцлахаар хуульд заасан.`,
      advice: "Мэдэгдэх хугацааг 30, эсвэл 14 хоног болгохыг санал болгоорой.",
      text: "Гэрээг цуцлах тал энэ тухайгаа нөгөө талдаа 14 хоногийн өмнө бичгээр мэдэгдэнэ.",
      law: ["365.1.3"],
    },
  ],
  missing: {
    ...END.missing!,
    why: "Хэн, ямар үед, хэд хоногийн өмнө мэдэгдэж цуцлах нь тодорхойгүй бол маргаан гарна. Хөлсийг сараар төлдөг бол хөлс төлсөн сарынхаа 15-ны дотор цуцлахаар хуульд заасан. Нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол гэрээнээс татгалзаж болно.",
    law: ["225.1", "365.1.3"],
  },
};

const FREED: Topic = {
  ...LIABILITY,
  find: "A clause that frees a party from paying for breaking the contract, or limits how much it pays. Injury and lost or broken things belong to «harm», a result that is not promised to «result».",
};
const HANDOVER: Topic = {
  ...ASSIGN,
  find: "A party may hand over the whole contract, or its right to collect the money, to a third party. Another person doing the service belongs to «staff», giving a membership to somebody else to «pause».",
};

const QUIET: Topic = {
  ...SILENCE,
  find: "Silence counts as consent to a change of the contract, a price or another term, or a notice counts as received although the party did not answer. An extension of the contract by silence belongs to «renew».",
};

export const SERVICE: CheckDef = {
  key: "service",
  what: "A contract for a service for pay: gym or club membership, photo or video shooting, events, advertising and influencer posts, consulting, cleaning, guarding. Not making, building or repairing a thing, and not travel, schools or agents.",
  topics: [SCOPE, FEE, PAY, EXTRA, SPAN, BACK, LEAVE, CLOSE, PAUSE, MISSED, ALTER, QUALITY, RESULT, HARM, STAFF, IMAGE, RIGHTS, POST, ONLY, HOURS, FREED, HANDOVER, QUIET],
  before: [
    { text: "Гарын үсэг зурахаас өмнө газар дээр нь очиж үзээд, боломжтой бол нэг удаа туршаарай. Одоо үйлчлүүлж байгаа хүмүүсээс асуугаарай.", only: "a" },
    { text: "Зар, мессеж, ярианд амласан зүйлийг дэлгэцийн зургаар хадгалж, чухлыг нь гэрээнд бичүүлээрэй.", only: "a" },
    { text: "Мөнгөө гэрээнд бичсэн хүн, байгууллагын дансанд шилжүүлж, гүйлгээний утга дээр юуны төлбөр болохыг бичээрэй.", only: "a" },
    { text: "Харуул хамгаалалт, гэрээгээр нягтлан бодох зэрэг зөвшөөрөлтэй эрхэлдэг үйлчилгээ бол зөвшөөрлийг нь үзэж, хүчинтэй хугацааг нь шалгаарай.", only: "a", law: ["L228-5.1", "L11191-18.9"] },
    { text: "14–18 насны хүүхэд өөрийн нэрээр гэрээ байгуулах бол эцэг, эх, эсвэл харгалзан дэмжигчийн бичгээр өгсөн зөвшөөрөл хэрэгтэй. Өөрийн орлогоо зарцуулах, хохиролгүй жижиг хэлцэлд энэ хамаарахгүй.", law: ["16.1", "16.2", "16.3.1", "16.3.2"] },
    { text: "Хийсэн ажил бүрээ зураг, тайлан, мессежээр баримтжуулж, үйлчлүүлэгчээр баталгаажуулж байгаарай. Хөлсөө нэхэхэд хэрэг болно.", only: "b" },
    { text: "Үйлчилгээ үзүүлэгч хувь хүн бол нийгмийн даатгалын шимтгэлийг хэн, яаж төлөхөө тохироорой. Хөлсөөр ажиллах гэрээгээр ажиллаж байгаа хүн нийгмийн даатгалд албан журмаар даатгуулна гэж хуульд заасан.", law: ["L16760148379551-7.4.10"] },
  ],
};
