import { FINES, first } from "@/lib/geree/check/topics/shared-c-ip";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";

/**
 * Зохиогчийн бүтээл, барааны тэмдэг, хүний нэр төрх, патент ашиглуулах, эрхийг нь шилжүүлэх гэрээ. `a` — эрхээ өгч байгаа зохиогч, эзэмшигч;
 * `b` — ашиглах эрх авч байгаа тал. Дөрвөн зүйл өөр хуультай: зохиогчийн эрх (L16230812154721-35–37), барааны тэмдэг (L111-16, 17),
 * патент (L16231112526381-51), мерчандайз (Иргэний хууль 338¹). Тиймээс хуулийн өгүүлбэртэй дүрэм бүр `object` сэдвээс аль нь болохыг харна;
 * аль нь болох нь тодорхойгүй бол зөвхөн хуульгүй тайлбар гарна.
 */
const COPYRIGHT = "L16230812154721";
const PATENT = "L16231112526381";
const DATA_LAW = "L16390288615991";

const kind = (c: CheckCtx, ...k: string[]) => c.found("object").some((f) => f.is("what", ...k));
const work = (c: CheckCtx) => kind(c, "work");
const sold = (c: CheckCtx) => c.found("grant").some((f) => f.is("how", "transfer"));
const sole = (c: CheckCtx) => c.found("grant").some((f) => f.is("how", "sole"));
const endless = (c: CheckCtx) => c.found("term").some((f) => f.is("end", "forever"));
const royalty = (c: CheckCtx) => c.found("price").some((f) => f.is("how", "royalty"));

/** Тэмдэг, патентаа зарчихсан бол шинэ эзэн нь хаана, юунд хэрэглэх, үлдсэн барааг яах, чанарыг хянах тухай асуулт үлдэхгүй */
const handed = (c: CheckCtx) => sold(c) && !work(c);

/** Барааны тэмдэг эзэмших эрх мөнгө төлснөөр биш, бүртгэлд өөрчлөлт оруулснаар шилждэг (L111-16.2) */
const markMoves = (c: CheckCtx) => `Барааны тэмдгийн улсын бүртгэлд өөрчлөлт оруулах хүсэлтийг ${c.B.n} төлбөрийг бүрэн төлсний дараа гаргана. Түүнээс өмнө ашиглахгүй.`;

const OBJECT: Topic = {
  id: "object",
  label: "Юуг ашиглуулах",
  find: "What the contract is about: the work, trademark, name or likeness, or invention that may be used. One entry for each such clause.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар зүйл",
      ask: "what kind of thing it is",
      options: [
        { id: "work", label: "Зохиогчийн бүтээл", ask: "a work of an author or performer: a book, text, song, recording, photo, picture, logo drawing, design, film, video, software" },
        { id: "mark", label: "Барааны тэмдэг", ask: "a trademark, brand or trade name (барааны тэмдэг, брэнд)" },
        { id: "face", label: "Хүний нэр, төрх, дуу хоолой", ask: "the name, face, image or voice of a person, used on goods or in advertising" },
        { id: "patent", label: "Шинэ бүтээл, загвар (патент)", ask: "an invention, utility model or product design protected by a patent" },
      ],
    },
  ],
  note: "Зохиогчийн эрх бүтээлийг бодит хэлбэрт оруулснаар үүсдэг. Харин барааны тэмдгийн онцгой эрх улсын бүртгэлд бүртгүүлснээр үүснэ гэж хуульд заасан.",
  law: [`${COPYRIGHT}-10.1`, "L111-12.1"],
  also: "бүтээл тэмдэг брэнд лого зураг дуу",
  rules: [
    {
      id: "face",
      level: "care",
      when: (f, c) => !first(c) && f.is("what", "face"),
      title: "Хүний нэр, төрхийг ашиглах зөвшөөрөл цуцлагдаж болно",
      explain: "Хүн хувийн мэдээллээ ашиглуулах зөвшөөрлөө хэдийд ч цуцалж болно гэж хуульд заасан. Тэгвэл хэвлэсэн сав баглаа, сурталчилгаа тань ашиглагдахгүй үлдэж болзошгүй.",
      advice: "Зөвшөөрлөө цуцалбал хэвлэсэн материал, хийсэн зардлыг яахыг урьдчилж тохироорой.",
      text: (_, c) => `${c.A.N} зөвшөөрлөө цуцлах бол энэ тухай ____ хоногийн өмнө бичгээр мэдэгдэнэ. Талууд мэдэгдэхээс өмнө үйлдвэрлэсэн бүтээгдэхүүн, гарсан зардлын талаар тусад нь тохиролцоно.`,
      law: [`${DATA_LAW}-8.7`],
    },
  ],
  missing: {
    title: "Яг юуг ашиглуулах нь тодорхой бичигдээгүй",
    why: (c) => (first(c) ? "Бүтээл, тэмдгээ нэрлээгүй бол өгөх бодолгүй байсан зүйл тань ч гэрээнд хамаарна гэж маргаж болзошгүй." : "Бүтээл, тэмдгийг нэрлээгүй бол таны авсан эрх юунд хамаарахыг нотлох хэцүү."),
    text: "Энэ гэрээгээр ашиглуулах зүйл: ____________________ (нэр, тодорхойлолт, бүртгэлийн дугаар). Зураг, жагсаалтыг гэрээнд хавсаргана.",
    words: ["бүтээл", "тэмд", "зураг", "зохиол", "дуу", "программ", "патент"],
  },
};

