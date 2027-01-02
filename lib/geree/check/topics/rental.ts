import { CHANGE, END, LIABILITY, LOCKED, PENALTY, PRICE, RENEW } from "@/lib/geree/check/topics/general";
import type { CheckCtx, CheckDef, Facts, Topic } from "@/lib/geree/check/types";

/**
 * Түрээсийн гэрээ. `a` — түрээслэгч, `b` — түрээслүүлэгч. Хуульд «хөлслөх» гэдэг (Иргэний хууль 287–311), аж ахуйн
 * зориулалттайг «түрээс» гэдэг (318). Орон сууцны гэрээнд нэмэлт хориг бий (300.1.2, 294.4, 308.1) тул `object` сэдвээс эхлээд
 * юу түрээсэлж байгааг унших шаардлагатай.
 */
const home = (c: CheckCtx) => c.found("object").some((f) => f.is("what", "home"));
const tenant = (c: CheckCtx) => c.me === "a";
const days = (f: Facts, id = "notice") => f.num(id);

const OBJECT: Topic = {
  id: "object",
  label: "Түрээслэх зүйл",
  find: "What is being let: the flat, house, room, shop, office, vehicle or thing, with its address, size or description. One entry.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу түрээсэлж байгаа",
      ask: "what is let",
      options: [
        { id: "home", label: "Амьдрах байр, байшин, өрөө", ask: "a place to live in: a flat, house, room, summer house" },
        { id: "business", label: "Оффис, дэлгүүр, агуулах", ask: "premises for business: an office, shop, warehouse, workshop, restaurant" },
        { id: "other", label: "Машин, тоног төхөөрөмж, бусад", ask: "a vehicle, equipment, land or another thing" },
      ],
    },
  ],
  also: "хаяг тоот талбай байр",
  rules: [
    {
      id: "register",
      level: "care",
      when: (f, c) => f.is("what", "business") && c.found("register").length === 0,
      title: "Энэ гэрээг улсын бүртгэлд бүртгүүлэх шаардлагатай",
      explain: "Аж ахуйн зориулалттай үл хөдлөх хөрөнгийн түрээсийн гэрээг бичгээр хийж, үл хөдлөх эд хөрөнгийн бүртгэлийн газарт бүртгүүлнэ. Бүртгүүлээгүй гэрээ хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Хэн, хэзээ бүртгүүлэх, зардлыг хэн төлөхийг гэрээндээ бичүүлээрэй.",
      text: (_, c) => `${c.B.N} энэ гэрээг байгуулснаас хойш 10 хоногийн дотор үл хөдлөх эд хөрөнгийн бүртгэлийн газарт бүртгүүлнэ.`,
      law: ["318.3", "318.4"],
    },
  ],
  missing: {
    title: "Юуг түрээсэлж байгаа нь тодорхой бичигдээгүй",
    why: "Хаяг, тоот, талбай, өрөөний тоо дутуу бол маргаан гарахад аль байрыг, ямар нөхцөлтэй авсныг нотлох хэцүү.",
    text: "Түрээслэх зүйл: ____________________ хот (аймаг), ____________________ дүүрэг (сум), ____ дүгээр хороо (баг), ____ байр, ____ тоот, ____ м² талбайтай, ____ өрөө байр.",
    words: ["тоот", "хаяг", "байрш", "м²", "м2", "м.кв", "талбай"],
  },
};

const REGISTER: Topic = {
  id: "register",
  label: "Улсын бүртгэлд бүртгүүлэх",
  find: "A duty to register the lease contract with the state registration office (улсын бүртгэл).",
  fields: [{ id: "who", kind: "who", label: "Хэн бүртгүүлэх", ask: "the party that must register it" }],
  note: "Аж ахуйн зориулалттай үл хөдлөх хөрөнгийн түрээсийн гэрээг бүртгүүлж байж хүчинтэй болно.",
  law: ["318.3", "318.4"],
};

const OWNER: Topic = {
  id: "owner",
  label: "Өмчлөгч, түрээслүүлэх эрх",
  find: "Who owns the thing being let, the number of the ownership certificate, or a power of attorney that lets the landlord let it.",
  also: "эзэн өмчлөгч гэрчилгээ итгэмжлэл",
  missing: {
    title: "Байрны өмчлөгч хэн болох нь бичигдээгүй",
    why: (c) =>
      tenant(c)
        ? "Өмчлөгч биш, эрх аваагүй хүнтэй гэрээ хийвэл жинхэнэ эзэн нь ирэхэд байраа чөлөөлөх, төлсөн мөнгөө нэхэх болно."
        : "Өмчлөх эрхийн гэрчилгээний дугаараа бичвэл түрээслэгч эргэлзэхгүй, маргаан гарахад эрхээ нотлоход амар.",
    text: (c) => `Түрээслэх зүйл нь ${c.B.G} өмчлөлийнх бөгөөд өмчлөх эрхийн гэрчилгээний дугаар нь ____________________ байна.`,
    law: ["290.3", "290.4"],
    words: ["өмчлөгч", "өмчлөл", "гэрчилгээ", "итгэмжлэл"],
  },
};

