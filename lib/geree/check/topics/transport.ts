import { END, LIABILITY, PRICE, REFUND, STANDARD, TERM } from "@/lib/geree/check/topics/general";
import { HELD, reader } from "@/lib/geree/check/topics/shared-c-learn";
import type { CheckCtx, CheckDef, Facts, Topic } from "@/lib/geree/check/types";
import { mnt, percent } from "@/lib/bichuuleh/text";

/**
 * Тээвэрлэлтийн гэрээ: ачаа, нүүлгэлт, илгээмж, мал, зорчигч. `a` — илгээгч (зорчигч, захиалагч), `b` — тээвэрлэгч.
 * Иргэний хуулийн 380–398-д харшилсан тохиролцоо хүчин төгөлдөр бус (397.1), зорчигчийн өмнө хүлээх хариуцлагыг
 * хязгаарлаж болохгүй (384.5). Ачаа, зорчигчийн журам өөр тул аль нь болохыг «cargo» сэдвээс мэднэ.
 * Ачааны хариуцлагыг дүнгээр хязгаарлах (393.1 «бүхэлд нь буюу хэсэгчлэн») болон ачихаас өмнө цуцлах тухай хууль тодорхой бус: «care».
 */
const what = (c: CheckCtx, ...v: string[]) => c.found("cargo").some((f) => f.is("what", ...v));
const people = (c: CheckCtx) => what(c, "people");
const goods = (c: CheckCtx) => !people(c) && what(c, "goods", "move", "animal");
const free = (f: Facts) => f.is("who", "b");
/** 393.1, 393.2, 397.1 */
const GOODS = "Хуулиар тээвэрлэгч ачааг авснаас хойш хүлээлгэн өгөх хүртэл алдагдсан, дутсан, гэмтсэнийг хариуцна. Илгээгчийн буруу, эсвэл тээвэрлэгч урьдчилан арилгах боломжгүй шалтгаанаас болсон бол чөлөөлөгдөнө.";
/** 384.1, 384.2, 384.5 */
const PEOPLE = "Хуулиар зам зуур зорчигч бэртсэн, эд зүйл нь алдагдсан, гэмтсэн бол тээвэрлэгч хариуцна. Онцгой нөхцөл байдал, зорчигчийн өөрийнх нь буруугаас болсон бол хариуцахгүй. Тээвэрлэгчийн хариуцлагыг гэрээгээр хязгаарлах, чөлөөлөхийг хориглосон.";
const VOID = "Хуулийн энэ журамд харшилсан тохиролцоо хүчин төгөлдөр бус.";
const fix = (c: CheckCtx) => (reader(c) ? "засуулаарай" : "засаарай");
const drop = (c: CheckCtx) => (reader(c) ? "Энэ заалтыг хасуулаарай." : "Энэ заалтыг хасаарай.");
const pays = (c: CheckCtx) => `${c.B.N} ачааг хүлээн авснаас хойш хүлээлгэн өгөх хүртэл алдагдсан, дутсан бол үнийг нь, гэмтсэн бол засварын зардал, эсхүл үнийн бууралтыг нөхөн төлнө.`;
const carries = (c: CheckCtx) => `${c.B.N} тээвэрлэлтийн явцад зорчигчийн амь нас, эрүүл мэнд, эд зүйлд учирсан хохирлыг бүрэн нөхөн төлнө. Урьдчилан мэдэх, зайлсхийх боломжгүй онцгой нөхцөл байдал, зорчигчийн өөрийн буруугаас болсон бол энэ хамаарахгүй.`;

const CARGO: Topic = {
  id: "cargo",
  label: "Юуг, хаанаас хааш тээвэрлэх",
  find: "What is carried and from where to where: goods, household things, a parcel, animals or passengers, their number, weight or list, the place of loading and the destination. One entry for the whole description.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу",
      ask: "what is carried",
      options: [
        { id: "goods", label: "Ачаа, бараа, илгээмж", ask: "goods, freight or a parcel" },
        { id: "move", label: "Нүүдлийн эд зүйл", ask: "household or office things when moving" },
        { id: "animal", label: "Мал, амьтан", ask: "live animals" },
        { id: "people", label: "Зорчигч", ask: "passengers" },
      ],
    },
    {
      id: "list",
      kind: "choice",
      label: "Тоо, жагсаалт",
      ask: "how exactly it is described",
      options: [
        { id: "yes", label: "Тоо, жин, эсвэл жагсаалттай", ask: "the number, the weight or a list is given, or a list is attached" },
        { id: "no", label: "Зөвхөн ерөнхий үгээр", ask: "only general words, with no number, weight or list" },
      ],
    },
  ],
  also: "ачаа тоо жин жагсаалт хаяг",
  rules: [
    {
      id: "loose",
      level: "care",
      when: (f, c) => reader(c) && !people(c) && f.is("list", "no"),
      title: "Ачааны тоо, жагсаалт бичигдээгүй",
      explain: "Дутвал ямар эд зүйл, хэдийг өгснөө нотлоход хэцүү болно. Ачааны нэр, тоо, хэмжээг дагалдах бичигт бичдэг бөгөөд тээвэрлэгч тэмдэглэл хийгээгүй бол эсрэгээр нотлох хүртэл тэнд бичсэнтэй тохирч байсан гэж үзнэ гэж хуульд заасан.",
      advice: "Эд зүйлээ нэр, тоо, үнээр нь жагсааж, хоёр талаас гарын үсэг зуруулаарай. Ачихын өмнө зургийг нь аваарай.",
      text: "Тээвэрлэх ачааны нэр, тоо, хэмжээ, үнийг хавсралтын жагсаалтад заасан бөгөөд талууд ачих үед түүнийг тулган шалгаж, гарын үсэг зурна.",
      law: ["387.1.6", "387.1.7", "388.5"],
    },
  ],
  missing: {
    title: "Юуг, хаанаас хааш тээвэрлэх нь бичигдээгүй",
    why: "Юуг, хэдийг, хаанаас аваад хаана хүргэхийг бичээгүй бол үүргээ биелүүлсэн эсэхийг нотлоход хэцүү.",
    text: "Тээвэрлэх зүйл (ачааны нэр, эсхүл зорчигч): ____________________, тоо, жин: __________. Ачих, суух газар: ____________________. Хүргэх газар: ____________________.",
    words: ["ачаа", "зорчигч", "хүргэх газар", "чиглэл"],
  },
};