const GRANT: Topic = {
  id: "grant",
  label: "Ямар эрх өгөх",
  find: "What kind of right is given: the right itself is handed over for good, or only permission to use, and whether others may get the same permission. One entry for each such clause. A clause that permits use, or says that ownership does not pass, without saying whether others may use it too, does not belong here.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Эрхийн төрөл",
      ask: "which right is given",
      options: [
        { id: "transfer", label: "Эрхийг бүрмөсөн шилжүүлнэ", ask: "the right itself passes to the user: it is transferred, sold, or «becomes the property» of the user (эрх шилжүүлэх, өмч болно)" },
        { id: "sole", label: "Зөвхөн нөгөө тал ашиглана", ask: "permission to use that is given to this user only (онцгой эрх, онцгой лиценз, дангаар ашиглах)" },
        { id: "simple", label: "Өөр хүнд ч ашиглуулж болно", ask: "permission to use, and the owner may give the same permission to others (энгийн лиценз)" },
      ],
    },
  ],
  note: "Захиалгаар хийсэн бүтээлийг ашиглах онцгой эрх гэрээнд өөрөөр заагаагүй бол зохиогчид, харин захиалгаар зохиосон программынх захиалагчид үлдэнэ гэж хуульд заасан.",
  law: [`${COPYRIGHT}-20.3`, `${COPYRIGHT}-22.3`],
  also: "онцгой лиценз эрх шилжүүлэх",
  rules: [
    {
      id: "sold",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "transfer") && work(c),
      title: "Ашиглуулах биш, эрхээ бүрмөсөн шилжүүлэхээр байна",
      explain: "Дараа нь та бүтээлээ өөрөө ашиглах, өөр хүнд өгөхийн тулд нөгөө талаасаа зөвшөөрөл авах хэрэгтэй болж болзошгүй. Эрхийг хэсэгчлэн ч шилжүүлж болно, гэрээнд тусгайлан нэрлээгүй эрх зохиогчид үлдэнэ гэж хуульд заасан.",
      advice: "Шилжүүлэх эсвэл зөвхөн ашиглуулах уу гэдгээ эхлээд шийдээрэй. Шилжүүлэх бол аль эрхийг гэдгийг нэг бүрчлэн нэрлүүлээрэй.",
      text: (_, c) => `${c.A.N} бүтээлээ ашиглах дараах эрхийг ${c.B.d} олгоно: ____________________. Энд нэрлээгүй эрхийг ${c.A.n} хэвээр хадгална. ${c.A.N} бүтээлээ өөрийн ажлын танилцуулгад үзүүлж болно.`,
      law: [`${COPYRIGHT}-36.1`, `${COPYRIGHT}-36.3`],
    },
    {
      id: "given",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "transfer") && !work(c),
      title: "Ашиглуулах биш, эрхээ бүрмөсөн өгөхөөр байна",
      explain: "Дараа нь та өөрөө ч ашиглаж чадахгүй, өөр хүнд ч өгөхгүй болж болзошгүй. Ашиглуулах зөвшөөрөл өгвөл эрх тань өөрт үлдэж, хугацаа дуусахад дахин тохирч болно.",
      advice: "Бүрмөсөн өгөх бодолгүй бол зөвхөн тодорхой хугацаанд ашиглуулахаар засуулаарай.",
    },
    {
      id: "sole",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "sole"),
      title: "Зөвхөн нөгөө тал ашиглахаар байна",
      explain: "Гэрээ дуустал та өөр хүнд ашиглуулж орлого олохгүй. Нөгөө тал авчхаад ашиглахгүй байсан ч энэ хэвээр үлдэнэ.",
      advice: "Төлбөр нь үүнд тохирсон эсэхийг бодож, ашиглаж эхлэх хугацаа бичүүлээрэй.",
      text: (_, c) => `${c.B.N} гэрээ байгуулснаас хойш ____ сарын дотор ашиглаж эхлээгүй бол ${c.A.n} мөн зүйлийг бусдад ашиглуулж болно. ${c.A.N} өөрөө ашиглах эрхээ хадгална.`,
    },
  ],
  missing: {
    title: "Зөвхөн нэг тал ашиглах эсэх нь бичигдээгүй",
    why: (c) => (first(c) ? "Нөгөө тал зөвхөн өөрөө ашиглах эрхтэй гэж үзвэл та өөр хүнд ашиглуулахад маргаан гарна." : "Бичээгүй бол ижил зүйлийг өрсөлдөгч тань ч ашиглаж эхэлж болзошгүй."),
    text: (c) => `${c.B.N} энэ гэрээгээр олгосон эрхийг ____________________ (дангаараа / бусадтай зэрэгцэн) ашиглана.`,
    words: ["онцгой", "дангаар", "шилжүүл", "энгийн лиценз", "өмч"],
  },
};

const WAYS: Topic = {
  id: "ways",
  label: "Юунд, яаж ашиглах",
  find: "For which products, media or ways of use the right is given: printing, internet, advertising, goods, number of copies. One entry for each such clause.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэр өргөн",
      ask: "how wide the permitted use is",
      options: [
        { id: "named", label: "Нэрлэсэн хэлбэрээр", ask: "only the named products, media, ways or number of copies" },
        { id: "all", label: "Ямар ч хэлбэрээр", ask: "in every way or form, without a limit, also ways not known yet (бүх хэлбэрээр, хязгааргүй, аливаа зорилгоор)" },
      ],
    },
  ],
  rules: [
    {
      id: "work",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "all") && work(c),
      title: "Бүтээлийг тань ямар ч хэлбэрээр ашиглаж болохоор байна",
      explain: "Ном болгохоор өгсөн бүтээл тань кино, сурталчилгаа, бараан дээр ч нэмэлт төлбөргүй гарч болзошгүй. Гэрээнд тусгайлан нэрлээгүй эрх зохиогчид үлдэнэ гэж хуульд заасан тул хэлбэр бүрийг нэрлэх нь танд ашигтай.",
      advice: "Яг ямар хэлбэр, хэдэн хувь, хаана гарахыг нэрлүүлээрэй. Бусдад нь дараа тусад нь тохирно.",
      text: (_, c) => `${c.B.N} бүтээлийг зөвхөн дараах хэлбэрээр ашиглана: ____________________. Өөр хэлбэрээр ашиглах бол талууд нэмэлт гэрээ байгуулж, төлбөрийг тусад нь тохиролцоно.`,
      law: [`${COPYRIGHT}-36.3`, `${COPYRIGHT}-37.4`],
    },
    {
      id: "other",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "all") && !work(c),
      title: "Юунд ч ашиглаж болохоор бичигджээ",
      explain: "Таны хүсэхгүй бараа, сурталчилгаан дээр ч гарч болохоор ойлгогдоно. Нэр хүндэд тань шууд нөлөөлнө.",
      advice: "Аль бараа, үйлчилгээ, сурталчилгаанд ашиглахыг нэрлүүлээрэй.",
      text: (_, c) => `${c.B.N} зөвхөн дараах бараа, үйлчилгээ, сурталчилгаанд ашиглана: ____________________. Бусад зүйлд ашиглах бол ${c.A.abl} урьдчилж бичгээр зөвшөөрөл авна.`,
    },
  ],
  missing: {
    when: (c) => !handed(c),
    title: "Юунд, яаж ашиглах нь бичигдээгүй",
    why: (c) => (first(c) ? "Хэлбэрийг нь нэрлээгүй бол төсөөлөөгүй газар тань гарч, нэмэлт төлбөр нэхэхэд хэцүү болно." : "Таны ашиглаж байгаа хэлбэр зөвшөөрөлд багтсан эсэх дээр маргаан гарч болзошгүй."),
    text: (c) => `${c.B.N} дараах хэлбэрээр ашиглана: ____________________ (бүтээгдэхүүн, суваг, хувь, тоо хэмжээ).`,
    words: ["хэлбэр", "зориулалт", "хэвлэ", "сурталчил", "байршуул", "хувь", "бараа"],
  },
};

