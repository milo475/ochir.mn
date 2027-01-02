import { CHANGE, DATA, DISPUTE, END, LIABILITY, LOCKED, PRICE, REFUND, SILENCE, STANDARD, TERM } from "@/lib/geree/check/topics/general";
import { forPrivate, group } from "@/lib/geree/check/topics/shared-c-insure";
import type { CheckCtx, CheckDef, Facts, Topic } from "@/lib/geree/check/types";

/**
 * Утас, интернэт, телевизийн үйлчилгээний гэрээ. `a` — хэрэглэгч, `b` — үйлчилгээ үзүүлэгч. Харилцаа холбооны тухай хууль 25, 26, 31,
 * Иргэний хууль 202.3 (тогтмол үйлчилгээний бэлэн нөхцөл), 262–264 (зээлээр худалдах).
 * Харилцаа холбооны хуулийн «үйлчлэгч» нь тусгай зөвшөөрөлтэй этгээд тул тайлбарт «тусгай зөвшөөрөлтэй» гэж хэлнэ.
 * Хэрэглэгчийн эрхийн хууль зөвхөн хувийн хэрэгцээндээ авч байгаа хүнд хамаарах тул тэр нөхцөлийг мөн хэлнэ.
 */
const user = (c: CheckCtx) => c.me === "a";
const has = (c: CheckCtx, ...what: string[]) => c.found("service").some((f) => f.is("what", ...what));
/** Гэр, ажлын байранд татдаг үйлчилгээ: холбох, нүүх, роутер хамаатай */
const wired = (c: CheckCtx) => has(c, "internet", "tv", "line");

const SERVICE: Topic = {
  id: "service",
  label: "Ямар үйлчилгээ, багц",
  find: "What is bought: mobile phone, internet, television or landline service, with the name or the contents of the package (багц). One entry for each kind of service.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар үйлчилгээ",
      ask: "the kind of service",
      options: [
        { id: "mobile", label: "Гар утас", ask: "mobile phone service with a SIM card, including its data (үүрэн холбоо, гар утас)" },
        { id: "internet", label: "Интернэт", ask: "internet for a home or an office, by cable or by a router" },
        { id: "tv", label: "Телевиз", ask: "television channels (кабелийн телевиз, IPTV, сансрын телевиз)" },
        { id: "line", label: "Суурин утас", ask: "a landline phone" },
        { id: "other", label: "Бусад", ask: "another communication service" },
      ],
    },
  ],
  also: "багц яриа дата суваг",
  missing: {
    title: "Ямар багц авах нь тодорхой бичигдээгүй",
    why: "Багцад хэдэн минут яриа, хэдэн ГБ дата, хэдэн суваг багтах нь бичигдээгүй бол амалснаас дутуу үйлчилгээ авч байгаагаа харуулахад хэцүү.",
    text: (c) => `${c.B.N} ${c.A.d} ____________________ багцаар үйлчилгээ үзүүлнэ. Багцад сар бүр яриа ______ минут, мессеж ______ ширхэг, дата ______ ГБ, интернэтийн хурд ______ Мбит/с, телевизийн суваг ______ багтана.`,
    words: ["багц", "үйлчилгээний төрөл"],
  },
};

const leastSpeed = (c: CheckCtx) => `${c.B.N} интернэтийн хурдыг ______ Мбит/с-ээс багагүй байлгана. Хурд түүнээс буурвал буурсан хугацаанд ногдох төлбөрийг дараагийн сарын төлбөрөөс хасна.`;

const SPEED: Topic = {
  id: "speed",
  label: "Хурд, чанар, сүлжээ",
  find: "The speed or quality of the internet or line, and the coverage of the network. One entry per clause. What happens when the package is used up belongs to quota; faults and outages belong to outage, moving to another address to move.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хурдыг яаж бичсэн",
      ask: "what the clause says about speed or quality",
      options: [
        { id: "upto", label: "«… хүртэл»", ask: "only a highest speed, for example 100 Mbps хүртэл" },
        { id: "least", label: "Доод хурд", ask: "a lowest speed that is always kept" },
        { id: "plain", label: "Нэг тоо", ask: "one speed, without saying whether it is the highest or the lowest" },
        { id: "free", label: "Хурд, чанар хариуцахгүй", ask: "speed, quality or coverage is not promised, or the operator does not answer for it" },
      ],
    },
  ],
  note: "Тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгч харилцаа холбооны стандарт, техникийн шаардлагыг мөрдөх үүрэгтэй гэж хуульд заасан.",
  law: ["HHT-25.2.2"],
  also: "удаан хурд гацах сүлжээ барихгүй",
  rules: [
    {
      id: "upto",
      level: "care",
      when: (f, c) => user(c) && f.is("how", "upto"),
      title: "Хурдыг зөвхөн «хүртэл» гэж бичжээ",
      explain:
        "Хурд бичсэнээс хамаагүй бага байсан ч гэрээ зөрчөөгүй гэж маргах боломж үлдэнэ. Хувийн хэрэгцээндээ авсан үйлчилгээ гэрээний болзол, чанарын шаардлага хангаагүй бол учирсан хохирлынхоо хэмжээгээр үнийг багасгаж төлж болно гэж хуульд заасан. Доод хурд бичигдээгүй бол үүнийг харуулахад хэцүү.",
      advice: "Хамгийн багадаа ямар хурд байхыг тоогоор бичүүлээрэй. Болохгүй бол холбосны дараа өглөө, орой хурдаа хэмжиж, дэлгэцийн зургийг нь хадгалаарай.",
      text: (_, c) => leastSpeed(c),
      law: ["HEHT-6.4.1"],
    },
    {
      id: "free",
      level: "care",
      when: (f, c) => user(c) && f.is("how", "free"),
      title: "Хурд, сүлжээний чанарыг хариуцахгүй гэжээ",
      explain:
        "Тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгч харилцаа холбооны стандарт, техникийн шаардлагыг мөрдөх үүрэгтэй. Хувийн хэрэгцээндээ үйлчилгээ авч байгаа хүний хуулиар олгосон эрхийг гэрээгээр дордуулсан бол тэр нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Гэр, ажил дээр тань сүлжээ сайн байгаа эсэхийг гарын үсэг зурахаас өмнө шалгаарай. Болж өгвөл доод хурдыг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} үйлчилгээг харилцаа холбооны стандарт, техникийн шаардлагын дагуу үзүүлнэ. Үйлчилгээ энэ шаардлагыг хангахгүй бол ${c.A.N} анз, торгууль төлөхгүйгээр гэрээг цуцалж болно.`,
      law: ["HHT-25.2.2", "HEHT-11.2"],
    },
  ],
  missing: {
    title: "Интернэтийн хурд бичигдээгүй",
    why: "Тоо нь байхгүй бол интернэт удаан байгааг хэлээд засуулахад хэцүү. Ямар хурдтай харьцуулах нь ч тодорхойгүй.",
    text: leastSpeed,
    words: ["хурд", "мбит", "mbps"],
    when: (c) => user(c) && has(c, "internet"),
  },
};

const QUOTA: Topic = {
  id: "quota",
  label: "Багц дуусвал",
  find: "What happens when the minutes, messages or data of the package are used up before the month ends. One entry per clause.",
  fields: [
    {
      id: "then",
      kind: "choice",
      label: "Дараа нь яах",
      ask: "what happens then",
      options: [
        { id: "slow", label: "Хурд буурна", ask: "the speed becomes lower" },
        { id: "stop", label: "Зогсоно", ask: "the service stops until the user buys more" },
        { id: "charge", label: "Нэмж төлбөр бодно", ask: "further use is charged on top of the monthly fee" },
      ],
    },
    { id: "max", kind: "money", label: "Нэмэлт төлбөрийн дээд дүн", ask: "the highest sum in төгрөг that may be charged on top in one month" },
  ],
  also: "багц дуусах хэтрэх нэмэлт төлбөр",
  rules: [
    {
      id: "charge",
      level: "care",
      when: (f, c) => user(c) && f.is("then", "charge") && f.none("max"),
      title: "Багц дуусвал дээд хязгааргүй нэмэлт төлбөр бодогдохоор байна",
      explain: "Багцаа дууссаныг та анзаарахгүй байж болно. Дээд дүн бичигдээгүй тул сарын төлбөр санаснаас хамаагүй их гарч болзошгүй.",
      advice: "Багц дуусахад мессежээр мэдэгдэх, эсвэл тогтсон дүнд хүрмэгц зогсдог болгохыг хүсээрэй. Утасныхаа тохиргооноос датаны хэрэглээгээ харж байгаарай.",
      text: (_, c) => `Багц дуусмагц ${c.B.N} ${c.A.d} мессежээр мэдэгдэнэ. Багцаас хэтэрсэн хэрэглээний төлбөр сард ____________________ төгрөгөөс хэтрэхгүй.`,
    },
  ],
};