const TIME: Topic = {
  ...TERM,
  label: "Хүргэх хугацаа",
  find: "When the goods are loaded or the passengers leave, and by when they arrive, or how long the contract runs. One entry. What happens if the carrier is late belongs to late.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэр тодорхой",
      ask: "how the time is set",
      options: [
        { id: "fixed", label: "Өдөр, цаг, хоногоор", ask: "a date, an hour or a number of days is set" },
        { id: "about", label: "Ойролцоо, баталгаагүй", ask: "the time is only approximate, is not guaranteed, or is left to the carrier" },
      ],
    },
  ],
  rules: [
    {
      id: "about",
      level: "care",
      when: (f, c) => reader(c) && !people(c) && f.is("how", "about"),
      title: "Хүргэх хугацаа тодорхойгүй байна",
      explain: "Хуулиар тээвэрлэгч ачааг хугацаанаас нь хоцроосны хариуцлагыг хүлээдэг. Харин хугацаагаа «ойролцоогоор» гэж бичвэл хоцорсон гэдгийг нотлоход хэцүү болно.",
      advice: "Хүргэх сүүлийн өдрийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} ачааг 20___ оны ___ сарын ___-ны өдрийн дотор хүргэж, хүлээлгэн өгнө.`,
      law: ["393.1"],
    },
    {
      id: "aboutPeople",
      level: "care",
      when: (f, c) => reader(c) && people(c) && f.is("how", "about"),
      title: "Хөдлөх, хүрэх цаг тодорхойгүй байна",
      explain: "Нислэг, галт тэрэг, арга хэмжээндээ хоцорвол хохирлоо нэхэхэд хэцүү. Хуулиар гэрээнд өөрөөр заагаагүй бол тээвэрлэгч хоцорсны хохирлыг зөвхөн шууд санаатай, эсвэл хэт болгоомжгүй байсан үед хариуцна.",
      advice: "Хөдлөх, хүрэх цагийг тоогоор бичүүлж, хоцорвол хариуцахыг нэмүүлээрэй.",
      text: (_, c) => `${c.B.N} 20___ оны ___ сарын ___-ны өдрийн ___ цагт хөдөлж, ___ цагт хүргэнэ. Өөрийн буруугаас хоцорсон бол үүнээс учирсан хохирлыг нөхөн төлнө.`,
      law: ["384.4"],
    },
  ],
  missing: {
    title: "Ачих, хүргэх өдөр бичигдээгүй",
    why: "Хэзээ хөдөлж, хэзээ хүргэхийг бичээгүй бол хоцорсон эсэхийг тогтооход хэцүү. Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэхээр хуульд заасан.",
    text: (c) => `${c.B.N} 20___ оны ___ сарын ___-ны өдрийн ___ цагт хөдөлж, 20___ оны ___ сарын ___-ны өдрийн ___ цагийн дотор хүргэнэ.`,
    law: ["208.3"],
    words: ["хугацаа", "өдөр", "сарын", "цаг"],
  },
};

const FEE: Topic = {
  ...PRICE,
  label: "Тээврийн хөлс",
  find: "The fee for the transport and when it is paid. One entry. Costs on top of the fee belong to extras.",
  fields: [
    { id: "sum", kind: "money", label: "Дүн", ask: "the fee in төгрөг" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when it is paid",
      options: [
        { id: "before", label: "Бүгдийг урьдчилж", ask: "the whole fee before the loading or the departure" },
        { id: "parts", label: "Урьдчилгаа, дараа нь үлдсэнийг", ask: "a part before, the rest on arrival or later" },
        { id: "after", label: "Хүргэсний дараа", ask: "the whole fee on arrival or later" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хүргэснээс хойш хэд хоногт", ask: "within how many days after the arrival it is paid; 0 if on arrival" },
  ],
  rules: [
    {
      id: "before",
      level: "care",
      when: (f, c) => reader(c) && !people(c) && f.is("when", "before"),
      title: "Тээврийн хөлсийг бүтнээр нь урьдчилж төлөхөөр байна",
      explain: "Машин ирэхгүй, ачаа дутаж ирвэл мөнгөө эргүүлж авах гэж хөөцөлдөхөд хүрч болзошгүй.",
      advice: "Урьдчилгаа өгөөд, үлдсэнийг ачаагаа шалгаж авсныхаа дараа төлөхөөр санал болгоорой.",
      text: (_, c) => `${c.A.N} хөлсний ____ хувийг ачаа ачих үед, үлдсэнийг ачааг хүлээлцсэний дараа төлнө.`,
    },
    {
      id: "after",
      level: "care",
      when: (f, c) => !reader(c) && !people(c) && f.is("when", "after") && (f.num("days") ?? 0) > 14,
      title: (f) => `Хөлсөө хүргэснээс хойш ${f.num("days")} хоногийн дотор авахаар байна`,
      explain: "Хуулиар тээврийн зардлаа төлүүлэхийн тулд ачааг барьцаалж болдог боловч хүлээн авагч ачааг захиран зарцуулах эрхтэй болмогц энэ эрх дуусна. Дараа нь өрөө нэхэхэд баталгаа үлдэхгүй.",
      advice: "Ядаж хэсгийг нь ачих үед, эсвэл ачааг хүлээлгэж өгөхөд авахаар тохирохыг хүсээрэй.",
      text: (_, c) => `${c.A.N} хөлсний ____ хувийг ачаа ачих үед, үлдсэнийг ачааг хүлээлгэн өгөх үед төлнө.`,
      law: ["392.1"],
    },
  ],
};

const EXTRAS: Topic = {
  id: "extras",
  label: "Нэмэлт зардал, хүлээлгийн хөлс",
  find: "What the fee covers, and costs on top of it: waiting time, loaders, floors, fuel, road and border charges, storage, the food and lodging of the driver. One entry for each separate rule.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Аль нь",
      ask: "what the clause is",
      options: [
        { id: "open", label: "Дүн нь тодорхойгүй зардал", ask: "further costs are paid by the sender or passenger, but no amount or rate is given" },
        { id: "wait", label: "Хүлээлгийн хөлс, шалтгаан харгалзахгүй", ask: "a payment for waiting time, whatever the reason for the waiting, or no reason is named" },
        { id: "waitOwn", label: "Хүлээлгийн хөлс, өөрийн буруутай бол", ask: "a payment for waiting time only when the sender, receiver or passenger causes it" },
        { id: "fixed", label: "Дүн, багтсан зүйл нь тодорхой", ask: "a cost with a named amount or rate, or a list of what the fee covers" },
      ],
    },
  ],
  also: "нэмэлт зардал хүлээлгэ шатахуун ачигч хадгалалт",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f, c) => reader(c) && f.is("kind", "open"),
      title: "Дүн нь тодорхойгүй нэмэлт зардал төлөхөөр байна",
      explain: "Тохирсон хөлсөөс гадна хэдийг ч нэхэж болохоор байна. Автотээврээр үйлчлүүлэгч тээврийн үнэ тарифын талаар үнэн зөв мэдээлэл авах эрхтэй гэж хуульд заасан.",
      advice: "Ямар зардал, хэдэн төгрөг болохыг нэрлэж бичүүлээрэй.",
      text: "Тээврийн хөлсөнд шатахуун, замын хураамж, ачих, буулгах зардал багтсан. Үүнээс өөр нэмэлт төлбөр авахгүй.",
      law: ["L29-11.1.3"],
    },
    {
      id: "wait",
      level: "care",
      when: (f, c) => reader(c) && f.is("kind", "wait"),
      title: "Хүлээлгэсэн цагт шалтгаан харгалзахгүй хөлс төлөхөөр байна",
      explain: "Машин эвдэрсэн, зам, хил дээр саатсан зэрэг таны буруу биш хүлээлтэд ч төлөхөөр ойлгогдож болзошгүй.",
      advice: "Зөвхөн таны буруугаас болсон саатлыг тооцохоор, үнэгүй хүлээх цаг, нэг цагийн хөлсийг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} зөвхөн өөрийн буруугаас ____ цагаас илүү хүлээлгэсэн бол цаг тутамд ____________________ төгрөг төлнө.`,
    },
  ],
  missing: {
    title: "Нэмэлт зардлыг хэн төлөх нь бичигдээгүй",
    why: "Хүлээлгэсэн цаг, ачигч, шатахуун, замын хураамжийг хэн төлөх нь бичигдээгүй бол газар дээрээ маргаан гардаг.",
    text: (c) => `Тээврийн хөлсөнд дараах зардал багтсан: ____________________. ${c.A.N} дараах зардлыг нэмж төлнө: ____________________.`,
    words: ["нэмэлт", "хүлээлг", "хураамж", "шатахуун", "багтсан"],
  },
};