const AREA: Topic = {
  id: "area",
  label: "Хаана ашиглах",
  find: "The country or territory in which the right may be used.",
  fields: [
    {
      id: "where",
      kind: "choice",
      label: "Нутаг дэвсгэр",
      ask: "where it may be used",
      options: [
        { id: "named", label: "Монгол Улс, эсвэл нэрлэсэн газарт", ask: "only in Mongolia or in other named countries, towns or shops" },
        { id: "world", label: "Дэлхий даяар", ask: "in the whole world or without a limit of territory" },
      ],
    },
  ],
  rules: [
    {
      id: "world",
      level: "care",
      when: (f, c) => first(c) && f.is("where", "world"),
      title: "Дэлхий даяар ашиглах эрх өгөхөөр байна",
      explain: "Гадаадад өөр хүнтэй гэрээ хийх боломж тань хаагдаж болзошгүй. Нөгөө тал зөвхөн Монголд ажилладаг бол ийм өргөн эрх хэрэггүй байж болно.",
      advice: "Үнэхээр ажиллах улсыг нь нэрлүүлээрэй. Дэлхий даяар бол төлбөр нь үүнд тохирсон эсэхийг бодоорой.",
      text: (_, c) => `${c.B.N} энэ эрхийг зөвхөн ____________________ улсын нутаг дэвсгэрт ашиглана.`,
    },
  ],
  missing: {
    when: (c) => !handed(c),
    title: "Аль улс, нутагт ашиглах нь бичигдээгүй",
    why: (c) => (first(c) ? "Бичээгүй бол гадаадад ч ашиглаж болно гэж маргаж болзошгүй." : "Гадаадад, эсвэл интернэтээр ашиглах үед зөвшөөрөл хүрэх эсэх дээр маргаан гарч болзошгүй."),
    text: (c) => `${c.B.N} энэ эрхийг ____________________ улсын нутаг дэвсгэрт ашиглана. Интернэтээр гадаадаас үзэгдэх нь үүнд ____________________ (хамаарна / хамаарахгүй).`,
    words: ["нутаг дэвсгэр", "дэлхий", "гадаад", "орон даяар", "улс даяар", "хилийн"],
  },
};

const TERM: Topic = {
  id: "term",
  label: "Ашиглах хугацаа",
  find: "How long the right may be used, and the dates on which the contract starts and ends. A clause that only hands the right over for good and does not speak of time belongs to the topic grant, not here.",
  fields: [
    {
      id: "end",
      kind: "choice",
      label: "Хэзээ дуусах",
      ask: "when the right to use ends",
      options: [
        { id: "date", label: "Тодорхой хугацаанд", ask: "after a stated number of months or years, or on a stated date" },
        { id: "forever", label: "Хугацаагүй, үүрд", ask: "never: without a time limit, for ever, or for as long as the right is protected (хугацаагүй, үүрд, хугацаа хязгаарлахгүй)" },
      ],
    },
    { id: "months", kind: "count", unit: "сар", label: "Үргэлжлэх хугацаа", ask: "how long the right may be used, in months (a year is 12)" },
  ],
  also: "хугацаа үүрд хэзээ дуусах",
  rules: [
    {
      id: "forever",
      level: "care",
      when: (f, c) => first(c) && f.is("end", "forever"),
      title: "Эрхийг хугацаагүй, үүрд өгөхөөр байна",
      explain: "Хожим үнэ цэнэ нь өссөн ч та нэмж төлбөр авах, эрхээ буцааж авахад хэцүү болно.",
      advice: "Тодорхой хэдэн жил болгуулаарай. Үүрд өгөх бол төлбөр нь үүнд тохирсон эсэхийг бодоорой.",
      text: (_, c) => `${c.B.N} энэ эрхийг 20___ оны ___ сарын ___-ны өдрөөс ____ жилийн хугацаанд ашиглана. Хугацаа дуусахад ашиглахаа зогсоох бөгөөд талууд шинээр тохиролцож сунгаж болно.`,
    },
    {
      id: "long",
      level: "care",
      when: (f, c) => first(c) && (f.num("months") ?? 0) > 60,
      title: "Таван жилээс урт хугацаагаар ашиглуулахаар байна",
      explain: "Үнэ, зах зээл өөрчлөгдсөн ч төлбөр тань анх тохирсноороо үлдэнэ.",
      advice: "Богино хугацаагаар эхлүүлж, дараа нь сунгах, эсвэл төлбөрөө хэдэн жил тутам шинэчлэхийг тохироорой.",
      text: "Талууд гэрээний төлбөрийг ____ жил тутам хянаж, бичгээр тохиролцож шинэчилнэ.",
    },
  ],
  whole: [
    {
      id: "open",
      level: "care",
      when: (all, c) => (!sold(c) && all.length > 0 && all.every((f) => f.none("end") && f.none("months")) ? all : []),
      title: "Ашиглах хугацаа хэзээ дуусах нь бичигдээгүй",
      explain: (_, c) => (first(c) ? "Дуусах хугацаагүй бол нөгөө тал үргэлж ашиглаж болно гэж ойлгож болзошгүй." : "Дуусах хугацаагүй бол таны ашиглаж болох хугацаан дээр маргаан гарч болзошгүй."),
      advice: "Дуусах өдрийг, эсвэл хэдэн жил болохыг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} энэ эрхийг 20___ оны ___ сарын ___-ны өдрийг дуустал ашиглана.`,
    },
  ],
  missing: {
    when: (c) => !sold(c),
    title: "Хэдий хугацаанд ашиглуулах нь бичигдээгүй",
    why: (c) => (first(c) ? "Хугацаагүй бол нөгөө тал үргэлж ашиглаж болно гэж ойлгож болзошгүй." : "Хугацаагүй бол таны ашиглах эрх хэзээ дуусах нь тодорхойгүй, хөрөнгө оруулахад эрсдэлтэй."),
    text: (c) => `${c.B.N} энэ эрхийг 20___ оны ___ сарын ___-ны өдрөөс 20___ оны ___ сарын ___-ны өдрийг дуустал ашиглана.`,
    words: ["хугацаа", "жилийн", "сарын", "үүрд"],
  },
};