const FEE: Topic = {
  ...PRICE,
  label: "Сарын төлбөр",
  find: "The monthly fee or the price of the package, and the day by which it is paid. One entry for the main fee. Fees for equipment, connection, extra services and delay belong to their own topics.",
  fields: [
    { id: "sum", kind: "money", label: "Сарын дүн", ask: "the monthly fee in төгрөг; if the first months are cheaper, the ordinary fee that comes after them" },
    {
      id: "tax",
      kind: "choice",
      label: "Татвар орсон эсэх",
      ask: "whether value added tax (НӨАТ) is in this sum",
      options: [
        { id: "in", label: "Орсон", ask: "the contract says it is included" },
        { id: "out", label: "Ороогүй", ask: "the contract says it is added on top of this sum" },
      ],
    },
    {
      id: "later",
      kind: "choice",
      label: "Дараа нь нэмэгдэх эсэх",
      ask: "whether the contract itself already says that the fee becomes higher later",
      options: [{ id: "yes", label: "Дараа нь нэмэгдэнэ", ask: "the first months are cheaper, or the fee rises by a fixed step, for example every year" }],
    },
  ],
  also: "үнэ төлбөр хураамж сарын",
  rules: [
    {
      id: "tax",
      level: "care",
      when: (f, c) => user(c) && f.is("tax", "out"),
      title: "Бичсэн үнэ дээр татвар нэмэгдэхээр байна",
      explain: (f) => `${f.num("sum") === null ? "" : `Гэрээнд ${group(f.num("sum")!)} төгрөг гэж бичсэн. `}Сар бүр төлөх дүн гэрээнд бичсэн тооноос их гарна.`,
      advice: "Татвар, хураамж бүгд орсон нийт дүнг асууж, гэрээндээ бичүүлээрэй.",
      text: "Сарын төлбөр ____________________ төгрөг байна. Энэ дүнд татвар, бүх хураамж орсон.",
    },
    {
      id: "later",
      level: "care",
      when: (f, c) => user(c) && f.is("later", "yes"),
      title: "Сарын төлбөр эхний үнээсээ дараа нь нэмэгдэхээр байна",
      explain: "Эхний саруудын үнэ бүх хугацаанд хадгалагдахгүй. Үнэ нэмэгдсэний дараа гарахыг хүсвэл эрт гарсны төлбөр нэхэгдэж болзошгүй.",
      advice: "Хэзээнээс хэдэн төгрөг болохыг асууж, гэрээний бүх хугацаанд нийт хэд төлөхөө тооцоорой.",
      text: "Сарын төлбөр эхний ___ сард ____________________ төгрөг, үүнээс хойш ____________________ төгрөг байна. Гэрээний хугацаанд энэ дүн өөрөөр нэмэгдэхгүй.",
    },
  ],
  missing: {
    title: "Сарын төлбөр, төлөх өдөр тодорхой бичигдээгүй",
    why: "Сард хэдэн төгрөг, хэдний дотор төлөх нь бичигдээгүй бол нэхэмжлэл зөв эсэхийг шалгах аргагүй.",
    text: (c) => `Сарын төлбөр татвар, бүх хураамж орсон ____________________ төгрөг байна. ${c.A.N} үүнийг сар бүрийн ___-ны дотор төлнө.`,
    words: ["төгрөг", "₮", "хураамж", "төлбөр"],
  },
};

const PERIOD: Topic = {
  ...TERM,
  label: "Гэрээний хугацаа",
  find: "How long the contract lasts, or how many months the user must stay with the operator, also if that time starts again after a change. One entry per clause.",
  fields: [
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "the length of the contract, or the time the user must stay, in months (a year is 12)" },
    {
      id: "anew",
      kind: "choice",
      label: "Хугацаа шинээр эхлэх эсэх",
      ask: "whether the time the user must stay starts again from the beginning",
      options: [{ id: "yes", label: "Солилт хийвэл шинээр эхэлнэ", ask: "it starts again when the user changes the package, the device or the address" }],
    },
  ],
  note: "Үйлчилгээг тогтмол үзүүлэх гэрээний бэлэн нөхцөлөөр нөгөө талд хоёр жилээс урт хугацааны үүрэг хүлээлгэсэн бол хүчин төгөлдөр бус гэж хуульд заасан.",
  law: ["202.3.1"],
  rules: [
    {
      id: "long",
      level: "care",
      when: (f) => (f.num("months") ?? 0) > 24,
      title: "Гэрээ хоёр жилээс урт хугацаатай байна",
      explain:
        "Үйлчилгээг тогтмол үзүүлэх гэрээний урьдчилан бэлдсэн нөхцөлөөр нөгөө талд хоёр жилээс урт хугацааны үүрэг хүлээлгэсэн бол тэр нөхцөл хүчин төгөлдөр бус гэж хуульд заасан. Хоёр тал тусад нь ярилцаж тохирсон хугацаанд энэ хамаарахгүй.",
      advice: (_, c) => (user(c) ? "12 сарын, эсвэл хугацаагүй хувилбар байгаа эсэхийг асуугаарай." : "Хугацааг хоёр жил, эсвэл түүнээс богино болгоорой."),
      text: "Гэрээ 20___ оны ___ сарын ___-ны өдрөөс эхлэн 12 сарын хугацаанд хүчинтэй.",
      law: ["202.3.1", "200.2"],
    },
    {
      id: "anew",
      level: "care",
      when: (f, c) => user(c) && f.is("anew", "yes"),
      title: "Багц, утсаа солиход гэрээний хугацаа шинээр эхлэхээр байна",
      explain: "Хугацаа дуусахад ойртсон үед солилт хийвэл дахиад бүтэн хугацаагаар үлдэнэ. Эрт гарвал төлөх мөнгө ч шинээр тоологдож болзошгүй.",
      advice: "Солихоосоо өмнө шинэ хугацаа хэзээ дуусахыг асуугаарай. Зөвхөн багц солиход хугацаа шинэчлэхгүй гэж бичүүлэхийг хүсээрэй.",
      text: (_, c) => `${c.A.N} багц, төхөөрөмж, хаягаа солиход гэрээний хугацаа шинээр эхлэхгүй, анх тохирсон өдөр дуусна.`,
    },
  ],
  missing: {
    title: "Гэрээний хугацаа бичигдээгүй",
    why: "Хэдэн сар заавал хэрэглэх, дараа нь яаж үргэлжлэх нь тодорхойгүй бол гарахад маргаан гарна.",
    text: "Гэрээ 20___ оны ___ сарын ___-ны өдрөөс эхлэн ___ сарын хугацаанд хүчинтэй.",
    words: ["хугацаа", "хүчинтэй", "сарын"],
  },
};