const RENT: Topic = {
  ...PRICE,
  label: "Түрээсийн төлбөр",
  find: "How much rent is paid and by which day. One entry.",
  fields: [
    { id: "sum", kind: "money", label: "Нэг удаагийн төлбөр", ask: "the rent of one period (usually one month) in төгрөг" },
    { id: "day", kind: "count", max: 31, label: "Сарын хэдэнд", ask: "the day of the month by which rent is paid" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when it is paid",
      options: [
        { id: "month", label: "Сар бүр", ask: "every month" },
        { id: "ahead", label: "Хэдэн сараар урьдчилж", ask: "several months ahead at once" },
        { id: "other", label: "Өөрөөр", ask: "in another way that the contract states" },
      ],
    },
  ],
  whole: [
    {
      id: "noDay",
      level: "care",
      when: (all) => (all.length > 0 && all.every((f) => f.none("day") && !f.is("when", "ahead", "other")) ? all : []),
      title: "Түрээсийг хэдэнд төлөх нь бичигдээгүй",
      explain: "Төлөх өдөр тодорхойгүй бол хоцорсон эсэх, алданги хэзээнээс тооцохыг тогтоох хэцүү. Гэрээнд өөрөөр заагаагүй бол хөлсийг гэрээний хугацаа дуусахад төлнө гэж хуульд заасан.",
      advice: "Сар бүрийн хэдний дотор, аль дансанд төлөхийг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} түрээсийн төлбөрийг сар бүрийн ____-ны өдрийн дотор ${c.B.G} ____________________ банкны ____________________ дансанд шилжүүлнэ.`,
      law: ["292.1", "292.2"],
    },
  ],
  missing: {
    title: "Түрээсийн төлбөр тодорхой бичигдээгүй",
    why: "Сард хэдэн төгрөг, хэдний дотор, аль дансанд төлөх нь бичигдээгүй бол маргаан гарахад тохирсноо нотлоход хэцүү болно.",
    text: (c) => `Түрээсийн төлбөр сард ____________________ төгрөг. ${c.A.N} үүнийг сар бүрийн ____-ны өдрийн дотор ${c.B.G} ____________________ дансанд шилжүүлнэ.`,
    law: ["292.2"],
    words: ["төгрөг", "₮", "түрээсийн төлбөр", "хөлс"],
  },
};

const DEPOSIT: Topic = {
  id: "deposit",
  label: "Барьцаа мөнгө (дэнчин)",
  find: "The deposit (барьцаа мөнгө, дэнчин) that the tenant gives the landlord: how much it is, when it is given back, when it is kept.",
  fields: [
    { id: "sum", kind: "money", label: "Дүн", ask: "the deposit in төгрөг" },
    {
      id: "back",
      kind: "choice",
      label: "Дуусахад буцаах эсэх",
      ask: "what happens to it when the lease ends in the normal way",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "it is not given back" },
        { id: "part", label: "Өр, хохирлыг хасаад буцаана", ask: "it is given back less unpaid rent, bills or damage" },
        { id: "full", label: "Бүтнээр нь буцаана", ask: "it is given back in full" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "within how many days after leaving it is given back (a month is 30; 0 if on the same day)" },
    {
      id: "early",
      kind: "choice",
      label: "Эрт гарвал",
      ask: "what happens to it if the tenant leaves before the term ends",
      options: [
        { id: "lost", label: "Буцаахгүй", ask: "the tenant loses it" },
        { id: "back", label: "Буцаана", ask: "it is still given back" },
      ],
    },
  ],
  note: "Түрээслэгч үүргээ биелүүлж дууссаны дараа дэнчинг буцааж өгнө. Төлбөр, хохирлоо төлөөгүй бол дэнчингээс тооцно.",
  law: ["233.2", "233.3"],
  also: "барьцаа дэнчин депозит",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f) => f.is("back", "never"),
      title: "Барьцаа мөнгийг буцаахгүй гэжээ",
      explain: (_, c) => `Үүргээ биелүүлж дууссаны дараа дэнчинг буцааж өгнө гэж хуульд заасан. Энэ заалтаар ${tenant(c) ? "та юу ч эвдээгүй байсан ч мөнгөө алдана" : "маргаан гарах магадлал өндөр"}.`,
      advice: "Зөвхөн төлөгдөөгүй төлбөр, баримттай хохирлыг хасаад, үлдсэнийг буцаахаар засуулаарай.",
      text: (_, c) => `${c.B.N} түрээслэх зүйлийг буцаан хүлээн авснаас хойш 7 хоногийн дотор төлөгдөөгүй төлбөр, баримтаар нотолсон хохирлыг хасаж, барьцаа мөнгөний үлдэгдлийг ${c.A.d} буцаан өгнө.`,
      law: ["233.2"],
    },
    {
      id: "early",
      level: "care",
      when: (f, c) => f.is("early", "lost") && tenant(c),
      title: "Эрт гарвал барьцаа мөнгөө бүтнээр нь алдахаар байна",
      explain: "Шалтгаанаас үл хамааран бүх мөнгө тань үлдэхээр бичигджээ. Түрээслэгчээр учруулсан хохирлоос нь илүүг төлүүлэх нөхцөл хүчин төгөлдөр бус гэж хуульд заасан. Мөн төлбөрийн чадвартай өөр түрээслэгч олж өгөөд, нэг сарын өмнө мэдэгдвэл эрт гарч болно.",
      advice: "Зөвхөн бодит хохирлыг хасахаар, эсвэл урьдчилж мэдэгдвэл буцаахаар засуулаарай.",
      text: (_, c) => `${c.A.N} гарахаасаа 30 хоногийн өмнө бичгээр мэдэгдсэн бол ${c.B.n} барьцаа мөнгөнөөс зөвхөн төлөгдөөгүй төлбөр, баримтаар нотолсон хохирлыг хасаж, үлдэгдлийг буцаан өгнө.`,
      law: ["300.1.3", "289.2.4"],
    },
  ],
  whole: [
    {
      id: "noTerm",
      level: "care",
      when: (all) => (all.length > 0 && all.every((f) => f.none("days") && !f.is("back", "never")) ? all : []),
      title: "Барьцаа мөнгийг хэзээ буцаах нь бичигдээгүй",
      explain: (_, c) => (tenant(c) ? "Гарсны дараа «удахгүй өгнө» гээд удаашрах нь элбэг. Өдөр нь тодорхой бол нэхэхэд амар." : "Өдөр, юуг хасах нь тодорхой бол маргаангүй."),
      advice: "Байраа хүлээлгэж өгснөөс хойш хэд хоногийн дотор буцаахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} түрээслэх зүйлийг буцаан хүлээн авснаас хойш 7 хоногийн дотор төлөгдөөгүй төлбөр, баримтаар нотолсон хохирлыг хасаж, барьцаа мөнгөний үлдэгдлийг ${c.A.d} буцаан өгнө.`,
      law: ["233.2"],
    },
  ],
  missing: {
    title: "Барьцаа мөнгө тохироогүй",
    why: "Түрээслэгч төлбөрөө төлөхгүй, эсвэл эвдрэл гаргаад явбал хохирлоо нэхэхэд хугацаа орно. Барьцаа мөнгө авсан бол түүнээс тооцдог.",
    text: (c) => `${c.A.N} гэрээ байгуулах өдөр ${c.B.d} ____________________ төгрөгийн барьцаа мөнгө өгнө. ${c.B.N} түрээслэх зүйлийг буцаан хүлээн авснаас хойш 7 хоногийн дотор төлөгдөөгүй төлбөр, баримтаар нотолсон хохирлыг хасаж, үлдэгдлийг буцаан өгнө.`,
    law: ["233.1", "233.2"],
    words: ["барьцаа", "дэнчин", "депозит"],
    when: (c) => !tenant(c),
  },
};

