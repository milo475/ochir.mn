import { ANNEX, ASSIGN, CHANGE, LOCKED, PRICE, REFUND, STANDARD, TERM } from "@/lib/geree/check/topics/general";
import { BARTER, FAIR_END, FAIR_PENALTY, first, money, pct } from "@/lib/geree/check/topics/shared-c-home";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";

/**
 * Баригдаж байгаа сууц, зогсоол, талбай захиалах гэрээ. `a` — захиалагч (худалдан авагч), `b` — барилгын компани.
 * Ийм гэрээг ажил гүйцэтгэх (Иргэний хууль 343–359), эсвэл ирээдүйд эд хөрөнгө худалдах (269, 243–261) гэрээ гэж аль алинаар нь
 * нэрлэдэг тул үг бүр хоёр тохиолдолд зөв байхаар бичигдсэн; зөвхөн нэгд нь үйлчлэх дүрмийг болзолтой нь хэлнэ.
 * Гол хориг: Барилгын тухай хуулийн 37.5 (газар, техникийн нөхцөл, зураггүй байж иргэдээс мөнгө төвлөрүүлэх), 37.6 (ашиглалтад
 * ороогүй барилгыг ашиглах). Давхар захиалгаас хамгаалах тэмдэглэл: L13589-31.2, Засгийн газрын 406 дугаар тогтоолын 2.1.
 */
const things = (c: CheckCtx) => c.found("object");
/** Зөвхөн зогсоол, үйлчилгээний талбай гэдэг нь тодорхой бол худал; сууц, эсвэл мэдэгдэхгүй бол үнэн */
const flat = (c: CheckCtx) => !things(c).length || things(c).some((f) => f.is("what", "home") || f.none("what"));

const OBJECT: Topic = {
  id: "object",
  label: "Захиалж байгаа сууц, талбай",
  find: "What is ordered: the flat, the parking place, the storage room or the business space, with its address, building, block, entrance, floor, door number, rooms and area. One entry for each separate thing.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу захиалж байгаа",
      ask: "what this entry is about",
      options: [
        { id: "home", label: "Орон сууц", ask: "a flat to live in (орон сууц, айлын байр)" },
        { id: "parking", label: "Зогсоол, агуулах", ask: "a parking place, a garage or a storage room (зогсоол, граж, агуулах)" },
        { id: "space", label: "Оффис, үйлчилгээний талбай", ask: "space for business (оффис, дэлгүүр, үйлчилгээний талбай)" },
      ],
    },
    {
      id: "own",
      kind: "choice",
      label: "Зогсоол, агуулахын эрх",
      ask: 'only for a parking place or a storage room: what right the buyer gets to it; "" for a flat or business space',
      options: [
        { id: "own", label: "Өмчилнө", ask: "it becomes the buyer's own property, or has its own ownership certificate" },
        { id: "use", label: "Зөвхөн ашиглана", ask: "the buyer may only use it, or it stays common property" },
      ],
    },
  ],
  note: "Гэрээнд заасан тоо, хэмжээ, чанарт тохирч байвал доголдолгүй гэж үзнэ гэж хуульд заасан. Тиймээс блок, давхар, тоот, талбайн тоог сонгосон сууцтайгаа нэг бүрчлэн тулгаарай.",
  law: ["251.1", "353.2"],
  also: "блок давхар тоот талбай зогсоол агуулах",
  rules: [
    {
      id: "parking",
      level: "care",
      when: (f, c) => first(c) && f.is("what", "parking") && (f.is("own", "use") || f.none("own")),
      title: (f) => (f.is("own", "use") ? "Зогсоол, агуулахыг зөвхөн ашиглах эрхтэй авахаар байна" : "Зогсоол, агуулахад тусдаа гэрчилгээ гарах эсэх бичигдээгүй"),
      explain:
        "Тодорхой хил хязгаартай, тусгаарлагдсан байрыг л дангаар өмчилж болно, бусад хэсэг нь сууц өмчлөгчдийн дундын өмчлөлд байна гэж хуульд заасан. Өөрийн гэрчилгээтэй болох эсэх нь үнэд нь, дараа нь зарах боломжид нь шууд нөлөөлнө.",
      advice: "Дугаар, хэмжээг нь бичүүлж, тусдаа өмчлөх эрхийн гэрчилгээ гарах эсэхийг бичгээр тодруулаарай.",
      text: (_, c) => `${c.B.N} ____ дугаартай, ____ м² талбайтай зогсоолыг (агуулахыг) тусад нь бүртгүүлж, өмчлөх эрхийг ${c.A.G} нэр дээр шилжүүлнэ.`,
      law: ["142.2", "142.4"],
    },
  ],
  missing: {
    title: "Аль сууцыг захиалж байгаа нь тодорхой бичигдээгүй",
    why: "Байршил, блок, орц, давхар, тоот, талбай дутуу бол маргаан гарахад яг аль сууц болохыг нотлох хэцүү. Нэг сууцыг хоёр хүн захиалсан эсэхийг шалгахад ч эдгээр дугаар хэрэгтэй.",
    text: "Захиалж байгаа сууц: ____________________ дүүрэг (сум), ____ дүгээр хороо (баг), ____________________ хотхон, ____ блок, ____ орц, ____ давхар, ____ тоот, ____ өрөө, ____ м² талбайтай.",
    words: ["блок", "тоот", "давхар", "м²", "м2", "мкв", "м.кв", "талбай"],
  },
};

const PERMITS: Topic = {
  id: "permits",
  label: "Газрын эрх, барилгын зөвшөөрөл",
  find: "The builder's papers for this building: the right to the land, the technical conditions (техникийн нөхцөл), the drawings (зураг төсөл), the building permit (барилгын ажлын зөвшөөрөл), or the certificate of the right to the unfinished building. One entry per clause.",
  fields: [
    {
      id: "state",
      kind: "choice",
      label: "Бэлэн эсэх",
      ask: "whether these papers are ready",
      options: [
        { id: "have", label: "Бэлэн байгаа", ask: "the contract gives their numbers or dates, or says that the company has them" },
        { id: "base", label: "Газар, техникийн нөхцөл, зураг нь болоогүй", ask: "the right to the land, the technical conditions or the drawings are still to be obtained or finished" },
        { id: "permit", label: "Зөвхөн барилгын зөвшөөрөл нь болоогүй", ask: "only the building permit or some other paper is still to be obtained" },
        { id: "wait", label: "Бүрдтэл нь мөнгө авахгүй", ask: "some papers are not ready, but the clause says that the buyer pays nothing until they are" },
      ],
    },
  ],
  note: "Газрын зөвшөөрөл, техникийн нөхцөл олгоогүй, зураг төсөл нь дуусаагүй орон сууцны барилгад иргэдээс хөрөнгө төвлөрүүлэхийг хуулиар хориглосон.",
  law: ["L11705-37.5"],
  also: "зөвшөөрөл газар бичиг баримт хуурамч",
  rules: [
    {
      id: "base",
      level: "limit",
      when: (f, c) => f.is("state", "base") && flat(c),
      title: "Газрын эрх, техникийн нөхцөл, эсвэл зураг төсөл нь бэлэн болоогүй байна",
      explain: (_, c) =>
        `Газрын зөвшөөрөл, техникийн нөхцөл олгоогүй, зураг төсөл нь боловсруулагдаж дуусаагүй орон сууцны барилгад иргэдээс хөрөнгө төвлөрүүлэхийг хуулиар хориглосон. ${first(c) ? "Ийм үед мөнгө өгвөл барилга эхлэхгүй, мөнгө тань удаан гацах эрсдэлтэй." : "Бичиг баримт бүрэн болохоос өмнө захиалагчаас мөнгө авбал маргаан гарч, мөнгийг нь буцаахад хүрч болзошгүй."}`,
      advice: (_, c) => (first(c) ? "Эдгээр бичиг бэлэн болж, хуулбарыг нь өөрөө үзэх хүртэл мөнгө төлөхгүй байхаар тохироорой." : "Бичиг баримтаа бүрэн болгосны дараа төлбөр авахаар гэрээгээ засаарай."),
      text: (_, c) =>
        `${c.A.N} эхний төлбөрийг газрын эрх, техникийн нөхцөл, зураг төсөл, барилгын ажлын зөвшөөрлийн хуулбарыг хүлээн авснаас хойш 10 хоногийн дотор төлнө. Түүнээс өмнө ${c.B.n} төлбөр авахгүй.`,
      law: ["L11705-37.5"],
    },
    {
      id: "permit",
      level: "care",
      when: (f, c) => first(c) && (f.is("state", "permit") || (f.is("state", "base") && !flat(c))),
      title: "Барилгын ажлын зөвшөөрөл, бичиг баримт нь хараахан бүрдээгүй байна",
      explain:
        "Барилгыг ашиглалтад оруулахдаа барилгын ажлын зөвшөөрөлд заасан нөхцөл, зураг төслийн дагуу барьсныг нь баталгаажуулдаг. Зөвшөөрөл нь гарахгүй, удвал барилга ч, таны гэрчилгээ ч удаашрах эрсдэлтэй.",
      advice: "Зөвшөөрөл гарсны дараа төлбөрөө эхлүүлэх, эсвэл тодорхой хугацаанд гарахгүй бол мөнгөө бүтэн буцааж авахаар бичүүлээрэй.",
      text: (_, c) =>
        `20___ оны ___ сарын ___-ны өдрийн дотор барилгын ажлын зөвшөөрөл гараагүй бол ${c.A.n} гэрээнээс татгалзаж болно. Энэ үед ${c.B.n} төлсөн мөнгийг 10 хоногийн дотор бүтнээр нь буцаан төлнө.`,
      law: ["L11705-48.1"],
    },
  ],
  missing: {
    title: "Газрын эрх, барилгын зөвшөөрлийн талаар бичигдээгүй",
    why: "Газрын зөвшөөрөл, техникийн нөхцөл олгоогүй, зураг төсөл нь дуусаагүй орон сууцны барилгад иргэдээс хөрөнгө төвлөрүүлэхийг хуулиар хориглосон. Дугаарыг нь гэрээнд бичүүлбэл та өөрөө шалгах боломжтой болно.",
    text: (c) =>
      `${c.B.N} уг барилгыг өөрийн нэр дээрх газрын эрх, барилгын ажлын зөвшөөрлийн үндсэн дээр барьж байна. Газрын гэрчилгээний дугаар: ____________________. Нэгж талбарын дугаар: ____________________. Барилгын ажлын зөвшөөрлийн дугаар, огноо: ____________________.`,
    law: ["L11705-37.5"],
    words: ["барилгын ажлын зөвшөөр", "барилгын зөвшөөр", "барилга барих зөвшөөр", "барилга эхлүүлэх зөвшөөр", "техникийн нөхц", "нэгж талбар", "газар эзэмш", "газрын гэрчилгээ", "газрын эрх"],
    when: first,
  },
};