const DEVICE: Topic = {
  id: "device",
  label: "Хямдралтай, хувааж төлөх утас",
  find: "A phone or other device that becomes the user's own: cheaper or free because the user stays with the operator, or paid in parts. Equipment that stays the operator's belongs to kit. Money to pay back for leaving early belongs to locked.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж авах",
      ask: "how the user gets the device",
      options: [
        { id: "parts", label: "Хувааж төлнө", ask: "its price is paid in parts, also if it is cheaper too" },
        { id: "gift", label: "Хямд, үнэгүй авна", ask: "cheaper or free because of the contract, and not paid in parts" },
        { id: "full", label: "Бүтэн үнээр нэг дор", ask: "its ordinary price is paid at once" },
      ],
    },
    { id: "price", kind: "money", label: "Бэлнээр авах бүтэн үнэ", ask: "the full ordinary price of the device in төгрөг if it were bought for cash; not the monthly part" },
  ],
  note: "Худалдаж авсан төхөөрөмж доголдолтой бол засуулах, солиулах, эсвэл гэрээг цуцлахыг шаардаж болно гэж хуульд заасан.",
  law: ["254.1"],
  also: "утас лизинг хөнгөлөлт хувааж төлөх",
  rules: [
    {
      id: "parts",
      level: "care",
      when: (f) => f.is("how", "parts") && f.none("price"),
      title: "Хувааж төлөх утас, төхөөрөмжийн бүтэн үнэ бичигдээгүй",
      explain:
        "Үнийг нь хувааж төлөх гэрээнд бэлнээр төлөх дүн, хэсэгчлэн төлөх дүн, хугацаа, хүү, үнийг заавал бичнэ гэж хуульд заасан. Үүнийг зөрчсөн бол худалдан авагч хүү төлөхгүй, зөвхөн эд хөрөнгийн үнийг төлнө.",
      advice: (_, c) => (user(c) ? "Бэлнээр авбал хэд, хувааж төлбөл нийт хэд болохыг бичүүлж, зөрүүг нь хараарай." : "Эдгээрийг бүгдийг нь гэрээнд бичээрэй."),
      text: (_, c) => `Төхөөрөмжийн бэлнээр төлөх үнэ ____________________ төгрөг. ${c.A.N} сар бүр ____________________ төгрөгийг ___ сарын хугацаанд төлнө. Хүү сарын ___ хувь, нийт төлөх дүн ____________________ төгрөг.`,
      law: ["262.1", "263.2.1", "263.2.2", "263.2.3", "263.2.4", "263.4"],
    },
    {
      id: "gift",
      level: "care",
      when: (f, c) => user(c) && f.is("how", "gift") && f.none("price"),
      title: "Утас, төхөөрөмжийн бүтэн үнэ, хямдралын дүн бичигдээгүй",
      explain: "Гэрээнээс эрт гарвал авсан хямдралыг буцааж төлүүлэх нь бий. Бүтэн үнэ нь бичигдээгүй бол яг хэдийг буцаахыг та шалгаж чадахгүй.",
      advice: "Бүтэн үнэ, хямдралын дүнг бичүүлээрэй. Ижил утас өөр дэлгүүрт хэд байгааг харьцуулаад үзээрэй.",
      text: "Төхөөрөмжийн бүтэн үнэ ____________________ төгрөг, хямдрал ____________________ төгрөг, төлөх дүн ____________________ төгрөг.",
    },
  ],
};

const kitText = (c: CheckCtx) =>
  `${c.A.N} тоног төхөөрөмжийг өөрийн буруугаас эвдсэн, алдсан бол тухайн үеийн үнээр нь нөхөн төлнө. Ердийн элэгдэл, ${c.A.G} буруугүй эвдрэлийг ${c.B.N} өөрийн зардлаар засна, эсхүл солино.`;

const KIT: Topic = {
  id: "kit",
  label: "Компанийн роутер, декодер",
  find: "Equipment that stays the operator's property and is lent or rented to the user (роутер, модем, декодер, кабель): rent, care, giving it back, and what is paid if it is lost or broken. One entry per clause.",
  fields: [
    {
      id: "pay",
      kind: "choice",
      label: "Эвдэрсэн, алдсан бол",
      ask: "how much the user pays if it is lost, broken or not given back",
      options: [
        { id: "new", label: "Шинийн үнэ, тогтсон дүн", ask: "the price of a new one, or a sum fixed in the contract" },
        { id: "real", label: "Бодит хохирол", ask: "the repair cost, the real damage, or what the used equipment is worth at that time" },
      ],
    },
    {
      id: "cause",
      kind: "choice",
      label: "Ямар эвдрэлд",
      ask: "for which damage the user pays",
      options: [
        { id: "any", label: "Ямар ч шалтгаанаар", ask: "the clause says any damage, whatever the cause" },
        { id: "fault", label: "Хэрэглэгчийн буруугаас", ask: "only damage that the user caused" },
      ],
    },
  ],
  also: "роутер модем декодер буцаах эвдэх",
  rules: [
    {
      id: "new",
      level: "care",
      when: (f, c) => user(c) && f.is("pay", "new"),
      title: "Хэрэглэсэн төхөөрөмжийг шинийн үнэ, тогтсон дүнгээр төлөхөөр байна",
      explain: `Хуульд эд хөрөнгөд учруулсан бодит хохирол, олох байсан орлогыг нөхөн төлнө гэж заасан. Олон жил хэрэглэсэн роутерыг шинийн үнээр төлбөл хохирлоос илүү гарч болзошгүй. ${STANDARD}`,
      advice: "Тухайн үеийн үнээр нь төлөхөөр засуулаарай. Хүлээж авахдаа зургийг нь авч, буцааж өгөхдөө баримт аваарай.",
      text: (_, c) => kitText(c),
      law: ["229.1", "202.2.10"],
    },
    {
      id: "any",
      level: "care",
      when: (f, c) => user(c) && f.is("cause", "any"),
      title: "Таны буруугүй эвдрэлийг ч танаар төлүүлэхээр байна",
      explain: "Хуучирч муудсан, тог савлаж эвдэрсэн үед ч танаас мөнгө нэхэх боломж үлдэнэ.",
      advice: "Зөвхөн таны буруугаас болсон эвдрэлийг төлөхөөр засуулаарай. Эвдэрвэл өөрөө задлахгүйгээр, даруй мэдэгдээрэй.",
      text: (_, c) => kitText(c),
    },
  ],
  missing: {
    title: "Роутер, декодер хэнийх болох нь бичигдээгүй",
    why: (c) => (user(c) ? "Гэрээ дуусахад буцааж өгөх эсэх, эвдэрвэл хэн засах нь тодорхойгүй бол дараа нь танаас мөнгө нэхэж болзошгүй." : "Гэрээ дуусахад төхөөрөмжөө буцааж авах, эвдэрсэн бол үнийг нь нэхэхэд маргаан гарна."),
    text: (c) => `${c.B.G} өмчийн роутер, декодерыг (сериал дугаар ____________________) ${c.A.N} ашиглаж, гэрээ дууссанаас хойш 10 хоногийн дотор буцаан өгнө. ${kitText(c)}`,
    words: ["роутер", "модем", "декодер", "төхөөрөмж"],
    when: (c) => has(c, "internet", "tv") && c.found("device").length === 0,
  },
};

const SETUP: Topic = {
  id: "setup",
  label: "Холбож өгөх",
  find: "Connecting the service or installing the line for the first time: within how many days, and the one-time fee. Connecting again after the service was stopped does not belong here.",
  fields: [
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногт", ask: "days within which the service is connected" },
    { id: "fee", kind: "money", label: "Нэг удаагийн хураамж", ask: "the one-time connection fee in төгрөг" },
  ],
  also: "холбох суурилуулах татах",
  whole: [
    {
      id: "noDays",
      level: "care",
      when: (all, c) => (user(c) && wired(c) && all.length > 0 && all.every((f) => f.none("days")) ? all : []),
      title: "Хэдэн хоногт холбож өгөх нь бичигдээгүй",
      explain: "Мөнгөө төлсөн ч холболт удаж болзошгүй. Гүйцэтгэх хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэнэ гэж хуульд заасан.",
      advice: "Холбох хоногийг бичүүлээрэй. Сарын төлбөрийг холбосон өдрөөс эхлэн тооцуулаарай.",
      text: (_, c) => `${c.B.N} гэрээ байгуулснаас хойш ___ хоногийн дотор үйлчилгээг холбоно. Сарын төлбөрийг холбосон өдрөөс эхлэн тооцно.`,
      law: ["208.3"],
    },
  ],
};

const outageText = (c: CheckCtx) =>
  `${c.B.N} гэмтлийн дуудлага авснаас хойш 48 цагийн дотор гэмтлийг арилгана. Үйлчилгээ ${c.A.G} буруугүйгээр 24 цагаас удаан тасарвал тасарсан хугацаанд ногдох төлбөрийг дараагийн сарын төлбөрөөс хасна.`;