const PRICE: Topic = {
  id: "price",
  label: "Төлбөр",
  find: "What the user pays for the right and how it is counted: one sum, a share of sales (royalty), a sum for each copy sold, or nothing. One entry for each kind of payment. Copies or goods that the owner gets free of charge do not belong here.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж төлөх",
      ask: "how the payment is counted",
      options: [
        { id: "once", label: "Тогтсон дүн", ask: "a fixed sum, paid once or in parts, whatever the sales are" },
        { id: "royalty", label: "Борлуулалтаас хувь, ширхгээс дүн", ask: "a percentage of sales, income or profit, or a sum for each copy or piece sold (роялти, эрхийн шагнал)" },
        { id: "free", label: "Үнэ төлбөргүй", ask: "nothing is paid" },
      ],
    },
    { id: "sum", kind: "money", label: "Дүн", ask: "the fixed sum in төгрөг, or the sum for each copy" },
    { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the percentage of sales, income or profit" },
    {
      id: "base",
      kind: "choice",
      label: "Юунаас бодох",
      ask: "what the percentage is taken from",
      options: [
        { id: "sales", label: "Борлуулалтын орлогоос", ask: "the sales income or the sale price" },
        { id: "profit", label: "Зардлыг хассан ашгаас", ask: "the profit after costs (цэвэр ашиг, зардлыг хассан орлого)" },
      ],
    },
  ],
  note: "Зохиогчийн бүтээл ашигласны төлбөрийг нэгж дүнгээр, эсвэл нийт дүнгээр тохирч болно гэж хуульд заасан. Хүний нэр, төрх, дуу хоолой, дүр, зургийг бараанд ашиглуулах гэрээнд төлбөрийг борлуулалтын орлогоос төлнө.",
  law: [`${COPYRIGHT}-37.5`, "338¹.1"],
  also: "үнэ төлбөр роялти хувь шагнал мөнгө",
  rules: [
    {
      id: "once",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "once") && !royalty(c) && (sold(c) || sole(c) || endless(c)),
      title: "Өргөн эрхийг ганц тогтсон төлбөрөөр өгөхөөр байна",
      explain: "Их зарагдаж, олон жил ашиглагдсан ч та нэмж төлбөр авахгүй.",
      advice: "Дүнг хугацаа, ашиглах хэлбэртэй нь харьцуулж бодоорой. Дээр нь борлуулалтын орлогоос хувь авахыг санал болгож болно.",
      text: (_, c) => `${c.B.N} дээрх төлбөрөөс гадна борлуулалтын орлогын ____ хувийг улирал бүрийн дараах сарын 15-ны дотор ${c.A.d} төлнө.`,
    },
    {
      id: "free",
      level: "care",
      // Эхний хэдэн сар үнэгүй, дараа нь төлбөртэй бол «юу ч авахгүй» гэж хэлэхгүй
      when: (f, c) => first(c) && f.is("how", "free") && c.found("price").every((p) => !p.is("how", "once", "royalty")),
      title: "Та үнэ төлбөргүй ашиглуулахаар байна",
      explain: "Нөгөө тал үүнээс орлого олсон ч танд юу ч төлөхгүй.",
      advice: "Санаатай бол хугацаа, хэлбэрийг нь хязгаарлаарай. Үгүй бол төлбөр, эсвэл борлуулалтын хувь тохироорой.",
      text: (_, c) => `${c.B.N} энэ эрхийг зөвхөн ашгийн бус зорилгоор үнэ төлбөргүй ашиглана. Орлого олох бол талууд төлбөрийг урьдчилж бичгээр тохиролцоно.`,
    },
    {
      id: "profit",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "royalty") && f.is("base", "profit"),
      title: "Таны хувийг ашгаас бодохоор байна",
      explain: (_, c) =>
        `Зардлаа нөгөө тал өөрөө бүртгэдэг тул ашиггүй гарсан гэвэл та юу ч авахгүй байж болзошгүй.${kind(c, "face") ? " Хүний нэр, төрх, дуу хоолойг бараанд ашиглуулах гэрээнд төлбөрийг борлуулалтын орлогоос төлнө гэж хуульд заасан." : ""}`,
      advice: "Борлуулалтын орлогоос бодуулах, эсвэл хасах зардлыг нэг бүрчлэн нэрлүүлээрэй.",
      text: (_, c) => `${c.B.N} борлуулалтын нийт орлогоос ____ хувийг ${c.A.d} төлнө. Үүнээс зөвхөн буцаагдсан барааны үнэ, нэмэгдсэн өртгийн албан татварыг хасна.`,
      law: ["338¹.1"],
    },
    {
      id: "base",
      level: "care",
      when: (f) => f.is("how", "royalty") && f.num("rate") !== null && f.none("base"),
      title: "Хувийг юунаас бодох нь бичигдээгүй",
      explain: "Борлуулалтын орлогоос уу, зардлыг хассан ашгаас уу гэдгээс төлөх дүн олон дахин зөрж болно.",
      advice: "Аль дүнгээс, аль өдрийн борлуулалтаар бодохыг бичүүлээрэй.",
      text: (_, c) => `Төлбөрийг ${c.B.g} борлуулалтын орлогоос тооцно. Үүнээс буцаагдсан барааны үнэ, нэмэгдсэн өртгийн албан татварыг хасна.`,
    },
  ],
  missing: {
    title: "Төлбөр, төлөх хугацаа тодорхой бичигдээгүй",
    why: "Хэдэн төгрөгийг, эсвэл хэдэн хувийг, хэзээ төлөх нь бичигдээгүй бол хамгийн их маргаан дагуулдаг.",
    text: (c) => `${c.B.N} ашигласны төлбөрт ____________________ төгрөгийг 20___ оны ___ сарын ___-ны өдөр ${c.A.g} ____________________ дансанд шилжүүлнэ.`,
    words: ["төгрөг", "₮", "төлбөр", "хөлс", "шагнал"],
  },
};

const PAYDAY: Topic = {
  id: "payday",
  label: "Мөнгө хэзээ орох",
  find: "On which day or after which event the user must pay.",
  fields: [
    {
      id: "when",
      kind: "choice",
      label: "Юунаас хамаарах",
      ask: "what the day of payment depends on",
      options: [
        { id: "event", label: "Нөгөө талын үйлдлээс", ask: "on something the user does or decides itself: after it publishes, sells, gets paid by others, or approves the work" },
        { id: "fixed", label: "Тодорхой өдрөөс", ask: "a date, a number of days after signing or delivery, or every month or quarter" },
      ],
    },
  ],
  also: "төлөх өдөр хугацаа",
  rules: [
    {
      id: "event",
      level: "care",
      when: (f, c) => first(c) && f.is("when", "event"),
      title: "Мөнгө авах өдөр тань нөгөө талын үйлдлээс хамаарахаар байна",
      explain: "Нөгөө тал хэвлэхгүй, зарахгүй, эсвэл удаавал та ажлаа хийчихсэн байсан ч мөнгөө авахгүй хүлээж болзошгүй.",
      advice: "Тодорхой өдөр, эсвэл бүтээлийг хүлээлгэж өгснөөс хойш хэдэн хоног гэж бичүүлээрэй.",
      text: (_, c) => `${c.B.N} төлбөрийг ${c.A.abl} хүлээн авснаас хойш 10 хоногийн дотор, ямар ч тохиолдолд 20___ оны ___ сарын ___-ны өдрөөс хэтрүүлэхгүйгээр төлнө.`,
    },
  ],
};

