import { percent } from "@/lib/bichuuleh/text";
import { END, LIABILITY, LOCKED, PENALTY, PRICE, RENEW, TERM } from "@/lib/geree/check/topics/general";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";

/**
 * Үнэгүй ашиглуулах гэрээ: байр, машин, эд зүйл. `a` — ашиглагч, `b` — ашиглуулагч (Иргэний хууль 339–342).
 * Хөлслөх гэрээний журмаас зөвхөн 339.2-т нэрлэсэн нь үйлчилнэ (289.1.3, 289.1.6, 289.2.6, 293, 295.3, 296, 297, 298). Ашиглагч хэдийд ч буцааж өгнө (341.2),
 * ашиглуулагч 341.1-д заасан үед цуцална. Урьдчилж мэдэгдэх хугацааг хууль заагаагүй.
 * 342.2 «гэм буруугийн хэлбэрээс үл шалтгаалан» гэдгийг буруугүй ч төлнө гэж ойлгох эсэх нь маргаантай тул хуулийн үгээр нь хэлж, 101.7-г зэрэгцүүлнэ.
 * Мөнгө, зарцуулагддаг зүйл бол зээл (281.1), газар бол Засаг даргын зөвшөөрөл, бүртгэл (L346 29): `object` сэдэв.
 */
const user = (c: CheckCtx) => c.me === "a";
const what = (c: CheckCtx, ...ids: string[]) => c.found("object").some((f) => f.is("what", ...ids));
const damageText = (c: CheckCtx) => `${c.A.N} ашиглаж байгаа эд хөрөнгийг ердийн элэгдлээс илүү муутгасан, гэмтээсэн, үрэгдүүлсэн бол ${c.B.d} учирсан хохирлыг төлнө. Ердийн элэгдэл, давагдашгүй хүчний улмаас үүссэн хохирлыг ${c.B.n} үүрнэ.`;
const recallText = (c: CheckCtx) => `${c.B.N} эд хөрөнгийг хугацаанаас өмнө, эсхүл хугацаа тогтоогоогүй үед буцааж авах бол энэ тухайгаа 30 хоногийн өмнө ${c.A.d} бичгээр мэдэгдэнэ. ${c.A.N} эд хөрөнгийг хэдийд ч буцааж өгч болно.`;

const lateText = (c: CheckCtx) => `${c.A.N} эд хөрөнгийг хугацаанд нь буцааж өгөөгүй бол хоцорсон хоног тутамд буцааж өгөөгүй эд хөрөнгийн үнийн ____ хувийн (0,5 хувиас ихгүй) алданги төлнө. Алдангийн нийт дүн уг үнийн 50 хувиас хэтрэхгүй.`;

const OBJECT: Topic = {
  id: "object",
  label: "Үнэгүй ашиглах зүйл",
  find: "What is given for free use: the flat, house, car or thing, with its address, number, size or description. One entry.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу ашиглуулах",
      ask: "what is given for use",
      options: [
        { id: "home", label: "Байр, байшин, өрөө", ask: "a flat, house or room, whether to live in or to work in" },
        { id: "space", label: "Оффис, агуулах, гараж", ask: "an office, shop, warehouse, garage or another building" },
        { id: "car", label: "Машин, тээврийн хэрэгсэл", ask: "a car, truck, motorcycle or another vehicle" },
        { id: "thing", label: "Тоног төхөөрөмж, эд зүйл", ask: "equipment, a tool, furniture, a phone or another movable thing" },
        { id: "land", label: "Газар", ask: "only land or a yard, without a building" },
        { id: "used", label: "Мөнгө, хэрэглээд дуусдаг зүйл", ask: "money, or things that are used up, such as food, fuel or building material" },
      ],
    },
  ],
  note: "Нэг тал нөгөөдөө тодорхой эд хөрөнгө үнэ төлбөргүй ашиглуулна. Нөгөө тал зориулалтын дагуу ашиглаж, гэрээ дуусахад бүрэн бүтэн буцааж өгнө гэж хуульд заасан.",
  law: ["339.1"],
  also: "байр машин тоног хаяг",
  rules: [
    {
      id: "land",
      level: "care",
      when: (f) => f.is("what", "land"),
      title: "Газар ашиглуулахад Засаг даргын зөвшөөрөл, бүртгэл хэрэгтэй",
      explain: "Иргэн өмчийн газраа зөвхөн сум, дүүргийн Засаг даргын зөвшөөрлөөр, тодорхой хугацаагаар бусдад ашиглуулна. Ашиглах эрх нь улсын бүртгэлд бүртгүүлснээр үүснэ гэж хуульд заасан. Зөвхөн энэ гэрээгээр ашиглах эрх үүсэхгүй.",
      advice: "Сум, дүүргийнхээ газрын албанаас ямар бичиг бүрдүүлэхийг асуугаарай. Зөвшөөрөл гарахаас өмнө барилга барих, зардал гаргахаас болгоомжлоорой.",
      text: (_, c) => `${c.B.N} газрыг ашиглуулах зөвшөөрлийг сум, дүүргийн Засаг даргаас авч, талууд ашиглах эрхийг улсын бүртгэлд бүртгүүлнэ.`,
      law: ["L346-28.1.2", "L346-29.1", "L346-29.10"],
    },
    {
      id: "used",
      level: "care",
      when: (f) => f.is("what", "used"),
      title: "Мөнгө, хэрэглээд дуусдаг зүйл бол энэ нь зээл болно",
      explain: "Үнэгүй ашиглах гэрээгээр авсан зүйлээ өөрийг нь буцааж өгдөг. Мөнгө, түлш, хүнс мэт зүйлийг аваад, дараа нь ижил хэмжээгээр буцаах бол хуульд зээлийн гэрээ гэж заасан.",
      advice: "Зээлийн гэрээ хийгээрэй. Хэдийг, хэзээ буцаахыг тоогоор бичнэ.",
      text: (_, c) => `${c.B.N} ${c.A.d} ____________________ зээлүүлж, ${c.A.n} ижил төрөл, чанар, хэмжээгээр 20___ оны ___ сарын ___-ны өдрийн дотор буцааж өгнө.`,
      law: ["281.1", "339.1"],
    },
  ],
  missing: {
    title: "Юуг ашиглуулж байгаа нь тодорхой бичигдээгүй",
    why: "Хаяг, улсын дугаар, загвар, тоо дутуу бол ямар зүйлийг, ямар нөхцөлтэй авсныг дараа нь нотлох хэцүү.",
    text: (c) => `${c.B.N} дараах эд хөрөнгийг ${c.A.d} үнэ төлбөргүй ашиглуулна: ____________________ (хаяг, улсын дугаар, загвар, тоо ширхэг).`,
    law: ["339.1"],
    words: ["хаяг", "тоот", "дугаар", "загвар", "марк"],
  },
};