const OUTAGE: Topic = {
  id: "outage",
  label: "Үйлчилгээ тасрах, гэмтэл засах",
  find: "Faults, outages and poor service: how soon they are repaired, and whether the fee is lowered for that time. One entry per clause. Work on the network planned by the operator belongs to cut; not answering for disasters and other events outside its control belongs to liability.",
  fields: [
    { id: "hours", kind: "count", label: "Хэдэн цагт засах", ask: "hours within which a fault is repaired (a day is 24)" },
    {
      id: "give",
      kind: "choice",
      label: "Төлбөр хасах эсэх",
      ask: "whether the user gets money back for the time without service",
      options: [
        { id: "cut", label: "Хасна", ask: "the fee is lowered or given back for that time" },
        { id: "none", label: "Хасахгүй", ask: "the fee is not lowered, or the operator does not answer for outages" },
      ],
    },
  ],
  note: "Хэрэглэгч сүлжээнд гарсан гэмтлийг арилгахыг шаардаж, энэ талаар мэдээлэл авч болно гэж хуульд заасан.",
  law: ["HHT-26.1.2"],
  also: "тасрах гацах гэмтэл засвар хасуулах",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => user(c) && f.is("give", "none"),
      title: "Үйлчилгээ тасарсан ч төлбөр хасахгүй, хариуцахгүй гэжээ",
      explain:
        "Онцгой нөхцөлд сүлжээг хуулийн дагуу дайчилснаас бусад үед үйлчилгээг зогсоосон, тоног төхөөрөмжийг ажиллуулаагүйгээс учирсан хохирлоо хэрэглэгч нэхэж болно гэж хуульд заасан. Хувийн хэрэгцээндээ үйлчилгээ авч байгаа хүний хуулиар олгосон эрхийг гэрээгээр дордуулсан бол тэр нөхцөл хүчин төгөлдөр бус.",
      advice: "Тасарсан хугацааны төлбөрийг хасахаар засуулаарай. Тасарсан өдөр, цаг, дуудлага өгсөн дугаараа тэмдэглэж байгаарай.",
      text: (_, c) => outageText(c),
      law: ["HHT-26.1.3", "HHT-23.1", "HEHT-11.2"],
    },
  ],
  whole: [
    {
      id: "noTime",
      level: "care",
      when: (all, c) => (user(c) && all.length > 0 && all.every((f) => f.none("hours")) ? all : []),
      title: "Гэмтлийг хэдэн цагт засах нь бичигдээгүй",
      explain: "Хэрэглэгч сүлжээний гэмтлийг арилгахыг шаардах эрхтэй. Хувийн хэрэгцээнд үзүүлж байгаа үйлчилгээний доголдлыг арилгах хугацаа, анзын хэмжээг гэрээнд бичнэ гэж хуульд заасан.",
      advice: "Засах хугацааг цагаар бичүүлээрэй.",
      text: (_, c) => outageText(c),
      law: ["HHT-26.1.2", "HEHT-10.4"],
    },
  ],
  missing: {
    title: "Үйлчилгээ тасарвал яах нь бичигдээгүй",
    why: "Хэдэн цагт засах, тасарсан хугацааны төлбөрийг хасах эсэх нь тодорхойгүй. Бичээгүй ч хэрэглэгч гэмтлийг арилгахыг шаардах эрхтэй. Онцгой нөхцөлд сүлжээг дайчилснаас бусад үед үйлчилгээг зогсоосноос учирсан хохирлоо нэхэж болно гэж хуульд заасан.",
    text: outageText,
    law: ["HHT-26.1.2", "HHT-26.1.3", "HHT-23.1"],
    words: ["тасар", "тасал", "саатал", "гэмтэл", "доголдол"],
    when: user,
  },
};

const lateCut = (c: CheckCtx) => `${c.A.N} төлбөрөө хугацаанд нь төлөөгүй бол ${c.B.N} мессежээр сануулж, сануулснаас хойш 7 хоногийн дотор төлөөгүй үед үйлчилгээг зогсооно. Үйлчилгээг зогсоосон хугацаанд сарын төлбөр бодохгүй.`;

const CUT: Topic = {
  id: "cut",
  label: "Үйлчилгээг зогсоох, хязгаарлах",
  find: "The operator may stop, limit or block the service while the contract goes on: for late payment, for planned work on the network, or for another reason; also whether the monthly fee goes on during that time. One entry for each reason. Ending the contract itself belongs to end. A clause only about the fee for connecting again belongs to no topic.",
  fields: [
    {
      id: "ground",
      kind: "choice",
      label: "Ямар үед",
      ask: "the reason",
      options: [
        { id: "late", label: "Төлбөр хоцорвол", ask: "the user pays late or owes money" },
        { id: "work", label: "Засвар, шинэчлэл хийхэд", ask: "planned repair, renewal or extension of the network" },
        { id: "any", label: "Шалтгаан хэлэлгүй", ask: "at any time, as the operator sees fit, without naming a reason" },
        { id: "other", label: "Бусад шалтгаанаар", ask: "another named reason, for example misuse or an order of an authority" },
      ],
    },
    {
      id: "told",
      kind: "choice",
      label: "Урьдчилж хэлэх эсэх",
      ask: "whether the user is warned beforehand",
      options: [
        { id: "yes", label: "Мэдэгдэнэ", ask: "the user is told or warned before" },
        { id: "no", label: "Мэдэгдэхгүй", ask: "the clause says without notice, at once or automatically" },
      ],
    },
    {
      id: "fee",
      kind: "choice",
      label: "Зогссон үеийн төлбөр",
      ask: "the monthly fee while the service is stopped",
      options: [
        { id: "on", label: "Үргэлжлүүлэн бодно", ask: "the fee goes on" },
        { id: "off", label: "Бодохгүй", ask: "no fee is counted" },
      ],
    },
  ],
  note: "Хэрэглэгч гэрээгээр хүлээсэн үүргээ биелүүлээгүй бол үйлчилгээг зогсоож болно гэж хуульд заасан.",
  law: ["HHT-25.1.2"],
  also: "хаах зогсоох таслах хязгаарлах",
  rules: [
    {
      id: "any",
      level: "care",
      when: (f) => f.is("ground", "any"),
      title: "Үйлчилгээг шалтгаан хэлэлгүй зогсоож болохоор байна",
      explain: "Тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгч хууль тогтоомжид зааснаас бусад үед үйлчилгээг зогсоохгүй байх үүрэгтэй. Хэрэглэгч гэрээний үүргээ биелүүлээгүй бол зогсоох эрхтэй. Хуульд заагаагүй үед зогсоосон бол торгож, хохирлыг нь төлүүлдэг.",
      advice: "Ямар үед зогсоохыг нэг бүрчлэн нэрлэж, хэд хоногийн өмнө мэдэгдэхийг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} үйлчилгээг зөвхөн ${c.A.n} гэрээгээр хүлээсэн үүргээ биелүүлээгүй, эсхүл хууль тогтоомжид заасан бусад үед зогсооно.`,
      law: ["HHT-25.2.6", "HHT-25.1.2", "L12695-14.1#9.3"],
    },
    {
      id: "work",
      level: "care",
      when: (f) => f.is("ground", "work") && f.is("told", "no"),
      title: "Засвараас болж зогсохыг урьдчилж мэдэгдэхгүй гэжээ",
      explain: "Тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгч тоног төхөөрөмжөө шинэчлэх, өргөтгөх, түр зогсоох тухайгаа хэрэглэгчид урьдчилан мэдэгдэх үүрэгтэй. Мэдэгдээгүй бол торгохоор хуульд заасан байдаг.",
      advice: "Хэдэн цаг, эсвэл хоногийн өмнө, ямар хэлбэрээр мэдэгдэхийг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} төлөвлөгөөт засвар хийхээс 48 цагийн өмнө ${c.A.d} мессежээр мэдэгдэнэ.`,
      law: ["HHT-25.2.3", "L12695-14.1#9.2"],
    },
    {
      id: "late",
      level: "care",
      when: (f, c) => user(c) && f.is("ground", "late") && (f.is("told", "no") || f.none("told")),
      title: "Төлбөр хоцорвол сануулахгүйгээр зогсоож болохоор байна",
      explain: "Хэрэглэгч гэрээний үүргээ биелүүлээгүй бол үйлчилгээг зогсоож болно гэж хуульд заасан. Гэхдээ урьдчилж сануулахгүй бол та мэдээгүй байхдаа холбоогүй үлдэж болзошгүй.",
      advice: "Хэд хоногийн өмнө сануулахыг бичүүлээрэй. Төлөх өдрөө утсандаа тэмдэглэж, тооцоогоо сар бүр хараарай.",
      text: (_, c) => lateCut(c),
      law: ["HHT-25.1.2"],
    },
    {
      id: "paying",
      level: "care",
      when: (f, c) => user(c) && f.is("fee", "on") && !f.is("ground", "work"),
      title: "Үйлчилгээ зогссон үед ч сарын төлбөр бодогдохоор байна",
      explain: "Та үйлчилгээ авахгүй байхад өр нэмэгдсээр байна. Анзаараагүй хэдэн сар өнгөрвөл их мөнгө болж болзошгүй.",
      advice: "Зогсоосон хугацаанд төлбөр бодохгүй болгуулаарай. Удаан хэрэглэхгүй бол зүгээр орхихгүй, түр зогсоох, цуцлах нөхцөлийг асуугаарай.",
      text: "Үйлчилгээг зогсоосон хугацаанд сарын төлбөр бодохгүй.",
    },
  ],
  missing: {
    title: "Төлбөр хоцорвол үйлчилгээг яаж зогсоох нь бичигдээгүй",
    why: "Хэрэглэгч гэрээний үүргээ биелүүлээгүй бол үйлчилгээг зогсоож болно гэж хуульд заасан. Хэдэн хоног хоцорвол, яаж сануулаад зогсоохыг бичвэл маргаан бага гарна.",
    text: lateCut,
    law: ["HHT-25.1.2"],
    words: ["зогсоо", "түдгэлз", "хязгаарла", "хаана", "хаах"],
    when: (c) => !user(c),
  },
};