const PACK: Topic = {
  id: "pack",
  label: "Савлах, ачих, буулгах",
  find: "Who packs the goods, who loads and unloads them, with how many people or machines and in what time. One entry for packing, one for loading and unloading.",
  fields: [
    { id: "who", kind: "who", label: "Хэн хийх", ask: "the party that does it or brings the workers" },
    {
      id: "job",
      kind: "choice",
      label: "Аль ажил",
      ask: "which work",
      options: [
        { id: "pack", label: "Савлах, баглах", ask: "packing, wrapping, tying" },
        { id: "load", label: "Ачих, буулгах", ask: "loading, unloading, carrying in and out" },
      ],
    },
  ],
  note: "Автотээвэрт ачааг савлаж бэлтгэх, ачих, буулгах хүн хүч, техникийг бэлэн байлгах үүрэг ачаагаа тээвэрлүүлж байгаа талд байдаг. Савлалт муу байсан, эсвэл илгээгч, хүлээн авагч өөрсдөө ачиж, буулгаснаас болж ачаа гэмтсэн бол тээвэрлэгч буруугүйгээ нотолж хариуцлагаас чөлөөлөгдөж болно гэж хуульд заасан.",
  law: ["L29-11.2.1", "L29-11.2.3", "393.4.2", "393.4.3", "393.6"],
  also: "савлах баглах ачих буулгах ачигч",
  missing: {
    title: "Савлах, ачих, буулгахыг хэн хийх нь бичигдээгүй",
    why: "Автотээвэрт ачааг савлаж бэлтгэх, ачих, буулгах хүн хүч, техникийг бэлэн байлгах үүргийг хуульд ачаагаа тээвэрлүүлж байгаа талд өгсөн. Тээвэрлэгчээр хийлгэхээр ярилцсан ч гэрээнд бичээгүй бол ачих өдөр маргаан болно. Савлалт муу байсан, эсвэл илгээгч, хүлээн авагч өөрсдөө ачиж, буулгаснаас болж гэмтсэн бол тээвэрлэгч буруугүйгээ нотолж хариуцлагаас чөлөөлөгдөж болно гэж хуульд заасан.",
    text: "Ачааг савлах ажлыг ____________________, ачих, буулгах ажлыг ____________________ өөрийн зардлаар гүйцэтгэнэ.",
    law: ["L29-11.2.1", "L29-11.2.3", "393.4.2", "393.4.3", "393.6"],
    words: ["савла", "баглаа", "ачих", "буулга", "ачигч"],
    when: (c) => !people(c),
  },
};

const HANDOVER: Topic = {
  id: "handover",
  label: "Ачааг тоолж хүлээлцэх",
  find: "How the goods are handed over to the carrier and to the receiver: counting, looking at their state, an act or consignment note (дагалдах бичиг, падаан) and its copies.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Шалгах эсэх",
      ask: "what the clause says",
      options: [
        { id: "note", label: "Хамт шалгаж, бичиг үйлдэнэ", ask: "the goods are counted or looked at, or an act or note is signed" },
        { id: "none", label: "Шалгахгүй, хариуцахгүй", ask: "the carrier takes or gives the goods without checking them, or does not answer for their number, state or contents" },
      ],
    },
  ],
  note: "Ачаа тээвэрлэх гэрээг гурван хувь дагалдах бичгээр хийж, нэг хувийг нь илгээгчид үлдээнэ. Хүлээн авагч ачааг авахдаа тээвэрлэгчтэй хамт шалгаагүй, эсвэл гомдол гаргаагүй бол эсрэгээр нотлох хүртэл дагалдах бичигт бичсэнээр авсан гэж үзнэ гэж хуульд заасан.",
  law: ["386.1", "386.2", "394.1"],
  also: "акт падаан дагалдах бичиг тоолох шалгах",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => reader(c) && !people(c) && f.is("how", "none"),
      title: "Тээвэрлэгч ачааг шалгахгүй, хариуцахгүй гэжээ",
      explain: "Дутсан, гэмтсэн үед «анхнаасаа тийм байсан» гэх маргаан гарна. Хуулиар тээвэрлэгч ачааг авахдаа тоо, хэмжээ, тэмдэг, гадаад байдал, савлалтыг нь шалгах үүрэгтэй, тоог нь шалгах боломжгүй бол энэ тухай дагалдах бичигт тэмдэглэнэ. " + VOID,
      advice: "Ачихын өмнө хамт тоолж, зураг аваад, тэмдэглэлд гарын үсэг зуруулаарай.",
      text: "Талууд ачааг ачих, буулгах үед хамт тоолж, гадаад байдлыг нь шалган, дагалдах бичигт тэмдэглэж гарын үсэг зурна.",
      law: ["388.1.1", "388.1.2", "388.2", "397.1"],
    },
  ],
  missing: {
    title: "Ачааг тоолж хүлээлцэх тухай бичигдээгүй",
    why: "Ачих, буулгах үед тоолж, байдлыг нь тэмдэглээгүй бол хаана дутаж, гэмтсэнийг нотлоход хэцүү. Ачаа тээвэрлэх гэрээг гурван хувь дагалдах бичгээр хийж, тээвэрлэгч ачааны тоо, гадаад байдал, савлалтыг шалгана гэж хуульд заасан.",
    text: "Талууд ачааг ачих, буулгах үед хамт тоолж, гадаад байдлыг нь шалган, гурван хувь үйлдсэн дагалдах бичигт тэмдэглэж гарын үсэг зурна.",
    law: ["386.1", "386.2", "388.1.1", "388.1.2"],
    words: ["акт", "дагалдах бичиг", "дагалдах бичг", "падаан", "тоолж", "хүлээлц"],
    when: (c) => !people(c),
  },
};

const VEHICLE: Topic = {
  id: "vehicle",
  label: "Тээврийн хэрэгсэл",
  find: "Which vehicle is used: its type, number, size, whether it is open or closed, or that the carrier chooses it.",
  fields: [
    {
      id: "type",
      kind: "choice",
      label: "Ямар",
      ask: "what kind of vehicle",
      options: [
        { id: "open", label: "Задгай", ask: "an open truck or an uncovered load" },
        { id: "named", label: "Битүү, зориулалтын, нэрлэсэн машин", ask: "a closed, special or otherwise named vehicle" },
        { id: "any", label: "Тээвэрлэгч сонгоно", ask: "whatever vehicle the carrier chooses" },
      ],
    },
  ],
  note: "Тээврийн шаардлага хангаагүй, зориулалтын бус автомашинаар үйлчлүүлэхээс татгалзаж болно гэж хуульд заасан.",
  law: ["L29-11.1.1"],
  also: "машин задгай тэвш битүү",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f, c) => reader(c) && !people(c) && f.is("type", "open"),
      title: "Задгай машинаар тээвэрлэхийг зөвшөөрсөн байна",
      explain: "Бороо, салхи, тоосноос болж ачаа гэмтэж болзошгүй. Задгай машин хэрэглэхийг тохиролцож, дагалдах бичигт тэмдэглэсэн бол үүнээс болсон гэмтлийг тээвэрлэгч буруугүйгээ нотолж хариуцлагаас чөлөөлөгдөж болно гэж хуульд заасан.",
      advice: "Битүү машин сонгох, эсвэл бүтээж, бэхлэхийг тээвэрлэгч хариуцахаар бичүүлээрэй.",
      text: (_, c) => `${c.B.N} ачааг битүү тэвштэй тээврийн хэрэгслээр, эсхүл ус нэвтэрдэггүй бүтээлгээр бүтээж, бэхлэн тээвэрлэнэ.`,
      law: ["393.4.1", "393.6"],
    },
  ],
};