const FREE: Topic = {
  ...PRICE,
  label: "Үнэгүй эсэх",
  find: "The clause that says the use is free, or that the user pays money, does work or gives something else for the use. Electricity, heating, fuel, repairs and other running costs belong to the topic upkeep. One entry.",
  fields: [
    {
      id: "pay",
      kind: "choice",
      label: "Ашигласны төлөө юу төлөх",
      ask: "what the user gives for the use",
      options: [
        { id: "none", label: "Юу ч төлөхгүй", ask: "nothing, the use is free" },
        { id: "money", label: "Мөнгө төлнө", ask: "the user pays money for the use, whatever it is called (help, support, symbolic fee)" },
        { id: "work", label: "Ажил, өөр зүйл өгнө", ask: "the user works, gives goods or does another service in return" },
      ],
    },
  ],
  note: "Энэ гэрээнд ашигласны төлөө хөлс төлдөггүй. Хөлс төлдөг бол хөлслөх, түрээслэх гэрээ болно.",
  law: ["339.1", "287.1"],
  also: "үнэгүй төлбөр мөнгө хөлс",
  rules: [
    {
      id: "paid",
      level: "care",
      when: (f) => f.is("pay", "money", "work"),
      title: (f) => (f.is("pay", "money") ? "Үнэгүй гэсэн ч ашигласны төлөө мөнгө төлөхөөр байна" : "Үнэгүй гэсэн ч хариуд нь ажил, өөр зүйл өгөхөөр байна"),
      explain: "Ашигласны төлөө хөлс төлдөг бол хуулиар хөлслөх гэрээ болно. Тэр гэрээнд цуцлах, засвар хийх, хохирол тооцох журам нь өөр тул маргаан гарахад аль журмаар шийдэх нь тодорхойгүй болно.",
      advice: "Ашигласны хөлс мөн бол түрээсийн гэрээ хийгээрэй. Зөвхөн цахилгаан, дулаан мэт зардал бол тэгж нэрлэж бичүүлээрэй.",
      text: (_, c) => `${c.A.N} эд хөрөнгийг ашигласны төлөө ${c.B.d} хөлс төлөхгүй. ${c.A.N} зөвхөн өөрийн хэрэглэсэн цахилгаан, дулаан, ус, түлшний зардлыг төлнө.`,
      law: ["287.1", "339.1"],
    },
  ],
  missing: {
    title: "Үнэгүй ашиглуулна гэж шууд бичээгүй",
    why: (c) => (user(c) ? "Дараа нь ашигласан хугацааны түрээс нэхвэл үнэгүй тохирсноо нотлоход хэцүү." : "Ашиглагч түрээс төлдөг байсан гэж маргавал түрээсийн гэрээний журам үйлчилж болзошгүй."),
    text: (c) => `${c.B.N} эд хөрөнгийг үнэ төлбөргүй ашиглуулах бөгөөд ${c.A.n} ашигласны төлөө хөлс төлөхгүй.`,
    law: ["339.1"],
    words: ["үнэгүй", "төлбөргүй", "хөлсгүй"],
  },
};

const OWNER: Topic = {
  id: "owner",
  label: "Эзэн нь, ашиглуулах эрх",
  find: "Who owns the thing, the number of its ownership certificate, other owners' consent, a power of attorney, or that it is pledged to a bank.",
  note: "Өмчлөгч хөрөнгөө хууль бус эзэмшлээс шаардаж авах эрхтэй. Дундаа хамтран өмчилдөг хөрөнгө бол бусад бүх эзний зөвшөөрөл хэрэгтэй гэж хуульд заасан.",
  law: ["106.1", "108.4"],
  also: "эзэн өмчлөгч гэрчилгээ барьцаа",
  missing: {
    title: "Эд хөрөнгийн эзэн хэн болох нь бичигдээгүй",
    why: (c) =>
      user(c)
        ? "Эзэн нь биш хүнтэй тохирсон бол жинхэнэ эзэн нь хөрөнгөө танаас шаардаж авах эрхтэй. Байр, машин бол гэр бүлийн эсвэл хамтын өмч байж болно."
        : "Дундаа хамтран өмчилдөг хөрөнгө бол бусад бүх эзний зөвшөөрөл хэрэгтэй гэж хуульд заасан. Зөвшөөрөлтэй гэдгээ бичвэл маргаангүй.",
    text: (c) => `${c.B.N} ашиглуулж байгаа эд хөрөнгийн өмчлөгч мөн, эсхүл бүх өмчлөгчөөс бичгээр зөвшөөрөл авсан болно. Гэрчилгээний дугаар: ____________________.`,
    law: ["106.1", "108.4"],
    words: ["өмчлөгч", "өмчлөл", "гэрчилгээ", "итгэмжлэл"],
    when: (c) => !what(c, "thing", "used"),
  },
};

const PERIOD: Topic = {
  ...TERM,
  label: "Ашиглах хугацаа",
  find: "How long the thing may be used: until a date, until a purpose is reached, or with no end. One entry. Calling it back before the end belongs to the topic end.",
  fields: [
    {
      id: "until",
      kind: "choice",
      label: "Хэзээ хүртэл",
      ask: "how the end is set",
      options: [
        { id: "date", label: "Тодорхой өдөр хүртэл", ask: "an end date or a length in days, months or years" },
        { id: "purpose", label: "Зорилго биелтэл", ask: "until something happens or is finished, for example until the building is done or studies end" },
        { id: "open", label: "Хугацаагүй", ask: "no end is set, or until the owner asks for it" },
      ],
    },
  ],
  note: "Хугацаа дууссан ч ашигласаар байхад эзэн нь татгалзаагүй бол гэрээ хугацаагүйгээр сунгагдсанд тооцогдоно гэж хуульд заасан.",
  law: ["296.1", "339.2"],
  rules: [
    {
      id: "open",
      level: "care",
      when: (f, c) => user(c) && f.is("until", "open"),
      title: "Хугацаагүй тул эзэн нь хэдийд ч буцааж авч болно",
      explain: "Хугацаа ч, ашиглах зорилго ч заагаагүй бол ашиглуулагч гэрээг хэдийд ч цуцалж болно. Зорилго заасан бол түүнд зайлшгүй хэрэгтэй хугацаа өнгөрсний дараа цуцална гэж хуульд заасан.",
      advice: "Тодорхой хугацаанд найдаж төлөвлөж байгаа бол дуусах өдрийг, эсвэл урьдчилж мэдэгдэх хоногийг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} эд хөрөнгийг 20___ оны ___ сарын ___-ны өдрийг дуустал ашиглана.`,
      law: ["341.1.1"],
    },
  ],
  missing: {
    title: "Хэзээ хүртэл ашиглах нь бичигдээгүй",
    why: (c) =>
      user(c)
        ? "Хугацаа ч, зорилго ч бичээгүй бол ашиглуулагч хэдийд ч буцааж авч болно гэж хуульд заасан."
        : "Хугацаа ч, зорилго ч бичээгүй бол та хэдийд ч буцааж авч болно гэж хуульд заасан. Гэхдээ хэзээ буцаахыг тохироогүй бол ашиглагч бэлэн биш байж, маргаан гарч болзошгүй.",
    text: (c) => `${c.A.N} эд хөрөнгийг 20___ оны ___ сарын ___-ны өдрөөс 20___ оны ___ сарын ___-ны өдрийг дуустал ашиглана.`,
    law: ["341.1.1"],
    words: ["хугацаа", "өдөр", "сарын"],
  },
};