const TARIFF: Topic = {
  ...CHANGE,
  label: "Тариф, нөхцөлийг өөрчлөх",
  find: "A clause that lets a party change the tariff, the package, the channels or any other term after signing, or says how the contract may be changed. A higher fee for later months that the contract itself already fixes belongs to price.",
  fields: [
    ...CHANGE.fields!,
    {
      id: "leave",
      kind: "choice",
      label: "Зөвшөөрөхгүй бол гарч болох эсэх",
      ask: "whether the user may leave without paying if they do not accept the change",
      options: [
        { id: "yes", label: "Төлбөргүй гарна", ask: "the clause says so" },
        { id: "no", label: "Үгүй", ask: "the clause says the user may not leave, or pays for leaving" },
      ],
    },
  ],
  note: "Тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгч тарифаа Харилцаа холбооны зохицуулах хорооноос гаргасан аргачлалын дагуу тогтооно гэж хуульд заасан.",
  law: ["HHT-25.1.1"],
  also: "үнэ нэмэх тариф өсөх багц солих",
  rules: [
    {
      id: "alone",
      level: "care",
      when: (f, c) => user(c) && f.is("how", "alone") && f.theirs() && !f.mine() && !f.is("leave", "yes"),
      title: "Тариф, нөхцөлийг таны зөвшөөрөлгүй өөрчилж болохоор байна",
      explain: `Хугацаа дуустал гарч болохгүй гэрээнд үнэ нь өсвөл та сонголтгүй үлдэж болзошгүй. ${STANDARD}`,
      advice: "Хугацаандаа үнэ нэмэхгүй, эсвэл өөрчлөлтийг зөвшөөрөхгүй бол торгуульгүй гарахаар бичүүлээрэй.",
      text: (_, c) => `${c.B.N} тариф, нөхцөлийг өөрчлөх бол энэ тухай 30 хоногийн өмнө ${c.A.d} мэдэгдэнэ. ${c.A.N} зөвшөөрөхгүй бол анз, торгууль төлөхгүйгээр гэрээг цуцалж болно.`,
      law: ["202.2.4", "202.2.7"],
    },
    {
      id: "sudden",
      level: "care",
      when: (f, c) => user(c) && f.is("how", "alone") && f.theirs() && !f.mine() && f.is("leave", "yes") && (f.none("notice") || f.num("notice") === 0),
      title: "Өөрчлөлтийг хэд хоногийн өмнө мэдэгдэх нь бичигдээгүй",
      explain: "Зөвшөөрөхгүй бол гарч болох нь сайн. Гэхдээ урьдчилж мэдэгдэх хугацаа байхгүй бол шинэ үнээр тооцогдсоны дараа л мэдэж болзошгүй.",
      advice: "Мэдэгдэх хоногийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} тариф, нөхцөлийг өөрчлөх тухайгаа 30 хоногийн өмнө ${c.A.d} мэдэгдэнэ.`,
    },
  ],
};

const EXTRA: Topic = {
  id: "extra",
  label: "Нэмэлт үйлчилгээ, роуминг",
  find: "Services that cost extra: content by a short number, music, games, more channels, free trials that become paid, and use abroad (роуминг): how they are switched on. One entry for each kind.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар үйлчилгээ",
      ask: "the kind of extra service",
      options: [
        { id: "roam", label: "Гадаадад ашиглах", ask: "use of the phone abroad (роуминг)" },
        { id: "other", label: "Контент, бусад", ask: "content, channels or any other extra service" },
      ],
    },
    {
      id: "on",
      kind: "choice",
      label: "Яаж асах",
      ask: "how it is switched on",
      options: [
        { id: "ask", label: "Хэрэглэгч захиалж байж", ask: "only after the user orders or confirms it each time" },
        { id: "auto", label: "Өөрөө асна", ask: "by itself, after a free trial, or the user agrees to it beforehand in this contract" },
      ],
    },
  ],
  also: "контент роуминг нэмэлт захиалаагүй",
  rules: [
    {
      id: "auto",
      level: "care",
      when: (f, c) => user(c) && f.is("on", "auto") && !f.is("what", "roam"),
      title: "Төлбөртэй нэмэлт үйлчилгээ өөрөө асаж болохоор байна",
      explain: "Захиалаагүй үйлчилгээний мөнгө нэхэмжлэлд орж болзошгүй. Хууль, эсвэл гэрээнд заасан үед хариу өгөөгүйг зөвшөөрсөн гэж үздэг тул ийм заалт танд ашиггүй.",
      advice: "Таны баталгаажуулсан мессежээр л асдаг болгуулаарай. Сар бүр нэхэмжлэлээ хараад, захиалаагүй үйлчилгээ байвал бичгээр гомдол гаргаж, унтраалгаарай.",
      text: (_, c) => `Төлбөртэй нэмэлт үйлчилгээг зөвхөн ${c.A.n} үнийг нь үзээд, тухай бүр зөвшөөрснөө илгээсний дараа идэвхжүүлнэ. Зөвшөөрөлгүй идэвхжүүлсэн үйлчилгээний төлбөрийг бодохгүй.`,
      law: ["42.9"],
    },
    {
      id: "roam",
      level: "care",
      when: (f, c) => user(c) && f.is("on", "auto") && f.is("what", "roam"),
      title: "Гадаадад гарахад роуминг өөрөө асахаар байна",
      explain: "Гадаадад яриа, датаг дотоодоос өөр тарифаар боддог. Утас апп шинэчлэх, зураг хадгалахад өөрөө дата хэрэглэдэг тул төлбөр санаснаас их гарч болзошгүй.",
      advice: "Явахаасаа өмнө тарифыг асууж, утасныхаа дата роумингийг унтраагаарай. Төлбөрийн дээд дүн тогтоолгоорой.",
      text: (_, c) => `Роуминг үйлчилгээг зөвхөн ${c.A.G} хүсэлтээр идэвхжүүлнэ. Роумингийн төлбөр ____________________ төгрөгт хүрмэгц ${c.B.N} мессежээр мэдэгдэж, үйлчилгээг түр зогсооно.`,
    },
  ],
};