const ACT: Topic = {
  id: "act",
  label: "Хүлээлцэх акт, эд зүйлийн жагсаалт",
  find: "A handover record (хүлээлцэх акт) or a list of the furniture, the condition of the place and the meter readings.",
  also: "акт жагсаалт тавилга",
  missing: {
    title: "Байрны байдал, эд зүйлийг бүртгэсэн акт алга",
    why: "Гарахад «энэ эвдрэл өмнө нь байсан уу» гэдэг маргаан элбэг гардаг. Түрээслэгч ердийн элэгдлийг хариуцдаггүй тул анх ямар байсныг бичиж үлдээх нь хоёр талд хэрэгтэй.",
    text: "Талууд түрээслэх зүйлийн байдал, тавилга, тоолуурын заалт, одоо байгаа гэмтлийг бүртгэсэн хүлээлцэх акт үйлдэж, гэрээнд хавсаргана. Буцааж өгөхдөө мөн ийм акт үйлдэнэ.",
    law: ["291.1", "295.1"],
    words: ["акт", "жагсаалт"],
  },
};

const BILLS: Topic = {
  id: "bills",
  label: "Ашиглалтын зардал",
  find: "Who pays the running costs: electricity, water, heating, СӨХ fees, internet, parking.",
  fields: [{ id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays them; both if they are shared" }],
  note: "Талууд тохирсон бол нэмэлт зардлыг түрээстэй адил төлнө гэж хуульд заасан. Аль зардлыг хэн төлөхийг нэрлэж бичсэн эсэхийг хараарай.",
  law: ["292.3"],
  also: "цахилгаан ус дулаан сөх интернэт тог",
  missing: {
    title: "Цахилгаан, дулаан, СӨХ-ийн төлбөрийг хэн төлөх нь бичигдээгүй",
    why: "Түрээсээс гадна сар бүр гардаг зардал. Тохироогүй бол өр хуримтлагдаж, хэн төлөх дээр маргалддаг.",
    text: (c) => `Цахилгаан, ус, интернэтийн төлбөрийг ${c.A.n}, дулаан, СӨХ-ийн төлбөрийг ${c.B.n} төлнө.`,
    law: ["292.3"],
    words: ["цахилгаан", "дулаан", "сөх", "ашиглалтын зардал", "интернэт"],
  },
};

const REPAIR: Topic = {
  id: "repair",
  label: "Засвар",
  find: "Who repairs the place and pays for repairs. One entry per kind of repair and paying party.",
  fields: [
    { id: "who", kind: "who", label: "Хэн хийх, төлөх", ask: "the party that does or pays for the repair" },
    {
      id: "kind",
      kind: "choice",
      label: "Ямар засвар",
      ask: "which repairs",
      options: [
        { id: "all", label: "Бүх засвар", ask: "all repairs, or repairs in general without saying which" },
        { id: "big", label: "Их засвар, шугам хоолой", ask: "major repairs, pipes, wiring, heating, roof, windows" },
        { id: "small", label: "Жижиг, урсгал засвар", ask: "small day-to-day repairs only" },
        { id: "own", label: "Өөрийн эвдсэнийг", ask: "only what that party broke itself" },
      ],
    },
  ],
  note: "Гэрээнд өөрөөр заагаагүй бол засвар, үйлчилгээг түрээслүүлэгч хийнэ. Доголдлыг арилгахгүй бол түрээслэгч өөрөө засаж, зардлаа нэхэж болно.",
  law: ["288.1.3", "290.7"],
  also: "засвар эвдрэл шугам ус алдах",
  rules: [
    {
      id: "all",
      level: "care",
      when: (f, c) => tenant(c) && f.is("who", "a") && f.is("kind", "all", "big"),
      title: "Их засварыг ч та хариуцахаар байна",
      explain: "Шугам хоолой, цахилгаан, цонх зэрэг таны буруугүй эвдрэлийг ч та төлөхөөр ойлгогдоно. Гэрээнд ингэж тохироогүй бол засварыг түрээслүүлэгч хийдэг.",
      advice: "Зөвхөн өөрийн буруугаас болсон эвдрэл, жижиг засварыг хариуцахаар засуулаарай.",
      text: (_, c) => `${c.A.N} өөрийн буруугаас болсон эвдрэлийг засуулна. Бусад засвар, шугам хоолой, цахилгааны шугамын эвдрэлийг ${c.B.n} өөрийн зардлаар засуулна.`,
      law: ["288.1.3"],
    },
  ],
  missing: {
    title: "Эвдрэл гарвал хэн засах нь бичигдээгүй",
    why: "Бичээгүй бол засвар, үйлчилгээг түрээслүүлэгч хийнэ гэж хуульд заасан. Гэрээндээ тодорхой болговол ус алдах, цахилгаан тасрах үед маргаангүй.",
    text: (c) => `${c.A.N} өөрийн буруугаас болсон эвдрэлийг засуулна. Бусад засвар, шугам хоолой, цахилгааны шугамын эвдрэлийг ${c.B.n} өөрийн зардлаар засуулна.`,
    law: ["288.1.3"],
    words: ["засвар", "эвдр", "гэмтэл", "гэмтээ"],
  },
};

const DAMAGE: Topic = {
  id: "damage",
  label: "Эвдрэл, хохирол төлөх",
  find: "What the tenant pays for damage to the place or the furniture, for lost things or for wear.",
  fields: [
    {
      id: "much",
      kind: "choice",
      label: "Хэдийг төлөх",
      ask: "how much is paid",
      options: [
        { id: "real", label: "Учирсан хохирлыг", ask: "the real damage, the repair cost or the value of the thing" },
        { id: "more", label: "Хохирлоос нь олон дахин их", ask: "more than the damage itself, for example two or three times the price of the thing (a separate fine belongs to the penalty topic)" },
      ],
    },
    {
      id: "wear",
      kind: "choice",
      label: "Ердийн элэгдэл",
      ask: "whether ordinary wear from normal use is paid too",
      options: [
        { id: "paid", label: "Элэгдлийг ч төлнө", ask: "the tenant pays for ordinary wear, repainting or ageing too" },
        { id: "not", label: "Элэгдэл хамаарахгүй", ask: "ordinary wear is excluded" },
      ],
    },
  ],
  note: "Зориулалтын дагуу ашигласнаас болж ердийн элэгдэл гарвал түрээслэгч хариуцлага хүлээхгүй гэж хуульд заасан.",
  law: ["291.1", "289.1.4"],
  also: "эвдэх гэмтээх хохирол тавилга",
  rules: [
    {
      id: "more",
      level: "limit",
      when: (f) => f.is("much", "more"),
      title: "Учирсан хохирлоос илүүг төлүүлэхээр байна",
      explain: "Түрээслэгчид учруулсан хохирлоос нь илүүг төлөх үүрэг болгосон нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Бодит хохирлыг баримтаар тооцож төлөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} өөрийн буруугаас учруулсан бодит хохирлыг засварын баримт, үнийн саналыг үндэслэн нөхөн төлнө.`,
      law: ["300.1.3"],
    },
    {
      id: "wear",
      level: "care",
      when: (f, c) => tenant(c) && f.is("wear", "paid"),
      title: "Ердийн элэгдлийг ч та төлөхөөр байна",
      explain: "Хана бохирдох, шал элэгдэх зэрэг хэвийн ашиглалтаас болсон өөрчлөлтийг түрээслэгч хариуцахгүй гэж хуульд заасан.",
      advice: "Ердийн элэгдэл хамаарахгүй гэдгийг нэмүүлээрэй.",
      text: (_, c) => `${c.A.N} ердийн ашиглалтаас болсон элэгдлийг хариуцахгүй.`,
      law: ["291.1", "295.1"],
    },
  ],
};

const LATE: Topic = {
  id: "late",
  label: "Хугацаандаа гараагүй бол",
  find: "What the tenant pays for not handing the place back in time after the lease has ended.",
  fields: [
    {
      id: "much",
      kind: "choice",
      label: "Хэдийг төлөх",
      ask: "how much is paid for the delay",
      options: [
        { id: "rent", label: "Ердийн түрээсийн хэмжээгээр", ask: "the usual rent for the days of delay" },
        { id: "more", label: "Түрээснээс их", ask: "more than the usual rent, for example double" },
      ],
    },
  ],
  note: "Байраа хугацаанд нь өгөөгүй бол хоцорсон хугацааны түрээсийн хэмжээгээр хохирол нэхэж болно гэж хуульд заасан.",
  law: ["295.4"],
  rules: [
    {
      id: "more",
      level: "care",
      when: (f) => f.is("much", "more"),
      title: "Оройтож гарвал түрээснээс их мөнгө төлөхөөр байна",
      explain: "Байраа хугацаанд нь өгөөгүй бол хоцорсон хугацааны түрээсийн хэмжээгээр хохирол нэхэж болно. Түүнээс их дүн хохирлоос илүү болох тул маргаан гарна.",
      advice: "Хоцорсон хоногийн түрээсийн хэмжээгээр төлөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} түрээслэх зүйлийг хугацаанд нь буцааж өгөөгүй бол хоцорсон хугацааны түрээсийн төлбөрийг төлнө.`,
      law: ["295.4", "300.1.3"],
    },
  ],
};

const RAISE: Topic = {
  ...CHANGE,
  label: "Түрээс нэмэх, нөхцөл өөрчлөх",
  find: "A clause that lets a party raise the rent or change any other term during the lease, or says how the contract may be changed.",
  note: "Түрээслүүлэгч зах зээлийн үнэд тохирсон нэмэгдэл санал болгож болно. Түрээслэгч зөвшөөрөхгүй бол энэ нь гэрээг цуцлах шалтгаан болдог гэж хуульд заасан.",
  law: ["294.2.3"],
  also: "үнэ нэмэх түрээс нэмэгдэх",
  rules: [
    {
      id: "alone",
      level: "care",
      when: (f, c) => tenant(c) && f.is("how", "alone") && f.theirs() && !f.mine(),
      title: "Түрээслүүлэгч дангаараа түрээс нэмж болохоор байна",
      explain: "Хуулиар түрээслүүлэгч зах зээлийн үнэд тохирсон нэмэгдлийг санал болгодог, та зөвшөөрөх эсэхээ шийднэ. Энэ заалтаар таны зөвшөөрөлгүй, хэдээр ч нэмж болохоор ойлгогдоно.",
      advice: "Гэрээний хугацаанд нэмэхгүй, эсвэл жилд хамгийн ихдээ хэдэн хувиар нэмэхийг бичүүлээрэй.",
      text: "Гэрээний хугацаанд түрээсийн төлбөрийг нэмэхгүй. Гэрээг сунгах үед шинэ төлбөрийг талууд бичгээр тохиролцоно.",
      law: ["294.2.3"],
    },
    ...CHANGE.rules!.map((r) => ({ ...r, id: "other", when: (f: Facts, c: CheckCtx) => !tenant(c) && r.when(f, c) })),
  ],
};

const LEAVE: Topic = {
  ...LOCKED,
  label: "Хугацаанаас өмнө гарах",
  find: "A clause that forbids the tenant to leave before the term ends, or makes the tenant lose or pay money for leaving early. Do not enter the deposit here.",
  note: "Түрээслэгч төлбөрийн чадвартай өөр хүн олж өгөөд, нэг сарын өмнө мэдэгдвэл хугацаанаас өмнө цуцалж болно гэж хуульд заасан.",
  law: ["289.2.4"],
  also: "эрт гарах цуцлах",
  rules: [
    {
      id: "home",
      level: "limit",
      when: (f, c) => home(c) && f.is("who", "a", "both") && f.is("how", "banned"),
      title: "Байрны гэрээг цуцлах эрхийг хассан байна",
      explain: "Орон сууц хөлслөх гэрээгээр цуцлах эрхийг хассан, хязгаарласан нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Энэ заалтыг хасуулж, гарахаасаа хэд хоногийн өмнө мэдэгдэхийг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} гэрээг цуцлах бол энэ тухайгаа 30 хоногийн өмнө ${c.B.d} бичгээр мэдэгдэнэ.`,
      law: ["300.1.2"],
    },
    {
      id: "banned",
      level: "care",
      when: (f, c) => !home(c) && tenant(c) && f.mine() && f.is("how", "banned"),
      title: "Та хугацаанаас өмнө гарах эрхгүй гэжээ",
      explain: "Хуулиар бол та төлбөрийн чадвартай өөр түрээслэгч санал болгоод, нэг сарын өмнө мэдэгдвэл хугацаанаас өмнө цуцалж болно. Түрээслүүлэгч үүргээ зөрчсөн үед ч цуцалж болно.",
      advice: "Урьдчилж мэдэгдээд гарах эрхээ бичүүлээрэй.",
      text: (_, c) => `${c.A.N} гэрээг цуцлах бол энэ тухайгаа 30 хоногийн өмнө ${c.B.d} бичгээр мэдэгдэнэ.`,
      law: ["289.2.4", "294.2.1"],
    },
    {
      id: "pay",
      level: "care",
      when: (f, c) => tenant(c) && f.mine() && f.is("how", "pay"),
      title: "Эрт гарвал та мөнгө төлөхөөр байна",
      explain: "Хэдэн төгрөг болохыг урьдчилж бодоорой. Түрээслэгчээр учруулсан хохирлоос нь илүүг төлүүлэх нөхцөл хүчин төгөлдөр бус. Мөн төлбөрийн чадвартай өөр түрээслэгч олж өгөөд, нэг сарын өмнө мэдэгдвэл эрт гарч болно гэж хуульд заасан.",
      advice: "Урьдчилж мэдэгдвэл мөнгө төлөхгүй байхаар засуулаарай.",
      text: (_, c) => `${c.A.N} гэрээг цуцлах тухайгаа 30 хоногийн өмнө бичгээр мэдэгдсэн бол торгууль, нэмэлт төлбөр төлөхгүй.`,
      law: ["300.1.3", "289.2.4"],
    },
  ],
};

const ENDS: Topic = {
  ...END,
  find: "Who may end the lease before its term, for what reason and with how much notice. Make one entry for each party and each reason. If both parties have the same right, make one entry with who = both.",
  note: "Гэрээнд өөрөөр заагаагүй бол цуцлах хугацаа гурван сар. Тавилгатай байрны түрээслүүлэгч энэ хугацааг заавал баримтална. Байрны гэрээг цуцлах шаардлагаа түрээслүүлэгч бичгээр гаргана.",
  law: ["294.3", "294.4", "294.6"],
  rules: [
    {
      id: "evict",
      level: "care",
      when: (f, c) => tenant(c) && f.theirs() && f.is("ground", "free") && (f.none("notice") || (days(f) ?? 91) < 90),
      title: "Түрээслүүлэгч таныг богино хугацаанд гаргаж болохоор байна",
      explain: (f) =>
        `${days(f) ? `Гэрээнд ${days(f)} хоногийн өмнө мэдэгдэхээр бичсэн.` : "Гэрээнд урьдчилж мэдэгдэх хугацаа бичээгүй."} Гэрээнд өөрөөр заагаагүй бол цуцлах хугацаа гурван сар байдаг. Тавилгатай байр бол түрээслүүлэгч энэ гурван сарыг заавал баримтална гэж хуульд заасан.`,
      advice: "Гурван сар, эсвэл өөр байр олоход тань хүрэлцэх хугацаа бичүүлээрэй. Тавилгатай байр бол гурван сараас бага байж болохгүй.",
      text: (_, c) => `${c.B.N} гэрээг цуцлах бол энэ тухайгаа гурван сарын өмнө ${c.A.d} бичгээр мэдэгдэнэ.`,
      law: ["294.3", "294.4"],
    },
    {
      id: "late",
      level: "care",
      when: (f, c) => tenant(c) && f.theirs() && f.is("ground", "breach") && (f.num("notice") ?? 99) < 10,
      title: "Нэг удаа хоцроход л гэрээ цуцлагдахаар байна",
      explain: "Хуульд түрээслэгч гурван сарын турш төлөөгүй, эсвэл сануулсаар байхад байрыг муутгасан бол түрээслүүлэгч эрт цуцалж, хохирлоо нэхдэг гэж заасан. Бусад зөрчилд эхлээд засах хугацаа өгдөг.",
      advice: "Зөрчлөө засах хугацааг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} төлбөрөө хоцроосон бол ${c.B.n} бичгээр мэдэгдэж, төлөх 10 хоногийн хугацаа өгнө. Энэ хугацаанд төлөөгүй бол ${c.B.n} гэрээг цуцалж болно.`,
      law: ["288.2.3", "225.1", "225.2"],
    },
    {
      id: "gone",
      level: "care",
      when: (f, c) => !tenant(c) && f.theirs() && f.is("ground", "free") && (f.none("notice") || f.num("notice") === 0),
      title: "Түрээслэгч мэдэгдэлгүйгээр гарч болохоор байна",
      explain: "Байр тань гэнэт хоосорч, дараагийн түрээслэгчийг олох хүртэл орлогогүй үлдэж болзошгүй. Гэрээнд өөрөөр заагаагүй бол цуцлах хугацаа гурван сар байдаг.",
      advice: "Урьдчилж мэдэгдэх хугацаа бичээрэй.",
      text: (_, c) => `${c.A.N} гэрээг цуцлах бол энэ тухайгаа 30 хоногийн өмнө ${c.B.d} бичгээр мэдэгдэнэ.`,
      law: ["294.3"],
    },
  ],
  whole: [
    {
      id: "oneSided",
      level: "care",
      when: (all) => (all.some((f) => f.theirs() && !f.mine()) && !all.some((f) => f.mine()) ? all.filter((f) => f.theirs()) : []),
      title: "Цуцлах эрхийг зөвхөн нөгөө талд бичжээ",
      explain: (_, c) =>
        tenant(c)
          ? "Таны цуцлах эрхийг гэрээнд дурдаагүй. Хуулиар бол түрээслүүлэгч үүргээ зөрчвөл, эсвэл төлбөрийн чадвартай өөр түрээслэгч олж өгөөд нэг сарын өмнө мэдэгдвэл та цуцалж болно."
          : "Таны цуцлах эрхийг гэрээнд дурдаагүй. Хуулиар бол түрээслэгч үүргээ зөрчвөл та цуцалж болно. Гэрээндээ бичүүлчихвэл маргаангүй.",
      advice: "Хоёр талд адилхан эрх бичүүлээрэй.",
      text: "Аль ч тал гэрээг цуцлах бол энэ тухайгаа нөгөө талдаа бичгээр урьдчилан мэдэгдэнэ. Нэг тал үүргээ зөрчиж, бичгээр өгсөн 10 хоногийн хугацаанд арилгаагүй бол нөгөө тал гэрээг цуцалж болно.",
      law: ["294.2.1", "289.2.4"],
    },
  ],
  missing: {
    title: "Гэрээг яаж цуцлах нь бичигдээгүй",
    why: "Хэд хоногийн өмнө мэдэгдэж гарах, гаргах нь тодорхойгүй бол маргаан гарна. Бичээгүй бол цуцлах хугацаа гурван сар байна гэж хуульд заасан.",
    text: (c) => `${c.A.N} гэрээг цуцлах бол 30 хоногийн, ${c.B.n} цуцлах бол гурван сарын өмнө нөгөө талдаа бичгээр мэдэгдэнэ.`,
    law: ["294.3"],
    words: ["цуцал", "цуцла"],
  },
};

const ENTRY: Topic = {
  id: "entry",
  label: "Түрээслүүлэгч байранд орох",
  find: "When the landlord may enter the leased place, inspect it, or show it to others.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж орох",
      ask: "whether the tenant is told first",
      options: [
        { id: "free", label: "Хэдийд ч, мэдэгдэлгүй", ask: "at any time or without telling the tenant" },
        { id: "told", label: "Урьдчилж мэдэгдээд", ask: "after telling the tenant or with the tenant's consent" },
      ],
    },
  ],
  note: "Зайлшгүй ажил хийхийн өмнө түрээслүүлэгч урьдчилж мэдэгдэнэ, түрээслэгч саад болохгүй гэж хуульд заасан.",
  law: ["302.3"],
  also: "орох шалгах үзлэг түлхүүр",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => tenant(c) && f.is("how", "free"),
      title: "Түрээслүүлэгч мэдэгдэлгүйгээр орж болохоор байна",
      explain: "Байрыг түрээсэлсэн хугацаанд та эзэмшинэ, эзэмшлээ өмчлөгчөөс ч хамгаалах эрхтэй. Зайлшгүй ажил хийхэд ч түрээслүүлэгч урьдчилж мэдэгддэг гэж хуульд заасан.",
      advice: "Орохоосоо өмнө мэдэгдэхийг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} байранд орохдоо 24 цагийн өмнө мэдэгдэж, ${c.A.G} зөвшөөрлөөр орно. Гал гарах, ус алдах зэрэг яаралтай үед энэ хамаарахгүй.`,
      law: ["299.1", "302.3"],
    },
  ],
};