const MOMENT: Topic = {
  id: "moment",
  label: "Эрх хэзээ үүсэх",
  find: "From which moment the user has the right: on signing, on delivery of the work, or only after the payment is made.",
  fields: [
    {
      id: "when",
      kind: "choice",
      label: "Аль үеэс",
      ask: "from when the user has the right",
      options: [
        { id: "early", label: "Гарын үсэг зурсан, хүлээлгэж өгсөн өдрөөс", ask: "from signing or delivery, whether the money is paid or not" },
        { id: "paid", label: "Мөнгө бүрэн төлсний дараа", ask: "only after the payment is made" },
      ],
    },
  ],
  rules: [
    {
      id: "early",
      level: "care",
      when: (f, c) => first(c) && f.is("when", "early"),
      title: "Мөнгөө авахаас тань өмнө эрх нөгөө талд очихоор байна",
      explain: "Төлбөрөө төлөөгүй байсан ч нөгөө тал ашиглаж эхэлнэ. Та дараа нь мөнгөө нэхэж үлдэнэ.",
      advice: "Эрхийг төлбөр бүрэн төлөгдсөн өдрөөс үүсэхээр засуулаарай.",
      text: (_, c) => (sold(c) && kind(c, "mark") ? markMoves(c) : `${c.B.G} ашиглах эрх төлбөрийг бүрэн төлсөн өдрөөс үүснэ.`),
    },
  ],
  missing: {
    when: (c) => first(c) && sold(c),
    title: "Эрх хэзээ шилжих нь бичигдээгүй",
    why: "Төлбөрөө аваагүй байхад эрх тань шилжсэн гэж нөгөө тал үзэж болзошгүй.",
    text: (c) => (kind(c, "mark") ? markMoves(c) : `Эрх ${c.B.d} төлбөрийг бүрэн төлсөн өдрөөс шилжинэ. Түүнээс өмнө ашиглахгүй.`),
    words: ["бүрэн төлсөн", "төлсний дараа", "төлснөөр", "шилжсэнд"],
  },
};

const REPORT: Topic = {
  id: "report",
  label: "Борлуулалтын тайлан",
  find: "Reports about sales or use that the user gives to the owner, or the owner's right to check the user's books. A clause saying that no report is given does not belong here.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж мэдэх",
      ask: "how the owner learns the figures",
      options: [
        { id: "send", label: "Тайлан өгнө", ask: "the user sends a report or statement" },
        { id: "audit", label: "Бүртгэлийг нь шалгана", ask: "the owner or its auditor may check the user's books or stock" },
      ],
    },
  ],
  note: "Зохиогчийн бүтээлийн төлбөрийг нэгж дүнгээр тогтоосон бол эрх эзэмшигч борлуулалт, олсон орлогын мэдээллийг шаардаж болно гэж хуульд заасан.",
  law: [`${COPYRIGHT}-37.6`],
  also: "тайлан борлуулалт бүртгэл",
  rules: [
    {
      id: "audit",
      level: "care",
      when: (f, c) => !first(c) && f.is("how", "audit"),
      title: "Нөгөө тал таны бүртгэлийг шалгаж болохоор байна",
      explain: "Хэзээ, юуг, хэний зардлаар шалгахыг хязгаарлаагүй бол ажилд тань саад болж, бусад харилцагчийн мэдээлэл ч ил болж болзошгүй.",
      advice: "Жилд нэг удаа, урьдчилж мэдэгдэж, зөвхөн энэ гэрээнд хамаатай баримтыг шалгахаар засуулаарай.",
      text: (_, c) => `${c.A.N} жилд нэгээс илүүгүй удаа, 10 хоногийн өмнө бичгээр мэдэгдэж, зөвхөн энэ гэрээнд хамаарах борлуулалтын баримтыг өөрийн зардлаар шалгана. Олж мэдсэн мэдээллээ бусдад задруулахгүй.`,
    },
  ],
  missing: {
    when: (c) => first(c) && royalty(c),
    title: "Борлуулалтын тайлан авах нь бичигдээгүй",
    why: "Хэдийг зарсныг мэдэхгүй бол хувь, шагналаа зөв бодогдсон эсэхийг шалгаж чадахгүй. Зохиогчийн бүтээлийн төлбөрийг нэгж дүнгээр тогтоосон бол ийм мэдээлэл шаардаж болно гэж хуульд ч заасан.",
    text: (c) => `${c.B.N} борлуулсан тоо, орлогын тайланг улирал бүрийн дараах сарын 10-ны дотор ${c.A.d} бичгээр өгнө. ${c.A.N} энэ тайлангийн үндсэн баримттай танилцаж болно.`,
    law: [`${COPYRIGHT}-37.6`],
    words: ["тайлан", "мэдээлэл өг", "бүртгэл"],
  },
};

const NAME: Topic = {
  id: "name",
  label: "Зохиогчийн нэр",
  find: "Whether the name of the author or performer is shown when the work is used.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Нэр дурдах",
      ask: "what the clause says about the name",
      options: [
        { id: "shown", label: "Нэрийг дурдана", ask: "the name is shown, or use without the name is forbidden" },
        { id: "hidden", label: "Нэрийг дурдахгүй", ask: "the name is not shown, need not be shown, the author gives up this right, or the user may show its own name as the author" },
      ],
    },
  ],
  note: "Зохиогч бүтээлийг нь ашиглах тухай бүрд нэрээ дурдуулах эрхтэй. Энэ эрх хугацаагүй гэж хуульд заасан.",
  law: [`${COPYRIGHT}-12.1.3`, `${COPYRIGHT}-14.2`],
  also: "нэр дурдах зохиогч",
  rules: [
    {
      id: "hidden",
      level: "care",
      when: (f, c) => f.is("how", "hidden") && (work(c) || !kind(c, "mark", "face", "patent")),
      title: "Зохиогчийн нэрийг дурдахгүй гэжээ",
      explain: (_, c) =>
        first(c)
          ? "Зохиогч бүтээлийг нь ашиглах тухай бүрд нэрээ дурдуулах эрхтэй, энэ эрх хугацаагүй гэж хуульд заасан. Эрхээ шилжүүлсэн ч энэ эрх зохиогчид үлддэг. Гарын үсэг зурвал нэргүй гаргахыг зөвшөөрсөн гэж маргаж болзошгүй."
          : "Зохиогч бүтээлийг нь ашиглах тухай бүрд нэрээ дурдуулах эрхтэй, энэ эрх хугацаагүй гэж хуульд заасан. Тиймээс ийм заалттай байсан ч зохиогч дараа нь нэрээ шаардаж, маргаан гарч болзошгүй.",
      advice: (_, c) => (first(c) ? "Нэрээ хаана, яаж бичихийг тодорхой оруулаарай. Зарим зүйл дээр бичих боломжгүй бол түүнийг л нэрлэнэ." : "Нэрийг хаана, яаж бичихийг тохироорой. Бичих боломжгүй газрыг нь нэрлэж, зохиогчоос бичгээр зөвшөөрөл аваарай."),
      text: (_, c) => `${c.B.N} бүтээлийг ашиглах бүрд зохиогчийн нэрийг дараах байдлаар дурдана: ____________________. Нэр бичих боломжгүй дараах тохиолдол үүнд хамаарахгүй: ____________________.`,
      law: [`${COPYRIGHT}-12.1.3`, `${COPYRIGHT}-14.2`, `${COPYRIGHT}-36.1`],
    },
  ],
  missing: {
    when: (c) => first(c) && work(c),
    title: "Таны нэрийг дурдах нь бичигдээгүй",
    why: "Зохиогч нэрээ дурдуулах эрхтэй гэж хуульд заасан ч хаана, яаж бичихийг тохироогүй бол орхигдох нь элбэг.",
    text: (c) => `${c.B.N} бүтээлийг ашиглах бүрд зохиогчийн нэрийг дараах байдлаар дурдана: ____________________.`,
    law: [`${COPYRIGHT}-12.1.3`],
    words: ["зохиогчийн нэр", "нэрээ", "нэрийг дурд", "нэрийг бич"],
  },
};