const NOTE: Topic = {
  id: "note",
  label: "Давхар захиалгаас хамгаалах тэмдэглэл",
  find: "A note about this order in the state registry (урьдчилсан тэмдэглэл, «захиалгын гэрээ хийгдсэн» тэмдэглэл), the unique number of the flat (давтагдашгүй дугаар, QR код), or the company's promise that nobody else has ordered or bought the flat.",
  note: "Барьж дуусаагүй барилгын эрх улсын бүртгэлд бүртгэгдсэн бол захиалагч урьдчилсан тэмдэглэл хийлгэж болно. Түүний дараа захиалагчийн эрхийг хохироох бүртгэл хийхээс улсын бүртгэгч татгалзана. Ийм гэрчилгээгүй орон сууцны барилгад «захиалгын гэрээ хийгдсэн» гэсэн тэмдэглэл хийлгэхээр хүсэлт гаргаж болно.",
  law: ["L13589-31.2", "L13589-29.1.2", "ZG406-1#2.1"],
  also: "давхар захиалга хоёр хүнд зарах тэмдэглэл",
  missing: {
    title: "Сууцыг өөр хүнд захиалуулахаас хамгаалсан заалт алга",
    why: "Нэг сууцыг хэд хэдэн хүн захиалсан байх эрсдэлийг улсын бүртгэлийн тэмдэглэл багасгадаг. Барилгын эрх бүртгэгдсэн бол урьдчилсан тэмдэглэл хийлгэж болно. Бүртгэгдээгүй орон сууцны барилгад «захиалгын гэрээ хийгдсэн» гэсэн тэмдэглэл хийлгэхээр хүсэлт гаргаж болно.",
    text: (c) =>
      `${c.B.N} энэ сууцыг өөр этгээдэд захиалуулаагүй, худалдаагүй бөгөөд цаашид ч захиалуулахгүй, худалдахгүй. ${c.B.N} гэрээ байгуулснаас хойш ажлын 3 өдрийн дотор улсын бүртгэлд захиалгын тэмдэглэл хийлгэхэд шаардлагатай зөвшөөрөл, баримтыг ${c.A.d} өгнө. Сууцны давтагдашгүй дугаар: ____________________.`,
    law: ["L13589-31.2", "ZG406-1#2.1"],
    words: ["урьдчилсан тэмдэглэл", "захиалгын тэмдэглэл", "давхар захиал", "давхардуул", "давтагдашгүй", "бусдад худалд", "бусдад зар", "өөр этгээдэд"],
    when: first,
  },
};

const COST: Topic = {
  ...PRICE,
  label: "Сууцны үнэ, төлөх хуваарь",
  find: "How much the flat costs, by when each part of the price is paid, and to whom: into whose bank account, or in cash. Make separate entries for the whole price, for each part of it and for the account.",
  fields: [
    { id: "sum", kind: "money", label: "Нийт үнэ", ask: "the whole price in төгрөг, not one part of it and not the price of one square metre" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ бүтэн төлөх",
      ask: "when the whole price has to be paid",
      options: [
        { id: "before", label: "Барилга дуусахаас өмнө бүтнээр нь", ask: "all of it before the building is finished or handed over: at once at signing, or by dates or building stages during construction" },
        { id: "rest", label: "Нэг хэсгийг нь дууссаны дараа", ask: "a part is left until the building is finished, the flat is handed over or the certificate is given, also if a bank loan pays that part" },
      ],
    },
    {
      id: "to",
      kind: "choice",
      label: "Хэнд төлөх",
      ask: "to whom the money goes",
      options: [
        { id: "own", label: "Компанийн өөрийн дансанд", ask: "into the bank account of party b itself" },
        { id: "other", label: "Өөр хүн, компанийн дансанд", ask: "into the account of a person or of another company that is not party b" },
        { id: "cash", label: "Бэлнээр", ask: "in cash" },
      ],
    },
  ],
  note: "Төлбөр төлсөн тал баримт шаардаж болох бөгөөд хүлээн авсан тал баримт өгөх үүрэгтэй гэж хуульд заасан.",
  law: ["236.3"],
  also: "үнэ төлбөр урьдчилгаа хуваарь данс бэлэн",
  rules: [
    {
      id: "ahead",
      level: "care",
      when: (f, c) => first(c) && f.is("when", "before"),
      title: "Барилга дуусахаас өмнө үнийг бүтэн төлөхөөр байна",
      explain: (_, c) => `Мөнгөө бүтэн төлсний дараа барилга удаашрах, доголдолтой гарах үед ${c.you.acc} яаравчлуулах арга танд бараг үлдэхгүй. Барилга зогсвол мөнгөө буцааж авах нь ч удаан байдаг.`,
      advice: "Үнийн нэг хэсгийг сууцаа хүлээж авсны, эсвэл гэрчилгээ гарсны дараа төлөхөөр санал болгоорой.",
      text: (_, c) => `${c.A.N} үнийн ____ хувийг сууцыг хүлээлцэх актаар хүлээн авч, өмчлөх эрхийн гэрчилгээ гарснаас хойш 10 хоногийн дотор төлнө.`,
    },
    {
      id: "other",
      level: "care",
      when: (f, c) => first(c) && f.is("to", "other"),
      title: "Мөнгийг гэрээ байгуулсан компанид биш, өөр дансанд төлөхөөр байна",
      explain:
        "Дараа нь хэн мөнгө авсан, юуны төлбөр байсан дээр маргаан гарч болзошгүй. Төлбөрийг авах эрхтэй талд нь, эсвэл гэрээнд заасан эрх бүхий этгээдэд өгнө гэж хуульд заасан. Эрхгүй этгээдэд төлсөн мөнгө гэрээний төлбөрт тооцогдохгүй байж болно.",
      advice: "Зөвхөн гэрээнд гарын үсэг зурсан компанийн өөрийнх нь дансанд төлөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} төлбөрийг зөвхөн ${c.B.G} нэр дээрх ____________________ банкны ____________________ тоот дансанд шилжүүлнэ.`,
      law: ["211.1", "211.2"],
    },
    {
      id: "cash",
      level: "care",
      when: (f, c) => first(c) && f.is("to", "cash"),
      title: "Төлбөрийг бэлнээр өгөхөөр байна",
      explain: "Бэлнээр өгсөн мөнгөө дараа нь нотлох хэцүү. Та төлбөр бүрдээ баримт шаардаж болно, баримт өгөхгүй бол төлөхөөс татгалзаж болно гэж хуульд заасан.",
      advice: "Дансаар шилжүүлэхээр өөрчлүүлээрэй. Бэлнээр өгсөн бол дүн, огноо, хүлээн авсан хүний нэр, тамгатай баримт аваарай.",
      text: (_, c) => `${c.A.N} төлбөрийг ${c.B.G} нэр дээрх ____________________ банкны ____________________ тоот дансанд шилжүүлнэ.`,
      law: ["236.3", "236.10.1"],
    },
  ],
  missing: {
    title: "Сууцны үнэ, төлөх хуваарь тодорхой бичигдээгүй",
    why: "Нийт үнэ, 1 м² талбайн үнэ, хэдийг хэзээ төлөх нь бичигдээгүй бол хамгийн их маргаан дагуулдаг.",
    text: (c) =>
      `Сууцны нийт үнэ ____________________ төгрөг (1 м² талбайн үнэ ____________________ төгрөг). ${c.A.N} үүнийг хавсралтад заасан хуваарийн дагуу ${c.B.G} нэр дээрх ____________________ тоот дансанд шилжүүлнэ.`,
    words: ["төгрөг", "₮", "үнэ", "төлбөр"],
  },
};

const FINISH_DATE: Topic = {
  ...TERM,
  label: "Дуусах, хүлээлгэж өгөх хугацаа",
  find: "When the building is finished (ашиглалтад орох) and the flat is handed over to the buyer, and whether that date may be moved. One entry per clause about the date or about moving it. The buyer's payment dates belong to price, and the time for the ownership certificate belongs to title.",
  fields: [
    {
      id: "date",
      kind: "choice",
      label: "Хугацааг яаж бичсэн",
      ask: "how the time is given",
      options: [
        { id: "firm", label: "Тодорхой", ask: "a date, month, quarter or year, or a fixed number of days or months" },
        { id: "about", label: "Ойролцоогоор", ask: "only an approximate, planned or expected time (ойролцоогоор, төлөвлөсөн, урьдчилсан байдлаар)" },
        { id: "event", label: "Өдөргүй, үйл явдлаас хамаарна", ask: "no time at all, only after some event, for example after the building is commissioned" },
      ],
    },
    {
      id: "move",
      kind: "choice",
      label: "Хойшлуулах",
      ask: "if the time may be moved, on what condition",
      options: [
        { id: "alone", label: "Компани өөрөө", ask: "the company moves it by itself, for any reason, or for reasons on its own side such as money, materials, workers or subcontractors" },
        { id: "force", label: "Гамшиг, онцгой нөхцөлд", ask: "only for events outside its control, such as a natural disaster, an epidemic or an act of the state" },
        { id: "agree", label: "Тохиролцож", ask: "only by agreement with the buyer" },
      ],
    },
    { id: "grace", kind: "count", unit: "хоног", label: "Хэд хоног хоцорч болох", ask: "how many days the company may be late without any responsibility, or by how many days it may move the time (a month is 30)" },
  ],
  note: "Үүргээ гэрээнд заасан хугацаанд гүйцэтгэнэ. Хоцорсон талд нэмэлт хугацаа өгөөд ч үр дүн гараагүй бол нөгөө тал гэрээнээс татгалзаж, хохирлоо нэхэж болно гэж хуульд заасан.",
  law: ["208.1", "225.1", "227.1"],
  also: "хэзээ дуусах ашиглалтад орох хоцрох удах түлхүүр",
  rules: [
    {
      id: "about",
      level: "care",
      when: (f, c) => first(c) && f.is("date", "about"),
      title: "Дуусах хугацааг ойролцоогоор бичжээ",
      explain: `Яг өдөргүй бол хэзээнээс хоцорсонд тооцох, алданги, хохирлоо хэзээнээс нэхэхийг тогтоох хэцүү. ${STANDARD}`,
      advice: "Он, сар, өдрийг нь тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} барилгыг 20___ оны ___ сарын ___-ны өдрийн дотор ашиглалтад оруулж, сууцыг 20___ оны ___ сарын ___-ны өдрийн дотор ${c.A.d} хүлээлгэн өгнө.`,
      law: ["202.2.2"],
    },
    {
      id: "event",
      level: "care",
      when: (f, c) => first(c) && f.is("date", "event"),
      title: "Сууцыг өгөх өдөр бичигдээгүй, зөвхөн үйл явдлаас хамаарч байна",
      explain: `Барилга хэдэн жил удсан ч хугацаа хэтрээгүй мэт болж болзошгүй. ${STANDARD}`,
      advice: "Хамгийн сүүлд хэдний өдөр хүлээлгэж өгөхийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} барилгыг 20___ оны ___ сарын ___-ны өдрийн дотор ашиглалтад оруулж, сууцыг 20___ оны ___ сарын ___-ны өдрийн дотор ${c.A.d} хүлээлгэн өгнө.`,
      law: ["202.2.2"],
    },
    {
      id: "alone",
      level: "care",
      when: (f, c) => first(c) && f.is("move", "alone"),
      title: (_, c) => `${c.B.N} хугацааг дангаараа хойшлуулж болохоор байна`,
      explain: (f) =>
        `${f.num("grace") ? `Гэрээнд ${f.num("grace")} хоног хүртэл гэж бичсэн. ` : ""}Мөнгө, материал, ажилчин дутсан гэх мэт өөрийнх нь шалтгаанаар ч хойшилж болохоор ойлгогдоно. Хуулиар хугацаа хэтэрсэн нь тухайн талын гэм буруугаас болоогүй бол л хоцорсонд тооцдоггүй. ${STANDARD}`,
      advice: "Зөвхөн гамшиг, онцгой нөхцөл байдлын үед, үргэлжилсэн хоногоор нь хойшлуулахаар засуулаарай.",
      text: (_, c) =>
        `${c.B.N} хугацааг зөвхөн урьдчилан мэдэх, зайлсхийх боломжгүй гамшиг, онцгой нөхцөл байдал үргэлжилсэн хоногоор хойшлуулж болно. Энэ тухайгаа 10 хоногийн дотор баримтын хамт ${c.A.d} бичгээр мэдэгдэнэ. Бусад шалтгаанаар зөвхөн ${c.A.G} бичгээр өгсөн зөвшөөрлөөр хойшлуулна.`,
      law: ["222.2", "202.2.4"],
    },
    {
      id: "grace",
      level: "care",
      when: (f, c) => first(c) && !f.is("move", "alone", "force", "agree") && (f.num("grace") ?? 0) >= 30,
      title: (f) => `${f.num("grace")} хоног хүртэл хоцорсон ч хариуцлага хүлээхгүй гэжээ`,
      explain: (_, c) => `Энэ хугацаанд ${c.you.abl} алданги нэхэж болохгүй, түрээс, зээлийн хүүгээ өөрөө дааж хүлээхээр ойлгогдоно. ${STANDARD}`,
      advice: "Энэ хугацааг хасуулах, эсвэл таны төлбөр хоцроход ч адилхан хугацаа өгөхөөр бичүүлээрэй.",
      text: (_, c) => `${c.B.N} сууцыг хугацаанд нь хүлээлгэн өгөөгүй бол хоцорсон эхний өдрөөс эхлэн энэ гэрээнд заасан алдангийг ${c.A.d} төлнө.`,
      law: ["202.2.12"],
    },
  ],
  missing: {
    title: "Барилга хэзээ дуусаж, сууцыг хэзээ өгөх нь бичигдээгүй",
    why: "Хугацаагүй бол нөгөө тал хэдийд ч шаардаж болно гэж хуульд заасан ч баригдаж байгаа барилгын хувьд хоцорсон эсэхийг тогтооход маргаан гарна.",
    text: (c) => `${c.B.N} барилгыг 20___ оны ___ сарын ___-ны өдрийн дотор ашиглалтад оруулж, сууцыг 20___ оны ___ сарын ___-ны өдрийн дотор ${c.A.d} хүлээлгэн өгнө.`,
    law: ["208.2"],
    words: ["ашиглалтад ор", "ашиглалтанд ор", "хүлээлгэн өг", "хүлээлгэж өг", "барьж дуус", "улирал", "улирлын"],
  },
};