const SUBLET: Topic = {
  id: "sublet",
  label: "Бусдад дамжуулан түрээслүүлэх, хамт амьдрах",
  find: "Subletting the place, letting others live there, guests, the number of people, or pets.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Зөвшөөрөх эсэх",
      ask: "whether it is allowed",
      options: [
        { id: "ban", label: "Хориглосон", ask: "forbidden" },
        { id: "ask", label: "Зөвшөөрлөөр", ask: "only with the landlord's consent" },
        { id: "free", label: "Чөлөөтэй", ask: "allowed without consent" },
      ],
    },
  ],
  note: "Түрээслүүлэгчийн зөвшөөрлөөр бусдад дамжуулан түрээслүүлж болно. Зөвшөөрөхөөс үндэслэлгүйгээр татгалзах эрхгүй гэж хуульд заасан.",
  law: ["289.2.7", "289.3"],
  also: "дамжуулан хамт амьдрах зочин амьтан",
};

const SETOFF: Topic = {
  id: "setoff",
  label: "Түрээсээс зардлаа хасуулах",
  find: "The tenant may not deduct or set off its own claims (for example repair costs) against the rent.",
  law: ["292.5"],
  also: "хасуулах тооцуулах суутгах",
  rules: [
    {
      id: "banned",
      level: "limit",
      when: () => true,
      title: "Зардлаа түрээсэд тооцуулахыг хориглосон байна",
      explain: "Түрээслэгч гэрээтэй холбоотой өөрийн шаардлагыг, жишээ нь засварт гаргасан зардлаа, түрээсийн төлбөрт тооцуулах эрхтэй. Энэ эрхийг хязгаарласан нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Энэ заалтыг хасуулаарай.",
      text: (_, c) => `${c.A.N} гэрээтэй холбоотой өөрийн шаардлагыг түрээсийн төлбөрт тооцуулж болно.`,
      law: ["292.5"],
    },
  ],
};