const ADAPT: Topic = {
  id: "adapt",
  label: "Засах, өөрчлөх, орчуулах",
  find: "Whether the user may change the work or the mark: edit, shorten, translate, add to it, change its colours or proportions, or make a new work from it.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Зөвшөөрөл",
      ask: "whether the author must agree to changes",
      options: [
        { id: "free", label: "Зөвшөөрөлгүй өөрчилж болно", ask: "the user may change it without asking" },
        { id: "ask", label: "Зөвшөөрлөөр л өөрчилнө", ask: "only with the author's consent, or changes are forbidden" },
      ],
    },
  ],
  note: "Зохиогчийн бүтээл, түүний нэрийг зөвшөөрөлгүй, эсвэл нэр хүндэд нь хохиролтой байдлаар өөрчлөхийг зохиогч хориглож болно гэж хуульд заасан.",
  law: [`${COPYRIGHT}-12.1.4`],
  also: "засах орчуулах өөрчлөх богиносгох",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "free") && (work(c) || !kind(c, "mark", "face", "patent")),
      title: "Бүтээлийг тань асуухгүйгээр өөрчилж болохоор байна",
      explain: "Бүтээлээ зөвшөөрөлгүй, эсвэл нэр хүндэд нь хохиролтой байдлаар өөрчлөхийг зохиогч хориглож болно гэж хуульд заасан. Бүтээлд тань тулгуурлаж өөр бүтээл хийхэд ч таны бичгээр өгсөн зөвшөөрөл хэрэгтэй. Энэ заалтыг тийм зөвшөөрөл гэж үзэж болзошгүй.",
      advice: "Зөвхөн алдаа засах, хэмжээ тохируулах мэт нэрлэсэн өөрчлөлтийг зөвшөөрч, бусдыг нь танаас асуухаар засуулаарай.",
      text: (_, c) => `${c.B.N} бүтээлд зөвхөн дараах өөрчлөлтийг хийж болно: ____________________. Бусад өөрчлөлт, орчуулга, үүсмэл бүтээлд зохиогчоос урьдчилж бичгээр зөвшөөрөл авна.`,
      law: [`${COPYRIGHT}-12.1.4`, `${COPYRIGHT}-17.1`],
    },
  ],
  missing: {
    when: (c) => !first(c) && work(c),
    title: "Бүтээлийг засаж, өөрчилж болох эсэх нь бичигдээгүй",
    why: "Орчуулах, богиносгох, хэмжээ, өнгийг нь өөрчлөх бодолтой бол урьдчилж тохироорой. Бүтээлд тулгуурлаж өөр бүтээл хийхэд зохиогчийн бичгээр өгсөн зөвшөөрөл хэрэгтэй гэж хуульд заасан.",
    text: (c) => `${c.B.N} бүтээлд дараах өөрчлөлтийг хийж болно: ____________________. Бусад өөрчлөлтөд зохиогчоос бичгээр зөвшөөрөл авна.`,
    law: [`${COPYRIGHT}-12.1.4`, `${COPYRIGHT}-17.1`],
    words: ["өөрчл", "засвар", "орчуул", "үүсмэл"],
  },
};

const SUB: Topic = {
  id: "sub",
  label: "Бусдад дамжуулж ашиглуулах",
  find: "Whether the user may let other people or companies use the same right (дамжуулан ашиглуулах, дэд лиценз). Handing over the whole contract belongs to the topic assign.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Дамжуулах эсэх",
      ask: "whether the user may pass the right on",
      options: [
        { id: "free", label: "Чөлөөтэй дамжуулна", ask: "the user may pass it on without asking" },
        { id: "ask", label: "Зөвшөөрөлгүй дамжуулахгүй", ask: "only with the owner's consent, or it is forbidden" },
      ],
    },
  ],
  also: "дамжуулах гуравдагч этгээд",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "free") && !sold(c),
      title: "Нөгөө тал эрхийг танаас асуухгүйгээр бусдад өгч болно",
      explain: "Хэн, юунд ашиглаж байгааг та мэдэхгүй үлдэж, тэр орлогоос хувь авахгүй байж болзошгүй.",
      advice: "Зөвхөн таны бичгээр өгсөн зөвшөөрлөөр дамжуулж, орлогоос нь хувь авахаар засуулаарай.",
      text: (_, c) => `${c.B.N} энэ эрхийг ${c.A.g} бичгээр өгсөн зөвшөөрөлгүйгээр бусдад дамжуулахгүй. Дамжуулж олсон орлогын ____ хувийг ${c.A.d} төлнө.`,
    },
  ],
  missing: {
    when: (c) => !sold(c),
    title: "Эрхийг бусдад дамжуулж болох эсэх нь бичигдээгүй",
    why: (c) => `${first(c) ? "Бичээгүй бол таны мэдэхгүй хүн ч ашиглаж эхлэхэд маргаан гарна." : "Туслан гүйцэтгэгч, борлуулагчаараа ашиглуулах бол урьдчилж тохироорой."} Зохиогчийн бүтээл ашиглуулах гэрээнд үүнийг бичнэ гэж хуульд заасан.`,
    text: (c) => `${c.B.N} энэ эрхийг ${c.A.g} бичгээр өгсөн зөвшөөрөлгүйгээр бусдад дамжуулахгүй.`,
    law: [`${COPYRIGHT}-37.2.3`],
    words: ["дамжуул", "гуравдагч", "бусдад"],
  },
};