const RAISE: Topic = {
  ...CHANGE,
  label: "Үнэ, нөхцөлийг өөрчлөх",
  find: "A clause that lets the price (also the price of one square metre), the payment schedule or another term change after signing, or says how the contract may be changed. Changes of the flat itself (layout, floor, materials) belong to design, and a recalculation because the measured area differs belongs to area.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж өөрчлөх",
      ask: "how the change is made",
      options: [
        { id: "alone", label: "Нэг тал дангаараа", ask: "one party decides alone; telling the other party is not consent" },
        { id: "index", label: "Зах зээл, ханш, материалын үнийг дагаж", ask: "the price moves by itself with market prices, inflation, the cost of materials or work, or an exchange rate" },
        { id: "agree", label: "Хоёр тал тохиролцоно", ask: "only by agreement of both parties, or the price does not change" },
      ],
    },
    { id: "who", kind: "who", label: "Хэн өөрчлөх", ask: "the party that may change it alone; both if agreement of both is needed" },
    {
      id: "what",
      kind: "choice",
      label: "Юуг",
      ask: "what may change",
      options: [
        { id: "price", label: "Үнийг", ask: "the price" },
        { id: "other", label: "Бусад нөхцөлийг", ask: "only other terms, not the price" },
      ],
    },
  ],
  note: "Нөхцөл байдал илт өөрчлөгдвөл гэрээгээ түүнд нийцүүлэхийг талууд бие биеэсээ шаардаж болно гэж хуульд заасан.",
  law: ["220.1", "220.3"],
  also: "үнэ нэмэх нэмэгдэх өсөх метр квадрат материал ханш",
  rules: [
    {
      id: "price",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "alone") && f.theirs() && !f.mine() && !f.is("what", "other"),
      title: (_, c) => `${c.B.N} үнийг дангаараа нэмж болохоор байна`,
      explain: `Жишээ нь 1 м² нь 200 000 төгрөгөөр нэмэгдвэл 60 м² сууц 12 000 000 төгрөгөөр үнэтэй болно. Нөхцөл байдал илт өөрчлөгдсөн бол гэрээгээ нийцүүлэхийг талууд харилцан шаардах, өөрөөр хэлбэл ярилцаж шийдэх журмыг хуульд заасан. ${STANDARD}`,
      advice: "Гэрээнд бичсэн үнэ эцсийнх, зөвхөн хоёр тал бичгээр тохиролцвол өөрчлөгдөнө гэж засуулаарай.",
      text: (_, c) => `Гэрээнд заасан үнэ эцсийнх байна. Материалын үнэ, ажлын хөлс, валютын ханш өөрчлөгдсөн нь дангаараа үнийг нэмэх эрхийг ${c.B.d} олгохгүй. Үнийг зөвхөн талууд бичгээр харилцан тохиролцож өөрчилнө.`,
      law: ["220.1", "220.3", "202.2.7"],
    },
    {
      id: "index",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "index") && !f.is("what", "other"),
      title: "Үнэ зах зээл, материал, ханш дагаж нэмэгдэхээр байна",
      explain:
        "Эцсийн үнэ хэд болохыг одоо мэдэх боломжгүй гэсэн үг. Үнэ тодорхойлох аргаа талууд тохирч болно гэж хуульд заасан ч ямар тоо, баримтаас, хамгийн ихдээ хэдэн хувиар нэмэгдэхийг бичээгүй бол дараа нь их дүн нэхэгдэж болзошгүй.",
      advice: "Үнийг тогтмол болгуулаарай. Болохгүй бол дээд хязгаар, түүнээс давбал мөнгөө бүтэн буцааж аваад болих эрх бичүүлээрэй.",
      text: (_, c) => `Гэрээний хугацаанд үнэ нийт ____ хувиас илүү нэмэгдэхгүй. Үүнээс давахаар бол ${c.A.n} гэрээнээс татгалзаж болох бөгөөд ${c.B.n} төлсөн мөнгийг 30 хоногийн дотор бүтнээр нь буцаан төлнө.`,
      law: ["244.1"],
    },
    ...CHANGE.rules!.map((r) => ({ ...r, when: (f: Parameters<typeof r.when>[0], c: CheckCtx) => r.when(f, c) && (!first(c) || f.is("what", "other")) })),
  ],
};