const ENDS: Topic = {
  ...END,
  label: "Хугацаанаас өмнө буцааж авах, дуусгах",
  find: "Who may end the contract or call the thing back before the term ends, for what reason and with how much notice. Make one entry for each party and each reason. A clause that forbids this or makes it cost money belongs to the topic locked.",
  fields: [
    END.fields![0]!,
    {
      id: "ground",
      kind: "choice",
      label: "Ямар үед",
      ask: "when it may be ended",
      options: [
        { id: "free", label: "Хэдийд ч, шалтгаангүй", ask: "at any time, on demand, without a reason" },
        { id: "need", label: "Эзэнд нь өөрт нь хэрэгтэй болвол", ask: "if the owner needs the thing" },
        { id: "breach", label: "Нөгөө тал үүргээ зөрчвөл", ask: "if the other party breaks the contract, damages the thing or gives it to others" },
        { id: "other", label: "Бусад шалтгаанаар", ask: "for another reason, for example death, sale, or the purpose is reached" },
      ],
    },
    END.fields![2]!,
  ],
  note: "Ашиглуулагч хөрөнгө өөрт нь зайлшгүй хэрэгтэй болсон, ашиглагч үүргээ зөрчсөн, нас барсан зэрэг үед цуцална. Ашиглагч хэдийд ч буцааж өгч болно гэж хуульд заасан.",
  law: ["341.1.1", "341.1.2", "341.1.3", "341.1.4", "341.2"],
  also: "буцааж авах цуцлах дуусгах нас барах",
  rules: [
    {
      id: "sudden",
      level: "care",
      when: (f, c) => user(c) && f.theirs() && f.is("ground", "free", "need", "other") && (f.none("notice") || (f.num("notice") ?? 99) < 10),
      title: "Эзэн нь танаас гэнэт буцааж авч болохоор байна",
      explain: (f, c) =>
        `${f.none("notice") ? "Гэрээнд урьдчилж мэдэгдэх хугацаа бичээгүй." : f.num("notice") === 0 ? "Гэрээнд мэдэгдэлгүй, шууд буцааж авахаар бичсэн." : `Гэрээнд ${f.num("notice")} хоногийн өмнө мэдэгдэхээр бичсэн.`} ${!f.is("ground", "free") ? "Хөрөнгө эзэндээ зайлшгүй хэрэгтэй болбол хугацаанаас өмнө цуцалж болно гэж хуульд заасан." : c.found("term").some((t) => t.is("until", "date", "purpose")) ? "Хуульд хөрөнгө эзэндээ зайлшгүй хэрэгтэй болсон, ашиглагч үүргээ зөрчсөн зэрэг үед цуцална гэж заасан. Энэ заалтаар хугацаа дуусаагүй байхад шалтгаангүйгээр ч буцааж авч болохоор байна." : "Хугацаа ч, зорилго ч заагаагүй бол эзэн нь хэдийд ч цуцалж болно гэж хуульд заасан."} Урьдчилж мэдэгдэх хугацааг хуульд тусад нь заагаагүй тул гэрээгээр тохирох нь чухал.`,
      advice: "Нүүх, өөр зүйл олоход хүрэлцэх хугацааг бичүүлээрэй.",
      text: (_, c) => recallText(c),
      law: ["341.1.1", "341.1.2", "341.1.3"],
    },
    {
      id: "now",
      level: "care",
      when: (f, c) => user(c) && f.theirs() && f.is("ground", "breach") && f.num("notice") === 0,
      title: "Зөрчил гарвал засах хугацаа өгөхгүй, шууд цуцлахаар байна",
      explain: "Ашиглагч зориулалтаар нь ашиглаагүй, зөвшөөрөлгүй бусдад өгсөн, хэвийн байлгах зардлаа гаргаагүй бол ашиглуулагч цуцалж болно гэж хуульд заасан. Жижиг зөрчлөөс болж ч шууд буцааж өгөхөд хүрч болзошгүй.",
      advice: "Засаж болох зөрчилд хугацаа өгөхөөр нэмүүлээрэй.",
      text: (_, c) => `${c.A.N} үүргээ зөрчвөл ${c.B.n} зөрчлийг арилгах 10 хоногийн хугацааг бичгээр өгнө. Энэ хугацаанд арилгаагүй бол ${c.B.n} гэрээг цуцалж болно.`,
      law: ["341.1.3"],
    },
  ],
  whole: [
    {
      id: "oneSided",
      level: "care",
      when: (all, c) => (all.some((f) => f.theirs() && !f.mine()) && !all.some((f) => f.mine()) && c.found("locked").length === 0 ? all.filter((f) => f.theirs()) : []),
      title: "Гэрээг дуусгах эрхийг зөвхөн нөгөө талд бичжээ",
      explain: (_, c) =>
        user(c)
          ? "Таны эрхийг гэрээнд дурдаагүй ч хуулиар ашиглагч эд хөрөнгийг хэдийд ч буцааж өгч болно. Гэрээндээ бичүүлчихвэл маргаангүй."
          : "Таны эрхийг гэрээнд дурдаагүй ч хөрөнгө танд зайлшгүй хэрэгтэй болсон, ашиглагч үүргээ зөрчсөн, эсвэл нас барсан үед та цуцалж болно гэж хуульд заасан. Гэрээндээ бичүүлчихвэл маргаангүй.",
      advice: "Тал тус бүр гэрээг яаж дуусгахыг бичүүлээрэй.",
      text: (_, c) => recallText(c),
      law: ["341.2", "341.1.2", "341.1.3", "341.1.4"],
    },
  ],
  missing: {
    title: "Хугацаанаас өмнө яаж буцааж авах, өгөх нь бичигдээгүй",
    why: (c) =>
      user(c)
        ? "Хөрөнгө эзэндээ зайлшгүй хэрэгтэй болбол хугацаа дуусаагүй байсан ч цуцалж болно гэж хуульд заасан. Урьдчилж мэдэгдэх хугацааг бичээгүй бол гэнэт чөлөөлөхөд хүрч болзошгүй."
        : "Хөрөнгө танд зайлшгүй хэрэгтэй болсон, ашиглагч үүргээ зөрчсөн, эсвэл нас барсан бол та гэрээг цуцалж болно гэж хуульд заасан. Хэд хоногийн дотор буцааж өгөхийг бичвэл авахад амар.",
    text: (c) => recallText(c),
    law: ["341.1.2", "341.1.3", "341.1.4", "341.2"],
    words: ["цуцал", "цуцла", "буцааж авах", "буцаан авах", "дуусгавар"],
  },
};