const BALANCE: Topic = {
  id: "balance",
  label: "Цэнэглэсэн нэгж, үлдсэн дата",
  find: "What becomes of prepaid units or money on the number, points, or unused minutes and data: when they expire or whether they are kept. One entry per clause. Money given back when the contract ends belongs to refund.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу",
      ask: "what it is about",
      options: [
        { id: "money", label: "Цэнэглэсэн нэгж, мөнгө", ask: "units or money that the user has loaded (нэгж)" },
        { id: "data", label: "Багцын дата, яриа, оноо", ask: "unused data, minutes, messages or bonus points" },
      ],
    },
    {
      id: "then",
      kind: "choice",
      label: "Хугацаа дуусвал",
      ask: "what becomes of it",
      options: [
        { id: "lost", label: "Хүчингүй болно", ask: "it expires or is not carried over" },
        { id: "kept", label: "Хадгалагдана", ask: "it is kept or carried over" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоног хүчинтэй", ask: "days for which it is valid (a month is 30)" },
  ],
  also: "нэгж цэнэглэх хүчингүй хасагдах дата",
  rules: [
    {
      id: "money",
      level: "care",
      when: (f, c) => user(c) && f.is("what", "money") && f.is("then", "lost"),
      title: "Цэнэглэсэн мөнгө хугацаа нь дуусвал хүчингүй болохоор байна",
      explain: (f) => `${(f.num("days") ?? 0) > 0 ? `${f.num("days")} хоногийн дотор` : "Хугацаанд нь"} хэрэглээгүй үлдэгдлээ та алдана.`,
      advice: "Дуусах өдрийг тэмдэглээд, хэрэгтэй хэмжээгээрээ цэнэглээрэй. Дахин цэнэглэвэл үлдэгдэл хадгалагдах эсэхийг асуугаарай.",
      text: (_, c) => `${c.A.G} цэнэглэсэн, хэрэглээгүй үлдэгдэл дараагийн цэнэглэлтэд нэмэгдэж хадгалагдана.`,
    },
  ],
};

const NUMBER: Topic = {
  id: "number",
  label: "Утасны дугаар",
  find: "The phone number: taking it back when it is not used, changing it, or moving it to another operator. One entry for each of these.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг заасан",
      ask: "what the clause says about the number",
      options: [
        { id: "back", label: "Дугаарыг буцааж авна", ask: "the operator may take the number back or give it to somebody else" },
        { id: "stay", label: "Өөр оператор руу шилжүүлэхгүй", ask: "the user may not take the number to another operator" },
        { id: "move", label: "Өөр оператор руу шилжиж болно", ask: "the user may take the number to another operator, with or without conditions" },
        { id: "other", label: "Бусад", ask: "something else about the number" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоног хэрэглээгүй бол", ask: "days without use or payment after which the number is taken back (a month is 30)" },
  ],
  note: "Хэрэглэгч дугаартайгаа өөр оператор руу шилжих техникийн боломжийг бүрдүүлэхийг тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгчид хуулиар үүрэг болгосон.",
  law: ["HHT-25.2.9"],
  also: "дугаар хаагдах авах шилжих",
  rules: [
    {
      id: "back",
      level: "care",
      when: (f, c) => user(c) && f.is("what", "back"),
      title: (f) => ((f.num("days") ?? 0) > 0 ? `Дугаарыг тань ${f.num("days")} хоногийн дараа буцааж авч болохоор байна` : "Дугаарыг тань буцааж авч болохоор байна"),
      explain: "Дугаар тань өөр хүнд очвол банк, имэйл, бусад үйлчилгээний нэвтрэх код тэр хүнд очиж болзошгүй.",
      advice: "Удаан хэрэглэхгүй, гадаад явах бол дугаараа хадгалуулах боломжийг асуугаарай. Дугаараа больвол банк, имэйлдээ бүртгүүлсэн дугаараа эхлээд солиорой.",
      text: (_, c) => `${c.B.N} дугаарыг буцаан авахаас 30 хоногийн өмнө ${c.A.d} мэдэгдэнэ. ${c.A.N} энэ хугацаанд төлбөрөө төлсөн, эсхүл дугаараа хэрэглэсэн бол дугаар хэвээр үлдэнэ.`,
    },
    {
      id: "stay",
      level: "care",
      when: (f) => f.is("what", "stay"),
      title: "Дугаартайгаа өөр оператор руу шилжихийг хориглосон байна",
      explain: "Хэрэглэгч дугаартайгаа өөр оператор руу шилжих техникийн боломжийг бүрдүүлэхийг тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгчид хуулиар үүрэг болгосон.",
      advice: (_, c) => (user(c) ? "Энэ хоригийг хасуулаарай. Үлдсэн төлбөрөө төлөөд шилжиж болохоор бичүүлж болно." : "Хоригийн оронд үлдсэн төлбөрөө төлөөд шилжиж болохоор бичээрэй."),
      text: (_, c) => `${c.A.N} төлбөрийн үлдэгдлээ төлсөн бол дугаартайгаа өөр үйлчилгээ үзүүлэгчид шилжиж болно.`,
      law: ["HHT-25.2.9"],
    },
  ],
};

const DEEDS: Topic = {
  id: "deeds",
  label: "Дугаар, холболтоос хийсэн үйлдэл",
  find: "The user answers for what is done through the number, SIM card, password or connection, or must not resell, share or misuse the service. One entry per clause.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг заасан",
      ask: "what the clause says",
      options: [
        { id: "all", label: "Бүгдийг хэрэглэгч хариуцна", ask: "the user answers for all use and charges, and no exception is made for loss or theft" },
        { id: "told", label: "Алдсанаа мэдэгдтэл", ask: "the user answers only until the loss or theft is reported" },
        { id: "ban", label: "Хориглосон хэрэглээ", ask: "only forbids resale, sharing, spam or unlawful use" },
      ],
    },
  ],
  also: "алдсан хулгай SIM хариуцах",
  rules: [
    {
      id: "all",
      level: "care",
      when: (f, c) => user(c) && f.is("what", "all"),
      title: "Дугаар, холболтоор хийсэн бүхнийг та хариуцахаар байна",
      explain: "Утас, нууц үгээ алдсанаас өөр хүн ашигласан ч төлбөр танд үлдэх мэт бичигджээ.",
      advice: "Алдсанаа мэдэгдсэнээс хойших төлбөрийг хариуцахгүй гэж бичүүлээрэй. Алдвал даруй үйлчилгээ үзүүлэгчид хэлж хаалгаад, мэдэгдсэн цагаа тэмдэглээрэй.",
      text: (_, c) => `${c.A.N} SIM карт, утас, нууц үгээ алдсанаа мэдэгдмэгц ${c.B.N} тэр дугаар, холболтыг хаана. Мэдэгдсэнээс хойших хэрэглээний төлбөрийг ${c.A.N} хариуцахгүй.`,
    },
  ],
};

const BILL: Topic = {
  id: "bill",
  label: "Нэхэмжлэл, тооцоотой маргах",
  find: "Until when the user may object to a bill, and what happens afterwards, also if silence counts as accepting the bill. One entry per clause. The day by which the monthly fee is paid belongs to price.",
  fields: [
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which the user must object" },
    {
      id: "after",
      kind: "choice",
      label: "Хугацаа өнгөрвөл",
      ask: "what happens after that time",
      options: [
        { id: "closed", label: "Тооцоог зөвшөөрсөнд тооцно", ask: "the bill counts as accepted, or objections are not heard" },
        { id: "open", label: "Дараа нь ч маргаж болно", ask: "the user may still object" },
      ],
    },
  ],
  also: "нэхэмжлэл тооцоо буруу бодсон",
  rules: [
    {
      id: "closed",
      level: "care",
      when: (f, c) => user(c) && f.is("after", "closed"),
      title: "Хугацаанд нь маргаагүй тооцоог зөвшөөрсөнд тооцохоор байна",
      explain: "Буруу бодсоныг хожуу анзаарвал мөнгөө буцааж авахад маргаан гарна. Гэрээний үүрэгтэй холбоотой шаардлагыг ерөнхийдөө гурван жилийн дотор гаргаж болно гэж хуульд заасан.",
      advice: "Нэхэмжлэлээ сар бүр хараарай. Эргэлзвэл бичгээр гомдол гаргаж, гомдлын дугаарыг нь авч үлдээрэй.",
      text: (_, c) => `${c.A.N} тооцоотой санал нийлэхгүй бол энэ тухайгаа ${c.B.d} бичгээр мэдэгдэж, ${c.B.N} 10 хоногийн дотор шалгаж хариу өгнө. Тооцоотой маргах хугацааг энэ гэрээгээр хязгаарлахгүй.`,
      law: ["75.2.1"],
    },
  ],
};