const MONEY_BACK: Topic = {
  ...REFUND,
  label: "Цуцлагдвал мөнгийг буцаах",
  find: "What happens to the money the buyer has already paid if the contract is cancelled or ends: whether it is given back, how much the company keeps, and when it is given back. One entry for each reason for which the contract ends.",
  fields: [
    {
      id: "cause",
      kind: "choice",
      label: "Хэнээс болж",
      ask: "because of whom the contract ends",
      options: [
        { id: "buyer", label: "Захиалагчаас", ask: "the buyer cancels, does not pay or breaks the contract" },
        { id: "company", label: "Компаниас", ask: "the company is late, does not build, cancels or breaks the contract" },
        { id: "any", label: "Шалтгаанаас үл хамаарна", ask: "for whatever reason, or the clause does not say because of whom" },
      ],
    },
    {
      id: "back",
      kind: "choice",
      label: "Буцаах эсэх",
      ask: "what is given back",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "nothing is given back" },
        { id: "part", label: "Хэсгийг нь буцаана", ask: "a part, or the sum less a fine, a percentage or costs" },
        { id: "full", label: "Бүтнээр нь буцаана", ask: "everything" },
      ],
    },
    { id: "cut", kind: "percent", label: "Хэдэн хувийг хасах", ask: "the percentage that the company keeps; empty if the clause only says what percentage is given back" },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which it is given back (a month is 30)" },
    {
      id: "start",
      kind: "choice",
      label: "Хэзээнээс",
      ask: "from when it is given back",
      options: [
        { id: "resale", label: "Сууц дахин зарагдсаны дараа", ask: "only after the flat is sold to somebody else, or after the building is finished" },
        { id: "end", label: "Цуцалснаас, шаардсанаас хойш", ask: "counted from the end of the contract or from the request" },
      ],
    },
  ],
  also: "урьдчилгаа буцаах буцааж авах мөнгөө суутгах болих",
  rules: [
    {
      id: "fault",
      level: "care",
      when: (f, c) => first(c) && f.is("cause", "company") && f.is("back", "never", "part"),
      title: (_, c) => `${c.B.G} буруугаас цуцлагдсан ч мөнгөө бүтэн авахгүйгээр байна`,
      explain: `Хуулиар гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцаадаг. Нөгөө тал үүргээ зөрчсөнөөс болсон бол та учирсан хохирлоо ч нэхэж болно. ${STANDARD}`,
      advice: "Ийм үед бүх мөнгөө буцааж авч, хохирлоо төлүүлэхээр засуулаарай.",
      text: (_, c) => `${c.B.N} үүргээ зөрчсөнөөс болж гэрээ цуцлагдвал ${c.A.G} төлсөн мөнгийг 10 хоногийн дотор бүтнээр нь буцаан төлж, учирсан хохирлыг нөхөн төлнө.`,
      law: ["205.1", "227.1", "202.2.12", "202.2.15"],
    },
    {
      id: "never",
      level: "care",
      when: (f, c) => first(c) && !f.is("cause", "company") && f.is("back", "never"),
      title: "Цуцлагдвал төлсөн мөнгийг буцаахгүй гэжээ",
      explain: (_, c) =>
        `Хуулиар гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцаадаг. Таны буруугаас болсон бол ${c.you.n} учирсан хохирлоо нэхэж болох ч төлсөн мөнгө бүхэлдээ түүнд үлдэнэ гэсэн үг биш. Харин «дэнчин» гэж өгсөн мөнгө таны буруугаас болсон үед нөгөө талд үлдэж, хохиролд нь тооцогдоно. ${STANDARD}`,
      advice: "Зөвхөн баримтаар нотолсон зардлыг хасаж, үлдсэнийг буцаахаар засуулаарай.",
      text: (_, c) => `Гэрээ ${c.A.G} шалтгаанаар цуцлагдвал ${c.B.n} зөвхөн баримтаар нотолсон бодит зардлаа суутгаж, үлдсэн мөнгийг 30 хоногийн дотор буцаан төлнө. Бусад тохиолдолд төлсөн мөнгийг бүтнээр нь буцаана.`,
      law: ["205.1", "227.1", "233.3", "202.2.10"],
    },
    {
      id: "cut",
      level: "care",
      when: (f, c) => first(c) && !f.is("cause", "company") && !f.is("back", "never", "full") && (f.is("back", "part") ? f.num("cut") !== 0 : (f.num("cut") ?? 0) > 0),
      title: (f) => (f.num("cut") ? `Цуцлагдвал ${pct(f.num("cut")!)} хувийг суутгахаар байна` : "Цуцлагдвал мөнгөнөөс суутгал хийхээр байна"),
      explain: (f) =>
        `${f.num("cut") ? `Жишээ нь 100 000 000 төгрөгөөс ${pct(f.num("cut")!)} хувь гэдэг нь ${money(f.num("cut")! * 1_000_000)} төгрөг.` : "Хэдийг суутгахыг тоогоор бичээгүй бол дараа нь их дүн хасагдаж болзошгүй."} Суутгал нь торгууль бол илт их дүнг шүүх багасгаж болно гэж хуульд заасан. ${STANDARD}`,
      advice: "Хувиар биш, баримтаар нотолсон бодит зардлыг л суутгахаар засуулаарай.",
      text: (_, c) => `Гэрээ ${c.A.G} шалтгаанаар цуцлагдвал ${c.B.n} зөвхөн баримтаар нотолсон бодит зардлаа суутгаж, үлдсэн мөнгийг 30 хоногийн дотор буцаан төлнө.`,
      law: ["232.8", "202.2.10"],
    },
    {
      id: "resale",
      level: "care",
      when: (f, c) => first(c) && f.is("start", "resale") && !f.is("back", "never"),
      title: "Мөнгийг сууц дахин зарагдсаны дараа л буцаахаар байна",
      explain: `Хэзээ зарагдахыг хэн ч мэдэхгүй тул мөнгө тань удаан хугацаагаар түгжигдэж болзошгүй. Гэрээнд өөрөөр заагаагүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэдэг гэж хуульд заасан. ${STANDARD}`,
      advice: "Сууц зарагдахаас үл хамааруулж, хэдэн хоногийн дотор буцаахыг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} буцаах мөнгийг сууцыг бусдад худалдсан эсэхээс үл хамааран гэрээ цуцлагдсанаас хойш 30 хоногийн дотор ${c.A.d} төлнө.`,
      law: ["208.3", "202.2.2"],
    },
    {
      id: "noTerm",
      level: "care",
      when: (f, c) => first(c) && f.is("back", "part", "full") && f.none("days") && !f.is("start", "resale"),
      title: "Мөнгийг хэдэн хоногийн дотор буцаах нь бичигдээгүй",
      explain: "Гэрээнд өөрөөр заагаагүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэнэ гэж хуульд заасан. Гэрээндээ бичүүлбэл нэхэхэд илүү амар.",
      advice: "Буцаах хоногийг тоогоор бичүүлээрэй.",
      text: (_, c) => `Гэрээ цуцлагдвал ${c.B.n} буцаах мөнгийг 30 хоногийн дотор ${c.A.d} төлнө.`,
      law: ["208.3"],
    },
    {
      id: "long",
      level: "care",
      when: (f, c) => first(c) && !f.is("back", "never") && !f.is("start", "resale") && (f.num("days") ?? 0) >= 60,
      title: (f) => `Мөнгийг ${f.num("days")} хоногийн дотор буцаахаар байна, энэ нь урт хугацаа`,
      explain: "Гэрээнд өөрөөр заагаагүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэнэ гэж хуульд заасан. Мөнгөө авах хүртлээ та өөр байр авч чадахгүй хүлээж болзошгүй.",
      advice: "Хугацааг богиносгож, хоцорвол алданги төлөхөөр бичүүлээрэй.",
      text: (_, c) => `Гэрээ цуцлагдвал ${c.B.n} буцаах мөнгийг 30 хоногийн дотор ${c.A.d} төлнө. Хоцорвол хоног тутамд төлөөгүй дүнгийн 0,5 хувийн алданги төлнө.`,
      law: ["208.3"],
    },
  ],
  missing: {
    title: "Гэрээ цуцлагдвал мөнгийг яаж буцаах нь бичигдээгүй",
    why: "Гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцаана гэж хуульд заасан. Гэхдээ хэдийг, хэдэн хоногийн дотор буцаахыг бичээгүй бол энэ үед хамгийн их маргаан гардаг.",
    text: (c) =>
      `Гэрээ ${c.A.G} шалтгаанаар цуцлагдвал ${c.B.n} баримтаар нотолсон бодит зардлаа суутгаж, үлдсэн мөнгийг 30 хоногийн дотор буцаан төлнө. ${c.B.G} шалтгаанаар цуцлагдвал төлсөн мөнгийг 10 хоногийн дотор бүтнээр нь буцаана.`,
    law: ["205.1", "208.3"],
    words: ["буцаан", "буцааж", "буцаах", "суутга"],
  },
};

const BOUND: Topic = {
  ...LOCKED,
  label: "Гэрээг цуцлахыг хориглох",
  find: "A clause that says that the buyer or the company may not cancel or leave the contract at all. How much money is kept or given back after cancelling belongs to refund.",
  fields: [{ id: "who", kind: "who", label: "Хэн цуцалж болохгүй", ask: "the party that may not cancel" }],
  note: "Нэг тал үүргээ зөрчөөд, нэмэлт хугацаанд ч засаагүй бол нөгөө тал гэрээнээс татгалзаж болно гэж хуульд заасан.",
  law: ["225.1"],
  also: "болих цуцлах татгалзах",
  rules: [
    {
      id: "banned",
      level: "care",
      when: (f) => f.mine(),
      title: "Та гэрээг цуцлах эрхгүй гэжээ",
      explain: (_, c) =>
        first(c)
          ? `Барилга зогссон, их хоцорсон ч болих боломжгүй мэт бичигджээ. Хуулиар нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол та гэрээнээс татгалзаж болно. Ажил гүйцэтгэх гэрээ бол захиалагч ажил дуусахаас өмнө хэдийд ч цуцалж болох ба учирсан хохирлыг нөхөн төлдөг. ${STANDARD}`
          : `Хуулиар нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол та гэрээнээс татгалзаж болно. ${STANDARD}`,
      advice: "Энэ заалтыг хасуулж, аль ч тал ямар үед цуцалж болохыг бичүүлээрэй.",
      text: "Нэг тал үүргээ зөрчиж, бичгээр өгсөн 30 хоногийн хугацаанд арилгаагүй бол нөгөө тал гэрээнээс татгалзаж болно.",
      law: ["225.1", "355.2", "355.6", "202.2.8"],
    },
  ],
};

const AREA: Topic = {
  id: "area",
  label: "Талбай зөрвөл яаж тооцох",
  find: "What happens to the price if the measured area of the finished flat is larger or smaller than the area in the contract. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж тооцох",
      ask: "how the difference is settled",
      options: [
        { id: "both", label: "Хоёр тийшээ тооцно", ask: "the buyer pays for the extra area, and gets money back for the missing area" },
        { id: "more", label: "Илүү гарвал л нэмж төлнө", ask: "the buyer pays for the extra area, but the clause does not give money back for the missing area" },
        { id: "none", label: "Дахин тооцохгүй", ask: "the price stays the same whatever the measured area is" },
      ],
    },
    { id: "free", kind: "percent", label: "Хэдэн хувь хүртэл тооцохгүй", ask: "the difference that is not settled, as a percentage of the area" },
  ],
  note: "Худалдах-худалдан авах гэрээгээр тохирсон хэмжээнээс дутуу авсан бол дутуу хэсгийн үнийг хувь тэнцүүлэн буцааж төлнө, илүү авсан бол нэмж төлнө гэж хуульд заасан.",
  law: ["254.4", "254.5"],
  also: "талбай хэмжилт зөрүү метр квадрат",
  rules: [
    {
      id: "more",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "more"),
      title: "Талбай их гарвал та нэмж төлнө, дутуу гарвал буцаах нь бичигдээгүй",
      explain: "Барилга дуусаад хэмжихэд талбай хоёр тийшээ зөрж болдог. Худалдах-худалдан авах гэрээгээр тохирсон хэмжээнээс дутуу авсан бол дутуу хэсгийн үнийг хувь тэнцүүлэн буцааж төлнө гэж хуульд заасан.",
      advice: "Дутуу гарвал мөн адил мөнгө буцаахаар бичүүлээрэй.",
      text: (_, c) =>
        `Барилга дууссаны дараа сууцны талбайг мэргэжлийн байгууллагын хэмжилтээр тогтооно. Гэрээнд заасан талбайгаас зөрвөл 1 м² талбайн үнээр тооцож, илүү гарсан хэсгийн үнийг ${c.A.n} нэмж төлж, дутуу гарсан хэсгийн үнийг ${c.B.n} буцаан төлнө.`,
      law: ["254.4"],
    },
    {
      id: "none",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "none"),
      title: "Талбай дутуу гарсан ч үнийг дахин тооцохгүй гэжээ",
      explain:
        "Жишээ нь 1 м² нь 3 500 000 төгрөгийн үнэтэй сууц 2 м² дутуу гарвал 7 000 000 төгрөг болно. Харин илүү гарвал та нэмж төлөхгүй. Худалдах-худалдан авах гэрээгээр тохирсон хэмжээнээс дутуу авсан бол дутуу хэсгийн үнийг хувь тэнцүүлэн буцааж төлнө гэж хуульд заасан.",
      advice: "Зөрүүг хоёр тийшээ адилхан тооцохоор засуулаарай.",
      text: (_, c) =>
        `Барилга дууссаны дараа сууцны талбайг мэргэжлийн байгууллагын хэмжилтээр тогтооно. Гэрээнд заасан талбайгаас зөрвөл 1 м² талбайн үнээр тооцож, илүү гарсан хэсгийн үнийг ${c.A.n} нэмж төлж, дутуу гарсан хэсгийн үнийг ${c.B.n} буцаан төлнө.`,
      law: ["254.4"],
    },
    {
      id: "free",
      level: "care",
      when: (f, c) => first(c) && !f.is("how", "none", "more") && (f.num("free") ?? 0) >= 3,
      title: (f) => `Талбай ${pct(f.num("free")!)} хувь хүртэл зөрсөн ч тооцоо хийхгүй гэжээ`,
      explain: (f) => `60 м² сууцанд ${pct(f.num("free")!)} хувь гэдэг нь ${pct(0.6 * f.num("free")!)} м². Энэ хэмжээгээр дутуу гарсан ч мөнгө буцахгүй, илүү гарсан ч та нэмж төлөхгүй.`,
      advice: "Энэ хувийг багасгах, эсвэл зөрүү бүрийг тооцохоор өөрчлүүлээрэй.",
      text: "Сууцны хэмжсэн талбай гэрээнд зааснаас 1 хувиас илүү зөрвөл талууд зөрүүг 1 м² талбайн үнээр тооцож, харилцан төлбөр хийнэ.",
    },
  ],
  missing: {
    title: "Талбай зөрвөл үнийг яаж тооцох нь бичигдээгүй",
    why: "Барилга дуусаад хэмжихэд талбай зурагт зааснаас зөрөх нь бий. Худалдах-худалдан авах гэрээгээр тохирсон хэмжээнээс дутуу авсан бол дутуу хэсгийн үнийг буцааж, илүү авсан бол нэмж төлнө гэж хуульд заасан.",
    text: (c) =>
      `Барилга дууссаны дараа сууцны талбайг мэргэжлийн байгууллагын хэмжилтээр тогтооно. Гэрээнд заасан талбайгаас зөрвөл 1 м² талбайн үнээр тооцож, илүү гарсан хэсгийн үнийг ${c.A.n} нэмж төлж, дутуу гарсан хэсгийн үнийг ${c.B.n} буцаан төлнө.`,
    law: ["254.4", "254.5"],
    words: ["зөрүү", "зөрвөл", "зөрөх", "хэмжилт", "илүү гар", "дутуу гар"],
  },
};