const EARLY: Topic = {
  ...LOCKED,
  label: "Эрт буцаахыг хориглосон, төлбөртэй болгосон",
  find: "A clause that forbids a party to give the thing back or to take it back before the term ends, or makes that party pay or lose money for it.",
  fields: [
    { id: "who", kind: "who", label: "Хэнд хамаатай", ask: "the party that may not do it or that pays: a if the user may not give it back early, b if the owner may not take it back early" },
    LOCKED.fields![1]!,
  ],
  note: "Ашиглагч эд хөрөнгийг хэдийд ч буцааж өгөх эрхтэй гэж хуульд заасан.",
  law: ["341.2"],
  also: "эрт буцаах өгөх авах",
  rules: [
    {
      id: "stuck",
      level: "care",
      when: (f, c) => user(c) && f.mine(),
      title: (f) => (f.is("how", "pay") ? "Эрт буцааж өгвөл мөнгө төлөхөөр байна" : "Хугацаанаас өмнө буцааж өгч болохгүй гэжээ"),
      explain: "Хуулиар үнэгүй ашиглаж байгаа хүн эд хөрөнгийг хэдийд ч буцааж өгөх эрхтэй. Энэ заалт тэр эрхийг тань хязгаарлаж байна.",
      advice: "Энэ заалтыг хасуулж, хэд хоногийн өмнө мэдэгдэхээ бичүүлээрэй.",
      text: (_, c) => `${c.A.N} эд хөрөнгийг хэдийд ч буцааж өгч болно. Энэ тухайгаа 7 хоногийн өмнө ${c.B.d} мэдэгдэнэ.`,
      law: ["341.2"],
    },
    {
      id: "bound",
      level: "care",
      when: (f, c) => !user(c) && f.mine(),
      title: "Хөрөнгөө хугацаанаас өмнө буцааж авах эрхээ хязгаарлажээ",
      explain: "Хөрөнгө танд зайлшгүй хэрэгтэй болсон, ашиглагч үүргээ зөрчсөн, эсвэл нас барсан үед та гэрээг цуцалж болно гэж хуульд заасан. Энэ заалт байвал ийм үед ч маргалдахад хүрч болзошгүй.",
      advice: "Эдгээр тохиолдолд хугацаанаас өмнө буцааж авч болохоо бичүүлээрэй.",
      text: (_, c) => recallText(c),
      law: ["341.1.2", "341.1.3", "341.1.4"],
    },
  ],
};

const RETURN: Topic = {
  id: "giveback",
  label: "Буцааж өгөх",
  find: "How, where and in what condition the thing is given back: keys, cleaning, fuel, papers, a joint inspection.",
  note: "Гэрээ дуусахад ашиглагч эд хөрөнгийг бүрэн бүтэн буцааж өгнө. Бусдад ашиглуулсан байсан бол эзэн нь тэр хүнээс шууд шаардаж болно гэж хуульд заасан.",
  law: ["340.1.4", "295.3", "339.2"],
  also: "буцаах чөлөөлөх түлхүүр",
  missing: {
    title: "Ямар байдалтай, яаж буцааж өгөх нь бичигдээгүй",
    why: "Гэрээ дуусахад эд хөрөнгийг бүрэн бүтэн буцааж өгнө гэж хуульд заасан. Хамт үзэж, акт үйлдэхээр бичвэл гэмтлийг хэн хийснийг тогтооход амар.",
    text: (c) => `Гэрээ дуусахад ${c.A.n} эд хөрөнгийг ердийн элэгдлээс бусдаар хүлээн авсан үеийнх нь байдалтай, дагалдах зүйлийн хамт ${c.B.d} буцааж өгнө. Талууд хамт үзэж, гэмтэл, дутагдлыг актад бичиж, гарын үсэг зурна.`,
    law: ["340.1.4"],
    words: ["буцааж өг", "буцаан өг", "буцаан олго", "чөлөөл"],
  },
};

const LATE: Topic = {
  id: "late",
  label: "Хугацаанд нь буцаагаагүй бол",
  find: "What the user pays for giving the thing back late: a sum or a percentage for every day, or once.",
  fields: [
    {
      id: "form",
      kind: "choice",
      label: "Яаж бодох",
      ask: "how it is counted",
      options: [
        { id: "daily", label: "Хоног, сар тутам", ask: "for every day, week or month of delay" },
        { id: "once", label: "Нэг удаа", ask: "one time" },
      ],
    },
    { id: "rate", kind: "percent", label: "Хоногт хэдэн хувь", ask: "the percentage of one day; empty if it is counted for a week or a month, or if a fixed sum is set instead" },
    { id: "cap", kind: "percent", label: "Нийт дээд хэмжээ", ask: "the highest total it may reach, as a percentage; empty if no limit is written" },
  ],
  note: "Анз гэрээнд заасан үед л нэхэгдэнэ. Анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй гэж хуульд заасан.",
  law: ["232.4", "232.7"],
  also: "хоцрох оройтох торгууль",
  rules: [
    {
      id: "daily",
      level: "limit",
      when: (f) => (f.num("rate") ?? 0) > 0.5,
      title: "Хоцорсны алданги хуулийн дээд хэмжээнээс өндөр",
      explain: (f) => `Гэрээнд хоногт ${percent(String(f.num("rate")))} хувь гэж бичсэн. Хуульд хоног тутмын алданги гүйцэтгээгүй үүргийн үнийн дүнгийн 0,5 хувиас хэтрэхгүй гэж заасан.`,
      advice: "Хоногт 0,5 хувь, эсвэл түүнээс бага болгож засаарай.",
      text: (_, c) => lateText(c),
      law: ["232.6"],
    },
    {
      id: "high",
      level: "limit",
      when: (f) => (f.num("cap") ?? 0) > 50,
      title: "Хоцорсны төлбөрийн дээд хэмжээ хуулийнхаас өндөр",
      explain: (f) => `Гэрээнд нийт ${percent(String(f.num("cap")))} хувь хүртэл гэж бичсэн. Хуульд анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй гэж заасан.`,
      advice: "Дээд хэмжээг 50 хувь, эсвэл түүнээс бага болгож засаарай.",
      text: (_, c) => lateText(c),
      law: ["232.4"],
    },
    {
      id: "endless",
      level: "care",
      when: (f, c) => user(c) && f.is("form", "daily") && f.none("cap"),
      title: "Хоцорсны төлбөрт дээд хэмжээ тавиагүй байна",
      explain: "Хоног тутам нэмэгдэх тул удвал их мөнгө болно. Хуульд анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй, илт их бол шүүх багасгаж болно гэж заасан.",
      advice: "Дээд хэмжээг нь тоогоор бичүүлээрэй.",
      text: (_, c) => lateText(c),
      law: ["232.4", "232.6", "232.8"],
    },
  ],
  missing: {
    title: "Хугацаанд нь буцааж өгөхгүй бол яах нь бичигдээгүй",
    why: "Гэрээнд анз заагаагүй бол торгууль нэхэх эрхгүй, зөвхөн учирсан хохирлоо нотолж нэхнэ. Үнэгүй ашиглуулсан тул хохирлоо тоогоор нотлоход хэцүү байж болзошгүй.",
    text: lateText,
    law: ["232.6", "232.7", "222.7"],
    words: ["хоцор", "хэтрүүл", "хэтэр", "хожимд"],
    when: (c) => !user(c),
  },
};