const CLAIMS: Topic = {
  id: "claims",
  label: "Бусдын эрх зөрчсөн гомдол",
  find: "Who answers if somebody else says that the work or mark breaks their rights: a promise that it is original or free of other people's rights, or a duty to pay all such claims.",
  fields: [
    { id: "who", kind: "who", label: "Хэн хариуцах", ask: "the party that gives the promise or pays" },
    {
      id: "scope",
      kind: "choice",
      label: "Хэр өргөн",
      ask: "which claims are covered",
      options: [
        { id: "own", label: "Өөрөөс нь шалтгаалсан", ask: "only claims caused by that party, or only the promise that it is its own work or right" },
        { id: "all", label: "Бүх гомдол, хохирол", ask: "every claim, damage and cost, whatever the cause" },
      ],
    },
  ],
  also: "гомдол хохирол баталгаа",
  rules: [
    {
      id: "all",
      level: "care",
      when: (f) => f.mine() && f.is("scope", "all"),
      title: "Бусдын гаргасан бүх гомдол, хохирлыг та төлөхөөр байна",
      explain: "Таны буруугүй, нөгөө талын хийсэн өөрчлөлт, ашиглалтаас болсон гомдлыг ч хамарна. Дээд дүн байхгүй бол хэдэн төгрөг болохыг урьдчилж мэдэхгүй.",
      advice: "Зөвхөн таны өөрийн буруугаас болсон, шүүх тогтоосон хохирлыг төлөхөөр засуулж, дээд дүн тохироорой.",
      text: (_, c) => `${c.Me.N} зөвхөн өөрийн буруугаас бусдын эрх зөрчигдөж учирсан, шүүхийн шийдвэрээр тогтоогдсон хохирлыг хариуцна. Нийт дүн энэ гэрээгээр төлөх төлбөрийн дүнгээс хэтрэхгүй.`,
    },
  ],
  missing: {
    when: (c) => !first(c),
    title: "Бусдын эрх зөрчөөгүй гэдгийг нөгөө тал батлаагүй",
    why: "Зохиогчийн эрх, барааны тэмдгийн эрхийг зөрчсөн хүн, байгууллагыг торгож, хохирлыг нь гаргуулна гэж хуульд заасан. Бүтээл, тэмдэг өөр хүнийх болж таарвал гомдол ашиглаж байгаа танд ч ирж болзошгүй.",
    text: (c) => `${c.A.N} энэ эрхийг өгөх бүрэн эрхтэй бөгөөд бусдын эрхийг зөрчөөгүй болохоо мэдэгдэж байна. Энэ нь үнэн биш байснаас ${c.B.d} учирсан хохирлыг ${c.A.n} хариуцна.`,
    law: ["L12695-8.3#1", "L12695-8.5#1"],
    words: ["бусдын эрх", "гуравдагч", "эх бүтээл", "зөрчөөгүй", "маргаангүй"],
  },
};

const OWNER: Topic = {
  id: "owner",
  label: "Эрх хэнийх болохын баримт",
  find: "The proof that the owner really has the right: a registration or certificate number, the date until which it is valid, or how the owner got the right from the author.",
  note: "Барааны тэмдгийн онцгой эрх зөвхөн бүртгэсэн хэлбэр, бүртгэсэн бараа, үйлчилгээний хүрээнд үйлчилнэ гэж хуульд заасан.",
  law: ["L111-12.2"],
  also: "гэрчилгээ бүртгэл дугаар",
  missing: {
    when: (c) => !first(c) && kind(c, "mark", "patent"),
    title: "Гэрчилгээний дугаар, хүчинтэй хугацаа бичигдээгүй",
    why: "Барааны тэмдгийн онцгой эрх бүртгүүлснээр үүсэж, хугацааг нь сунгуулаагүй бол дуусна гэж хуульд заасан. Бүртгэлгүй, хугацаа нь дууссан зүйлд төлбөр төлөх эрсдэлтэй.",
    text: (c) => `Гэрчилгээний дугаар ____________________, хүчинтэй хугацаа 20___ оны ___ сарын ___-ны өдөр. ${c.A.N} гэрээний хугацаанд бүртгэлийг хүчинтэй байлгаж, сунгуулах зардлыг хариуцна.`,
    law: ["L111-12.1", "L111-18.1.1"],
    words: ["гэрчилгээ", "бүртгэлийн дугаар", "патентын дугаар", "улсын бүртгэл"],
  },
};

const REGISTER: Topic = {
  id: "register",
  label: "Гэрээг бүртгүүлэх",
  find: "Who registers the contract with the intellectual property office, when, and who pays the fee.",
  note: "Барааны тэмдэг, патент ашиглуулах гэрээ оюуны өмчийн байгууллагад бүртгүүлснээр хүчинтэй болно. Тэмдгийг бүрмөсөн шилжүүлэх бол бүртгэлд өөрчлөлт оруулснаар эзэмших эрх шилжинэ гэж хуульд заасан.",
  law: ["L111-17.2", "L111-16.2", `${PATENT}-51.2`],
  also: "бүртгүүлэх оюуны өмч газар",
  missing: {
    when: (c) => kind(c, "mark", "patent"),
    title: "Гэрээг хэн бүртгүүлэх нь бичигдээгүй",
    why: (c) =>
      sold(c)
        ? "Барааны тэмдгийг шилжүүлэх гэрээг бүртгүүлж, улсын бүртгэлд өөрчлөлт оруулснаар эзэмших эрх шилжинэ гэж хуульд заасан. Патент шилжүүлбэл бүртгэлд өөрчлөлт оруулах хүсэлт гаргана. Хэн, хэзээ хийхийг тохироогүй бол мөнгө төлөгдсөн ч бүртгэлд хуучин эзэн нь үлдэж болзошгүй."
        : "Барааны тэмдэг, патент ашиглуулах гэрээ оюуны өмчийн байгууллагад бүртгүүлснээр хүчинтэй болно гэж хуульд заасан. Хэн, хэзээ бүртгүүлэхийг тохироогүй бол гарын үсэг зурсан ч гэрээ хүчингүй хэвээр үлдэж болзошгүй.",
    text: "Гэрээ байгуулснаас хойш ____ хоногийн дотор ____________________ түүнийг оюуны өмчийн байгууллагад бүртгүүлнэ. Бүртгүүлэх зардлыг ____________________ төлнө.",
    law: ["L111-17.2", "L111-16.2", `${PATENT}-51.2`, `${PATENT}-50.2`],
    words: ["бүртгүүл", "оюуны өмчийн газар", "оюуны өмчийн байгууллага"],
  },
};

const QUALITY: Topic = {
  id: "quality",
  label: "Чанар, загварыг хянах",
  find: "A standard of quality for the goods or services that carry the mark, name or work, or samples and designs that the owner approves. A clause that leaves the quality to the user alone does not belong here.",
  note: "Дээж, загварыг зөвшөөрсөн тухайгаа бүрд нь бичгээр, эсвэл имэйлээр үлдээвэл дараа нь маргаангүй.",
  also: "чанар дээж загвар зөвшөөрөх",
  missing: {
    when: (c) => first(c) && !handed(c) && kind(c, "mark", "face"),
    title: "Барааны чанарыг хянах эрх тань бичигдээгүй",
    why: "Тааруу бараа таны нэр, тэмдгийн дор гарвал хохирол нь танд ирнэ.",
    text: (c) => `${c.B.N} бараа, сав баглаа, сурталчилгааны дээжийг үйлдвэрлэхээс өмнө ${c.A.d} үзүүлж, бичгээр зөвшөөрөл авна. Чанарын шаардлага хангаагүй бол ${c.A.n} ашиглахыг түр зогсоож болно.`,
    words: ["чанар", "дээж", "стандарт", "загварыг бат"],
  },
};