const TITLE: Topic = {
  id: "title",
  label: "Гэрчилгээ гаргах, бүртгүүлэх",
  find: "Registering the flat in the buyer's name: who applies for the ownership certificate (өмчлөх эрхийн гэрчилгээ), within how many days, and who pays the notary and registration costs. One entry per numbered clause, holding everything that it says.",
  fields: [
    { id: "who", kind: "who", label: "Хэн бүртгүүлэх", ask: "the party that applies for the certificate or hands over the papers for it" },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "within how many days it is applied for or given (a month is 30)" },
    {
      id: "time",
      kind: "choice",
      label: "Хугацаа бичсэн эсэх",
      ask: "whether the time for the certificate is given",
      options: [
        { id: "set", label: "Бичсэн", ask: "a date, or a number of days within which it is applied for or given" },
        { id: "open", label: "Өдөргүй", ask: "no date and no number of days" },
      ],
    },
    { id: "cost", kind: "who", label: "Зардлыг хэн төлөх", ask: "the party that pays the notary and registration costs; both if shared" },
  ],
  note: "Сууц өмчлөх эрх улсын бүртгэлд бүртгүүлснээр үүсдэг. Бүртгүүлэх хүсэлтийг шилжүүлж байгаа, авч байгаа аль ч тал гаргаж болно. Өөрөөр тохироогүй бол нотариат, бүртгэлийн зардлыг худалдан авагч хариуцна гэж хуульд заасан.",
  law: ["110.1", "109.1", "245.2"],
  also: "гэрчилгээ нэр шилжүүлэх нотариат бүртгэл",
  whole: [
    {
      id: "noDays",
      level: "care",
      when: (all, c) => (first(c) && all.some((f) => !f.none("who")) && all.every((f) => f.none("days") && (f.none("time") || f.is("time", "open"))) ? all : []),
      title: "Гэрчилгээг хэдэн хоногийн дотор гаргах нь бичигдээгүй",
      explain: "Сууц улсын бүртгэлд таны нэр дээр бүртгэгдсэн үед л таны өмч болно. Хугацаа бичээгүй бол «удахгүй гарна» гээд олон сараар сунжрах эрсдэлтэй. Бүртгүүлэх хүсэлтийг та өөрөө ч гаргаж болно гэж хуульд заасан.",
      advice: "Төлбөрөө дуусгаснаас хойш хэдэн хоногийн дотор бүртгүүлэхийг тоогоор бичүүлээрэй.",
      text: (_, c) =>
        `${c.A.N} төлбөрөө бүрэн төлснөөс хойш ажлын 10 өдрийн дотор ${c.B.n} сууц өмчлөх эрхийг ${c.A.G} нэр дээр бүртгүүлэхэд шаардлагатай бүх баримтыг бүрдүүлж өгнө. ${c.A.N} мэдүүлгээ өөрөө ч гаргаж болно.`,
      law: ["110.1", "109.1"],
    },
  ],
  rules: [
    {
      id: "long",
      level: "care",
      when: (f, c) => first(c) && (f.num("days") ?? 0) >= 60,
      title: (f) => `Гэрчилгээг ${f.num("days")} хоногийн дотор гаргахаар байна`,
      explain: "Анх удаа бүртгүүлэхэд улсын бүртгэгч баримтын эх хувийг хүлээн авснаас хойш ажлын 5 өдрийн дотор шийдвэрлэнэ гэж хуульд заасан. Энэ хооронд та сууцаа зарах, барьцаалах боломжгүй.",
      advice: "Яагаад ийм удаан хугацаа хэрэгтэйг асууж, богиносгуулаарай.",
      text: (_, c) => `${c.A.N} төлбөрөө бүрэн төлснөөс хойш ажлын 10 өдрийн дотор ${c.B.n} сууц өмчлөх эрхийг ${c.A.G} нэр дээр бүртгүүлэхэд шаардлагатай бүх баримтыг бүрдүүлж өгнө.`,
      law: ["L13589-10.5"],
    },
  ],
  missing: {
    title: "Өмчлөх эрхийн гэрчилгээг хэн, хэзээ гаргах нь бичигдээгүй",
    why: "Сууц өмчлөх эрх улсын бүртгэлд бүртгүүлснээр үүсдэг. Өөрөөр тохироогүй бол нотариат, бүртгэлийн зардлыг худалдан авагч хариуцна гэж хуульд заасан.",
    text: (c) =>
      `${c.A.N} төлбөрөө бүрэн төлснөөс хойш ажлын 10 өдрийн дотор ${c.B.n} сууц өмчлөх эрхийг ${c.A.G} нэр дээр бүртгүүлэхэд шаардлагатай бүх баримтыг бүрдүүлж өгнө. Нотариат, бүртгэлийн зардлыг ____________________ төлнө.`,
    law: ["110.1", "245.2"],
    words: ["гэрчилгээ", "өмчлөх эрх", "улсын бүртгэл"],
  },
};

const PLEDGE: Topic = {
  id: "pledge",
  label: "Барилга, сууц барьцаанд байх",
  find: "Whether the land, the building or the flat is pledged, mortgaged or seized, or may be pledged by the company to a bank or to another person (барьцаа, ипотек, битүүмжлэл). The buyer's own bank loan belongs to loan.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Барьцаа",
      ask: "what the clause says",
      options: [
        { id: "now", label: "Одоо барьцаанд байгаа", ask: "it is already pledged or seized" },
        { id: "free", label: "Барьцаалж болно", ask: "the company may pledge it, or the buyer agrees to that in advance" },
        { id: "no", label: "Барьцаагүй, зөвшөөрөлгүй барьцаалахгүй", ask: "it is not pledged, or may be pledged only with the buyer's written consent" },
      ],
    },
  ],
  note: "Барьцаанд байгаа зүйл өөр хүний өмчлөлд шилжсэн ч барьцаа нь хүчинтэй хэвээр үлдэнэ гэж хуульд заасан.",
  law: ["L118-28.4"],
  also: "барьцаа банк ипотек битүүмжлэл",
  rules: [
    {
      id: "now",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "now"),
      title: "Газар, барилга, эсвэл сууц нь барьцаанд байгаа гэжээ",
      explain: (_, c) => `Барьцаанд байгаа зүйл өөр хүний өмчлөлд шилжсэн ч барьцаа нь хүчинтэй хэвээр үлдэнэ гэж хуульд заасан. ${c.You.N} өрөө төлөхгүй бол таны мөнгөө төлсөн сууц ч эрсдэлд орж болзошгүй.`,
      advice: "Төлбөрөө бүрэн төлөхөд таны сууц барьцаанаас чөлөөлөгдөнө гэсэн барьцаалагчийн бичгийг шаардаарай.",
      text: (_, c) =>
        `${c.B.N} сууцыг хүлээлгэн өгөхөөс өмнө барьцаанаас чөлөөлж, энэ тухай барьцаалагчийн бичгийг ${c.A.d} өгнө. ${c.B.N} сууцыг барьцаа, битүүмжлэл, гуравдагч этгээдийн эрхгүйгээр ${c.A.G} өмчлөлд шилжүүлнэ.`,
      law: ["L118-28.4"],
    },
    {
      id: "free",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "free"),
      title: (_, c) => `${c.B.N} таны захиалсан барилга, сууцыг барьцаалж болохоор байна`,
      explain: "Таны мөнгөөр баригдаж байгаа сууц өөр зээлийн барьцаа болж болзошгүй. Барьцаанд байгаа зүйл өөр хүний өмчлөлд шилжсэн ч барьцаа нь хүчинтэй хэвээр үлдэнэ гэж хуульд заасан.",
      advice: "Зөвхөн таны бичгээр өгсөн зөвшөөрлөөр барьцаалахаар засуулаарай.",
      text: (_, c) =>
        `${c.B.N} газар, барилга, сууцыг ${c.A.G} бичгээр өгсөн зөвшөөрөлгүйгээр барьцаалахгүй. ${c.B.N} сууцыг барьцаа, битүүмжлэл, гуравдагч этгээдийн эрхгүйгээр ${c.A.G} өмчлөлд шилжүүлнэ.`,
      law: ["L118-28.4"],
    },
  ],
  missing: {
    title: "Газар, барилга, сууц барьцаанд байгаа эсэх бичигдээгүй",
    why: "Барьцаанд байгаа зүйл өөр хүний өмчлөлд шилжсэн ч барьцаа нь хүчинтэй хэвээр үлдэнэ гэж хуульд заасан. Тиймээс мөнгөө төлөхөөсөө өмнө мэдэж байх хэрэгтэй.",
    text: (c) =>
      `Гэрээ байгуулах үед газар, барилгад байгаа барьцаа: ____________________. ${c.B.N} газар, барилга, сууцыг ${c.A.G} бичгээр өгсөн зөвшөөрөлгүйгээр барьцаалахгүй бөгөөд сууцыг барьцаа, битүүмжлэл, гуравдагч этгээдийн эрхгүйгээр ${c.A.G} өмчлөлд шилжүүлнэ.`,
    law: ["L118-28.4"],
    words: ["барьцаа", "ипотек", "битүүмж"],
    when: first,
  },
};