const DAMAGE: Topic = {
  id: "damage",
  label: "Эвдэрсэн, алдагдсан бол хэн төлөх",
  find: "Who pays if the thing is broken, lost, stolen or worn, and how much. Faults that the thing already had belong to the topic defects.",
  fields: [
    {
      id: "bears",
      kind: "choice",
      label: "Ашиглагч юуг хариуцах",
      ask: "what the user pays for",
      options: [
        { id: "fault", label: "Зөвхөн өөрийн учруулсныг", ask: "only damage that the user or the user's people caused" },
        { id: "any", label: "Буруугүй байсан ч бүгдийг", ask: "any damage or loss, whoever is at fault, also natural disaster, fire or theft" },
        { id: "wear", label: "Ердийн элэгдлийг ч", ask: "also normal wear and ageing, or the thing must come back as new" },
        { id: "none", label: "Хариуцахгүй", ask: "the user does not pay for damage" },
        { id: "plain", label: "Эвдэрвэл төлнө", ask: "the user pays for damage, and nothing is said about fault; also if the clause leaves out normal wear (ердийн элэгдлээс бусад)" },
      ],
    },
  ],
  note: "Ашиглагч эд хөрөнгөд учирсан хохирлыг гэм буруугийн хэлбэрээс үл хамааран хариуцна, харин ердийн элэгдэлд төлөхгүй. Эзэн нь эвдрэлийн хохирлоо гэрээ дууссанаас хойш зургаан сарын дотор нэхнэ гэж хуульд заасан.",
  law: ["342.2", "342.3", "298.1", "339.2"],
  also: "эвдрэл хохирол алдах засвар",
  rules: [
    {
      id: "any",
      level: "care",
      when: (f, c) => user(c) && f.is("bears", "any"),
      title: "Таны буруугүй хохирлыг ч танаар төлүүлэхээр байна",
      explain: "Хуульд ашиглагч эд хөрөнгөд учирсан хохирлыг гэм буруугийн хэлбэрээс үл хамааран хариуцна гэж заасан. Харин газар хөдлөлт мэт гэнэтийн, давагдашгүй хүчний эрсдэлийг гэрээнд өөрөөр заагаагүй бол эзэн нь үүрнэ. Ийм өргөн заалт тэр эрсдэлийг ч танд шилжүүлж болзошгүй.",
      advice: "Давагдашгүй хүчин, гуравдагч этгээдийн үйлдлээс болсныг хариуцахгүй байхаар засуулаарай.",
      text: (_, c) => damageText(c),
      law: ["342.2", "101.7"],
    },
    {
      id: "wear",
      level: "care",
      when: (f, c) => user(c) && f.is("bears", "wear"),
      title: "Ердийн элэгдлийг ч танаар төлүүлэхээр байна",
      explain: "Хуульд ашиглагч зөвхөн ердийн элэгдлээс илүү муутгасан, гэмтээсэн хохирлыг төлнө гэж заасан. Удаан ашигласан зүйл шинэ хэвээрээ байх боломжгүй.",
      advice: "Ердийн элэгдлийг хасахаар засуулаарай.",
      text: (_, c) => damageText(c),
      law: ["342.3", "340.1.1"],
    },
    {
      id: "none",
      level: "care",
      when: (f, c) => !user(c) && f.is("bears", "none"),
      title: "Хөрөнгө тань эвдэрвэл ашиглагч хариуцахгүй гэжээ",
      explain: "Гэрээнд ингэж бичээгүй бол ашиглагч эд хөрөнгөд учирсан хохирлыг гэм буруугийн хэлбэрээс үл хамааран хариуцна гэж хуульд заасан. Энэ заалт байвал засварын зардлаа нэхэхэд хүндрэл гарна. Харин санаатай учруулсан хохирлоос урьдчилж чөлөөлж болохгүй.",
      advice: "Энэ заалтыг хасуулаарай.",
      text: (_, c) => damageText(c),
      law: ["342.2", "219.4"],
    },
  ],
  missing: {
    title: "Эвдэрсэн, алдагдсан бол хэн төлөх нь бичигдээгүй",
    why: (c) =>
      user(c)
        ? "Бичээгүй ч ашиглагч эд хөрөнгөд учирсан хохирлыг гэм буруугийн хэлбэрээс үл хамааран хариуцна гэж хуульд заасан. Ердийн элэгдэл, давагдашгүй хүчнээс болсныг хариуцахгүйгээ бичүүлээрэй."
        : "Ашиглагч эд хөрөнгөд учирсан хохирлыг гэм буруугийн хэлбэрээс үл хамааран хариуцна, харин ердийн элэгдэлд төлөхгүй гэж хуульд заасан. Үнийг нь урьдчилж бичвэл хохирлоо тооцоход амар.",
    text: (c) => `${damageText(c)} Эд хөрөнгийн одоогийн үнэ: ____________________ төгрөг.`,
    law: ["342.2", "342.3", "101.7"],
    words: ["хохирол", "хохирл", "эвдрэл", "эвдэрс", "гэмтэл", "гэмтээ", "үрэгд"],
  },
};