const UNUSABLE: Topic = {
  id: "unusable",
  label: "Байр ашиглах боломжгүй болвол",
  find: "Whether rent is still owed when the place cannot be used through no fault of the tenant (flood, fire, no heating, long repairs).",
  fields: [
    {
      id: "rent",
      kind: "choice",
      label: "Түрээс",
      ask: "what happens to the rent",
      options: [
        { id: "due", label: "Төлсөөр байна", ask: "it must still be paid" },
        { id: "stop", label: "Төлөхгүй, багасна", ask: "it is not paid or is reduced" },
      ],
    },
  ],
  note: "Түрээслэгчийн буруугүйгээр ашиглах боломжгүй болбол хөлс төлөхөөс татгалзаж болно. Доголдлоос болж ашиглалт буурсан бол хөлс тэр хэмжээгээр багасна.",
  law: ["289.2.1", "290.5"],
  rules: [
    {
      id: "due",
      level: "care",
      when: (f, c) => tenant(c) && f.is("rent", "due"),
      title: "Байраа ашиглаж чадахгүй үед ч түрээс төлөхөөр байна",
      explain: "Таны буруугүйгээр байрыг ашиглах боломжгүй болсон бол хөлс төлөхөөс татгалзах эрхтэй гэж хуульд заасан.",
      advice: "Ийм үед түрээс төлөхгүй, эсвэл багасгахыг бичүүлээрэй.",
      text: (_, c) => `${c.A.G} буруугүйгээр түрээслэх зүйлийг ашиглах боломжгүй болсон хугацаанд түрээсийн төлбөр төлөхгүй.`,
      law: ["289.2.1", "290.5"],
    },
  ],
};