const DESIGN: Topic = {
  id: "design",
  label: "Төлөвлөлт, материалыг өөрчлөх",
  find: "Whether the company may change the flat or the building itself after signing: the drawings, layout, size, floor, door number, windows, materials, equipment or surroundings.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж өөрчлөх",
      ask: "how the change is made",
      options: [
        { id: "alone", label: "Компани дангаараа", ask: "the company decides alone, or only tells the buyer, or the buyer gives up complaints about such changes" },
        { id: "agree", label: "Захиалагчийн зөвшөөрлөөр", ask: "only with the buyer's consent" },
      ],
    },
  ],
  note: "Гэрээнд зааснаас өөр гүйцэтгэлийг хүлээн авахаас татгалзаж болно гэж хуульд заасан.",
  law: ["213.2"],
  also: "зураг төлөвлөлт материал давхар өөрчлөх",
  rules: [
    {
      id: "alone",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "alone"),
      title: (_, c) => `${c.B.N} төлөвлөлт, материалыг дангаараа өөрчилж болохоор байна`,
      explain: `Сонгосон давхар, өрөөний хэмжээ, цонх, материал тань өөр болж гарч болзошгүй. Хуулиар гэрээнд зааснаас өөр гүйцэтгэлийг хүлээн авахаас татгалзаж болно. ${STANDARD}`,
      advice: "Зөвхөн таны бичгээр өгсөн зөвшөөрлөөр, үнийг нь дахин тооцож өөрчлөхөөр засуулаарай.",
      text: (_, c) => `${c.B.N} сууцны байршил, хэмжээ, төлөвлөлт, хийх ажил, материалыг ${c.A.G} бичгээр өгсөн зөвшөөрөлгүйгээр өөрчлөхгүй. Зөвшөөрсөн өөрчлөлтөөс болж үнэ буурах бол зөрүүг ${c.A.d} буцаан төлнө.`,
      law: ["213.2", "202.2.4"],
    },
  ],
};

const FINISH: Topic = {
  id: "finish",
  label: "Ямар засалтай өгөх",
  find: "In what state the flat is handed over: finishing of walls and floors (засал), doors, windows, plumbing, electrical fittings, kitchen, materials and quality.",
  note: "Чанарыг нь гэрээнд заагаагүй бол зориулалтаар нь ашиглах боломжтой байхад л доголдолгүй гэж үздэг гэж хуульд заасан. Тиймээс засал, материалыг нэрлэж бичих нь хоёр талд хэрэгтэй.",
  law: ["251.2", "353.3"],
  also: "засал хаалга цонх шал материал",
  missing: {
    title: "Сууцыг ямар засалтай, ямар материалтай өгөх нь бичигдээгүй",
    why: "Чанарыг нь гэрээнд заагаагүй бол зориулалтаар нь ашиглах боломжтой байхад л доголдолгүй гэж үздэг гэж хуульд заасан. Засалгүй, эсвэл өөр материалтай гарвал маргаан гарна.",
    text: "Сууцыг дараах байдалтай хүлээлгэн өгнө: хана, тааз ____________________, шал ____________________, хаалга ____________________, цонх ____________________, ариун цэврийн өрөө ____________________, гал тогоо ____________________, цахилгаан, сантехник ____________________.",
    law: ["251.2", "353.3"],
    words: ["засал", "заслын", "заслаар", "карказ", "каркас", "тоноглол", "обой", "паркет"],
  },
};

const ADS: Topic = {
  id: "ads",
  label: "Зураг, сурталчилгаа",
  find: "What the contract says about advertising pictures, brochures, models, show flats or drawings of the building or the flat: whether they are part of the contract or not binding. One entry per clause.",
  fields: [
    {
      id: "bind",
      kind: "choice",
      label: "Хүчинтэй эсэх",
      ask: "whether they bind the company",
      options: [
        { id: "no", label: "Зөвхөн танилцуулга", ask: "they are only for information, or the real building may differ from them" },
        { id: "yes", label: "Гэрээнд хавсаргасан", ask: "they are attached to the contract or part of it" },
      ],
    },
  ],
  note: "Орчны тохижилт, төлөвлөлт, дэд бүтцийн талаарх зураг, сурталчилгаа бодит байдалд нийцсэн байх, түүнийг хэрэглэгчтэй байгуулах гэрээнд хавсаргах үүргийг барилга бариулж байгаа талд хуулиар өгсөн.",
  law: ["L11705-37.1.17", "L11705-37.1.18"],
  also: "зураг сурталчилгаа танилцуулга загвар",
  rules: [
    {
      id: "no",
      level: "care",
      when: (f, c) => first(c) && f.is("bind", "no"),
      title: "Зураг, сурталчилгаа бодит байдлаас өөр байж болно гэжээ",
      explain: "Хуулиар орчны тохижилт, төлөвлөлт, дэд бүтцийн талаарх зураг, сурталчилгаа бодит байдалд нийцсэн байх бөгөөд түүнийг хэрэглэгчтэй байгуулах гэрээнд хавсаргадаг. Энэ заалтаар ногоон байгууламж, зогсоол, тоглоомын талбай зурагт байгаагаас өөр гарахад танд гомдоллох үндэслэлгүй мэт болж байна.",
      advice: "Танд үзүүлсэн зураг, танилцуулгыг гэрээнд хавсаргуулж, энэ заалтыг хасуулаарай.",
      text: (_, c) => `${c.B.G} танилцуулсан орчны тохижилт, төлөвлөлтийн зураг, танилцуулга, сууцны төлөвлөлтийн зургийг энэ гэрээнд хавсаргана. Эдгээр нь гэрээний салшгүй хэсэг байна.`,
      law: ["L11705-37.1.17", "L11705-37.1.18"],
    },
  ],
  missing: {
    title: "Төлөвлөлтийн зураг, танилцуулгыг гэрээнд хавсаргаагүй",
    why: "Орчны тохижилт, төлөвлөлтийн талаарх зураг, сурталчилгааг хэрэглэгчтэй байгуулах гэрээнд хавсаргахаар хуульд заасан. Хавсаргасан бол дууссаны дараа юу амласан байсныг тулгаж болно.",
    text: (c) => `${c.B.G} танилцуулсан орчны тохижилт, төлөвлөлтийн зураг, танилцуулга, сууцны төлөвлөлтийн зургийг энэ гэрээнд хавсаргана. Эдгээр нь гэрээний салшгүй хэсэг байна.`,
    law: ["L11705-37.1.18"],
    words: ["хавсралт", "хавсарга", "сурталчилгаа", "танилцуулга", "эскиз"],
  },
};

const ACCEPT: Topic = {
  id: "accept",
  label: "Шалгаж хүлээж авах",
  find: "How the flat is handed over and accepted: the inspection, the hand-over act (хүлээлцэх акт), what happens with defects found then, and what happens if the buyer does not come or does not sign. Also moving in before the building is commissioned.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж",
      ask: "what the clause says",
      options: [
        { id: "check", label: "Хамт шалгаж, актаар", ask: "the parties inspect it together, sign an act, or write down defects and repair them" },
        { id: "forced", label: "Доголдолтой ч хүлээж авна", ask: "the buyer must accept it although it has defects, or gives up complaints by accepting" },
        { id: "auto", label: "Ирээгүй бол авсанд тооцно", ask: "if the buyer does not come or does not sign in time, it counts as accepted" },
        { id: "early", label: "Ашиглалтад орохоос өмнө орж суух", ask: "the buyer may or must move in, live in or use the flat before the building is commissioned (ашиглалтад орохоос өмнө)" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "within how many days the buyer must come or accept it" },
  ],
  note: "Доголдлыг мэдсэн, мэдэх боломжтой байж хүлээж авсан худалдан авагч тэр доголдлоор шаардлага гаргах эрхээ алдана, харин худалдагч мэдсээр байж нуусан бол алдахгүй гэж хуульд заасан. Тиймээс илэрсэн зүйл бүрийг актад бичих нь чухал.",
  law: ["255.1.1", "255.2", "352.4"],
  also: "хүлээж авах акт доголдол түлхүүр орох",
  rules: [
    {
      id: "early",
      level: "limit",
      when: (f) => f.is("how", "early"),
      title: "Ашиглалтад ороогүй барилгад орж суухаар байна",
      explain: "Дуусаагүй, дууссан ч ашиглалтад оруулаагүй барилгыг ашиглахыг хуулиар хориглосон. Ийм барилгыг байнгын цахилгаан, дулаан, усаар хангахыг ч хориглодог тул аюулгүй байдал, зардлын маргаан гарна.",
      advice: "Барилга ашиглалтад орсны дараа л түлхүүр өгч, авахаар засаарай.",
      text: (_, c) => `${c.B.N} сууцыг барилгыг ашиглалтад оруулсны дараа л ${c.A.d} хүлээлгэн өгнө.`,
      law: ["L11705-37.6", "L11705-48.2"],
    },
    {
      id: "forced",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "forced"),
      title: "Доголдолтой байсан ч сууцыг хүлээж авахаар байна",
      explain: `Доголдлыг мэдсээр байж, гомдолгүй хүлээж авбал дараа нь түүгээр шаардлага гаргах эрхээ алддаг. Гэрээнд зааснаас өөр гүйцэтгэлийг хүлээн авахаас татгалзаж болно гэж хуульд заасан. ${STANDARD}`,
      advice: "Илэрсэн доголдол бүрийг актад бичиж, засах хугацааг нь тогтоохоор засуулаарай.",
      text: (_, c) =>
        `Талууд сууцыг хамт шалгаж, илэрсэн доголдлыг хүлээлцэх актад бичнэ. ${c.B.N} доголдлыг 30 хоногийн дотор өөрийн зардлаар арилгана. Ашиглах боломжгүй доголдолтой бол ${c.A.n} сууцыг засаж дуустал хүлээн авахаас татгалзаж болно.`,
      law: ["255.1.1", "352.4", "213.2", "202.2.8"],
    },
    {
      id: "auto",
      level: "care",
      when: (f, c) => first(c) && f.is("how", "auto"),
      title: "Хугацаандаа очоогүй бол сууцыг хүлээж авсанд тооцохоор байна",
      explain: (f) =>
        `${f.num("days") ? `Гэрээнд ${f.num("days")} хоног гэж бичсэн. ` : ""}Захиалсан ажлыг хугацаанд нь хүлээж аваагүй бол хүлээн авсанд тооцдог гэж хуульд ч заасан. Мэдэгдлийг нь хараагүй бол та үзээгүй сууцаа доголдолгүй авсан мэт болж болзошгүй.`,
      advice: "Танд бичгээр, утсаар мэдэгдэх, очих өдрөө тохирох журмыг нэмүүлээрэй. Утас, хаяг өөрчлөгдвөл компанид мэдэгдээрэй.",
      text: (_, c) => `${c.B.N} хүлээлгэн өгөх өдрөө 14 хоногийн өмнө ${c.A.d} бичгээр, утсаар мэдэгдэнэ. ${c.A.N} хүндэтгэх шалтгаантай бол талууд өөр өдөр тохиролцоно.`,
      law: ["351.2"],
    },
  ],
  missing: {
    title: "Сууцыг шалгаж хүлээж авах журам, акт бичигдээгүй",
    why: "Доголдлыг мэдсэн, мэдэх боломжтой байж хүлээж авсан худалдан авагч тэр доголдлоор шаардлага гаргах эрхээ алдана, харин худалдагч мэдсээр байж нуусан бол алдахгүй гэж хуульд заасан. Юу илэрснийг актад бичсэн бол маргаан багатай.",
    text: (c) => `Талууд сууцыг хамт шалгаж, илэрсэн доголдол, тоолуурын заалтыг хүлээлцэх актад бичнэ. ${c.B.N} актад бичсэн доголдлыг 30 хоногийн дотор өөрийн зардлаар арилгана.`,
    law: ["255.1.1", "255.2"],
    words: ["акт", "хүлээн авах", "хүлээж авах", "хүлээлцэх", "хүлээн авна"],
  },
};