const DEFECTS: Topic = {
  id: "defects",
  label: "Урьд нь байсан эвдрэл, доголдол",
  find: "What is said about faults that the thing already has: the owner names them, the owner does not answer for any fault, or the user confirms that everything is fine.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Юу гэж бичсэн",
      ask: "what the clause says",
      options: [
        { id: "none", label: "Эзэн нь ямар ч доголдол хариуцахгүй", ask: "the owner answers for no fault, and hidden known faults are not excepted" },
        { id: "fine", label: "Ашиглагч бүрэн бүтэн гэж баталсан", ask: "the user confirms that the thing is in full order and has no complaint" },
        { id: "told", label: "Байгаа доголдлыг нэрлэсэн", ask: "the known faults are named, or the owner promises there are no others" },
      ],
    },
  ],
  note: "Ашиглуулагч доголдлыг санаатай нуусан бол түүнээс учирсан хохирлыг ашиглагчид төлнө гэж хуульд заасан.",
  law: ["342.1"],
  also: "эвдрэл гэмтэл доголдол нуусан",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => user(c) && f.is("how", "none"),
      title: "Эзэн нь ямар ч доголдлыг хариуцахгүй гэжээ",
      explain: "Мэдсээр байж нуусан доголдлоос болж танд хохирол учирвал эзэн нь төлнө гэж хуульд заасан. Санаатай үйлдлийн хариуцлагаас урьдчилж чөлөөлөхөөр тохирч болохгүй.",
      advice: "Мэдэж байгаа эвдрэлээ эзэн нь нэрлэж бичихээр засуулаарай.",
      text: (_, c) => `${c.B.N} мэдэж байгаа доголдлоо энэ гэрээнд бичсэн: ____________________. ${c.B.N} санаатай нуусан доголдлоос ${c.A.d} учирсан хохирлыг төлнө.`,
      law: ["342.1", "219.4"],
    },
    {
      id: "fine",
      level: "care",
      when: (f, c) => user(c) && f.is("how", "fine"),
      title: "Бүрэн бүтэн хүлээн авсан гэж та баталж байна",
      explain: "Урьд нь байсан эвдрэлийг дараа нь таны хийсэн гэж үзэж болзошгүй. Үнэгүй ашиглуулахад эзэн нь санаатай нуусан доголдлоос гарсан хохирлыг төлнө гэж л хуульд заасан тул авахдаа өөрөө шалгах нь чухал.",
      advice: "Гарын үсэг зурахаас өмнө ажиллуулж үзээд, гэмтэл бүрийг актад бичиж, зураг аваарай.",
      text: (_, c) => `${c.A.N} эд хөрөнгийг хүлээн авахдаа илэрсэн дараах гэмтэл, дутагдлыг хариуцахгүй: ____________________.`,
      law: ["342.1"],
    },
  ],
  missing: {
    title: "Мэдэж байгаа эвдрэл, доголдлоо бичээгүй",
    why: "Мэдсээр байж нуусан доголдлоос болж ашиглагчид хохирол учирвал та төлнө гэж хуульд заасан. Урьдчилж бичвэл нуусан гэх маргаан гарахгүй.",
    text: (c) => `${c.B.N} эд хөрөнгийн дараах доголдлыг ${c.A.d} мэдэгдсэн: ____________________. Үүнээс өөр мэдэж байгаа доголдолгүй.`,
    law: ["342.1"],
    words: ["доголд", "гэмтэл", "эвдрэл", "бүрэн бүтэн"],
    when: (c) => !user(c),
  },
};

const ACT: Topic = {
  id: "act",
  label: "Хүлээлцэх акт, зураг",
  find: "A handover record, a list of things, photos or meter readings made when the thing is handed over.",
  also: "акт жагсаалт зураг хүлээлцэх",
  missing: {
    title: "Хүлээлцэхдээ акт үйлдэхээр бичээгүй",
    why: "Өгөх үеийн байдлыг тэмдэглээгүй бол ямар гэмтэл урьд нь байсныг, юу дутсаныг хэн ч нотолж чадахгүй.",
    text: "Талууд эд хөрөнгийг хүлээлцэхдээ байдал, гэмтэл, дагалдах зүйл, тоолуурын заалтыг бичсэн акт үйлдэж, зураг авч, гарын үсэг зурж гэрээнд хавсаргана.",
    words: ["акт", "жагсаалт", "зураг", "хүлээлц"],
  },
};

const UPKEEP: Topic = {
  id: "upkeep",
  label: "Ашиглалтын зардал, засвар",
  find: "Who pays the running costs and repairs: electricity, heating, water, the apartment association, fuel, service, small and large repairs, taxes. Make one entry for each kind and each paying party.",
  fields: [
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays; both if it is shared" },
    {
      id: "kind",
      kind: "choice",
      label: "Ямар зардал",
      ask: "which costs the clause speaks of",
      options: [
        { id: "bills", label: "Ашиглалтын зардал", ask: "only running costs: electricity, heating, water, apartment association, fuel, parking" },
        { id: "small", label: "Жижиг засвар, арчилгаа", ask: "care, service and small repairs" },
        { id: "big", label: "Том засвар", ask: "large repairs (the engine, roof, pipes, main parts), or every repair without exception (бүх засвар)" },
        { id: "all", label: "Бүх зардал", ask: "every cost of any kind (бүх зардал), not only repairs and not only bills" },
        { id: "tax", label: "Татвар, даатгал", ask: "property or vehicle tax, insurance" },
      ],
    },
  ],
  note: "Ашиглагч эд хөрөнгийг хэвийн байлгахад шаардлагатай зайлшгүй зардлыг хариуцна гэж хуульд заасан.",
  law: ["340.1.3"],
  also: "цахилгаан дулаан сөх шатахуун засвар татвар",
  rules: [
    {
      id: "big",
      level: "care",
      when: (f, c) => user(c) && f.mine() && f.is("kind", "big", "all"),
      title: "Том засварын зардлыг ч танаар төлүүлэхээр байна",
      explain: "Ашиглагч эд хөрөнгийг хэвийн байлгахад шаардлагатай зайлшгүй зардлыг хариуцна гэж хуульд заасан. Үндсэн эд анги, шугам сүлжээний засварт хамаарах эсэхийг нь тусад нь хэлээгүй тул гэрээгээр ялгаж бичих нь чухал. Засвар үнэтэй бол та хэдийд ч буцааж өгөх эрхтэй.",
      advice: "Таны буруугаас болоогүй том засварыг эзэн нь төлөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} ашиглалтын зардал, жижиг засвар, арчилгааг хариуцна. ${c.A.G} буруугаас болоогүй үндсэн эд анги, шугам сүлжээний засварын зардлыг ${c.B.n} төлнө.`,
      law: ["340.1.3", "341.2"],
    },
    {
      id: "debt",
      level: "care",
      when: (f, c) => !user(c) && f.theirs() && f.is("kind", "bills", "all") && what(c, "home"),
      title: "СӨХ-тэй байр бол ашиглагчийн төлөөгүй төлбөрийг та төлнө",
      explain: "Сууцаа бусдад ашиглуулж байгаа эзэн ашиглагчийн гүйцэтгээгүй үүргийг өөрөө гүйцэтгэнэ гэж хуульд заасан. Төлөөгүй зардал танд өр болж үлдэж болзошгүй.",
      advice: "Төлбөрийн баримтаа сар бүр илгээхээр бичүүлээрэй.",
      text: (_, c) => `${c.A.N} байрны ашиглалтын зардлыг сар бүр хугацаанд нь төлж, баримтыг ${c.B.d} илгээнэ. ${c.B.N} түүний өмнөөс төлсөн бол ${c.A.n} 10 хоногийн дотор буцааж төлнө.`,
      law: ["L463-13.2.6"],
    },
  ],
  missing: {
    title: "Ашиглалтын зардал, засварыг хэн төлөх нь бичигдээгүй",
    why: "Ашиглагч эд хөрөнгийг хэвийн байлгахад шаардлагатай зайлшгүй зардлыг хариуцна гэж хуульд заасан. Цахилгаан, дулаан, шатахуун, том засварыг нэрлэж бичээгүй бол хэн төлөх дээр маргаан гарна.",
    text: (c) => `${c.A.N} ашиглалтын зардал, жижиг засвар, арчилгааг хариуцна. ${c.A.G} буруугаас болоогүй үндсэн эд анги, шугам сүлжээний засварын зардал, татварыг ${c.B.n} төлнө.`,
    law: ["340.1.3"],
    words: ["зардал", "зардл", "засвар", "цахилгаан", "дулаан", "шатахуун"],
  },
};