const DAMAGE: Topic = {
  ...LIABILITY,
  label: "Алдагдсан, гэмтсэн, бэртсэн бол",
  find: "Whether and how far the carrier answers for goods that are lost or damaged or for passengers who are hurt: excluded, limited, or paid in full. Delay belongs to late; the driver, staff or another carrier to others; an amount that depends on the declared value of the goods to value.",
  fields: [
    {
      id: "scope",
      kind: "choice",
      label: "Ямар хэмжээнд",
      ask: "how far it goes",
      options: [
        { id: "all", label: "Ямар ч хохирлыг хариуцахгүй", ask: "that party is not responsible at all, or no exception is made for damage that it causes itself" },
        { id: "cap", label: "Дээд дүнгээр хязгаарласан", ask: "that party pays only up to a sum, a multiple of the fee or a percentage" },
        { id: "things", label: "Зарим эд зүйлийг хариуцахгүй", ask: "that party does not answer for certain things: glass, electronics, furniture, money, valuables, luggage" },
        { id: "proof", label: "Бурууг нь нотолбол", ask: "that party pays only if the other side proves its fault" },
        { id: "strict", label: "Ямар ч шалтгаантай байсан төлнө", ask: "the carrier pays whatever the cause, even without its fault or in an emergency" },
        { id: "named", label: "Нэрлэсэн тохиолдолд л хариуцахгүй", ask: "the carrier answers for damage; it is freed only in named cases that it does not cause, for example a natural disaster or bad packing; or it simply pays for the damage that it causes itself" },
      ],
    },
    { id: "sum", kind: "money", label: "Дээд дүн", ask: "the highest amount in төгрөг that is paid for everything together; empty if it is an amount for each kilogram or piece, a multiple of the fee or a percentage" },
    { id: "who", kind: "who", label: "Хэнийг хамгаалсан", ask: "the party that is freed or whose payment is limited; for \"strict\" the party that must pay" },
  ],
  note: "Тээвэрлэгч ачааг авснаас хойш хүлээлгэн өгөх хүртэл алдагдсан, гэмтсэнийг, зам зуур зорчигчид учирсан хохирлыг хариуцна. Үүнд харшилсан тохиролцоо хүчин төгөлдөр бус гэж хуульд заасан.",
  law: ["384.1", "393.1", "397.1"],
  also: "хариуцахгүй алдагдах гэмтэх хохирол бэртэх осол",
  rules: [
    {
      id: "all",
      level: "limit",
      when: (f, c) => free(f) && !people(c) && f.is("scope", "all"),
      title: "Тээвэрлэгч ямар ч хохирол хариуцахгүй гэжээ",
      explain: `${GOODS} ${VOID}`,
      advice: (_, c) => drop(c),
      text: (_, c) => pays(c),
      law: ["393.1", "393.2", "397.1"],
    },
    {
      id: "allPeople",
      level: "limit",
      when: (f, c) => free(f) && people(c) && f.is("scope", "all"),
      title: "Тээвэрлэгч зорчигчид учирсан хохирлыг хариуцахгүй гэжээ",
      explain: PEOPLE,
      advice: (_, c) => drop(c),
      text: (_, c) => carries(c),
      law: ["384.1", "384.2", "384.5"],
    },
    {
      id: "cap",
      level: "care",
      when: (f, c) => reader(c) && free(f) && !people(c) && f.is("scope", "cap"),
      title: (f) => (f.num("sum") ? `Ачаа алдагдвал ${mnt(f.num("sum")!)}өөс ихгүй нөхөн төлбөр өгөхөөр байна` : "Ачаа алдагдвал өгөх нөхөн төлбөрт дээд хязгаар тавьжээ"),
      explain: `Ачаа тань үүнээс үнэтэй байсан ч илүүг нь авахад маргаан гарна. ${GOODS} ${VOID}`,
      advice: "Хязгаарыг хасуулах, эсвэл эд зүйлсийнхээ үнийг жагсаалтад бичүүлж, тэр үнээр нь төлөхөөр засуулаарай.",
      text: (_, c) => pays(c),
      law: ["393.1", "393.2", "397.1"],
    },
    {
      id: "capPeople",
      level: "limit",
      when: (f, c) => free(f) && people(c) && f.is("scope", "cap"),
      title: "Зорчигчид төлөх нөхөн төлбөрийг хязгаарлажээ",
      explain: PEOPLE,
      advice: (_, c) => (reader(c) ? "Хязгаарыг хасуулаарай." : "Хязгаарыг хасаарай."),
      text: (_, c) => carries(c),
      law: ["384.1", "384.2", "384.5"],
    },
    {
      id: "things",
      level: "care",
      when: (f, c) => reader(c) && free(f) && !people(c) && f.is("scope", "things"),
      title: "Зарим эд зүйл гэмтвэл хариуцахгүй гэжээ",
      explain: `Хуулиар амархан хагарч, эвдэрдэг ачаа гэмтсэн ч тээвэрлэгч өөрөө буруугүй гэдгээ нотолж байж л хариуцлагаас чөлөөлөгдөнө. ${VOID}`,
      advice: "Энэ заалтыг хасуулаарай. Болохгүй бол тэр эд зүйлсээ өөрөө савлаж, тусад нь авч явах, эсвэл даатгуулахыг бодоорой.",
      text: (_, c) => pays(c),
      law: ["393.4.4", "393.6", "397.1"],
    },
    {
      id: "thingsPeople",
      level: "care",
      when: (f, c) => reader(c) && free(f) && people(c) && f.is("scope", "things"),
      title: "Зорчигчийн эд зүйлийг хариуцахгүй гэжээ",
      explain: PEOPLE,
      advice: "Тээшийг тээвэрлэгч хариуцахаар засуулаарай. Мөнгө, бичиг баримт, утсаа биедээ авч яваарай.",
      text: (_, c) => `${c.B.N} хураан авсан тээш алдагдсан, гэмтсэн бол зорчигчид учирсан хохирлыг нөхөн төлнө.`,
      law: ["384.1", "384.2", "384.5"],
    },
    {
      id: "proof",
      level: "limit",
      when: (f) => free(f) && f.is("scope", "proof"),
      title: "Тээвэрлэгчийн бурууг нөгөө тал нотлохоор бичжээ",
      explain: `Тээвэрлэгч буруугүй гэдгээ нотлох үүргээ бусдад шилжүүлсэн тохиролцоо хүчин төгөлдөр бус гэж хуульд заасан.`,
      advice: (_, c) => (reader(c) ? "Энэ заалтыг хасуулаарай. Ачих, буулгах үеийн зураг, бичлэгээ ч хадгалаарай." : "Энэ заалтыг хасаарай. Ачих, буулгах үеийн зураг, бичлэгээ хадгалаарай."),
      text: (_, c) => `Хохиролд гэм буруугүй болохоо ${c.B.n} өөрөө нотолно.`,
      law: ["397.2"],
    },
    {
      id: "strict",
      level: "care",
      when: (f, c) => !reader(c) && f.is("scope", "strict"),
      title: "Таны буруугүй хохирлыг ч төлөхөөр байна",
      explain: "Хуулиар илгээгч, зорчигчийн буруугаас, эсвэл урьдчилан арилгах боломжгүй онцгой нөхцөл байдлаас болсон хохирлыг тээвэрлэгч хариуцдаггүй.",
      advice: "Онцгой нөхцөл байдал, нөгөө талын буруу, муу савлалтаас болсон хохирлыг хасаж бичээрэй.",
      text: (_, c) => `${c.A.G} буруу, эсхүл ${c.B.n} урьдчилан мэдэх, зайлсхийх боломжгүй онцгой нөхцөл байдлаас болсон хохирлыг ${c.B.n} хариуцахгүй.`,
      law: ["384.2", "393.2"],
    },
  ],
};