const FUTURE: Topic = {
  id: "future",
  label: "Дараагийн бүтээл",
  find: "Works that the author will make later: they also belong to the user, or must be offered to the user first.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Юу амлаж байгаа",
      ask: "what is promised about later works",
      options: [
        { id: "all", label: "Дараагийн бүтээл ч нөгөө талынх", ask: "later works also go to the user, or the author may not work with others" },
        { id: "offer", label: "Эхлээд нөгөө талд санал болгоно", ask: "later works must be offered to this user first" },
      ],
    },
  ],
  rules: [
    {
      id: "all",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "all"),
      title: "Дараа хийх бүтээлээ ч өгөхөөр амлаж байна",
      explain: "Одоо байхгүй бүтээлийнхээ үнийг та мэдэхгүй. Өөр хүнтэй ажиллаж, илүү сайн нөхцөл тохирох боломж ч хаагдана.",
      advice: "Хасуулаарай. Үлдээх бол хэдэн бүтээл, ямар хугацаа, ямар төлбөртэйг нэрлүүлээрэй.",
      text: "Энэ гэрээ зөвхөн дээр нэрлэсэн бүтээлд хамаарна. Дараагийн бүтээл бүрд талууд тусдаа гэрээ байгуулна.",
    },
    {
      id: "offer",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "offer"),
      title: "Дараагийн бүтээлээ эхлээд нөгөө талд санал болгохоор байна",
      explain: "Хариуг нь хүлээж цаг алдаж, өөр хүнтэй тохирох нь удааширч болзошгүй.",
      advice: "Хариу өгөх богино хугацаа, хэдэн бүтээлд хамаарахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} санал авснаас хойш 14 хоногийн дотор бичгээр хариу өгөөгүй бол ${c.A.n} бүтээлээ бусдад чөлөөтэй санал болгоно. Энэ нь зөвхөн дараагийн нэг бүтээлд хамаарна.`,
    },
  ],
};

const STOCK: Topic = {
  id: "stock",
  label: "Дууссаны дараа үлдсэн бараа",
  find: "What happens after the end to goods, prints, signs and files that still carry the work, mark or name.",
  fields: [{ id: "days", kind: "count", unit: "хоног", label: "Зарж дуусгах хугацаа", ask: "days allowed to sell the rest or take the signs down (a month is 30); 0 if at once" }],
  also: "үлдэгдэл бараа хаяг дуусах",
  rules: [
    {
      id: "now",
      level: "care",
      when: (f, c) => !first(c) && f.num("days") === 0,
      title: "Гэрээ дуусмагц үлдсэн бараагаа зарахгүй болохоор байна",
      explain: "Үйлдвэрлэчихсэн бараа, хэвлэсэн сав баглаа тань шууд хэрэггүй болж, зардал нь танд үлдэнэ.",
      advice: "Үлдсэнийг нь зарж дуусгах хугацаа тохироорой.",
      text: (_, c) => `${c.B.N} гэрээ дуусахаас өмнө үйлдвэрлэсэн барааг 90 хоногийн дотор зарж болох бөгөөд энэ хугацааны төлбөрийг гэрээнд заасан хэмжээгээр төлнө.`,
    },
  ],
  missing: {
    when: (c) => !first(c) && !handed(c) && kind(c, "mark", "face"),
    title: "Гэрээ дуусахад үлдсэн барааг яах нь бичигдээгүй",
    why: "Тэмдэг, нэр, зурагтай бараа, сав баглаа үлдвэл зарж болох эсэх дээр маргаан гарч болзошгүй.",
    text: (c) => `${c.B.N} гэрээ дуусахаас өмнө үйлдвэрлэсэн барааг 90 хоногийн дотор зарж болно. Үлдсэн хаяг, сав баглааг үүний дараа ашиглахгүй.`,
    words: ["үлдсэн", "үлдэгдэл", "нөөц"],
  },
};

export const LICENCE: CheckDef = {
  key: "licence",
  what: "A contract by which an author or owner lets another use, or hands over, a right in a creative work (book, song, photo, design, software, film), a trademark, a person's name or likeness, or a patent: licence, author's contract, copyright transfer, merchandise contract.",
  topics: [OBJECT, GRANT, WAYS, AREA, TERM, PRICE, PAYDAY, MOMENT, REPORT, NAME, ADAPT, SUB, CLAIMS, OWNER, REGISTER, QUALITY, FUTURE, STOCK, FINES],
  before: [
    { text: "Бүтээлийнхээ эх файл, ноорог, илгээсэн захидлаа огноотой нь хадгалаарай. Зохиогчийн эрх бүртгүүлэхгүйгээр ч үүсдэг, харин хэзээ хийснээ нотлох баримт хэрэг болно.", law: [`${COPYRIGHT}-10.1`], only: "a" },
    { text: "Бүтээл, тэмдэг, патентаа ашиглуулсан хувь хүний орлогод татвар ногдож, ихэвчлэн төлж байгаа байгууллага нь суутгадаг. Гэрээнд бичсэн дүн татвар суутгахаас өмнөх үү, гарт олгох нь уу гэдгийг тодруулаарай.", law: ["L14410-9.1.2", "L14410-25.1.2", "L14407-9.2"], only: "a" },
    { text: "Нэр, төрх, дуу хоолойгоо ашиглуулж байгаа бол хувийн мэдээллээ ашиглуулах зөвшөөрлөө дараа нь цуцалж болдог. Цуцлахаас өмнө ашигласан нь хууль ёсны хэвээр үлдэх тул юунд гарахаа эхлээд сайн бодоорой.", law: [`${DATA_LAW}-8.7`], only: "a" },
    { text: "Патент ашиглуулах гэрээнд хүрээ, нутаг дэвсгэр, хугацаа, чанар, нэр хүндийг хамгаалахаас өөр хязгаарлалт тогтоохыг хуулиар зөвшөөрдөггүй. Ийм хязгаарлалт байвал гэрээг бүртгэхээс татгалзаж болзошгүй.", law: [`${PATENT}-51.4`, `${PATENT}-51.5`] },
    { text: "Мөн зүйлээ өмнө нь өөр хүнд дангаар нь ашиглуулахаар тохирсон эсэхээ шалгаарай. Давхцвал та хоёр талд хариуцлага хүлээх эрсдэлтэй.", law: ["219.1"], only: "a" },
    { text: "Барааны тэмдэг, патент бол гэрчилгээг нь үзэж, эзэмшигчийн нэр, хугацаа, бүртгэсэн барааны жагсаалтыг тулгаарай. Тэмдгийн эрх зөвхөн бүртгэсэн бараа, үйлчилгээнд хүрнэ.", law: ["L111-12.2"], only: "b" },
    { text: "Бүтээлийг ажилтан, эсвэл захиалгаар өөр хүн хийсэн бол эрх нь хэнд байгааг тэр гэрээнээс нь шалгаарай. Хэнд үлдэхийг гэрээгээр өөрөөр тохирч болдог.", law: [`${COPYRIGHT}-19.2`, `${COPYRIGHT}-20.3`], only: "b" },
  ],
};