const REMAKE: Topic = {
  id: "remake",
  label: "Өөрчлөх, сайжруулах",
  find: "Whether the user may change, repair or rebuild the thing, and what happens to the improvements and their cost at the end.",
  fields: [
    {
      id: "consent",
      kind: "choice",
      label: "Зөвшөөрөл",
      ask: "whether the owner must agree to changes",
      options: [
        { id: "free", label: "Чөлөөтэй", ask: "the user may change it without asking" },
        { id: "ask", label: "Зөвшөөрлөөр, эсвэл болохгүй", ask: "only with the owner's consent, or it is forbidden" },
      ],
    },
    {
      id: "after",
      kind: "choice",
      label: "Сайжруулсан зүйл хэнд үлдэх",
      ask: "what happens to the improvements at the end",
      options: [
        { id: "kept", label: "Эзэнд үнэгүй үлдэнэ", ask: "they stay with the owner and the user gets no money" },
        { id: "paid", label: "Зардлыг нь буцааж төлнө", ask: "the owner pays for them" },
        { id: "take", label: "Ашиглагч салгаж авна", ask: "the user takes away what can be removed" },
      ],
    },
  ],
  note: "Ашиглагч зөвшөөрөлгүйгээр эд хөрөнгийг өөрчлөх, засахгүй. Салгаж болох сайжруулалтаа гэрээ дуусахад салгаж авна гэж хуульд заасан.",
  law: ["289.1.3", "289.2.6", "339.2"],
  also: "засах өөрчлөх сайжруулалт зардал",
  rules: [
    {
      id: "kept",
      level: "care",
      when: (f, c) => user(c) && f.is("after", "kept"),
      title: "Таны хийсэн сайжруулалт эзэнд нь үнэгүй үлдэхээр байна",
      explain: "Хуулиар ашиглагч салгаж болох засан сайжруулалтаа гэрээ дуусахад салгаж авах эрхтэй. Энэ заалтаар хавсаргасан тоног, тавилгаа ч үлдээх мэт ойлгогдоно.",
      advice: "Их зардал гаргахаас өмнө хэн төлөх, юуг авч явахаа бичгээр тохироорой.",
      text: (_, c) => `${c.A.N} өөрийн зардлаар хийсэн, салгаж болох сайжруулалтаа гэрээ дуусахад салгаж авна. ${c.B.N} бичгээр зөвшөөрсөн бусад сайжруулалтын зардлыг ${c.A.d} төлнө.`,
      law: ["289.2.6", "339.2"],
    },
    {
      id: "free",
      level: "care",
      when: (f, c) => !user(c) && f.is("consent", "free"),
      title: "Ашиглагч хөрөнгийг тань асуухгүйгээр өөрчилж болохоор байна",
      explain: "Хуулиар ашиглагч эзний зөвшөөрөлгүйгээр эд хөрөнгө, түүний хийцийг өөрчлөх, засахгүй. Энэ заалт тэр хамгаалалтыг арилгаж байна.",
      advice: "Өөрчлөх, засахын өмнө танаас бичгээр зөвшөөрөл авахаар засуулаарай.",
      text: (_, c) => `${c.A.N} ${c.B.G} бичгээр өгсөн зөвшөөрөлгүйгээр эд хөрөнгийг өөрчлөх, засахгүй.`,
      law: ["289.1.3", "339.2"],
    },
  ],
};

const HANDON: Topic = {
  id: "handon",
  label: "Өөр хүнд өгөх, хамт ашиглах",
  find: "Whether the user may give the thing to others, rent it out, pledge it, let others drive it or let others live there. Handing over the contract itself belongs to the topic assign.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Зөвшөөрөх эсэх",
      ask: "whether others may use it",
      options: [
        { id: "ban", label: "Хориглосон", ask: "forbidden" },
        { id: "ask", label: "Зөвшөөрлөөр, нэр заасан хүн", ask: "only with the owner's consent or only the named people" },
        { id: "free", label: "Чөлөөтэй", ask: "allowed without consent" },
      ],
    },
  ],
  note: "Ашиглагч зөвшөөрөлгүйгээр бусдын эзэмшил, ашиглалтад шилжүүлэхгүй. Зөвшөөрөлтэй шилжүүлсэн ч эзний өмнө хариуцлагаа хэвээр хүлээнэ гэж хуульд заасан.",
  law: ["340.1.2", "342.4"],
  also: "дамжуулан түрээслэх өөр хүн жолоодох",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => !user(c) && f.is("how", "free"),
      title: "Хөрөнгийг тань өөр хүнд чөлөөтэй өгч болохоор байна",
      explain: "Хэн ашиглаж байгааг та мэдэхгүй үлдэж болзошгүй. Гэрээнд ингэж бичээгүй бол ашиглагч таны зөвшөөрөлгүйгээр бусдад шилжүүлэхгүй гэж хуульд заасан.",
      advice: "Зөвхөн таны бичгээр өгсөн зөвшөөрлөөр бусдад өгөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} эд хөрөнгийг ${c.B.G} бичгээр өгсөн зөвшөөрөлгүйгээр бусдад ашиглуулахгүй, түрээслүүлэхгүй, барьцаалахгүй.`,
      law: ["340.1.2"],
    },
  ],
};

const USE: Topic = {
  id: "use",
  label: "Юунд, яаж ашиглах",
  find: "What the thing may be used for and how: living, work, distance, smoking, pets, order in the building, registration at the address.",
  note: "Ашиглагч эд хөрөнгийг гэрээнд заасны дагуу, зориулалтаар нь ашиглаж, ердийн элэгдлээс илүү муутгахгүй гэж хуульд заасан.",
  law: ["340.1.1"],
  also: "зориулалт амьдрах ажил",
  missing: {
    title: "Юунд ашиглах нь бичигдээгүй",
    why: "Ашиглагч гэрээнд заасны дагуу зориулалтаар нь ашиглана гэж хуульд заасан. Зориулалтыг бичвэл буруу ашигласан үед цуцлах үндэслэл тань тодорхой байна.",
    text: (c) => `${c.A.N} эд хөрөнгийг зөвхөн ____________________ зориулалтаар ашиглана.`,
    law: ["340.1.1", "341.1.3"],
    words: ["зориулалт", "зорилго"],
    when: (c) => !user(c),
  },
};