const ADS: Topic = {
  id: "ads",
  label: "Сурталчилгааны мессеж, дуудлага",
  find: "Advertising and offers sent to the user by message, call or email. Passing personal information to others belongs to data.",
  fields: [
    {
      id: "ok",
      kind: "choice",
      label: "Зөвшөөрөл",
      ask: "what the clause says",
      options: [
        { id: "yes", label: "Гэрээгээр зөвшөөрсөн", ask: "by signing the user agrees to get them" },
        { id: "ask", label: "Тусад нь зөвшөөрнө", ask: "only with a separate consent, or the user can choose" },
      ],
    },
  ],
  note: "Хувь хүн мэдээллээ ашиглуулах зөвшөөрлөө хэдийд ч цуцалж болно гэж хуульд заасан.",
  law: ["L16390288615991-8.7"],
  also: "сурталчилгаа мессеж спам",
  rules: [
    {
      id: "yes",
      level: "care",
      when: (f, c) => user(c) && f.is("ok", "yes"),
      title: "Сурталчилгаа хүлээн авахыг гэрээгээр зөвшөөрүүлж байна",
      explain: "Гарын үсэг зурснаар дугаар руу тань сурталчилгаа илгээхийг зөвшөөрнө. Хувь хүн мэдээллээ ашиглуулах зөвшөөрлөө хэдийд ч цуцалж болно гэж хуульд заасан.",
      advice: "Хэрэггүй бол энэ хэсгийг хасуулаарай. Хасахгүй бол дараа нь бичгээр цуцалж, цуцалсан хүсэлтийнхээ хуулбарыг авч үлдээрэй.",
      text: (_, c) => `${c.B.N} сурталчилгааны мессеж, дуудлагыг зөвхөн ${c.A.n} тусад нь зөвшөөрсөн бол илгээнэ. ${c.A.N} зөвшөөрлөө хэдийд ч цуцалж болно.`,
      law: ["L16390288615991-8.7"],
    },
  ],
};

const moveText = (c: CheckCtx) => `${c.A.N} нүүсэн хаягт ${c.B.N} үйлчилгээ үзүүлэх боломжгүй бол ${c.A.N} анз, торгууль төлөхгүйгээр гэрээг цуцалж болно.`;

const MOVE: Topic = {
  id: "move",
  label: "Нүүх, хаяг солих",
  find: "What happens if the user moves to another address, also when there is no network there. One entry per clause.",
  fields: [
    {
      id: "then",
      kind: "choice",
      label: "Нүүвэл",
      ask: "what the clause says",
      options: [
        { id: "free", label: "Сүлжээгүй бол төлбөргүй гарна", ask: "if there is no network there the user may leave without paying" },
        { id: "pay", label: "Төлсөөр байна, гарвал мөнгө төлнө", ask: "the user must keep paying, or pays for leaving, even if there is no network there" },
        { id: "fee", label: "Зөөх хураамж төлнө", ask: "only a fee or a procedure for moving the connection" },
      ],
    },
  ],
  also: "нүүх шилжих хаяг",
  rules: [
    {
      id: "pay",
      level: "care",
      when: (f, c) => user(c) && f.is("then", "pay"),
      title: "Сүлжээгүй газар нүүсэн ч мөнгө төлөхөөр байна",
      explain:
        "Үйлчилгээ авч чадахгүй байхад төлбөр үргэлжилж, эсвэл гарахын тулд мөнгө төлж болзошгүй. Хуулиар урт хугацаатай гэрээг хүндэтгэн үзэх шалтгаанаар хугацаанаас нь өмнө дуусгаж болно. Нүүснийг тийм шалтгаан гэж үзэх эсэх нь маргаантай тул гэрээндээ бичүүлсэн нь дээр.",
      advice: "Шинэ хаягт үйлчилгээ байхгүй бол торгуульгүй гарахаар бичүүлээрэй.",
      text: (_, c) => moveText(c),
      law: ["221.1", "221.2"],
    },
  ],
  missing: {
    title: "Нүүвэл яах нь бичигдээгүй",
    why: "Шинэ хаягт сүлжээ байхгүй бол үйлчилгээ аваагүй мөртөө төлсөөр байх, эсвэл эрт гарсны төлбөр нэхэгдэж болзошгүй.",
    text: moveText,
    words: ["нүүх", "нүүж", "нүүс", "нүүв", "хаягаа соль", "хаяг соли", "хаяг өөрчл"],
    when: (c) => user(c) && wired(c),
  },
};

const LEAVE: Topic = {
  ...LOCKED,
  label: "Хугацаанаас өмнө гарах",
  find: "A clause that forbids a party to leave before the term ends, or makes it pay for leaving early: the fees of the months left, the discount of a device, a fine. One entry for each kind of payment.",
  fields: [
    ...LOCKED.fields!.filter((f) => f.id === "who"),
    {
      id: "how",
      kind: "choice",
      label: "Ямар үр дагавартай",
      ask: "what the clause says",
      options: [
        { id: "banned", label: "Гарах эрхгүй", ask: "the party has no right to leave early" },
        { id: "rest", label: "Үлдсэн бүх сарын төлбөр", ask: "pays the monthly fees of all the months that are left" },
        { id: "gift", label: "Авсан хямдрал", ask: "pays back the discount received on a device or on the fee" },
        { id: "owed", label: "Утасны үлдэгдэл", ask: "pays the part of the device price that is not paid yet" },
        { id: "pay", label: "Торгууль, бусад", ask: "pays a fine or another sum, or loses a prepayment" },
      ],
    },
    {
      id: "part",
      kind: "choice",
      label: "Хэрэглэсэн сарыг тооцох эсэх",
      ask: "whether the sum gets smaller with every month already used",
      options: [
        { id: "falls", label: "Багасна", ask: "only the share of the remaining months is paid" },
        { id: "whole", label: "Бүтэн дүн", ask: "the whole sum, however many months were used" },
      ],
    },
  ],
  also: "эрт гарах цуцлах торгууль хямдрал буцаах",
  rules: [
    ...forPrivate(LOCKED.rules!.find((r) => r.id === "banned")!, user),
    {
      id: "rest",
      level: "care",
      when: (f, c) => user(c) && f.mine() && f.is("how", "rest"),
      title: "Эрт гарвал үлдсэн бүх сарын төлбөрийг төлөхөөр байна",
      explain: `Аваагүй үйлчилгээнийхээ мөнгийг төлнө. Энэ төлбөр торгууль мөн бол нийт дүн нь гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй, илт их бол шүүх багасгаж болно гэж хуульд заасан. ${STANDARD}`,
      advice: "Үлдсэн сар цөөрөх тусам багасдаг, дээд хэмжээтэй болгуулаарай. Гарахаасаа өмнө яг хэд төлөхөө бичгээр асуугаарай.",
      text: (_, c) => `${c.A.N} хугацаанаас өмнө гэрээг цуцалбал зөвхөн авсан хямдралынхаа үлдсэн сард ногдох хэсгийг буцаан төлнө. ${c.B.N} үүргээ зөрчсөнөөс болж цуцалсан бол ${c.A.N} анз, торгууль, хямдралын нөхөн төлбөр төлөхгүй.`,
      law: ["232.4", "232.8", "202.2.10"],
    },
    {
      id: "gift",
      level: "care",
      when: (f, c) => user(c) && f.mine() && f.is("how", "gift") && !f.is("part", "falls"),
      title: "Эрт гарвал авсан хямдралаа бүтнээр нь буцааж болзошгүй",
      explain: "Хэрэглэсэн сарыг тооцож багасгахаар бичигдээгүй байна. Жишээ нь 24 сарын 20-ыг нь хэрэглэсэн ч анхны хямдралыг бүтнээр нь нэхэж болзошгүй.",
      advice: "Зөвхөн үлдсэн сард ногдох хэсгийг буцаахаар засуулаарай.",
      text: (_, c) => `${c.A.N} хугацаанаас өмнө гэрээг цуцалбал авсан хямдралынхаа зөвхөн үлдсэн сард ногдох хэсгийг буцаан төлнө.`,
    },
    ...forPrivate(LOCKED.rules!.find((r) => r.id === "pay")!, user),
  ],
};