const LAW_WARRANTY = "Барилгыг ашиглалтад зүгшрүүлэх, тохируулах хугацаа нэг жил, түүний дараах засал, материал, хийц, шугам сүлжээний хэвийн ашиглалтын хугацаа гурваас доошгүй жил байна гэж хуульд заасан.";
const LAW_FAULT = "Энэ гурван жилд гарсан зөрчлийг аль буруутай тал нь арилгаж, хохирлыг барагдуулна.";

const WARRANTY: Topic = {
  id: "warranty",
  label: "Чанарын баталгаа, доголдол засах",
  find: "What the company does about defects that show up after the hand-over: the warranty period (баталгаат хугацаа), the duty to repair, or a clause that it is not responsible for them. One entry per clause; if parts of the flat have different periods, one entry for each period.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Хариуцах эсэх",
      ask: "whether the company answers for defects after the hand-over",
      options: [
        { id: "given", label: "Хариуцна", ask: "it gives a warranty period or must repair defects" },
        { id: "denied", label: "Хариуцахгүй", ask: "it is not responsible, or the buyer repairs everything" },
      ],
    },
    { id: "months", kind: "count", unit: "сар", label: "Баталгаат хугацаа", ask: "the warranty period in months (a year is 12)" },
  ],
  note: `${LAW_WARRANTY} ${LAW_FAULT}`,
  law: ["L11705-14.3", "L11705-14.6", "L11705-14.7"],
  also: "баталгаа доголдол эвдрэл ус алдах дулаан засвар чанар",
  rules: [
    {
      id: "denied",
      level: "care",
      when: (f, c) => first(c) && f.is("kind", "denied"),
      title: "Хүлээж авсны дараах доголдлыг компани хариуцахгүй гэжээ",
      explain: `${LAW_WARRANTY} ${LAW_FAULT} Худалдагчийн хариуцлагыг гэрээгээр хязгаарлаж болдог ч мэдсээр байж нуусан доголдолд тийм тохиролцоо хүчин төгөлдөр бус. ${STANDARD}`,
      advice: "Энэ заалтыг хасуулж, баталгаат хугацаа, засах хоногийг бичүүлээрэй.",
      text: (_, c) =>
        `Чанарын баталгаат хугацаа барилга ашиглалтад орсноос хойш 4 жил байна. Энэ хугацаанд илэрсэн доголдлыг ${c.B.n} 14 хоногийн дотор, ус алдах, дулаан, цахилгаан тасрах зэрэг яаралтай доголдлыг нэн даруй өөрийн зардлаар арилгана. ${c.A.G} буруугаас болсон эвдрэл үүнд хамаарахгүй.`,
      law: ["L11705-14.3", "L11705-14.6", "L11705-14.7", "257.1", "202.2.14"],
    },
    {
      id: "short",
      level: "care",
      when: (f, c) => first(c) && !f.is("kind", "denied") && f.num("months") !== null && f.num("months")! < 36,
      title: (f) => (f.num("months") ? `Баталгаат хугацаа ${f.num("months")} сар гэж богино байна` : "Баталгаат хугацаа өгөөгүй байна"),
      explain: `${LAW_WARRANTY} ${LAW_FAULT} Гэрээний богино хугацаа дууссаны дараа доголдол гарвал энэ дээр маргалдах болно.`,
      advice: "Хугацааг хуульд заасан жилүүдтэй нийцүүлж сунгуулаарай.",
      text: (_, c) =>
        `Чанарын баталгаат хугацаа барилга ашиглалтад орсноос хойш 4 жил байна. Энэ хугацаанд илэрсэн доголдлыг ${c.B.n} 14 хоногийн дотор, ус алдах, дулаан, цахилгаан тасрах зэрэг яаралтай доголдлыг нэн даруй өөрийн зардлаар арилгана. ${c.A.G} буруугаас болсон эвдрэл үүнд хамаарахгүй.`,
      law: ["L11705-14.3", "L11705-14.6", "L11705-14.7"],
    },
  ],
  missing: {
    title: "Чанарын баталгаа, доголдол засах хугацаа бичигдээгүй",
    why: `${LAW_WARRANTY} Гэрээнд засах хоногийг бичээгүй бол ус, дулаан алдах үед хэн, хэзээ засах дээр цаг алддаг.`,
    text: (c) =>
      `Чанарын баталгаат хугацаа барилга ашиглалтад орсноос хойш 4 жил байна. Энэ хугацаанд илэрсэн доголдлыг ${c.B.n} 14 хоногийн дотор, ус алдах, дулаан, цахилгаан тасрах зэрэг яаралтай доголдлыг нэн даруй өөрийн зардлаар арилгана. ${c.A.G} буруугаас болсон эвдрэл үүнд хамаарахгүй.`,
    law: ["L11705-14.3", "L11705-14.6"],
    words: ["баталгаат", "доголд", "засварл", "гэмтэл", "согог"],
  },
};

const EXTRA: Topic = {
  id: "extra",
  label: "Үнээс гадуур нэмэлт зардал",
  find: "Costs that are paid on top of the price or are said to be included in it: connecting outside water, heating and power networks, a substation, commissioning the building, clearing the land. Notary and registration costs belong to title, and monthly bills belong to bills.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар зардал",
      ask: "which cost",
      options: [
        { id: "network", label: "Гадна шугам, дэд өртөө", ask: "outside networks (гадна шугам сүлжээ), a substation (дэд өртөө), a water or heating centre" },
        { id: "commission", label: "Ашиглалтад оруулах, газар чөлөөлөх", ask: "commissioning the building, the commission's work, or clearing the building site" },
        { id: "other", label: "Бусад", ask: "another cost" },
      ],
    },
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays it on top of the price; party b if it is included in the price" },
  ],
  note: "Барилгыг ашиглалтад оруулах зардлыг барилга бариулж байгаа тал хариуцна. Гадна шугам сүлжээ, дэд өртөөнд зарцуулсан хөрөнгийг орон сууцны өртөгт оруулж тооцохыг хуулиар хориглосон. Үнээс гадна мөнгө нэхэхгүй гэж бичсэн бол маргаан багатай.",
  law: ["L11705-37.1.20", "L439-14¹.1"],
  also: "нэмэлт төлбөр шугам холболт тоолуур",
  rules: [
    {
      id: "network",
      level: "care",
      when: (f, c) => first(c) && f.mine() && f.is("what", "network"),
      title: "Гадна шугам, дэд өртөөний зардлыг танаас авахаар байна",
      explain: "Орон сууцны гадна шугам сүлжээ, дэд өртөө, ус, дулаан дамжуулах төвд зарцуулсан хөрөнгийг сууцны өртөгт оруулж тооцохыг хуулиар хориглосон. Тиймээс энэ мөнгийг ямар үндэслэлээр нэхэж байгааг тайлбарлуулах хэрэгтэй.",
      advice: "Энэ зардлыг хасуулж, гэрээний үнээс өөр мөнгө нэхэхгүй гэж бичүүлээрэй.",
      text: (_, c) => `Барилгыг барих, ашиглалтад оруулах, гадна шугам сүлжээнд холбох зардлыг ${c.B.n} хариуцна. ${c.B.N} гэрээнд заасан үнээс гадна ${c.A.abl} нэмж мөнгө авахгүй.`,
      law: ["L439-14¹.1"],
    },
    {
      id: "commission",
      level: "care",
      when: (f, c) => first(c) && f.mine() && f.is("what", "commission"),
      title: "Барилгыг ашиглалтад оруулах зардлыг танаас авахаар байна",
      explain: "Барилгын талбайг чөлөөлөх, барилгыг ашиглалтад оруулах, ашиглалтад оруулах комиссын зардлыг барилга бариулж байгаа тал хариуцна гэж хуульд заасан.",
      advice: "Энэ зардлыг хасуулж, гэрээний үнээс өөр мөнгө нэхэхгүй гэж бичүүлээрэй.",
      text: (_, c) => `Барилгыг барих, ашиглалтад оруулах, гадна шугам сүлжээнд холбох зардлыг ${c.B.n} хариуцна. ${c.B.N} гэрээнд заасан үнээс гадна ${c.A.abl} нэмж мөнгө авахгүй.`,
      law: ["L11705-37.1.20"],
    },
  ],
  missing: {
    title: "Үнээс гадна нэмэлт мөнгө төлөх эсэх бичигдээгүй",
    why: "Дуусах дөхөхөд гадна шугам, холболт, ашиглалтад оруулах зардал гэж нэмж нэхэх тохиолдол гардаг. Үнэд юу багтсаныг одоо бичүүлбэл дараа нь маргаангүй.",
    text: (c) => `Барилгыг барих, ашиглалтад оруулах, гадна шугам сүлжээнд холбох зардлыг ${c.B.n} хариуцна. ${c.B.N} гэрээнд заасан үнээс гадна ${c.A.abl} нэмж мөнгө авахгүй.`,
    words: ["нэмэлт зардал", "нэмэлт төлбөр", "нэмж төл", "шугам сүлжээ", "дэд бүтэц", "багтсан"],
    when: first,
  },
};