const INSURANCE: Topic = {
  id: "insurance",
  label: "Даатгал, осол, замын торгууль",
  find: "Insurance of the car, thing or home and who pays for it; what to do after an accident or fire; who pays traffic fines.",
  note: "Тээврийн хэрэгслийн өмчлөгч бүр жолоочийн даатгалд заавал даатгуулна. Машинаа өөрөө шилжүүлэн өгсөн бол жолоодож байхад бусдад учирсан хохирлыг өмчлөгч, эзэмшигч хариуцаж арилгана гэж хуульд заасан.",
  law: ["L256-5.1", "499.4"],
  also: "даатгал осол гал торгууль",
  missing: {
    title: "Машины даатгал, осол, торгуулийг яах нь бичигдээгүй",
    why: (c) =>
      user(c)
        ? "Жолоочийн даатгалгүй машинаар замын хөдөлгөөнд оролцохыг хориглоно гэж хуульд заасан. Осол гарвал хэнд мэдэгдэх, торгуулийг хэн төлөхөө урьдчилж тохироорой."
        : "Машинаа өөрөө шилжүүлэн өгсөн бол жолоодож байхад бусдад учирсан хохирлыг өмчлөгч, эзэмшигч хариуцаж арилгана гэж хуульд заасан. Торгуулийг ашиглагч төлөхөөр бичвэл нэхэхэд амар.",
    text: (c) => `${c.B.N} машиныг ашиглуулах бүх хугацаанд жолоочийн даатгалд даатгуулсан байна. Осол гарвал ${c.A.n} цагдаа, даатгагч болон ${c.B.d} нэн даруй мэдэгдэнэ. Ашигласан хугацаанд гарсан замын торгууль, зогсоолын төлбөрийг ${c.A.n} төлнө.`,
    law: ["L256-5.1", "L256-5.2", "499.4"],
    words: ["даатгал", "осол", "торгуул"],
    when: (c) => what(c, "car"),
  },
};

const SOLD: Topic = {
  id: "sold",
  label: "Эзэн нь солигдвол",
  find: "What happens to this contract if the owner sells or gives away the thing during the term.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Гэрээ",
      ask: "what happens to this contract",
      options: [
        { id: "ends", label: "Дуусгавар болно", ask: "it ends, or the thing must be given back" },
        { id: "stays", label: "Хэвээр үлдэнэ", ask: "it goes on with the new owner" },
      ],
    },
  ],
  note: "Ашиглуулж байгаа хөрөнгийг худалдвал ашиглуулагчийн бүх эрх, үүрэг шинэ эзэнд шилжинэ гэж хуульд заасан.",
  law: ["297.1", "339.2"],
  also: "зарах худалдах шинэ эзэн",
  rules: [
    {
      id: "ends",
      level: "care",
      when: (f, c) => user(c) && f.is("how", "ends"),
      title: "Эзэн нь хөрөнгөө зарвал гэрээ дуусахаар байна",
      explain: "Хуулиар бол ашиглуулагчийн бүх эрх, үүрэг шинэ эзэнд шилжиж, гэрээ үргэлжилдэг. Энэ заалтаар харин хугацаа дуусаагүй байхад буцааж өгөхөд хүрнэ.",
      advice: "Энэ заалтыг хасуулах, эсвэл хангалттай хугацааны өмнө мэдэгдэхээр засуулаарай.",
      text: "Эд хөрөнгийн өмчлөгч солигдоход энэ гэрээ хэвээр үйлчилнэ.",
      law: ["297.1", "339.2"],
    },
  ],
};

const FINE: Topic = {
  ...PENALTY,
  find: "A penalty or fine (алданги, торгууль, анз) that a party must pay for breaking the contract. Make one entry for each amount and each paying party. Not here: what is paid for giving the thing back late (topic late), payment for damage (topic damage), traffic fines (topic insurance).",
  // Үнэгүй ашиглуулж байгаа эзэнд хоцрох үүрэг бараг байхгүй тул «зөвхөн танд тооцно» гэсэн анхааруулга, «анз бичигдээгүй» гэсэн мэдэгдэл хэрэггүй
  whole: undefined,
  missing: undefined,
};

const SHIELD: Topic = {
  ...LIABILITY,
  find: "A clause that frees a party from paying for damage or for breaking the contract, or limits how much it pays. Who pays for damage to the thing itself belongs to the damage topic, faults of the thing to the defects topic.",
};

const EXTEND: Topic = {
  ...RENEW,
  label: "Сунгах",
  find: "How the free use is extended: by itself, by agreement, or by the user's request.",
  note: "Хугацаа дууссан ч ашигласаар байхад эзэн нь татгалзаагүй бол гэрээ хугацаагүйгээр, тэр нөхцөлөөрөө сунгагдсанд тооцогдоно гэж хуульд заасан.",
  law: ["296.1", "339.2"],
  rules: undefined,
};

export const FREEUSE: CheckDef = {
  key: "freeuse",
  what: "Letting somebody use a flat, car, equipment or another thing for free, for a time, to be given back. Not a gift, not a money loan, not a hire for payment.",
  topics: [OBJECT, FREE, OWNER, PERIOD, ENDS, EARLY, DAMAGE, UPKEEP, DEFECTS, ACT, USE, HANDON, REMAKE, RETURN, LATE, INSURANCE, SOLD, FINE, SHIELD, EXTEND],
  before: [
    { text: "Байр, машин бол гэрчилгээг нь үзэж, эзний нэрийг гэрээн дэх нэртэй тулгаарай. Өөр эзэн байвал зөвшөөрлийг нь бичгээр авсан эсэхийг асуугаарай.", only: "a" },
    { text: "Авахын өмнө ажиллуулж үзээд, гэмтэл бүрийг зураг, бичлэгээр тэмдэглээрэй. Ашиглуулагч санаатай нуусан доголдлоос гарсан хохирлыг төлнө гэж л хуульд заасан.", only: "a", law: ["342.1"] },
    { text: "Ажил, бизнестээ үнэгүй ашиглавал энэ нь татвар ногдох орлогод орж болзошгүй. Татварын албанаас урьдчилж асуугаарай.", only: "a", law: ["L14407-8.1.4", "L14410-8.1.4"] },
    { text: "Хугацаа дуусахад буцааж авах бол тэр өдрөө бичгээр, мессежээр шаардаарай. Дуугүй өнгөрөөвөл гэрээ хугацаагүйгээр сунгагдсанд тооцогдоно.", only: "b", law: ["296.1", "339.2"] },
    { text: "Байр банкны барьцаанд байгаа бол ашиглуулж байгаагаа банкандаа бичгээр мэдэгдээрэй. Мэдэгдээгүй бол зээлээ хугацаанаас өмнө төлөхийг шаардаж болно гэж хуульд заасан.", only: "b", law: ["L118-13.1"] },
    { text: "Арав ба түүнээс дээш жил ашиглуулах бол болгоомжтой байгаарай. Гэрээнд өөрөөр заагаагүй бол ийм удаан хууль ёсоор эзэмшиж, ашигласан хүн өмчлөх эрхийг тэргүүн ээлжинд авах давуу эрхтэй гэж хуульд заасан.", only: "b", law: ["105.1"] },
  ],
};