const RETAIN: Topic = {
  id: "retain",
  label: "Эд зүйлийг саатуулах, байр түгжих",
  find: "What the landlord may do by itself if rent is unpaid: keep, sell or throw away the tenant's belongings, change the lock, cut off electricity or water.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Юу хийх",
      ask: "what the landlord may do",
      options: [
        { id: "keep", label: "Эд зүйлийг саатуулна", ask: "only keep the belongings until the debt is paid" },
        { id: "act", label: "Зарна, хаяна, түгжинэ, тог ус таслана", ask: "sell or throw away the belongings, lock the tenant out, or cut off electricity, water or heating" },
      ],
    },
  ],
  note: "Газар, байшин, орон сууц түрээслүүлэгч шаардлагаа хангуулахын тулд байранд байгаа түрээслэгчийн эд зүйлийг саатуулан барих эрхтэй гэж хуульд заасан.",
  law: ["301.1"],
  also: "саатуулах түгжих цоож",
  rules: [
    {
      id: "act",
      level: "care",
      when: (f) => f.is("how", "act"),
      title: "Түрээслүүлэгч эд зүйлийг зарах, байр түгжих, тог ус таслахаар байна",
      explain: "Хуулийн энэ заалтад зөвхөн саатуулан барих эрхийг бичсэн. Зарах, хаях, байр түгжих, цахилгаан ус таслахыг заагаагүй тул ийм үйлдэл шинэ маргаан, хохирлын нэхэмжлэл дагуулна.",
      advice: "Зөвхөн бичгээр мэдэгдэж, хугацаа өгөөд, дараа нь гэрээг цуцлахаар засуулаарай.",
      text: (_, c) => `${c.A.N} төлбөрөө хоцроосон бол ${c.B.n} бичгээр мэдэгдэж, төлөх 10 хоногийн хугацаа өгнө. Энэ хугацаанд төлөөгүй бол ${c.B.n} гэрээг цуцалж болно.`,
      law: ["301.1", "299.1"],
    },
  ],
};