const COMPLAINT: Topic = {
  ...DISPUTE,
  label: "Гомдол, маргаан шийдэх",
  find: "How complaints and disputes are settled: a complaint to the operator, talks, the Communications Regulatory Commission (Харилцаа холбооны зохицуулах хороо), mediation, arbitration or a court.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэн шийдэх",
      ask: "who decides in the end",
      options: [{ id: "board", label: "Харилцаа холбооны зохицуулах хороо", ask: "the Communications Regulatory Commission" }, ...(DISPUTE.fields![0] as { options: readonly { id: string; label: string; ask: string }[] }).options],
    },
  ],
  note: "Арбитраар шийдүүлэхээр тохироогүй бол хэрэглэгч, тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгчийн маргааныг Харилцаа холбооны зохицуулах хороо, салбар зөвлөл шийднэ. Шийдвэрийг нь зөвшөөрөхгүй бол хүлээн авснаас хойш 30 хоногийн дотор шүүхэд гомдол гаргаж болно.",
  law: ["HHT-31.1", "HHT-31.2", "HHT-31.3"],
  rules: [
    {
      id: "arbitration",
      level: "care",
      when: (f) => f.is("how", "arbitration"),
      title: "Маргааныг Зохицуулах хороо биш, арбитр шийдэхээр байна",
      explain: (_, c) =>
        `Арбитраар шийдүүлэхээр тохирсон бол тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгч, хэрэглэгчийн маргааныг арбитр, тохироогүй бол Харилцаа холбооны зохицуулах хороо шийднэ гэж хуульд заасан. Харин хэрэглэгчийн эрхтэй холбоотой маргаанд арбитрын тохиролцоог зөвхөн маргаан гарсны дараа, тусад нь бичгээр хийдэг. ${
          user(c) ? "Тиймээс хувийн хэрэгцээндээ үйлчилгээ авч байгаа бол урьдчилж бичсэн ийм заалт танд үйлчлэхгүй гэж маргаж болно." : "Тиймээс үйлчилгээг хувийн хэрэгцээндээ авч байгаа хүнтэй урьдчилж хийсэн ийм заалт үйлчлэхгүй байж болзошгүй."
        }`,
      advice: (_, c) => (user(c) ? "Энэ заалтыг солиулахыг хүсээрэй. Үлдээх бол аль арбитр, зардал нь ойролцоогоор хэд болохыг асуугаарай." : "Энэ заалтын оронд Харилцаа холбооны зохицуулах хороонд хандахаар бичээрэй."),
      text: "Талууд маргаанаа эхлээд харилцан ярилцаж шийдвэрлэнэ. Тохиролцож чадахгүй бол Харилцаа холбооны зохицуулах хороонд хандана.",
      law: ["HHT-31.1", "HHT-31.2", "L12456-8.11"],
    },
    DISPUTE.rules!.find((r) => r.id === "mediation")!,
  ],
  missing: {
    title: "Гомдлоо хаана гаргах нь бичигдээгүй",
    why: "Бичигдээгүй ч арбитраар шийдүүлэхээр тохироогүй бол тусгай зөвшөөрөлтэй үйлчилгээ үзүүлэгч, хэрэглэгчийн маргааныг Харилцаа холбооны зохицуулах хороо, салбар зөвлөл шийднэ. Шийдвэрийг нь зөвшөөрөхгүй бол хүлээн авснаас хойш 30 хоногийн дотор шүүхэд гомдол гаргаж болно.",
    text: (c) => `${c.A.N} гомдлоо ${c.B.d} бичгээр гаргаж, ${c.B.N} 10 хоногийн дотор хариу өгнө. Тохиролцож чадахгүй бол Харилцаа холбооны зохицуулах хороонд хандана.`,
    law: ["HHT-31.1", "HHT-31.2", "HHT-31.3"],
    words: ["маргаан", "гомдол", "гомдл", "шүүх", "арбитр"],
  },
};

const ENDS: Topic = {
  ...END,
  rules: [
    // «Зөрчлөө засах хугацаа» гэдэг нь зөвхөн зөрчлөөс болж цуцлахад утгатай
    ...END.rules!.flatMap((r) => forPrivate(r, user)).map((r) => (r.id.startsWith("now") ? { ...r, when: (f: Facts, c: CheckCtx) => f.is("ground", "breach") && r.when(f, c) } : r)),
    {
      id: "sudden",
      level: "care",
      when: (f, c) => user(c) && f.theirs() && f.is("ground", "other") && f.num("notice") === 0,
      title: (_, c) => `${c.You.N} урьдчилж мэдэгдэлгүй гэрээг цуцалж болохоор байна`,
      explain: "Холбоо тань гэнэт тасарч, дугаар, интернэтгүй үлдэж болзошгүй. Хуулиар гэрээнээс татгалзах тал нөгөө талдаа энэ тухайгаа мэдэгдэнэ.",
      advice: "Урьдчилж бичгээр мэдэгдэх хугацаа оруулахыг хүсээрэй.",
      text: (_, c) => `${c.B.N} гэрээг цуцлах бол шалтгаанаа зааж, 30 хоногийн өмнө ${c.A.d} бичгээр мэдэгдэнэ.`,
      law: ["204.1"],
    },
  ],
};

export const TELECOM: CheckDef = {
  key: "telecom",
  what: "A contract with an operator for mobile phone, home or office internet, television or landline service, also when a phone is sold cheaper or in parts together with it.",
  topics: [
    SERVICE,
    FEE,
    PERIOD,
    LEAVE,
    TARIFF,
    SPEED,
    QUOTA,
    OUTAGE,
    CUT,
    DEVICE,
    KIT,
    SETUP,
    MOVE,
    EXTRA,
    BALANCE,
    NUMBER,
    DEEDS,
    BILL,
    ADS,
    { ...DATA, find: `${DATA.find} Advertising messages belong to ads.` },
    { ...REFUND, find: `${REFUND.find} Units and data that expire belong to balance.` },
    { ...LIABILITY, rules: LIABILITY.rules!.flatMap((r) => forPrivate(r, user)), find: `${LIABILITY.find} Outages belong to outage, speed and coverage to speed.` },
    { ...SILENCE, find: `${SILENCE.find} Bills that count as accepted belong to bill, free trials that become paid to extra.` },
    COMPLAINT,
    ENDS,
  ],
  before: [
    { text: "Гэр, ажил дээрээ сүлжээ хэр барьж, хурд нь хүрэлцэж байгааг эхлээд шалгаарай. Хөршөөсөө асуусан ч болно.", only: "a" },
    { text: "Дугаар өөрийн тань нэр дээр бүртгэгдэж байгаа эсэхийг хараарай. Хэрэглэгчийг иргэний бүртгэлийн дугаараар нь бүртгэнэ гэж хуульд заасан.", law: ["HHT-25.2.11"], only: "a" },
    { text: "Гэрээний хугацаанд нийт хэдэн төгрөг төлөхөө бодоорой: сарын төлбөрийг сарын тоогоор үржүүлж, утас, холболтын мөнгийг нэмнэ.", only: "a" },
    { text: "Роутер, декодер хүлээлцэх бол зургийг нь авч, сериал дугаарыг нь бичээрэй. Буцааж өгөхөд баримт үйлдээрэй." },
    { text: "Захиалах, гомдол гаргах, цуцлах бүртээ өдөр, ажилтны нэр, бүртгэлийн дугаарыг тэмдэглээрэй.", only: "a" },
  ],
};