const LOAN: Topic = {
  id: "loan",
  label: "Банкны зээлээр төлөх",
  find: "The buyer's bank loan or mortgage (ипотекийн зээл) for a part of the price: who arranges it, by when, and what happens if the bank refuses it. One entry.",
  fields: [
    {
      id: "fail",
      kind: "choice",
      label: "Банк татгалзвал",
      ask: "what happens if the bank does not give the loan",
      options: [
        { id: "own", label: "Өөрөө төлнө, мөнгө алдана", ask: "the buyer must still pay, or pays a fine, or loses money or the flat" },
        { id: "out", label: "Мөнгөө аваад болино", ask: "the buyer may cancel and gets the money back" },
      ],
    },
  ],
  note: "Байр авах зээлийн гэрээ хийхээс өмнө зээл олгогч нь хугацаа, төлбөр, хүү, бусад зардал, хугацаандаа төлөөгүй бол яахыг бичгээр, эсвэл цахимаар өгч, тайлбарлах үүрэгтэй гэж хуульд заасан.",
  law: ["L118-62.1"],
  also: "ипотек зээл банк татгалзах",
  rules: [
    {
      id: "own",
      level: "care",
      when: (f, c) => first(c) && f.is("fail", "own"),
      title: "Банк зээл олгоогүй ч та бүрэн хариуцахаар байна",
      explain: "Зээл олгох эсэхийг банк шийддэг, барилга дуусах үед болзол нь өөрчлөгдсөн байж болно. Энэ заалтаар банк татгалзсан ч үлдэгдлийг өөрөө олж төлөх, эсвэл мөнгөө алдах эрсдэл танд үлдэж байна.",
      advice: "Банк татгалзвал мөнгөө буцааж аваад болих эрх бичүүлээрэй. Гарын үсэг зурахаас өмнө банкнаасаа зээл авах боломжоо асуугаарай.",
      text: (_, c) => `Банк зээл олгохоос татгалзсан бол ${c.A.n} банкны хариуг хавсаргаж, гэрээнээс татгалзаж болно. Энэ үед ${c.B.n} төлсөн мөнгийг 30 хоногийн дотор бүтнээр нь буцаан төлнө.`,
    },
    {
      id: "silent",
      level: "care",
      when: (f, c) => first(c) && f.none("fail"),
      title: "Банк зээл олгохгүй бол яах нь бичигдээгүй",
      explain: "Зээл олгох эсэхийг банк шийддэг, барилга дуусах үед болзол нь өөрчлөгдсөн байж болно. Бичээгүй бол та төлбөрөө хоцроосон мэт болж, маргаан гарч болзошгүй.",
      advice: "Банк татгалзвал мөнгөө буцааж аваад болих эрх бичүүлээрэй. Гарын үсэг зурахаас өмнө банкнаасаа зээл авах боломжоо асуугаарай.",
      text: (_, c) => `Банк зээл олгохоос татгалзсан бол ${c.A.n} банкны хариуг хавсаргаж, гэрээнээс татгалзаж болно. Энэ үед ${c.B.n} төлсөн мөнгийг 30 хоногийн дотор бүтнээр нь буцаан төлнө.`,
    },
  ],
};

const HANDOVER_RIGHT: Topic = {
  ...ASSIGN,
  label: "Захиалгыг өөр хүнд шилжүүлэх",
  find: "Whether the buyer may pass the order on to another person, or the company may put another company in its place: with or without consent, and for what fee.",
  fields: [
    ...ASSIGN.fields!,
    { id: "fee", kind: "percent", label: "Шимтгэл, хувиар", ask: "what the buyer pays for passing the order on, as a percentage" },
    { id: "sum", kind: "money", label: "Шимтгэл, дүнгээр", ask: "what the buyer pays for passing the order on, as a fixed sum in төгрөг" },
  ],
  also: "шилжүүлэх нэр солих өөр хүнд зарах",
  rules: [
    {
      id: "fee",
      level: "care",
      when: (f, c) => first(c) && f.mine() && ((f.num("fee") ?? 0) > 0 || (f.num("sum") ?? 0) > 0),
      title: "Захиалгаа бусдад шилжүүлбэл та мөнгө төлөхөөр байна",
      explain: (f) =>
        `${f.num("fee") ? `Жишээ нь 150 000 000 төгрөгийн сууцанд ${pct(f.num("fee")!)} хувь гэдэг нь ${money(f.num("fee")! * 1_500_000)} төгрөг.` : `Гэрээнд ${money(f.num("sum")!)} төгрөг гэж бичсэн.`} Шаардах эрхээ шилжүүлэхийг гэрээгээр хязгаарлаж болдог ч бичиг солих ажилд ногдохоос их дүн бол багасгуулахыг хүсэж болно.`,
      advice: "Зөвхөн баримт солих бодит зардлыг төлөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} гэрээний эрхээ ${c.B.d} бичгээр мэдэгдэж бусдад шилжүүлж болно. Энэ үед ${c.A.n} зөвхөн баримт солих бодит зардлыг төлнө.`,
      law: ["123.3"],
    },
    {
      id: "free",
      level: "care",
      when: (f, c) => first(c) && f.theirs() && !f.mine() && f.is("consent", "free"),
      title: (_, c) => `${c.B.N} оронд өөр компани орж болохоор байна`,
      explain: `Өөр компани сууцаа барьж дуусгахгүй, төлсөн мөнгийг тань хүлээн зөвшөөрөхгүй байх эрсдэлтэй. Өрөө өөр хүнд шилжүүлэхийн тулд нэхэх эрхтэй талтай нь тохиролцдог гэж хуульд заасан. ${STANDARD}`,
      advice: "Зөвхөн таны бичгээр өгсөн зөвшөөрлөөр шилжүүлэхээр засуулаарай.",
      text: (_, c) => `${c.B.N} энэ гэрээгээр хүлээсэн үүргээ ${c.A.G} бичгээр өгсөн зөвшөөрөлгүйгээр бусдад шилжүүлэхгүй.`,
      law: ["124.1", "202.4"],
    },
    ...ASSIGN.rules!.map((r) => ({ ...r, id: "other", when: (f: Parameters<typeof r.when>[0], c: CheckCtx) => !first(c) && r.when(f, c) })),
  ],
  missing: {
    title: "Захиалгыг өөр хүнд шилжүүлэх журам бичигдээгүй",
    why: "Гэрээгээр хязгаарлаагүй бол захиалагч шаардах эрхээ таны зөвшөөрөлгүйгээр бусдад шилжүүлж болно. Төлөөгүй үлдэгдлээ шилжүүлэхэд харин таны зөвшөөрөл хэрэгтэй гэж хуульд заасан.",
    text: (c) => `${c.A.N} энэ гэрээгээр олж авсан эрхээ бусдад шилжүүлэх бол ${c.B.d} бичгээр мэдэгдэнэ. Төлөөгүй үлдэгдлийг шилжүүлэхэд ${c.B.G} бичгээр өгсөн зөвшөөрөл шаардлагатай.`,
    law: ["123.2", "123.3", "124.1"],
    words: ["шилжүүл", "гуравдагч"],
    when: (c) => !first(c),
  },
};

const BILLS: Topic = {
  id: "bills",
  label: "СӨХ, дулааны төлбөр хэзээнээс",
  find: "From when the buyer pays heating, electricity, water, СӨХ fees and the other running costs of the flat.",
  fields: [
    {
      id: "from",
      kind: "choice",
      label: "Хэзээнээс",
      ask: "from when the buyer pays them",
      options: [
        { id: "before", label: "Сууцаа авахаас өмнө", ask: "from a time that may be before the buyer has received the flat, for example from commissioning, even if the flat is not taken over yet" },
        { id: "after", label: "Сууцаа авснаас хойш", ask: "from the hand-over, from getting the key, from moving in or from the ownership certificate" },
      ],
    },
  ],
  note: "Сууцны халаалт, ус, цахилгааны төлбөр, дундын эд хөрөнгийн зардлыг сууц өмчлөгч төлнө гэж хуульд заасан.",
  law: ["147.1"],
  also: "сөх дулаан ус цахилгаан төлбөр",
  rules: [
    {
      id: "before",
      level: "care",
      when: (f, c) => first(c) && f.is("from", "before"),
      title: "Сууцаа хүлээж авахаас өмнө СӨХ, дулааны төлбөр төлөхөөр байна",
      explain: "Түлхүүрээ аваагүй байхад сар бүрийн зардал танд бодогдоно. Сууцны ашиглалтын төлбөр, дундын зардлыг сууц өмчлөгч төлнө гэж хуульд заасан.",
      advice: "Сууцаа актаар хүлээж авсан өдрөөс төлөхөөр засуулаарай.",
      text: (_, c) => `Сууцны ашиглалтын болон СӨХ-ийн төлбөрийг хүлээлцэх актад гарын үсэг зурсан өдөр хүртэл ${c.B.n}, түүнээс хойш ${c.A.n} төлнө.`,
      law: ["147.1"],
    },
  ],
};

/** Зураг, төлөвлөлт нь ads сэдэвт: нэг заалт хоёр сэдэвт орохгүй */
const PAPERS_ANNEX: Topic = { ...ANNEX, find: `${ANNEX.find} Pictures, plans and drawings of the building or the flat belong to ads.` };

export const APARTMENT: CheckDef = {
  key: "apartment",
  what: "An order or advance-sale contract for a flat, parking place or business space in a building that is not finished yet.",
  topics: [OBJECT, PERMITS, NOTE, COST, FINISH_DATE, RAISE, FAIR_PENALTY, MONEY_BACK, BOUND, FAIR_END, AREA, TITLE, PLEDGE, DESIGN, FINISH, ADS, ACCEPT, WARRANTY, EXTRA, LOAN, BARTER, HANDOVER_RIGHT, BILLS, PAPERS_ANNEX],
  without: ["renew"],
  before: [
    { text: "Газрын гэрчилгээ, барилгын ажлын зөвшөөрөл, зураг төслийг өөрөө үзэж, барилгын хаяг, компанийн нэр таарч байгаа эсэхийг тулгаарай.", only: "a" },
    { text: "Улсын бүртгэлийн байгууллагаас энэ барилгын эрх бүртгэгдсэн эсэх, сонгосон сууцад тань өмнө нь захиалгын тэмдэглэл хийгдсэн эсэхийг лавлаарай. Барьж дуусаагүй орон сууцны ийм мэдээллийг ил тод байлгахаар Засгийн газрын тогтоолд заасан.", only: "a", law: ["ZG406-1#1.2"] },
    { text: "Барилгын талбай дээр очиж, ажлын явцыг хараарай. Компанийн өмнө барьсан байрны оршин суугчдаас хугацаандаа өгсөн эсэх, чанарыг нь асуугаарай.", only: "a" },
    { text: "Зар, танилцуулга, үзүүлсэн зураг, борлуулалтын ажилтантай бичсэн мессежээ хадгалаарай.", only: "a" },
    { text: "Төлбөрөө гэрээ байгуулсан компанийн дансанд шилжүүлж, гүйлгээний утга дээр гэрээний дугаар, сууцны тоотоо бичээрэй.", only: "a" },
    { text: "Гэрээг барилга байгаа газрын нотариатчаар гэрчлүүлэхийг санал болгоорой. Орон сууц өмчлөх эрх үүсгэх хэлцлийг нотариатаар гэрчлүүлж, улсын бүртгэлд бүртгүүлнэ гэж хуульд заасан.", law: ["145.2", "L400-7.3"] },
    { text: "Газрын зөвшөөрөл, техникийн нөхцөл, зураг төсөл бэлэн болохоос өмнө иргэнээс мөнгө авч болохгүй.", only: "b", law: ["L11705-37.5"] },
    { text: "Бартераар машин, байр авах бол барьцаанд байгаа эсэх, өр торгуулийг нь урьдчилж шалгаарай.", only: "b" },
  ],
};