const LATE: Topic = {
  id: "late",
  label: "Тээвэрлэгч хоцорвол",
  find: "What happens if the carrier is late or does not come: that it does not answer for it, or what it pays or gives back. A penalty for each day of delay is entered under penalty as well.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хариуцах эсэх",
      ask: "what the clause says",
      options: [
        { id: "free", label: "Хариуцахгүй", ask: "the carrier does not answer for a delay, whatever the cause" },
        { id: "named", label: "Нэрлэсэн шалтгаанд л хариуцахгүй", ask: "it does not answer only for delays from named causes outside its control: weather, a closed road, the border" },
        { id: "pays", label: "Хариуцна", ask: "it pays a penalty or damages, or gives back money" },
      ],
    },
  ],
  also: "хоцрох саатах хожимдох цаг",
  rules: [
    {
      id: "free",
      level: "limit",
      when: (f, c) => goods(c) && f.is("how", "free"),
      title: "Тээвэрлэгч хоцорсны хариуцлага хүлээхгүй гэжээ",
      explain: `Хуулиар тээвэрлэгч ачааг хугацаанаас нь хоцроосны хариуцлагыг хүлээнэ. Илгээгчийн буруу, эсвэл тээвэрлэгч урьдчилан арилгах боломжгүй шалтгаанаас болсон бол чөлөөлөгдөнө. ${VOID}`,
      advice: (_, c) => `Зөвхөн цаг агаар, зам хаагдах зэрэг нэрлэсэн шалтгаанд хамаарахаар ${fix(c)}.`,
      text: (_, c) => `${c.B.N} ачааг хугацаанд нь хүргээгүй бол үүнээс учирсан хохирлыг нөхөн төлнө. Урьдчилан арилгах боломжгүй шалтгаанаар хоцорсон бол энэ хамаарахгүй.`,
      law: ["393.1", "393.2", "397.1"],
    },
    {
      id: "freePeople",
      level: "care",
      when: (f, c) => reader(c) && people(c) && f.is("how", "free"),
      title: "Тээвэрлэгч хоцорсны хохирлыг хариуцахгүй гэжээ",
      explain: "Нислэг, галт тэрэг, арга хэмжээндээ хоцорвол зардал тань танд үлдэж болзошгүй. Хуулиар гэрээнд өөрөөр заагаагүй бол тээвэрлэгч хоцорсны хохирлыг зөвхөн шууд санаатай, эсвэл хэт болгоомжгүй байсан үед хариуцна. Харин энэ хариуцлагаас нь гэрээгээр чөлөөлж болохгүй.",
      advice: "Цагтаа хүрэх нь чухал бол хоцорсны хариуцлагыг гэрээнд заавал бичүүлээрэй.",
      text: (_, c) => `${c.B.N} өөрийн буруугаас ____ цагаас илүү хоцорсон бол хөлсний ____ хувийг бууруулж, учирсан хохирлыг нөхөн төлнө.`,
      law: ["384.4", "384.5"],
    },
  ],
};

const OTHERS: Topic = {
  id: "others",
  label: "Жолооч, машины эвдрэл, өөр тээвэрлэгч",
  find: "Who answers for the driver, loaders and staff, for a breakdown of the vehicle, or for another carrier that is given the job; or that the company only connects customers with drivers.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Тээвэрлэгч",
      ask: "what the clause says about the carrier",
      options: [
        { id: "free", label: "Жолооч, эвдрэлийг хариуцахгүй", ask: "it does not answer for its driver, loaders or staff, or for a breakdown of the vehicle" },
        { id: "handed", label: "Өөр тээвэрлэгчид өгөөд хариуцахгүй", ask: "it may give the job to another carrier or driver and then does not answer for it" },
        { id: "broker", label: "Зөвхөн холбож өгнө", ask: "the company only connects the customer with a driver and is not itself the carrier" },
        { id: "own", label: "Өөрөө хариуцна", ask: "it answers for them, or it may use others and nothing is said about responsibility" },
      ],
    },
  ],
  also: "жолооч ачигч эвдрэл шилжүүлэх зуучлах",
  rules: [
    {
      id: "free",
      level: "limit",
      when: (f) => f.is("how", "free"),
      title: "Жолоочийн буруу, машины эвдрэлийг хариуцахгүй гэжээ",
      explain: "Хуулиар жолооч, бусад ажилтны алдаа, машины эвдрэл, доголдол нь тээвэрлэгчийг хариуцлагаас чөлөөлөх үндэслэл болохгүй. Энэ журам ачаа, зорчигч хоёрт адилхан үйлчилнэ. Үүнд харшилсан тохиролцоо хүчин төгөлдөр бус.",
      advice: (_, c) => drop(c),
      text: (_, c) => `${c.B.N} жолооч, ачигч, бусад ажилтны буруу, тээврийн хэрэгслийн эвдрэлээс учирсан хохирлыг хариуцна.`,
      law: ["384.3", "393.8", "397.1"],
    },
    {
      id: "handed",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "handed"),
      title: "Өөр тээвэрлэгчид шилжүүлээд хариуцахгүй гэжээ",
      explain: "Таньдаггүй хүн тээвэрлэж, хохирол гарвал хэнээс нэхэхээ мэдэхгүй үлдэж болзошгүй. Хуулиар үүргээ өөр хүн, байгууллагаар гүйцэтгүүлсэн тал тэдний үйлдлээс болсон хохирлыг хариуцна.",
      advice: "Өөр тээвэрлэгч ашигласан ч тантай гэрээ хийсэн тал өөрөө хариуцахаар засуулаарай.",
      text: (_, c) => `${c.B.N} тээвэрлэлтийг өөр этгээдээр гүйцэтгүүлсэн ч ${c.A.G} өмнө өөрөө хариуцна.`,
      law: ["219.5"],
    },
    {
      id: "broker",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "broker"),
      title: "Компани зөвхөн жолоочтой холбож өгнө гэжээ",
      explain: "Хохирол гарвал компани биш, жолооч хариуцна гэх болно. Тэгвэл жолоочийн нэр, хаяг, төлбөрийн чадвар танд чухал.",
      advice: "Тээвэрлэгч яг хэн болохыг нэр, регистр, утсаар нь бичүүлээрэй. Жолоочийн үнэмлэх, машины дугаарын зургийг аваарай.",
      text: "Тээвэрлэлтийг ____________________ (нэр, регистрийн дугаар, утас, машины улсын дугаар) гүйцэтгэж, ачаа, зорчигчийн аюулгүй байдлыг хариуцна.",
    },
  ],
};