const SOLD: Topic = {
  id: "sold",
  label: "Байр зарагдвал",
  find: "What happens to the lease if the leased thing is sold or gets a new owner.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Гэрээ",
      ask: "what happens to the lease",
      options: [
        { id: "ends", label: "Дуусгавар болно", ask: "it ends, or the tenant must leave" },
        { id: "stays", label: "Хэвээр үлдэнэ", ask: "it goes on with the new owner" },
      ],
    },
  ],
  note: "Түрээсэлсэн зүйлийн өмчлөгч солигдоход түрээслүүлэгчийн эрх, үүрэг шинэ өмчлөгчид шилжинэ. Орон сууцны гэрээ хүчинтэй хэвээр үлдэнэ.",
  law: ["297.1", "308.1"],
  also: "зарах худалдах шинэ эзэн",
  rules: [
    {
      id: "ends",
      level: "care",
      when: (f, c) => tenant(c) && f.is("how", "ends"),
      title: "Байр зарагдвал таныг гаргахаар байна",
      explain: "Хуулиар бол өмчлөгч солигдоход гэрээ хэвээр үлдэж, шинэ эзэн түрээслүүлэгчийн эрх, үүргийг хүлээдэг.",
      advice: "Энэ заалтыг хасуулах, эсвэл дор хаяж гурван сарын өмнө мэдэгдэхээр засуулаарай.",
      text: "Түрээслэх зүйлийн өмчлөгч солигдоход энэ гэрээ хэвээр үйлчилнэ.",
      law: ["308.1", "297.1"],
    },
  ],
};

const DEFECTS: Topic = {
  id: "defects",
  label: "«Байгаа байдлаар нь» авах",
  find: "The tenant takes the thing as it is, or the landlord does not answer for its defects.",
  note: "Түрээслүүлэгч ашиглах боломжтой, доголдолгүй зүйл шилжүүлэх үүрэгтэй гэж хуульд заасан.",
  law: ["288.1.1"],
  also: "доголдол гэмтэл байгаа байдлаар",
  rules: [
    {
      id: "asIs",
      level: "care",
      when: (_, c) => tenant(c),
      title: "Түрээслүүлэгч доголдлыг хариуцахгүй гэжээ",
      explain: "Түрээслүүлэгч ашиглах боломжтой, доголдолгүй байр өгөх үүрэгтэй. Мэдсээр байж хэлээгүй доголдлынхоо хариуцлагаас өөрийгөө чөлөөлсөн нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Мэдэж байгаа бүх доголдлыг нь актад бичүүлж, бусдыг нь түрээслүүлэгч засахаар болгоорой.",
      text: (_, c) => `Хүлээлцэх актад бичээгүй доголдол илэрвэл ${c.B.n} өөрийн зардлаар арилгана.`,
      law: ["300.1.1", "288.1.1"],
    },
  ],
};

const EXTEND: Topic = {
  ...RENEW,
  label: "Гэрээг сунгах",
  find: "How the lease is extended or renewed: by itself, by agreement, or by the tenant's request.",
  note: "Хугацаа дууссан ч түрээслэгч үргэлжлүүлэн ашиглаж, түрээслүүлэгч татгалзаагүй бол гэрээ тодорхой бус хугацаагаар сунгагдсанд тооцогдоно. Үүргээ зохих ёсоор биелүүлсэн түрээслэгч шинэ гэрээг түрүүлж байгуулах эрхтэй.",
  law: ["296.1", "289.7"],
  rules: RENEW.rules!.filter((r) => r.id === "early"),
};

export const RENTAL: CheckDef = {
  key: "rental",
  what: "A lease of a flat, house, room, office, shop or warehouse for rent, including a sublease.",
  topics: [OBJECT, OWNER, RENT, DEPOSIT, BILLS, ACT, PENALTY, REPAIR, DAMAGE, ENDS, LEAVE, RAISE, LATE, UNUSABLE, ENTRY, SOLD, EXTEND, SETOFF, RETAIN, DEFECTS, LIABILITY, SUBLET, REGISTER],
  before: [
    { text: "Байрны өмчлөх эрхийн гэрчилгээг үзэж, гэрээнд бичсэн нэртэй тулгаарай. Өмчлөгч нь биш хүн гарын үсэг зурах бол итгэмжлэлийг нь үзээрэй.", only: "a" },
    { text: "Цахилгаан, дулаан, СӨХ-ийн өргүй эсэхийг сүүлийн төлбөрийн баримтаас шалгаарай.", only: "a" },
    { text: "Түлхүүр авах өдрөө байрны зураг, бичлэг хийж, тоолуурын заалтыг тэмдэглээрэй.", only: "a" },
    { text: "Түрээслэгчийн иргэний үнэмлэхийг үзэж, холбоо барих утсыг нь аваарай. Үнэмлэхийг нь барьцаанд авч болохгүй.", only: "b", law: ["L13537-6.5"] },
    { text: "Байраа өгөхийн өмнө зураг, бичлэг хийж, тоолуурын заалтыг тэмдэглээрэй.", only: "b" },
    { text: "Түрээс, барьцаа мөнгөө дансаар шилжүүлж, гүйлгээний утга дээр юуны мөнгө болохыг бичээрэй." },
  ],
};