const VALUE: Topic = {
  id: "value",
  label: "Ачааны үнэ, түүгээр төлөх",
  find: "The declared value of the goods, and what is paid for lost or damaged goods according to it: the real or declared value, twice the value, or little or nothing if the value was not declared.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж төлөх",
      ask: "what is paid",
      options: [
        { id: "real", label: "Жинхэнэ, мэдүүлсэн үнээр", ask: "the real, market or declared value" },
        { id: "double", label: "Үнийг 2 нугалж", ask: "twice the value or more" },
        { id: "low", label: "Мэдүүлээгүй бол бага, эсвэл огт төлөхгүй", ask: "if the value was not declared, nothing or only a small fixed amount" },
      ],
    },
  ],
  also: "ачааны үнэ өртөг үнэлгээ мэдүүлэх",
  rules: [
    {
      id: "low",
      level: "care",
      when: (f, c) => reader(c) && !people(c) && f.is("how", "low"),
      title: "Үнийг нь мэдүүлээгүй ачаанд бага нөхөн төлбөр өгөхөөр байна",
      explain: `Ачаагаа өгөхдөө үнийг нь хэлээгүй бол алдагдсан үед бага мөнгө авах мэт бичигджээ. ${GOODS} ${VOID}`,
      advice: "Ачааны үнийг дагалдах бичиг, жагсаалтад заавал бичүүлж, баримтаа хадгалаарай.",
      text: (_, c) => pays(c),
      law: ["393.1", "393.2", "397.1"],
    },
    {
      id: "double",
      level: "care",
      when: (f, c) => !reader(c) && !people(c) && f.is("how", "double"),
      title: "Алдагдсан ачааны үнийг 2 нугалж төлөхөөр байна",
      explain: "Ачаа онцгой ач холбогдолтой бол алдсан, дутаасан үед үнийг нь 2 нугалж төлөхөөр урьдчилан тохиролцож болно гэж хуульд заасан. Энгийн ачаанд ийм заалт танд хэт хүнд тусна.",
      advice: "Аль ачаанд хамаарах, тэр ачааны үнэ хэд болохыг нэрлэж бичээрэй.",
      text: (_, c) => `Энэ заалт зөвхөн дагалдах бичигт онцгой ач холбогдолтой гэж нэр, үнийг нь тэмдэглэсэн ачаанд хамаарна. Бусад ачаа алдагдсан, дутсан бол ${c.B.n} бодит үнийг нь нөхөн төлнө.`,
      law: ["398.1"],
    },
  ],
  missing: {
    title: "Ачааны үнэ бичигдээгүй",
    why: "Ачаа алдагдвал хэдэн төгрөг төлөхийг тогтооход хэцүү болно. Ачааны өртгийг дагалдах бичигт тусгаж болно гэж хуульд заасан.",
    text: (c) => `Ачааны нийт үнэ ____________________ төгрөг байна. Ачаа алдагдсан, дутсан, гэмтсэн бол ${c.B.n} хохирлыг энэ үнээс тооцож нөхөн төлнө.`,
    law: ["387.2.4"],
    words: ["ачааны үнэ", "өртөг", "үнэлгээ", "үнэлсэн"],
    when: (c) => !people(c),
  },
};

const CLAIM: Topic = {
  id: "claim",
  label: "Гэмтэл, хоцролтыг мэдэгдэх хугацаа",
  find: "By when damaged or missing goods or a late arrival must be reported to the carrier, or that later complaints are not accepted.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг",
      ask: "what must be reported",
      options: [
        { id: "seen", label: "Ил харагдах гэмтэл", ask: "only damage or missing goods that can be seen on receipt" },
        { id: "hidden", label: "Далд, эсвэл аливаа гэмтэл", ask: "hidden damage, or damage and missing goods in general without a difference" },
        { id: "late", label: "Хоцорсныг", ask: "the late arrival" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days after the goods are received; 0 if only on the spot, on the same day or within some hours" },
  ],
  note: "Ачааны ил гэмтлийг авсан өдөр нь, далд гэмтлийг 7 хоногийн дотор, хоцорсны хохирлыг 21 хоногийн дотор тээвэрлэгчид бичгээр, эсвэл цахимаар мэдэгдэнэ гэж хуульд заасан.",
  law: ["394.2", "394.4"],
  also: "гомдол шаардлага мэдэгдэх хугацаа",
  rules: [
    {
      id: "hidden",
      level: "limit",
      when: (f, c) => !people(c) && f.is("what", "hidden") && f.num("days") !== null && f.num("days")! < 7,
      title: (f) => (f.num("days") ? `Ачааны гэмтлийг ${f.num("days")} хоногийн дотор л мэдэгдэхээр байна` : "Ачаа авсны дараа гарсан гомдлыг хүлээж авахгүй гэжээ"),
      explain: `Ачаа хүлээн авагч ил гэмтлийг авсан өдөр нь, далд гэмтлийг 7 хоногийн дотор бичгээр, эсвэл цахимаар мэдэгдэнэ гэж хуульд заасан. ${VOID}`,
      advice: (_, c) => `Далд гэмтэлд 7 хоногийн хугацаа өгөхөөр ${fix(c)}.`,
      text: "Ачааны илэрхий гэмтэл, дутагдлыг хүлээн авсан өдөр, далд гэмтэл, дутагдлыг хүлээн авснаас хойш 7 хоногийн дотор бичгээр, эсхүл цахимаар мэдэгдэнэ.",
      law: ["394.2", "397.1"],
    },
    {
      id: "late",
      level: "limit",
      when: (f, c) => !people(c) && f.is("what", "late") && f.num("days") !== null && f.num("days")! < 21,
      title: "Хоцорсны хохирлыг нэхэх хугацааг богиносгожээ",
      explain: `Ачаа хүлээн авагч хоцорсны хохирлоо ачаа авснаас хойш 21 хоногийн дотор бичгээр, эсвэл цахимаар нэхэж болно гэж хуульд заасан. ${VOID}`,
      advice: (_, c) => `Хугацааг 21 хоног болгож ${fix(c)}.`,
      text: "Хугацаа хоцорсноос учирсан хохирлын шаардлагыг ачаа хүлээн авснаас хойш 21 хоногийн дотор бичгээр, эсхүл цахимаар гаргана.",
      law: ["394.4", "397.1"],
    },
  ],
};

const HOLD: Topic = {
  id: "hold",
  label: "Ачааг барих, зарах",
  find: "The carrier keeps, stores, sells or destroys the goods because the fee is not paid or nobody collects them.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу хийх",
      ask: "what the carrier may do",
      options: [
        { id: "fee", label: "Хөлсөө автал барина, хадгална", ask: "it keeps or stores the goods until the transport fee or the storage cost is paid or they are collected" },
        { id: "other", label: "Өөр өрийн төлөө ч барина", ask: "it keeps the goods for other debts, fines or claims as well, or for any reason" },
        { id: "spoil", label: "Зөвхөн түргэн муудах ачааг зарна", ask: "it may sell only goods that spoil quickly, or goods whose storage would cost more than they are worth" },
        { id: "sell", label: "Зарна, өөртөө авна, устгана", ask: "it may sell, keep for good or destroy other goods, or any goods" },
      ],
    },
  ],
  note: "Тээвэрлэгч тээврийн зардлаа төлүүлэхийн тулд ачааг барьцаалж болно. Ачааг хүлээлгэн өгөхөд саад гарвал илгээгчээс заавар авч, түүний зардлаар буулгаж, хадгалж болно. Түргэн муудах ачааг заавар хүлээлгүй зарж болох ч зардлаа хассан мөнгийг эзэнд нь өгнө гэж хуульд заасан.",
  law: ["392.1", "391.5", "391.8", "391.3", "391.4"],
  also: "барьцаалах саатуулах хадгалах зарах",
  rules: [
    {
      id: "other",
      level: "care",
      when: (f, c) => reader(c) && f.is("what", "other"),
      title: "Ачааг өөр өр, торгуулийн төлөө ч барихаар байна",
      explain: "Хуулиар тээвэрлэгч ачааг тээврийн зардлаа төлүүлэхийн тулд барьцаалж болдог. Энэ заалт үүнээс өргөн эрх өгч, маргаантай төлбөрөөс болж ачаа тань саатаж болзошгүй.",
      advice: "Зөвхөн энэ тээврийн хөлсний төлөө барихаар засуулаарай.",
      text: (_, c) => `${c.B.N} ачааг зөвхөн энэ гэрээний дагуу төлөх тээврийн хөлсийг төлүүлэх хүртэл барьцаалж болно.`,
      law: ["392.1"],
    },
    {
      id: "sell",
      level: "care",
      when: (f, c) => reader(c) && f.is("what", "sell"),
      title: "Тээвэрлэгч ачааг зарж, өөртөө авч болохоор байна",
      explain: "Төлбөрөө, эсвэл ачаагаа авахаа хоцроовол эд зүйлээ бүр мөсөн алдаж болзошгүй. Хууль, гэрээнд өөрөөр заагаагүй бол барьцааны зүйлийг дуудлага худалдаагаар зардаг бөгөөд өр, зардлаас илүү гарсан мөнгийг эзэн нь шаардаж авах эрхтэй гэж хуульд заасан.",
      advice: "Зарахаас өмнө бичгээр мэдэгдэж, хугацаа өгөх, илүү гарсан мөнгийг буцаахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} ачааг худалдахаас дор хаяж 30 хоногийн өмнө ${c.A.d} бичгээр мэдэгдэнэ. Худалдсан мөнгөнөөс тээврийн хөлс, баримтаар нотолсон зардлыг хасаж, үлдсэнийг ${c.A.d} шилжүүлнэ.`,
      law: ["159.1", "157.5.4"],
    },
  ],
};

const CANCEL: Topic = {
  ...REFUND,
  label: "Захиалга цуцлах, мөнгө буцаах",
  find: "What happens to the fee or the prepayment if the order or the trip is cancelled before it is carried out, by the sender or passenger or by the carrier, and within how many days money is given back. One entry for each party that cancels.",
  fields: [
    { id: "who", kind: "who", label: "Хэн цуцлах", ask: "the party that cancels" },
    {
      id: "back",
      kind: "choice",
      label: "Мөнгө",
      ask: "what happens to the money that the sender or passenger has paid",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "nothing is given back, or the full fee is due" },
        { id: "part", label: "Тогтсон хувь, дүн суутгана", ask: "a fixed percentage or sum is kept, or the part that is kept grows in steps the later the order is cancelled" },
        { id: "loss", label: "Бодит зардлыг суутгана", ask: "only costs that the carrier really had are kept" },
        { id: "full", label: "Бүтнээр нь буцаана", ask: "everything is given back" },
      ],
    },
    { id: "keep", kind: "percent", max: 100, label: "Суутгах хувь", ask: "the percentage of the fee that is kept; empty if no percentage is written, only the percentage given back is written, or several percentages are named for different days" },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which money is given back (a month is 30)" },
  ],
  note: undefined,
  law: undefined,
  also: "цуцлах болих буцаах урьдчилгаа",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => reader(c) && f.mine() && !people(c) && (f.is("back", "never") || (f.num("keep") ?? 0) >= 30),
      title: (f) => (f.num("keep") ? `Захиалгаа цуцалбал хөлсний ${percent(String(f.num("keep")))} хувийг суутгахаар байна` : "Захиалгаа цуцалбал мөнгийг буцаахгүй гэжээ"),
      explain: `Машин хөдлөөгүй, зардал бараг гараагүй байхад ч энэ мөнгөө алдах болно. ${STANDARD}`,
      advice: "Ачих өдрөөс хэд хоногийн өмнө болибол хэдийг суутгахыг шатлан бичүүлж, зөвхөн бодит зардлыг хасуулаарай.",
      text: (_, c) => `${c.A.N} ачаа ачихаас өмнө захиалгаа цуцалж болно. Энэ тохиолдолд ${c.B.n} зөвхөн баримтаар нотолсон зардлаа суутгаж, үлдсэнийг 10 хоногийн дотор буцаан төлнө.`,
      law: ["202.2.10"],
    },
    {
      id: "people",
      level: "care",
      when: (f, c) => reader(c) && f.mine() && people(c) && (f.is("back", "never") || (f.num("keep") ?? 0) >= 30),
      title: (f) => (f.num("keep") ? `Явахаа больвол хөлсний ${percent(String(f.num("keep")))} хувийг суутгахаар байна` : "Явахаа больвол мөнгийг буцаахгүй гэжээ"),
      explain: "Хуулиар зорчигч тээвэрт саад болохгүй бол гэрээг хэдийд ч цуцалж болох бөгөөд үүнээс үүссэн хохирлыг л тээвэрлэгчид төлнө. Суутгал бодит хохирлоос их байж болзошгүй.",
      advice: "Зөвхөн бодит хохирлыг суутгахаар, эсвэл хэд хоногийн өмнө болибол хэдийг суутгахыг шатлан бичүүлээрэй.",
      text: (_, c) => `${c.A.N} тээвэрлэлт эхлэхээс өмнө гэрээг цуцалж болно. Энэ тохиолдолд ${c.B.n} зөвхөн баримтаар нотолсон хохирлоо суутгаж, үлдсэнийг 10 хоногийн дотор буцаан төлнө.`,
      law: ["383.1"],
    },
    {
      id: "theirs",
      level: "care",
      when: (f, c) => reader(c) && f.theirs() && f.is("back", "never", "part", "loss"),
      title: "Тээвэрлэгч өөрөө цуцалсан ч мөнгийг бүтнээр нь буцаахгүй гэжээ",
      explain: "Хуулиар гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцааж, үүргээ зөрчсөн тал нөгөөгийнхөө хохирлыг төлдөг.",
      advice: "Тээвэрлэгч цуцалбал мөнгийг бүтнээр нь буцаахаар засуулаарай.",
      text: (_, c) => `${c.B.N} захиалгыг цуцалсан, эсхүл ирээгүй бол авсан мөнгийг 3 хоногийн дотор бүтнээр нь буцаан төлж, ${c.A.d} учирсан хохирлыг нөхөн төлнө.`,
      law: ["205.1", "227.1"],
    },
    {
      id: "full",
      level: "care",
      when: (f, c) => !reader(c) && f.theirs() && f.is("back", "full"),
      title: (_, c) => `${c.You.N} цуцалбал бүх мөнгийг буцаахаар байна`,
      explain: "Машинаа бэлдсэн, хоосон явсан, өөр захиалга алдсан зардлаа өөрөө даахаар байна.",
      advice: "Гарсан зардлаа хасах, эсвэл үнэгүй цуцлах сүүлийн хугацаа тавихаар засаарай.",
      text: (_, c) => `${c.A.N} захиалгаа 24 цагаас өмнө цуцалбал төлсөн мөнгийг бүтнээр нь, түүнээс хойш цуцалбал ${c.B.G} баримтаар нотолсон зардлыг хассан дүнг буцаана.`,
    },
  ],
  whole: [
    {
      id: "noTerm",
      level: "care",
      when: (all, c) => (reader(c) && all.length > 0 && all.every((f) => f.none("days")) && all.some((f) => f.is("back", "part", "loss", "full")) ? all.filter((f) => f.is("back", "part", "loss", "full")) : []),
      title: "Мөнгийг хэзээ буцаах нь бичигдээгүй",
      explain: "Хугацаа бичээгүй бол шаардсанаас хойш 10 хоногийн дотор төлнө гэж хуульд заасан. Гэрээндээ бичүүлбэл нэхэхэд амар.",
      advice: "Буцаах хоногийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} буцаах мөнгийг 10 хоногийн дотор ${c.A.d} шилжүүлнэ.`,
      law: ["208.3"],
    },
  ],
  missing: {
    title: "Захиалга цуцалбал мөнгө яах нь бичигдээгүй",
    why: "Машин ирэхгүй, эсвэл захиалга цуцлах үед урьдчилж өгсөн мөнгөөр хамгийн их маргалддаг. Хэн цуцалбал хэдийг, хэзээ буцаахыг бичээрэй.",
    text: (c) => `${c.A.N} захиалгаа цуцалбал ${c.B.n} баримтаар нотолсон зардлаа суутгаж, үлдсэнийг 10 хоногийн дотор буцаан төлнө. ${c.B.N} цуцалсан, эсхүл ирээгүй бол авсан мөнгийг бүтнээр нь буцаан төлнө.`,
    words: ["цуцл", "цуцал", "буцаа", "болих"],
  },
};

const INSURANCE: Topic = {
  id: "insurance",
  label: "Даатгал",
  find: "Insurance of the goods or of the passengers, the liability insurance of the carrier, who pays for it, or a statement that there is none.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Ямар",
      ask: "what the clause says",
      options: [
        { id: "yes", label: "Даатгалтай, даатгуулна", ask: "the goods, the passengers or the carrier's liability are or will be insured" },
        { id: "none", label: "Даатгалгүй", ask: "there is no insurance, or the sender or passenger goes without it at his or her own risk" },
      ],
    },
  ],
  also: "даатгал осол",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => reader(c) && !people(c) && f.is("kind", "none"),
      title: "Ачаа даатгалгүй явахаар байна",
      explain: "Том хохирол гарвал тээвэрлэгч төлөх чадваргүй байж болзошгүй. Ачааг даатгуулах тухай тээвэрлэгчид өгсөн заавраа дагалдах бичигт тусгаж болно гэж хуульд заасан.",
      advice: "Үнэтэй ачаа бол даатгуулж, төлбөрийг нь хэн даахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} ачааг тээвэрлэлтийн хугацаанд ____________________ төгрөгийн үнэлгээгээр даатгуулж, даатгалын төлбөрийг ____________________ хариуцна.`,
      law: ["387.2.5"],
    },
  ],
};

const DOCS: Topic = {
  id: "docs",
  label: "Гааль, бичиг баримт",
  find: "Who prepares the papers for the goods (customs, certificate of origin, veterinary paper, permit) and who pays for the damage if they are missing or wrong.",
  fields: [{ id: "who", kind: "who", label: "Хэн бүрдүүлэх", ask: "the party that prepares the papers or answers for them" }],
  note: "Гаалийн болон бусад бичиг баримтыг илгээгч бүрдүүлж өгөх үүрэгтэй. Дутуу, буруу баримтаас болсон хохирлыг илгээгч, харин авсан баримтаа үрэгдүүлснийг тээвэрлэгч хариуцна гэж хуульд заасан.",
  law: ["388.7", "388.9", "388.10"],
  also: "гааль бичиг баримт зөвшөөрөл гэрчилгээ",
};

/** Нэг удаагийн тээвэрт «30 хоногийн өмнө мэдэгдэх» тохирохгүй; цуцлах тухай огт байхгүйг CANCEL хэлнэ */
const STOP: Topic = {
  ...END,
  find: "Who may end or refuse the contract (цуцлах, татгалзах) before it is carried out or before its term, for what reason and with how much notice. One entry for each party and each reason. A clause that only says what happens to the money after a cancellation belongs to refund alone; if one clause gives the right to cancel and also settles the money, enter it under both.",
  rules: END.rules?.map((r) => (r.id === "free" ? { ...r, text: "Гэрээг цуцлах тал энэ тухайгаа нөгөө талдаа ачих, хөдлөх өдрөөс дор хаяж ____ хоногийн өмнө бичгээр мэдэгдэнэ." } : r)),
  missing: undefined,
};

export const TRANSPORT: CheckDef = {
  key: "transport",
  what: "A carrier takes goods, household things when moving, a parcel, animals or passengers from one place to another for a fee, usually by road.",
  topics: [CARGO, TIME, FEE, EXTRAS, PACK, HANDOVER, VEHICLE, DAMAGE, LATE, OTHERS, VALUE, CLAIM, HOLD, CANCEL, INSURANCE, DOCS, STOP, HELD],
  without: ["assign", "locked"],
  before: [
    { text: "Ачаа явуулж байгаа бол авахдаа тээвэрлэгчтэй хамт шалгаарай. Ил гэмтлийг тэр өдөр нь, далд гэмтлийг 7 хоногийн дотор бичгээр, эсвэл цахимаар мэдэгдэнэ.", law: ["394.1", "394.2"], only: "a" },
    { text: "Ачихын өмнө эд зүйлсийнхээ зураг, бичлэгийг хийж, машины дугаар, жолоочийн нэр, утсыг тэмдэглээрэй.", only: "a" },
    { text: "Жолооч нь мэргэшсэн үнэмлэхтэй, машин нь техникийн үзлэгт орсон эсэхийг асуугаарай. Автотээврийг тухайн ангиллын машины мэргэшсэн жолоочоор гүйцэтгүүлнэ гэж хуульд заасан.", law: ["L29-10.2.2¹"], only: "a" },
    { text: "Мөнгө, бичиг баримт, үнэт эдлэлээ ачаанд хийхгүй, биедээ авч яваарай.", only: "a" },
    { text: "Ачаа авахдаа тоо, савлалтыг нь шалгаж, эвдрэл, дутууг дагалдах бичигт тэмдэглээрэй. Тэмдэглээгүй бол эсрэгээр нотлох хүртэл бүрэн бүтэн авсан гэж үздэг.", law: ["388.1.1", "388.1.2", "388.5"], only: "b" },
    { text: "Хүлээлгэн өгөхдөө хүлээн авагчаар гарын үсэг зуруулж, огноо, цагийг бичүүлээрэй.", only: "b" },
  ],
};
