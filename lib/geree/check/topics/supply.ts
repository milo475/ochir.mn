import { group, percent } from "@/lib/bichuuleh/text";
import { ANNEX, CHANGE, END, LOCKED, PENALTY, PRICE, SILENCE, STANDARD, TERM } from "@/lib/geree/check/topics/general";
import { COSTLY, FOREIGN, FREED, LEAVE_RATE } from "@/lib/geree/check/topics/shared-c-goods";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";

/**
 * Бараа нийлүүлэх гэрээ. `a` — худалдан авагч (ихэвчлэн жижиг дэлгүүр, хоолны газар), `b` — нийлүүлэгч (том компани ч, жижиг
 * үйлдвэрлэгч ч байж болно). Тусгай бүлэг хуульд байхгүй: Иргэний хуулийн 243–264 (худалдах, зээлээр худалдах), 202.3 (тогтмол
 * нийлүүлэх бэлэн гэрээ), 249.3 (хэсэг хэсгээр нийлүүлэх), өрсөлдөөний хууль L12. Төлбөр хүлээх дээд хугацаа, зарагдаагүй барааг
 * буцаах эрхийг хууль тогтоогоогүй тул хаана ч тэгж хэлэхгүй.
 */
const buyer = (c: CheckCtx) => c.me === "a";
/** Барааг түрүүлж өгөөд үнийг нь дараа авдаг */
const onCredit = (c: CheckCtx) => c.found("price").some((f) => f.is("pay", "later", "open", "sold"));

/**
 * 202.2 (ерөнхий сэдвүүдийн STANDARD) зөвхөн бизнес эрхэлдэггүй иргэнд үйлчилдэг. Бизнес эрхлэгчдийн хооронд 202.1 л үйлчилнэ:
 * бэлэн нөхцөл байх, харилцан итгэлцэл, шударга ёсонд харш байх, хүлээн авсан талдаа хохиролтой байх гурав зэрэг хэрэгтэй.
 */
const UNFAIR = "Нөгөө тал харилцагч бүртээ адилхан өгдөг бэлэн гэрээгээ санал болгосон бол харилцан итгэлцэл, шударга ёсонд харш, танд хохиролтой нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.";
const between = (t: Topic): Topic => ({
  ...t,
  rules: t.rules?.map((r) => {
    if (typeof r.explain !== "string" || !r.explain.includes(STANDARD)) return r;
    return { ...r, explain: r.explain.replace(STANDARD, UNFAIR), law: [...new Set(r.law?.map((x) => (x.startsWith("202.2.") ? "202.1" : x)))] };
  }),
});

const OBJECT: Topic = {
  id: "object",
  label: "Бараа, чанарын шаардлага",
  find: "What is supplied and of what quality: the kind of goods, brand, specification, standard, grade, packaging, shelf life. One entry for each clause that names the goods or their quality. How an order is placed belongs to order; what happens with defective goods belongs to warranty.",
  fields: [
    {
      id: "quality",
      kind: "choice",
      label: "Чанарын шаардлага",
      ask: "how the quality is described in the clause",
      options: [
        { id: "named", label: "Стандарт, үзүүлэлт нь бичигдсэн", ask: "a brand, standard, grade, composition, specification, sample, model or remaining shelf life is named, or an annex that lists it" },
        { id: "general", label: "Ерөнхий үгээр", ask: "only general words such as good quality or meeting the requirements (чанартай, шаардлага хангасан), nothing that can be measured" },
      ],
    },
  ],
  note: "Гэрээгээр тохирсон тоо, хэмжээ, чанартай барааг доголдолгүй гэж үзнэ гэж хуульд заасан.",
  law: ["251.1"],
  also: "бараа чанар стандарт жагсаалт үзүүлэлт",
  whole: [
    {
      id: "quality",
      level: "care",
      when: (all) => (all.length > 0 && !all.some((f) => f.is("quality", "named")) ? all : []),
      title: "Барааны чанарын шаардлага тодорхой бичигдээгүй",
      explain: (_, c) =>
        `Чанарын талаар гэрээнд заагаагүй бол гэрээнд заасан зориулалтаар ашиглаж болох барааг доголдолгүй гэж үзнэ гэж хуульд заасан. ${buyer(c) ? "Тиймээс муу чанартай бараа ирэхэд доголдолтой гэдгийг нь тогтоох хэцүү." : "Тиймээс худалдан авагч чанар муу гэж барааг буцаахад юугаар хэмжихээ мэдэхгүй болно."}`,
      advice: "Барааны жагсаалтад стандарт, найрлага, зэрэглэл, хүлээлгэн өгөхөд үлдсэн байх хадгалах хугацааг нэмж бичүүлээрэй.",
      text: "Бараа энэ гэрээний хавсралтад заасан стандарт, үзүүлэлтэд нийцсэн байна. Хадгалах хугацаатай барааг хүлээлгэн өгөх өдөр хэрэглэж дуусах хугацаа нь ____ хоногоос багагүй үлдсэн байна.",
      law: ["251.2"],
    },
  ],
  missing: {
    title: "Ямар бараа нийлүүлэх нь тодорхой бичигдээгүй",
    why: "Нэр, үзүүлэлт, хэмжих нэгж нь тодорхойгүй бол өөр бараа ирэх, үнэ дээр маргах эрсдэлтэй.",
    text: (c) => `${c.B.N} дараах барааг нийлүүлнэ: ____________________ (барааны нэр, үзүүлэлт, хэмжих нэгж, нэгжийн үнэ).`,
    words: ["бараа", "бүтээгдэхүүн", "жагсаалт"],
  },
};

const PAY: Topic = {
  ...PRICE,
  label: "Үнэ, хэзээ төлөх",
  find: "When the buyer pays for the goods, compared with their delivery. One entry for each rule. A price in a foreign currency belongs to currency, a change of the price belongs to change, a shelf fee or bonus belongs to fees.",
  fields: [
    {
      id: "pay",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when the goods are paid for",
      options: [
        { id: "ahead", label: "Барааг авахаас өмнө бүтнээр нь", ask: "the whole price is paid before the goods are delivered, for example 100 percent in advance" },
        { id: "part", label: "Хэсгийг нь урьдчилж", ask: "a part is paid ahead (урьдчилгаа), the rest on or after delivery" },
        { id: "hand", label: "Барааг авахдаа", ask: "when the goods are handed over" },
        { id: "later", label: "Авснаас хойш, тогтсон хугацаанд", ask: "after delivery: within a stated number of days, or on a named day of the week or month" },
        { id: "open", label: "Дараа, хугацаа нь тодорхойгүй", ask: "after delivery, but neither a number of days nor a date is stated" },
        { id: "sold", label: "Бараа зарагдсаны дараа", ask: "only after the buyer has sold the goods, or only for the goods that were sold" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days after the delivery, the invoice or the monthly reconciliation within which the price is paid (a month is 30)" },
  ],
  note: "Барааг түрүүлж аваад үнийг нь дараа төлөх гэрээнд бэлнээр төлөх үнэ, хэсэг бүрийн хэмжээ, хугацаа, хүүг бичнэ гэж хуульд заасан. Дутуу бичсэн бол худалдан авагч хүү төлөхгүй, зөвхөн барааны үнийг төлнө.",
  law: ["262.1", "263.2.1", "263.2.2", "263.2.3", "263.4"],
  also: "үнэ төлбөр мөнгө урьдчилгаа зээл хоног тооцоо",
  rules: [
    {
      id: "ahead",
      level: "care",
      when: (f, c) => buyer(c) && f.is("pay", "ahead"),
      title: "Барааг авахаасаа өмнө үнийг бүтнээр нь төлөхөөр байна",
      explain:
        "Бараа хоцрох, дутуу ирэх, огт ирэхгүй байх үед мөнгө тань нийлүүлэгчид очсон байна. Түрүүлж төлөхөөр тохироогүй бол нөгөө тал үүргээ гүйцэтгэхээс өмнө төлөхөөс татгалзаж болно гэж хуульд заасан. Энэ заалтаар та түрүүлж төлөх үүрэг хүлээж байна.",
      advice: "Хэсгийг нь урьдчилж, үлдсэнийг барааг шалгаж авсны дараа төлөхөөр санал болгоорой. Зөвшөөрөхгүй бол эхний захиалгаа бага хийгээрэй.",
      text: (_, c) => `${c.A.N} захиалга бүрийн үнийн ____ хувийг урьдчилж, үлдсэнийг барааг хүлээн авснаас хойш ____ хоногийн дотор төлнө.`,
      law: ["209.1"],
    },
    {
      id: "long",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("pay", "later") && (f.num("days") ?? 0) > 30,
      title: (f) => `Барааны үнийг төлөх хугацаа ${f.num("days")} хоног байна`,
      explain: (f) => {
        const owed = Math.round((f.num("days")! / 30) * 10) * 1_000_000;
        return `Энэ хугацаанд дараагийн бараагаа өөрийн мөнгөөр бэлдэнэ. Жишээ нь сард 10 000 000 төгрөгийн бараа өгдөг бол ойролцоогоор ${group(owed)} төгрөг тань худалдан авагчид байнга үлдэнэ. Хугацааг тооцоо нийлснээс хойш тоолдог бол үүнээс ч удна. Гэрээгээр тогтоосон хугацаанаас өмнө төлбөрийг ерөнхийдөө нэхэх эрхгүй гэж хуульд заасан.`;
      },
      advice: "30 хоног, эсвэл түүнээс богино болгохыг санал болгоорой. Зөвшөөрөхгүй бол эхний захиалгуудыг бага байлгаж, төлбөр хоцорвол нийлүүлэлтээ зогсоохоор бичүүлээрэй.",
      text: (_, c) => `${c.A.N} барааны үнийг хүлээн авснаас хойш 30 хоногийн дотор төлнө.`,
      law: ["208.4"],
    },
    {
      id: "sold",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("pay", "sold"),
      title: "Бараа зарагдсаны дараа л үнийг нь авахаар байна",
      explain: "Бараа зарагдах эсэх, хэзээ зарагдах нь худалдан авагчаас хамаарна. Зарагдаагүй бол мөнгө ч, бараа ч танд ирэхгүй удаж болзошгүй.",
      advice: "Зарагдсан барааны тайланг хэзээ өгөх, зарагдаагүйг нь хэд хоногийн дараа буцаах, эсвэл үнийг нь төлөхийг бичүүлээрэй.",
      text: (_, c) =>
        `${c.A.N} зарагдсан, үлдсэн барааны тайланг сар бүрийн эцэст ${c.B.d} өгч, зарагдсан барааны үнийг 5 хоногийн дотор төлнө. Хүлээн авснаас хойш 60 хоногийн дотор зарагдаагүй барааг бүрэн бүтэн буцаана, эсхүл үнийг нь төлнө.`,
    },
    {
      id: "open",
      level: "care",
      when: (f) => f.is("pay", "open"),
      title: "Үнийг хэзээ төлөх нь тодорхой бичигдээгүй",
      explain: (_, c) =>
        buyer(c)
          ? "Өдөр нь бичигдээгүй бол нийлүүлэгч хэдийд ч нэхэж болно. Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор төлөхөөр хуульд заасан."
          : "Өдөр нь бичигдээгүй бол хоцорсон эсэхийг тогтоох, алданги нэхэхэд хэцүү. Хугацаа тохироогүй бол таныг шаардсанаас хойш 10 хоногийн дотор төлөхөөр хуульд заасан.",
      advice: "Барааг авснаас хойш хэд хоногийн дотор төлөхийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.A.N} барааны үнийг хүлээн авснаас хойш ____ хоногийн дотор төлнө.`,
      law: ["208.2", "208.3"],
    },
  ],
  missing: {
    title: "Үнийг хэзээ, яаж төлөх нь бичигдээгүй",
    why: "Барааг авахаас өмнө төлөх үү, дараа нь төлөх үү, хэд хоногийн дотор төлөх нь бичигдээгүй бол маргаан гарч болзошгүй.",
    text: (c) => `${c.A.N} барааны үнийг хүлээн авснаас хойш ____ хоногийн дотор ${c.B.G} ____________________ банкны ____________________ дансанд шилжүүлнэ.`,
    words: ["төлнө", "төлбөр", "төгрөг", "₮", "үнэ"],
  },
};

const ORDER: Topic = {
  id: "order",
  label: "Захиалга",
  find: "How the buyer orders the goods and when an order binds the parties: who confirms it, whether the supplier may refuse or reduce it, whether the buyer may cancel it. One entry for each rule. If no answer counts as acceptance of an order, that belongs here and not to silence. The time of delivery belongs to term.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Захиалга хэнийг үүрэг болгох",
      ask: "what the clause says about the order",
      options: [
        { id: "firm", label: "Хоёр талыг", ask: "a placed or confirmed order must be carried out by both parties" },
        { id: "open", label: "Нийлүүлэгч татгалзаж, багасгаж болно", ask: "the supplier delivers only as far as it can or has stock, or may refuse or reduce an order without any consequence" },
        { id: "cancel", label: "Худалдан авагч хэдийд ч болиулж болно", ask: "the buyer may cancel or change an order at any time, without a time limit and without paying" },
        { id: "silent", label: "Хариу өгөөгүй бол баталгаажна", ask: "the order counts as accepted if the supplier does not answer in time" },
      ],
    },
  ],
  note: "Захиалга, түүнийг баталгаажуулсан хариу бүрээ хадгалаарай. Юуг, хэдийг, хэзээ захиалсныг дараа нь түүгээр нотолно.",
  also: "захиалга захиалах цуцлах баталгаажуулах",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f, c) => buyer(c) && f.is("how", "open"),
      title: "Нийлүүлэгч захиалгыг дутуу биелүүлж, татгалзаж болохоор бичигджээ",
      explain: "Захиалсан бараагаа авах эсэхээ урьдчилж мэдэхгүй болно. Өөр газраас авах байсан бараагаа авч чадаагүй нь нийлүүлэгчийг хариуцлагаас чөлөөлөхгүй гэж хуульд заасан ч гэрээгээр өөрөөр тохирч болдог.",
      advice: "Баталгаажсан захиалгыг бүтнээр биелүүлэхээр, татгалзах бол хэдэн цагийн дотор хэлэхийг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} захиалгыг хүлээн авснаас хойш 1 хоногийн дотор баталгаажуулна, эсхүл татгалзсан шалтгаанаа мэдэгдэнэ. Баталгаажуулсан захиалгыг бүрэн биелүүлнэ.`,
      law: ["219.6"],
    },
    {
      id: "cancel",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("how", "cancel"),
      title: "Худалдан авагч захиалгаа хэдийд ч болиулж болохоор байна",
      explain: `Бараагаа бэлдэж, савласны дараа ч захиалга цуцлагдаж, зардал тань танд үлдэж болзошгүй. ${UNFAIR}`,
      advice: "Захиалгыг хүргэлтээс хэд хоногийн өмнө болиулж болох, дараа нь болиулбал бэлдсэн зардлыг хэн төлөхийг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} захиалгаа хүргэх өдрөөс 2-оос доошгүй хоногийн өмнө өөрчилж, цуцалж болно. Үүнээс хойш цуцалбал ${c.B.G} баримтаар нотолсон зардлыг төлнө.`,
      law: ["202.1"],
    },
    {
      id: "silent",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("how", "silent"),
      title: "Хариу өгөөгүй захиалга баталгаажсанд тооцогдохоор байна",
      explain: "Гэрээнд ингэж заасан бол хариу өгөөгүйг зөвшөөрсөн гэж үздэг гэж хуульд заасан. Захиалгыг анзаараагүй байсан ч биелүүлэх үүрэгтэй болж болзошгүй.",
      advice: "Таны баталгаажуулснаар захиалга хүчинтэй болохоор засуулаарай. Болохгүй бол захиалга ирдэг утас, имэйлийг өдөр бүр шалгах хүнтэй байгаарай.",
      text: (_, c) => `Захиалга ${c.B.n} бичгээр, эсхүл цахимаар баталгаажуулснаар хүчинтэй болно.`,
      law: ["42.9"],
    },
  ],
};

const MINIMUM: Topic = {
  id: "minimum",
  label: "Доод хэмжээ",
  find: "A minimum quantity or turnover (доод хэмжээ, сарын борлуулалтын төлөвлөгөө) that a party must buy or supply in a period, and what happens if it is not reached. One entry for each party. A fine for missing the minimum belongs here, not to penalty. The smallest size of a single order or of a free delivery needs no entry.",
  fields: [
    { id: "who", kind: "who", label: "Хэн биелүүлэх", ask: "the party that must buy or supply the minimum" },
    {
      id: "then",
      kind: "choice",
      label: "Хүрээгүй бол",
      ask: "what happens if the minimum is not reached",
      options: [
        { id: "pay", label: "Мөнгө төлнө", ask: "the party pays a fine, a difference, or the price of the missing quantity" },
        { id: "lose", label: "Гэрээ, хөнгөлөлтөө алдана", ask: "the other party may end the contract, raise the price, or take away a discount, credit or exclusive right" },
      ],
    },
  ],
  note: "Гэрээний торгууль, алдангийн нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй гэж хуульд заасан.",
  law: ["232.4"],
  also: "доод хэмжээ төлөвлөгөө норм хүрэхгүй",
  rules: [
    {
      id: "pay",
      level: "care",
      when: (f) => f.mine() && f.is("then", "pay"),
      title: "Доод хэмжээнд хүрэхгүй бол та мөнгө төлөхөөр байна",
      explain: (_, c) =>
        `${buyer(c) ? "Борлуулалт муудсан сард ч аваагүй бараанхаа төлөө мөнгө төлнө." : "Түүхий эд, хүн хүч дутсан сард ч нийлүүлээгүй бараанхаа төлөө мөнгө төлнө."} Хэрэв энэ нь торгууль бол нийт дүн нь гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй гэж хуульд заасан.`,
      advice: (_, c) => `${buyer(c) ? "Борлуулалт" : "Үйлдвэрлэл"} хамгийн бага байсан сараа бодож, доод хэмжээгээ тохироорой. Дутууг нь дараагийн саруудад нөхөхөөр санал болгоорой.`,
      text: (_, c) => `${c.Me.N} тухайн сард доод хэмжээнд хүрээгүй бол дутуу хэсгийг дараагийн 3 сарын дотор нөхнө. Энэ хугацаанд торгууль, нөхөн төлбөр тооцохгүй.`,
      law: ["232.4"],
    },
    {
      id: "lose",
      level: "care",
      when: (f) => f.mine() && f.is("then", "lose"),
      title: "Доод хэмжээнд хүрэхгүй бол гэрээ, эсвэл эрх, хөнгөлөлтөө алдахаар байна",
      explain: "Нэг сар тасалдахад л нөхцөл тань муудаж, гэрээ цуцлагдаж болзошгүй. Үүргээ ялимгүй зөрчсөн бол гэрээнээс татгалзаж болохгүй гэж хуульд заасан.",
      advice: "Нэг сар биш, хэд хэдэн сар дараалан хүрээгүй үед л үйлчлэхээр засуулаарай.",
      text: (_, c) => `${c.Me.N} доод хэмжээнд 3 сар дараалан хүрээгүй бол ${c.You.n} 30 хоногийн өмнө бичгээр мэдэгдэж, ${buyer(c) ? "хөнгөлөлтийг зогсоох, эсхүл гэрээг" : "гэрээг"} цуцалж болно.`,
      law: ["225.4.1"],
    },
    {
      id: "set",
      level: "care",
      when: (f) => f.mine() && f.none("then"),
      title: (_, c) => (buyer(c) ? "Танд авах доод хэмжээ тогтоожээ" : "Танд нийлүүлэх доод хэмжээ тогтоожээ"),
      explain: "Хүрэхгүй бол яахыг энд бичээгүй байна. Гэрээгээр хүлээсэн үүргээ зөрчвөл нөгөө тал учирсан хохирлоо нэхэж болно гэж хуульд заасан.",
      advice: "Хүрч чадахгүй сард яахыг одоо тохирч бичүүлээрэй. Зүгээр л зорилт бол үүрэг биш гэдгийг нь тодруулаарай.",
      text: (_, c) => `${c.Me.N} тухайн сард доод хэмжээнд хүрээгүй бол дутуу хэсгийг дараагийн 3 сарын дотор нөхнө. Энэ хугацаанд торгууль, нөхөн төлбөр тооцохгүй.`,
      law: ["219.1"],
    },
  ],
};

const ALTER: Topic = {
  ...CHANGE,
  label: "Үнэ, барааг өөрчлөх",
  find: "A clause that lets a party change the price, replace the ordered goods by other goods, or change another term after signing, or says how the contract may be changed. Putting off a delivery belongs to term, changing an order belongs to order, a price that follows the exchange rate belongs to currency.",
  fields: [
    CHANGE.fields![0]!,
    CHANGE.fields![1]!,
    {
      id: "what",
      kind: "choice",
      label: "Юуг өөрчлөх",
      ask: "what may be changed",
      options: [
        { id: "price", label: "Үнэ", ask: "the price or the discount" },
        { id: "goods", label: "Бараа", ask: "the goods: another maker, kind, size or similar goods instead of the ordered ones" },
        { id: "other", label: "Бусад нөхцөл", ask: "another term, or the contract in general" },
      ],
    },
    CHANGE.fields![2]!,
  ],
  also: "үнэ нэмэх буулгах өсөх өөр бараа дангаараа",
  rules: [
    {
      id: "price",
      level: "care",
      when: (f) => f.is("how", "alone") && f.theirs() && !f.mine() && f.is("what", "price"),
      title: (_, c) => `${c.You.N} үнийг дангаараа өөрчилж болохоор байна`,
      explain: (f, c) =>
        `${(f.num("notice") ?? 0) > 0 ? `Танд ${f.num("notice")} хоногийн өмнө мэдэгдэх боловч таны зөвшөөрөл хэрэггүй.` : f.none("notice") ? "Хэд хоногийн өмнө мэдэгдэх нь ч бичигдээгүй." : "Үүнд таны зөвшөөрөл хэрэггүй."} ${buyer(c) ? "Захиалчихсан бараа тань гэнэт үнэтэй болж болзошгүй." : "Бэлдчихсэн барааны тань үнийг буулгаж болзошгүй."} ${UNFAIR}`,
      advice: "Шинэ үнийг хэд хоногийн өмнө хэлэх, өмнө нь захиалсан бараанд хамаарахгүй, зөвшөөрөхгүй бол гэрээнээс гарч болохыг бичүүлээрэй.",
      text: (_, c) =>
        `${c.You.N} үнийг өөрчлөх бол шинэ үнээ 30 хоногийн өмнө бичгээр мэдэгдэнэ. Өмнө нь захиалсан барааг хуучин үнээр тооцно. ${c.Me.N} шинэ үнийг зөвшөөрөхгүй бол түүнийг үйлчилж эхлэхээс өмнө гэрээг цуцалж болно.`,
      law: ["202.1"],
    },
    {
      id: "goods",
      level: "care",
      when: (f, c) => buyer(c) && f.is("how", "alone") && f.theirs() && !f.mine() && f.is("what", "goods"),
      title: "Захиалсан барааны оронд өөр бараа өгч болохоор байна",
      explain: "Танай худалдан авагчид асуудаггүй, эсвэл үнэ, чанар нь өөр бараа ирж болзошгүй. Гэрээнд зааснаас өөр гүйцэтгэлийг хүлээн авахаас татгалзах эрхтэй гэж хуульд заасан, харин энэ заалтаар та түүнийг урьдчилж зөвшөөрч байна.",
      advice: "Өөр бараагаар солих бол урьдчилж танаас зөвшөөрөл авахаар засуулаарай.",
      text: (_, c) => `${c.B.N} захиалсан барааг зөвхөн ${c.A.G} урьдчилан өгсөн зөвшөөрлөөр өөр бараагаар солино. Зөвшөөрөлгүй ирүүлсэн барааг ${c.A.n} хүлээн авахаас татгалзаж болно.`,
      law: ["213.2"],
    },
    {
      id: "other",
      level: "care",
      when: (f) => f.is("how", "alone") && f.theirs() && !f.mine() && (f.is("what", "other") || f.none("what")),
      title: "Нөгөө тал гэрээний нөхцөлийг дангаараа өөрчилж болохоор байна",
      explain: `Та зөвшөөрөөгүй байхад гэрээ тань өөр болж болзошгүй. ${UNFAIR}`,
      advice: "Өөрчлөлтийг зөвхөн хоёр тал бичгээр тохиролцож хийхээр засуулаарай.",
      text: "Гэрээний үнэ, нөхцөлийг зөвхөн талууд бичгээр харилцан тохиролцож өөрчилнө.",
      law: ["202.1"],
    },
  ],
};

const HANDOVER: Topic = {
  ...TERM,
  label: "Нийлүүлэх хугацаа",
  find: "When the goods must be delivered: days after the order, fixed weekdays, a schedule (хуваарь) or a date, or only an unclear promise. One entry for each rule; if one clause names a time and also lets the supplier put it off, make one entry with \"moves\". How long the contract itself lasts belongs to length, dates of payment belong to price.",
  fields: [
    {
      id: "day",
      kind: "choice",
      label: "Хэр тодорхой вэ",
      ask: "how clear the time of delivery is",
      options: [
        { id: "exact", label: "Өдөр, хоног, хуваарь нь тодорхой", ask: "a date, a number of hours or days after the order, fixed weekdays, or a schedule in the contract or its annex" },
        { id: "vague", label: "Ойролцоогоор, нөхцөлөөс хамаарна", ask: "called approximate (ойролцоогоор, орчим, боломжийн хэрээр), also when a number of days stands next to it, or tied to an event without a date, for example when the goods cross the border" },
        { id: "moves", label: "Нийлүүлэгч өөрөө хойшлуулж болно", ask: "the supplier may put the time off without the buyer's consent" },
      ],
    },
  ],
  note: "Нийлүүлэгч барааг хугацаанд нь өгөөгүй бол худалдан авагч нэмэлт хугацаа өгч, тэр хугацаанд ч өгөөгүй бол гэрээнээс татгалзаж, учирсан хохирлоо нэхэж болно гэж хуульд заасан.",
  law: ["225.1", "227.1"],
  also: "хугацаа хүргэлт хэзээ ирэх хоцрох тасалдах хуваарь",
  rules: [
    {
      id: "vague",
      level: "care",
      when: (f, c) => buyer(c) && f.is("day", "vague"),
      title: "Барааг хэзээ нийлүүлэх нь тодорхойгүй бичигджээ",
      explain: "Өдөр нь тодорхой биш бол нийлүүлэгч хоцорсон эсэхийг тогтоох, алданги нэхэхэд хэцүү. Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэнэ гэж хуульд заасан.",
      advice: "Захиалгаас хойш хамгийн ихдээ хэд хоногийн дотор ирэхийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} барааг захиалгыг баталгаажуулснаас хойш ____ хоногийн дотор ${c.A.d} хүлээлгэн өгнө.`,
      law: ["208.3"],
    },
    {
      id: "moves",
      level: "care",
      when: (f, c) => buyer(c) && f.is("day", "moves"),
      title: "Нийлүүлэгч хүргэх хугацааг дангаараа хойшлуулж болохоор байна",
      explain: `Хэдэн ч удаа хойшлуулсан хоцорсонд тооцогдохгүй мэт ойлгогдож болзошгүй. ${UNFAIR}`,
      advice: "Хойшлуулах бол танаас зөвшөөрөл авахаар, эсвэл хамгийн ихдээ хэд хоногоор хойшлохыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} барааг захиалгыг баталгаажуулснаас хойш ____ хоногийн дотор хүлээлгэн өгнө. Энэ хугацааг зөвхөн талууд бичгээр тохиролцож сунгана.`,
      law: ["202.1"],
    },
  ],
  missing: {
    title: "Барааг хэзээ нийлүүлэх нь бичигдээгүй",
    why: (c) =>
      buyer(c)
        ? "Хугацаа нь бичигдээгүй бол нийлүүлэгч хоцорсон эсэхийг тогтоох хэцүү. Хугацаа тохироогүй бол та шаардсанаас хойш 10 хоногийн дотор өгөхөөр хуульд заасан."
        : "Хугацаа нь бичигдээгүй бол худалдан авагч хэдийд ч шаардаж болно. Шаардсанаас хойш 10 хоногийн дотор өгөхөөр хуульд заасан.",
    text: (c) => `${c.B.N} барааг захиалгыг баталгаажуулснаас хойш ____ хоногийн дотор ____________________ хаягт ${c.A.d} хүлээлгэн өгнө.`,
    law: ["208.2", "208.3"],
    words: ["хүлээлгэн", "хүргэ", "нийлүүлнэ", "хоног", "хуваар", "график"],
  },
};

const LENGTH: Topic = {
  id: "length",
  label: "Гэрээний хугацаа",
  find: "How long the contract itself is in force: its start and end date, or its length. One entry. Extension by itself belongs to renew, dates of delivery belong to term.",
  fields: [
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "the length of the contract in months (a year is 12), if the clause states a number of months or years; empty if it only gives dates" },
    {
      id: "span",
      kind: "choice",
      label: "Хоёр жилээс урт эсэх",
      ask: "whether the contract runs for more than two years; count it from the dates if only dates are given",
      options: [
        { id: "long", label: "Хоёр жилээс урт", ask: "more than two years" },
        { id: "short", label: "Хоёр жил, түүнээс богино", ask: "two years or less" },
      ],
    },
  ],
  note: "Урт хугацаатай гэрээг хүндэтгэн үзэх шалтгаан гарвал хугацаанаас нь өмнө дуусгаж болно гэж хуульд заасан.",
  law: ["221.1"],
  also: "хугацаа жил дуусах хүчинтэй",
  rules: [
    {
      id: "long",
      level: "care",
      when: (f) => (f.num("months") ?? 0) > 24 || (f.none("months") && f.is("span", "long")),
      title: "Гэрээ хоёр жилээс урт хугацаатай байна",
      explain:
        "Ийм урт хугацаанд үнэ, борлуулалт ихээхэн өөрчлөгдөж болно. Барааг тогтмол нийлүүлэх бэлэн гэрээ нөгөө талдаа хоёроос илүү жилийн үүрэг хүлээлгэсэн бол тэр нөхцөл хүчин төгөлдөр бус гэж хуульд заасан. Талууд нэг бүрчлэн тохирсон нөхцөл бэлэн гэрээнд тооцогдохгүй.",
      advice: "Нэг жилээр байгуулж, тохирвол сунгахаар санал болгоорой.",
      text: "Гэрээ гарын үсэг зурсан өдрөөс хойш 1 жил хүчинтэй. Талууд бичгээр тохиролцож сунгаж болно.",
      law: ["202.3.1", "200.2"],
    },
  ],
};

const DELIVERY: Topic = {
  id: "delivery",
  label: "Хүргэлтийн зардал",
  find: "Who pays for bringing the goods to the buyer, loading and unloading, customs duty (гааль), packing. One entry for each paying party. The cost of taking back defective goods belongs to warranty, of unsold goods to returns.",
  fields: [
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays these costs; both if they are shared" },
    { id: "by", kind: "who", label: "Хэн зохион байгуулах", ask: "the party that arranges or carries out the transport itself" },
    { id: "sum", kind: "money", label: "Дүн, дээд хэмжээ", ask: "the amount, or the highest amount, of these costs in төгрөг" },
  ],
  note: "Өөрөөр тохироогүй бол савлах, жигнэх зэрэг зардлыг худалдагч, барааг өөр газар хүргэх, зөөх, тээвэрлэх зардлыг худалдан авагч хариуцна гэж хуульд заасан.",
  law: ["245.1"],
  also: "хүргэлт тээвэр унаа ачих буулгах гааль зардал",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f, c) => buyer(c) && f.is("who", "a", "both") && !f.is("by", "a") && f.none("sum"),
      title: (f) => (f.is("who", "both") ? "Хүргэлтийн зардлаас та ч төлөхөөр байна, дүн нь бичигдээгүй" : "Хүргэлтийн зардлыг та төлөхөөр байна, дүн нь бичигдээгүй"),
      explain: "Энэ зардал барааны үнэ дээр нэмэгдэнэ. Дүн нь тодорхойгүй бол хүргэлт бүрд өөр дүн нэхэж болзошгүй. Өөрөөр тохироогүй бол өөр газар хүргэх, тээвэрлэх зардлыг худалдан авагч хариуцдаг гэж хуульд заасан.",
      advice: "Нэг удаагийн хүргэлтийн үнийг, эсвэл хэдэн төгрөгөөс дээш захиалгыг үнэгүй хүргэхийг бичүүлээрэй.",
      text: (_, c) => `Нэг удаагийн хүргэлтийн зардал ____________________ төгрөгөөс хэтрэхгүй. Үүнээс илүү гарсан зардлыг ${c.B.n} хариуцна.`,
      law: ["245.1"],
    },
  ],
};

const RISK: Topic = {
  id: "risk",
  label: "Эвдрэх, алга болох эрсдэл",
  find: "Who bears the loss if the goods are damaged, stolen, lost or destroyed by accident, on the way or later in the buyer's shop or store. One entry for each party and time. Defects that were in the goods from the start belong to warranty, goods that merely remain unsold belong to returns.",
  fields: [
    { id: "who", kind: "who", label: "Хэн хариуцах", ask: "the party that bears the loss" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ гарсан",
      ask: "for which time",
      options: [
        { id: "before", label: "Худалдан авагчид өгөхөөс өмнө, замд", ask: "before the buyer, or a carrier hired by the buyer, has received the goods; also during transport to the buyer" },
        { id: "after", label: "Худалдан авагчид өгсний дараа", ask: "after the buyer has received the goods, for example while they are on sale" },
      ],
    },
  ],
  note: "Өөрөөр тохироогүй бол барааг өгөх хүртэл санамсаргүй эвдрэх, алга болох эрсдэлийг нийлүүлэгч, түүнээс хойш худалдан авагч хариуцна. Худалдан авагчийн хүсэлтээр гэрээнд зааснаас өөр газар явуулсан бол тээвэрлэгчид өгсөн үеэс худалдан авагч хариуцна гэж хуульд заасан.",
  law: ["247.1", "247.2"],
  also: "замд эвдрэх хулгай алга болох тээвэр эрсдэл",
  rules: [
    {
      id: "early",
      level: "care",
      when: (f, c) => buyer(c) && f.is("who", "a") && f.is("when", "before"),
      title: "Гарт тань ирэхээс өмнөх эвдрэл, алдагдлыг танд үүрүүлжээ",
      explain: "Замд эвдэрсэн, алга болсон барааны үнийг ч та төлөхөөр ойлгогдоно. Өөрөөр тохироогүй бол барааг өгөх хүртэл ийм эрсдэлийг худалдагч хариуцна гэж хуульд заасан.",
      advice: "Гарт тань ирэх хүртэлх эрсдэлийг нийлүүлэгч хариуцахаар засуулаарай. Болохгүй бол жолоочийн дэргэд тоолж, эвдрэлийг хүлээлцэх хуудсанд бичүүлж гарын үсэг зуруулаарай.",
      text: (_, c) => `Бараа санамсаргүйгээр устах, гэмтэх, алдагдах эрсдэлийг ${c.A.d} хүлээлгэн өгөх хүртэл ${c.B.n}, түүнээс хойш ${c.A.n} хариуцна.`,
      law: ["247.1"],
    },
    {
      id: "long",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("who", "b") && f.is("when", "after"),
      title: "Барааг өгснөөс хойших эвдрэл, алдагдлыг ч та хариуцахаар байна",
      explain: "Худалдан авагчийн дэлгүүр, агуулахад байхад нь эвдэрсэн, алга болсон барааг ч та хариуцна. Өөрөөр тохироогүй бол барааг өгснөөр ийм эрсдэл худалдан авагчид шилждэг гэж хуульд заасан.",
      advice: "Барааг өгөх хүртэлх эрсдэлийг л хариуцахаар засуулаарай.",
      text: (_, c) => `Бараа санамсаргүйгээр устах, гэмтэх, алдагдах эрсдэлийг ${c.A.d} хүлээлгэн өгөх хүртэл ${c.B.n}, түүнээс хойш ${c.A.n} хариуцна.`,
      law: ["247.1"],
    },
  ],
};

const ACCEPT: Topic = {
  id: "accept",
  label: "Шалгаж авах, гомдол гаргах",
  find: "Checking the goods on receipt and the time within which the buyer must report missing, damaged or defective goods (тоо, чанарыг шалгах, хүлээлцэх акт, гомдлын хугацаа). One entry for each rule. What the supplier then does about defective goods belongs to warranty, unsold goods belong to returns.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэзээ хэлж болох",
      ask: "until when the buyer may complain; empty if the clause only says that the goods are checked or signed for",
      options: [
        { id: "now", label: "Зөвхөн хүлээж авахдаа", ask: "only at the moment of receipt: no later complaint of any kind is accepted" },
        { id: "seen", label: "Дутуу, ил гэмтлийг л хурдан хэлнэ", ask: "a limit only for missing pieces or visible damage, at receipt or soon after; hidden defects are not limited by this clause" },
        { id: "term", label: "Тогтсон хугацаанд", ask: "complaints about defects within a stated number of hours or days after receipt" },
        { id: "any", label: "Хэдийд ч", ask: "at any time, without a time limit, or as long as the goods are on sale" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which the buyer must complain (24 hours is 1, a month is 30)" },
  ],
  note: "Бизнес эрхэлдэг худалдан авагч барааг авах үедээ нэн даруй шалгах үүрэгтэй. Шалгаагүй, эсвэл мэдсэн, мэдэх боломжтой байсан доголдолтой нь авсан бол түүгээр шаардлага гаргах эрхээ алдана. Нийлүүлэгч доголдлыг мэдсээр байж нуусан бол энэ хамаарахгүй гэж хуульд заасан.",
  law: ["255.1.1", "255.1.2", "255.2"],
  also: "шалгах тоолох гомдол дутуу гэмтэл акт рекламац",
  rules: [
    {
      id: "now",
      level: "care",
      when: (f, c) => buyer(c) && (f.is("how", "now") || (f.is("how", "term") && f.num("days") === 0)),
      title: "Хүлээж авсны дараа гомдол гаргах боломжгүй гэжээ",
      explain:
        "Савлагаа дотор байгаа, хэрэглэж байж мэдэгддэг доголдлыг хэлэх боломжгүй болно. Доголдлын хариуцлагыг ингэж хязгаарлаж болно гэж хуульд заасан ч нийлүүлэгч доголдлыг зориуд нуусан бол тэр нь хүчингүй. Өөрөөр тохироогүй, баталгаат хугацаа ч заагаагүй бол зургаан сарын дотор илэрсэн доголдлоор шаардлага гаргаж болдог.",
      advice: "Тоо, гадна талын гэмтлийг авахдаа, дотор талын доголдлыг илэрсэн үед нь хэлж болохоор засуулаарай.",
      text: (_, c) =>
        `${c.A.N} барааны тоо, гадна талын гэмтлийг хүлээн авах үедээ шалгаж, хүлээлцэх хуудсанд бичнэ. Хүлээн авах үед мэдэх боломжгүй байсан доголдлыг илрүүлснээс хойш 5 хоногийн дотор ${c.B.d} мэдэгдэж, солиулах, эсхүл үнийг нь хасуулж болно.`,
      law: ["257.1", "254.6"],
    },
    {
      id: "short",
      level: "care",
      when: (f, c) => buyer(c) && f.is("how", "term") && (f.num("days") ?? 0) > 0 && f.num("days")! <= 3,
      title: (f) => `Гомдлоо ${f.num("days")} хоногийн дотор хэлэхээр байна`,
      explain:
        "Олон хайрцаг барааг энэ хугацаанд нээж үзэж амжихгүй байж болно. Бизнес эрхэлдэг худалдан авагч барааг авах үедээ нэн даруй шалгах үүрэгтэй гэж хуульд заасан. Харин үзээд мэдэх боломжгүй доголдолд ийм богино хугацаа танд ашиггүй.",
      advice: "Бараа ирэх өдөр шалгах хүнтэй байгаарай. Дотор талын доголдлыг илэрсэн үед нь хэлж болохоор нэмж бичүүлээрэй.",
      text: (_, c) => `Хүлээн авах үед мэдэх боломжгүй байсан доголдлыг ${c.A.n} илрүүлснээс хойш 5 хоногийн дотор ${c.B.d} мэдэгдэж, солиулах, эсхүл үнийг нь хасуулж болно.`,
      law: ["255.1.2"],
    },
    {
      id: "any",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("how", "any"),
      title: "Худалдан авагч хэдийд ч гомдол гаргаж болохоор байна",
      explain:
        "Удаан хадгалснаас, буруу тээвэрлэснээс муудсан барааг ч танаас нэхэж болзошгүй. Бизнес эрхэлдэг худалдан авагч барааг авах үедээ нэн даруй шалгаагүй, эсвэл хадгалах, тээвэрлэх журам зөрчсөнөөс доголдол гарсан бол шаардлага гаргах эрхээ алдана гэж хуульд заасан.",
      advice: "Дутуу, гэмтлийг авах өдөр, бусад доголдлыг тодорхой хоногийн дотор хэлэхээр засуулаарай.",
      text: (_, c) =>
        `${c.A.N} барааны тоо, гадна талын гэмтлийг хүлээн авах өдөр, бусад доголдлыг хүлээн авснаас хойш ____ хоногийн дотор мэдэгдэнэ. Хадгалах, тээвэрлэх журам зөрчсөнөөс үүссэн доголдлыг ${c.B.n} хариуцахгүй.`,
      law: ["255.1.2", "255.1.3"],
    },
  ],
  missing: {
    title: "Барааг яаж шалгаж авах, хэзээ гомдол гаргах нь бичигдээгүй",
    why: (c) =>
      buyer(c)
        ? "Бизнес эрхэлдэг худалдан авагч барааг авах үедээ нэн даруй шалгаагүй бол доголдлоор шаардлага гаргах эрхээ алдана гэж хуульд заасан. Яаж шалгаж, хэд хоногт хэлэхийг бичсэн бол ийм маргаан багасна."
        : "Баталгаат хугацаа ч заагаагүй бол бараа худалдан авагчийнх болсноос хойш зургаан сарын дотор илэрсэн доголдлоор шаардлага гаргаж болно гэж хуульд заасан. Дутуу, гэмтлийг хэзээ хэлэхийг бичсэн бол маргаан багасна.",
    text: (c) =>
      `${c.A.N} барааны тоо, гадна талын гэмтлийг хүлээн авах үедээ шалгаж, хүлээлцэх хуудсанд бичнэ. Хүлээн авах үед мэдэх боломжгүй байсан доголдлыг илрүүлснээс хойш 5 хоногийн дотор ${c.B.d} мэдэгдэнэ.`,
    law: ["255.1.2", "254.6"],
    words: ["шалга", "гомдол", "хүлээлц", "рекламац", "акт"],
  },
};

const WARRANTY: Topic = {
  id: "warranty",
  label: "Доголдолтой бараа",
  find: "What happens with defective, damaged or spoiled goods: exchange, repair, money back, a lower price, refusal of the whole delivery, who pays for it, or that the supplier does not answer for defects. One entry for each rule. The time for complaints belongs to accept; goods that are faultless but unsold or near their expiry date belong to returns.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Яах вэ",
      ask: "what the clause gives the buyer",
      options: [
        { id: "none", label: "Нийлүүлэгч хариуцахгүй", ask: "the supplier does not answer for defects, or defective goods are neither exchanged nor taken back" },
        { id: "swap", label: "Солино, засна", ask: "defective goods are exchanged or repaired" },
        { id: "more", label: "Үнийг нь буцаана, хасна", ask: "the buyer may also get the money back or a lower price" },
        { id: "lot", label: "Бүх ачилтыг буцаана", ask: "the buyer may refuse or return the whole delivery even if only a part of it is defective" },
      ],
    },
    { id: "who", kind: "who", label: "Зардлыг хэн төлөх", ask: "the party that pays for carrying back or exchanging defective goods; empty if the clause does not speak of these costs or only speaks of damage caused by the buyer" },
  ],
  note: "Баталгаат хугацаанд, хугацаа заагаагүй бол бараа худалдан авагчийнх болсноос хойш зургаан сарын дотор илэрсэн доголдлыг засуулах, солиулах, засах зардлаа төлүүлэх, эсвэл гэрээг цуцлахыг шаардаж болно. Хариуцлагаас чөлөөлөхөөр тохирч болох ч худалдагч доголдлыг зориуд нуусан бол тэр нь хүчингүй гэж хуульд заасан.",
  law: ["254.1", "254.6", "257.1"],
  also: "доголдол гологдол муудсан чанаргүй солих баталгаа",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "none"),
      title: "Доголдолтой барааг нийлүүлэгч хариуцахгүй гэжээ",
      explain:
        "Ингэж тохирч болно гэж хуульд заасан ч нийлүүлэгч доголдлыг зориуд нуусан бол тэр нь хүчингүй. Харин та барааг иргэдэд зардаг бол чанарын шаардлага хангаагүй барааг хэрэглэгчийн шаардлагаар буцаан авч, үнийг нь өгөх үүрэг танд үлдэнэ.",
      advice: "Доголдолтой барааг солих, эсвэл үнийг нь хасахаар засуулаарай.",
      text: (_, c) => `${c.B.N} доголдолтой барааг өөрийн зардлаар доголдолгүй бараагаар солино, эсхүл үнийг нь хасаж тооцно. Аль нэгийг нь ${c.A.n} сонгоно.`,
      law: ["257.1", "HEHT-12.5"],
    },
    {
      id: "cost",
      level: "care",
      when: (f, c) => buyer(c) && f.is("who", "a", "both"),
      title: (f) => (f.is("who", "both") ? "Доголдолтой барааг буцаах, солих зардлаас та ч төлөхөөр байна" : "Доголдолтой барааг буцаах, солих зардлыг та төлөхөөр байна"),
      explain: "Таны буруугаас болоогүй доголдлын төлөө танд зардал гарна. Доголдлыг арилгахтай холбоотой ачих, тээвэрлэх зэрэг зардлыг худалдагч хариуцна гэж хуульд заасан.",
      advice: "Энэ зардлыг нийлүүлэгч хариуцахаар засуулаарай. Дараагийн хүргэлтээр нь буцаавал нэмэлт зардал гарахгүй.",
      text: (_, c) => `Доголдолтой барааг буцаан авч, солихтой холбогдсон ачих, тээвэрлэх зардлыг ${c.B.n} хариуцна.`,
      law: ["253.2"],
    },
    {
      id: "lot",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("what", "lot"),
      title: "Хэсэг нь доголдолтой бол бүх барааг буцаахаар байна",
      explain: "Хэдхэн ширхэг нь гэмтэлтэй байхад бүх ачилт буцаж болзошгүй. Үүргийн гүйцэтгэлд ноцтой нөлөөлөхөөргүй бол нэг хэсэг нь доголдолтой барааг бүхэлд нь доголдолтой гэж үзэхгүй гэж хуульд заасан.",
      advice: "Зөвхөн доголдолтой хэсгийг нь буцаахаар засуулаарай.",
      text: (_, c) => `${c.A.N} зөвхөн доголдолтой хэсгийг нь буцаана. ${c.B.N} түүнийг доголдолгүй бараагаар солино, эсхүл үнийг нь хасаж тооцно.`,
      law: ["251.3"],
    },
  ],
  missing: {
    title: "Гэмтэлтэй, чанаргүй бараа ирвэл яах нь бичигдээгүй",
    why: (c) =>
      `Бичээгүй бол доголдолтой барааг засуулах, солиулах, засах зардлаа төлүүлэх, эсвэл гэрээг цуцлахыг худалдан авагч шаардаж болно гэж хуульд заасан. ${buyer(c) ? "Гэрээндээ бичүүлчихвэл солиулахад амар." : "Аль нь болохыг урьдчилж бичсэн бол маргаан багасна."}`,
    text: (c) => `${c.B.N} доголдолтой барааг мэдэгдсэнээс хойш ____ хоногийн дотор өөрийн зардлаар доголдолгүй бараагаар солино, эсхүл үнийг нь хасаж тооцно.`,
    law: ["254.1"],
    words: ["доголд", "гологдол", "гэмтэл", "чанаргүй", "баталгаа", "муудсан"],
  },
};

const RETURNS: Topic = {
  id: "returns",
  label: "Зарагдаагүй бараа",
  find: "Whether faultless goods that were not sold or used, or whose expiry date is near or past, may be given back or exchanged (буцаалт, үлдэгдэл бараа). One entry for each rule. Defective goods belong to warranty.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Буцааж болох эсэх",
      ask: "what the clause says",
      options: [
        { id: "none", label: "Буцааж авахгүй", ask: "goods that were sold to the buyer are not taken back or exchanged" },
        { id: "some", label: "Нөхцөлтэй, хязгаартай", ask: "they are taken back only under a limit: undamaged packing, a number of days before expiry, a share of the order, or within a stated time" },
        { id: "all", label: "Бүгдийг нь буцаана", ask: "all unsold or expired goods may be given back without such a limit" },
      ],
    },
  ],
  note: "Зарагдаагүй барааг буцаах тухай хуульд тусгайлан заагаагүй, гэрээгээр чөлөөтэй тохирно.",
  law: ["189.1"],
  also: "буцаах буцаалт зарагдаагүй үлдэгдэл хугацаа дуусах",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => buyer(c) && f.is("how", "none"),
      title: "Авсан барааг буцааж авахгүй гэжээ",
      explain: "Зарагдаагүй, хугацаа нь ойртсон барааны алдагдлыг та үүрнэ. Зарагдаагүй барааг буцаах тухай хуульд тусгайлан заагаагүй, гэрээгээр чөлөөтэй тохирно. Харин доголдолтой барааг солиулах, гэрээг цуцлахыг шаардаж болно гэж хуульд заасан.",
      advice: "Эхний захиалгаа бага хийж, юу зарагдахыг үзээрэй. Сав, баглаа нь бүтэн барааг хугацаа нь дуусахаас өмнө солиулж болохоор санал болгоорой.",
      text: (_, c) => `${c.A.N} зарагдаагүй, сав, баглаа нь бүтэн барааг хэрэглэж дуусах хугацаанаас нь 30-аас доошгүй хоногийн өмнө ${c.B.d} буцааж, эсхүл өөр бараагаар солиулж болно. Энэ заалт доголдолтой барааг буцаах эрхийг хязгаарлахгүй.`,
      law: ["189.1", "254.1"],
    },
    {
      id: "all",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("how", "all"),
      title: "Зарагдаагүй барааг хязгааргүй буцааж авахаар байна",
      explain: "Хэдийг захиалахаа худалдан авагч шийддэг ч зарагдаагүйн алдагдлыг та үүрнэ. Хугацаа нь дууссан, дахин зарж болохгүй бараа ч буцаж ирж болзошгүй. Үүнийг хуульд тусгайлан заагаагүй, гэрээгээр чөлөөтэй тохирно.",
      advice: "Буцаах барааны дээд хувь, үлдсэн байх хугацаа, сав, баглааны байдал, тээврийн зардлыг хэн төлөхийг бичүүлээрэй.",
      text: (_, c) =>
        `${c.A.N} тухайн сард авсан барааныхаа үнийн дүнгийн 5 хувиас ихгүйг, сав, баглаа нь бүтэн, хэрэглэж дуусах хугацаа нь 30-аас доошгүй хоног үлдсэн үед буцааж болно. Буцаах тээврийн зардлыг ${c.A.n} хариуцна.`,
      law: ["189.1"],
    },
  ],
  missing: {
    title: "Зарагдаагүй барааг буцааж болох эсэх нь бичигдээгүй",
    why: "Зарагдаагүй барааг буцаах тухай хуульд тусгайлан заагаагүй. Тиймээс хугацаа нь ойртсон, зарагдаагүй барааг буцаах бодолтой бол заавал гэрээндээ тохирч бичүүлээрэй.",
    text: (c) => `${c.A.N} зарагдаагүй, сав, баглаа нь бүтэн барааг хэрэглэж дуусах хугацаанаас нь 30-аас доошгүй хоногийн өмнө ${c.B.d} буцааж, эсхүл өөр бараагаар солиулж болно.`,
    law: ["189.1"],
    words: ["буцаа", "буцаалт", "зарагдаагүй", "борлогдоогүй", "үлдэгдэл бараа"],
    when: buyer,
  },
};

const EXCLUSIVE: Topic = {
  id: "exclusive",
  label: "Зөвхөн нэг талтай ажиллах",
  find: "A party may deal only with the other one: the buyer may not buy, sell or display goods of other suppliers or competitors, or the supplier may not sell its goods to other buyers (онцгой эрх, албан ёсны борлуулагч, өрсөлдөгчийн бараа). One entry for each bound party. What may be kept in a lent refrigerator or stand belongs to equipment.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг хориглосон",
      ask: "what is forbidden",
      options: [
        { id: "rival", label: "Худалдан авагч бусдаас бараа авахыг", ask: "the buyer may not buy, sell or display such goods of others, or must buy them only from this supplier" },
        { id: "others", label: "Нийлүүлэгч бусдад зарахыг", ask: "the supplier may not sell its goods to others, everywhere or in a named area" },
      ],
    },
  ],
  note: "Барааг бусдад худалдах, бусдаас авахыг хязгаарласан гэрээг нийтийн ашиг сонирхолд харшлах, эсвэл өрсөлдөөнийг хязгаарлах нөхцөл бүрдүүлэхээр бол хориглоно гэж хуульд заасан.",
  law: ["L12-11.2.2"],
  also: "онцгой эрх өрсөлдөгч зөвхөн бусдаас авах",
  rules: [
    {
      id: "rival",
      level: "care",
      when: (f) => f.is("what", "rival"),
      title: "Худалдан авагч өөр нийлүүлэгчийн бараа авахгүй байхаар бичигджээ",
      explain: (_, c) =>
        buyer(c)
          ? "Илүү хямд, эрэлттэй бараа гарсан ч авч чадахгүй болно. Бараагаа борлуулахдаа өрсөлдөгчийн барааг авахуулахгүй байх болзол тулгахыг хуулиар хориглосон."
          : "Бараагаа борлуулахдаа өрсөлдөгчийн барааг авахуулахгүй байх болзол тулгахыг хуулиар хориглож, зөрчсөн бизнес эрхлэгчийг торгохоор заасан. Худалдан авагч энэ нөхцөлийг тулгасан гэж үзвэл гомдол гаргаж болзошгүй.",
      advice: (_, c) =>
        buyer(c)
          ? "Энэ заалтыг хасуулахыг хүсээрэй. Болохгүй бол бусдаас үргэлжлүүлэн авах бараагаа гэрээнд нэрлэж бичүүлээрэй."
          : "Энэ заалтыг хасаж, оронд нь их авсан худалдан авагчид хөнгөлөлт үзүүлэх зэргээр сонирхуулаарай.",
      text: (_, c) => `${c.A.N} ижил төрлийн барааг бусад нийлүүлэгчээс чөлөөтэй худалдан авч, борлуулж болно.`,
      law: ["L12-12.1.7", "L12695-10.7#4"],
    },
    {
      id: "others",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("what", "others"),
      title: "Та бараагаа бусдад зарахгүй байхаар бичигджээ",
      explain: "Ганц худалдан авагчаас хамааралтай болно: тэр захиалгаа багасгавал орлого тань шууд буурна. Барааг бусдад худалдахыг хязгаарласан гэрээг нийтийн ашиг сонирхолд харшлах, эсвэл өрсөлдөөнийг хязгаарлах нөхцөл бүрдүүлэхээр бол хориглоно гэж хуульд заасан.",
      advice: "Хасуулахыг хүсээрэй. Үлдээх бол газар нутаг, хугацаа, хариуд нь тэр хэдийг авахыг тодорхой бичүүлээрэй.",
      text: (_, c) => `${c.B.N} бараагаа бусад худалдан авагчид чөлөөтэй худалдаж болно.`,
      law: ["L12-11.2.2"],
    },
  ],
};

const RESALE: Topic = {
  id: "resale",
  label: "Зарах үнэ, нутаг",
  find: "The supplier sets or limits the price at which the buyer resells the goods, or the area, shops or customers to which the buyer may resell them. One entry for each limit. The price the buyer itself pays belongs to price.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг тогтоосон",
      ask: "what is set",
      options: [
        { id: "price", label: "Зарах үнийг", ask: "the resale price, a lowest or highest resale price, or a ban on discounts" },
        { id: "area", label: "Хаана, хэнд зарахыг", ask: "the area, shops or customers" },
        { id: "advice", label: "Зөвхөн санал болгосон үнэ", ask: "only a recommended price that the buyer need not follow" },
      ],
    },
  ],
  note: "Давамгай байдалтай компани барааг дахин зарах үнэ, нутаг дэвсгэрийг тогтоож өгөхийг хуулиар хориглосон.",
  law: ["L12-7.1.6"],
  also: "зарах үнэ хямдрал жижиглэн үнэ нутаг дэвсгэр",
  rules: [
    {
      id: "price",
      level: "care",
      when: (f) => f.is("what", "price"),
      title: "Худалдан авагчийн зарах үнийг нийлүүлэгч тогтоохоор байна",
      explain: (_, c) =>
        `${buyer(c) ? "Зарах үнээ эрэлт, өрсөлдөөнд тааруулж өөрөө өөрчлөх боломжгүй болно." : "Энэ нөхцөл танд ч эрсдэлтэй."} Зах зээлд давамгай байдалтай, ерөнхийдөө гуравны нэг ба түүнээс дээшийг эзэлдэг компани барааг дахин зарах үнийг тогтоож өгөхийг хуулиар хориглосон. Бизнес эрхлэгчид өрсөлдөөнийг хязгаарлахаар үнэ хэлцэн тогтоохыг ч хориглосон.`,
      advice: (_, c) => (buyer(c) ? "Зарах үнээ өөрөө тогтоохоор засуулаарай. Нийлүүлэгч үнэ санал болгож болно, харин та түүнийг дагах үүрэггүй гэж бичүүлээрэй." : "Үнийг зөвхөн санал болгох хэлбэрээр бичиж, худалдан авагч дагах үүрэггүй гэдгийг тодруулаарай."),
      text: (_, c) => `${c.A.N} барааг бусдад худалдах үнээ өөрөө тогтооно. ${c.B.G} хэлсэн үнэ зөвхөн санал болно.`,
      law: ["L12-7.1.6", "L12-5.2", "L12-11.1.1"],
    },
    {
      id: "area",
      level: "care",
      when: (f) => f.is("what", "area"),
      title: "Барааг хаана, хэнд зарахыг нийлүүлэгч хязгаарлажээ",
      explain: (_, c) =>
        `${buyer(c) ? "Өөр газраас ирсэн захиалга, онлайн худалдаагаа алдаж болзошгүй." : "Энэ нөхцөл танд ч эрсдэлтэй."} Зах зээлд давамгай байдалтай компани барааг дахин зарах нутгийг тогтоож өгөх, бизнес эрхлэгчид өрсөлдөөнийг хязгаарлахаар зах зээлийг нутаг, худалдан авагчаар хуваахыг хуулиар хориглосон.`,
      advice: "Энэ хязгаарлалтыг хасах талаар ярилцаарай.",
      text: (_, c) => `${c.A.N} барааг хаана, хэнд худалдахаа өөрөө шийднэ.`,
      law: ["L12-7.1.6", "L12-11.1.2"],
    },
  ],
};

const FEES: Topic = {
  id: "fees",
  label: "Нэмэлт төлбөр, суутгал",
  find: "Money that one party takes from the other besides the price of the goods: a shelf or display fee (лангуу, тавиурын төлбөр), an entry fee, a share of marketing costs, a bonus or discount given back by turnover, or the right to deduct fines and claims from the payment by itself (суутгах). One entry for each. Costs of transport belong to delivery.",
  fields: [
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays it or receives less because of it" },
    {
      id: "what",
      kind: "choice",
      label: "Юуны мөнгө",
      ask: "what kind of payment",
      options: [
        { id: "fee", label: "Лангуу, сурталчилгааны төлбөр", ask: "a fee for shelf space, entry, display, advertising or promotion" },
        { id: "bonus", label: "Урамшуулал, буцаан олголт", ask: "a bonus, reward or discount given back by turnover" },
        { id: "cut", label: "Төлбөрөөс суутгах эрх", ask: "the right to deduct fines, losses or other claims from the payment without the other party's agreement" },
      ],
    },
    { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the percentage of the price or turnover" },
    { id: "sum", kind: "money", label: "Дүн", ask: "the fixed amount in төгрөг" },
  ],
  note: "Хугацаа нь болсон ижил төрлийн харилцан өрийг хооронд нь тооцож болно. Харилцан тооцохгүй гэж урьдчилж тохирсон бол тооцохгүй гэж хуульд заасан.",
  law: ["238.1", "238.8.1"],
  also: "лангуу тавиур сурталчилгаа бонус суутгал хасах",
  rules: [
    {
      id: "extra",
      level: "care",
      when: (f, c) => f.mine() && (f.is("what", "fee") || (!buyer(c) && f.is("what", "bonus"))),
      title: (f) => (f.is("what", "bonus") ? "Борлуулалтын дүнгээс урамшуулал олгохоор байна" : "Барааны үнээс гадна нэмэлт төлбөр танаас авахаар байна"),
      explain: (f, c) => {
        const rate = f.num("rate");
        const sum = f.num("sum");
        const size = rate ? `Жишээ нь 10 000 000 төгрөгийн барааны ${percent(String(rate))} хувь нь ${group(Math.round(rate * 100_000))} төгрөг. ` : sum ? `Гэрээнд ${group(sum)} төгрөг гэж бичсэн. ` : f.none("rate") && f.none("sum") ? "Хэмжээ нь энэ заалтад бичигдээгүй байна. " : "";
        return `${size}${buyer(c) ? "Энэ мөнгө барааны үнэ дээр нэмэгдэж байгаа тул нийт зардлаа тооцоорой." : "Энэ мөнгө ашгаас тань хасагдах тул барааны үнээ тогтоохдоо тооцоорой."}`;
      },
      advice: "Юуны төлөө, хэдийг, хэзээ төлөх, хариуд нь яг юу авахаа бичүүлээрэй. Бичээгүй нэмэлт төлбөр авахгүй гэж нэмүүлээрэй.",
      text: (f, c) =>
        `${f.is("what", "bonus") ? `${c.Me.N} тооцоо нийлсний дараа тухайн сарын барааны үнийн дүнгийн ____ хувийн урамшуулал олгоно.` : `${c.Me.N} ____________________ үйлчилгээнд сард ____________________ төгрөг төлнө.`} Энэ гэрээнд бичээгүй нэмэлт төлбөр, суутгал авахгүй.`,
    },
    {
      id: "cut",
      level: "care",
      when: (f) => f.mine() && f.is("what", "cut"),
      title: "Нөгөө тал танд төлөх мөнгөнөөс дангаараа суутгаж болохоор байна",
      explain: "Таны зөвшөөрөөгүй торгууль, гомдлын дүнг хасаад үлдсэнийг нь төлж болзошгүй. Хугацаа нь болсон ижил төрлийн харилцан өрийг хооронд нь тооцож болно, харин тооцохгүй гэж урьдчилж тохирч болно гэж хуульд заасан.",
      advice: "Зөвхөн хоёр тал дүнг нь бичгээр тохирсны дараа суутгахаар засуулаарай.",
      text: "Торгууль, хохирлын дүнг талууд бичгээр тохиролцсон, эсхүл шүүхийн шийдвэр гарсны дараа төлбөрөөс суутгана. Үүнээс өмнө харилцан тооцохгүй.",
      law: ["238.1", "238.8.1"],
    },
  ],
};

const LATE: Topic = {
  id: "late",
  label: "Төлбөр хоцорвол авах арга хэмжээ",
  find: "What the supplier may do when the buyer pays late, other than a penalty: stop deliveries, demand all debts at once, take the goods back. One entry for each measure. A penalty or fine belongs to penalty, ending the contract belongs to end.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Яах вэ",
      ask: "the measure",
      options: [
        { id: "stop", label: "Нийлүүлэлтийг зогсооно", ask: "further deliveries are stopped or refused" },
        { id: "all", label: "Бүх өрийг нэг дор нэхнэ", ask: "all debts, also those not yet due, become payable at once" },
        { id: "take", label: "Барааг буцааж авна", ask: "the supplier takes delivered goods back" },
      ],
    },
    {
      id: "grace",
      kind: "choice",
      label: "Сануулах эсэх",
      ask: "whether the buyer is first warned or gets more time",
      options: [
        { id: "now", label: "Шууд", ask: "at once after any delay, or without warning; if one sentence names several measures, its words about warning count for each of them" },
        { id: "warned", label: "Сануулж, хугацаа өгсний дараа", ask: "only after a notice or extra time" },
      ],
    },
  ],
  note: "Худалдан авагч төлөх үүргээ биелүүлэх хүртэл нийлүүлэгч барааг өгөхгүй байж болно гэж хуульд заасан.",
  law: ["215.1"],
  also: "хоцорвол зогсоох өр барааг буцааж авах",
  rules: [
    {
      id: "stop",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "stop") && !f.is("grace", "warned"),
      title: (f) => (f.is("grace", "now") ? "Төлбөр хоцорвол нийлүүлэлтийг сануулгагүй зогсоохоор байна" : "Төлбөр хоцорвол нийлүүлэлтийг зогсоохоор байна, сануулах нь бичигдээгүй"),
      explain: "Хэдхэн хоног хоцроход л бараа тасалдаж болзошгүй. Худалдан авагч төлөх үүргээ биелүүлэх хүртэл барааг өгөхгүй байж болно гэж хуульд заасан тул зогсоохыг нь болиулах хэцүү. Харин урьдчилж сануулахыг тохирч болно.",
      advice: "Зогсоохоосоо хэд хоногийн өмнө мэдэгдэхийг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} барааны үнийг хугацаанд нь төлөөгүй бол ${c.B.n} 3 хоногийн өмнө бичгээр мэдэгдэж, төлбөрийг бүрэн төлөх хүртэл дараагийн бараа нийлүүлэхээ зогсоож болно.`,
      law: ["215.1"],
    },
    {
      id: "all",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "all"),
      title: "Нэг төлбөр хоцорвол бүх өрийг нэг дор нэхэхээр байна",
      explain: "Хугацаа нь болоогүй барааны үнийг ч нэг дор төлөхөөр болж болзошгүй. Хугацаа нь тохирсон төлбөрийг ерөнхийдөө хугацаанаас нь өмнө нэхэх эрхгүй гэж хуульд заасан, харин энэ заалтаар та түүнийг зөвшөөрч байна.",
      advice: "Олон удаа хоцорсон, сануулсны дараа ч төлөөгүй үед л ингэж болохоор засуулаарай.",
      text: (_, c) => `${c.A.N} хоёр ба түүнээс олон удаагийн төлбөрөө төлөөгүй, бичгээр мэдэгдсэнээс хойш 10 хоногийн дотор ч төлөөгүй бол ${c.B.n} бусад төлбөрийг хугацаанаас нь өмнө шаардаж болно.`,
      law: ["208.4"],
    },
    {
      id: "take",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "take"),
      title: "Төлбөр хоцорвол өгсөн барааг буцааж авахаар байна",
      explain: "Лангуун дээрх бараа гэнэт хоосорч болзошгүй. Үнийг нь дараа төлөх барааны төлбөрийг төлөөгүй бол худалдагч гэрээнээс татгалзаж болно, тэгвэл талууд авсан бүх зүйлээ харилцан буцаана гэж хуульд заасан.",
      advice: "Урьдчилж сануулах, зөвхөн төлөгдөөгүй барааг авах, авсан барааныхаа үнийг өрөөс хасахыг бичүүлээрэй.",
      text: (_, c) =>
        `${c.A.N} төлбөрөө бичгээр мэдэгдсэнээс хойш 10 хоногийн дотор төлөөгүй бол ${c.B.n} зөвхөн үнэ нь төлөгдөөгүй, зарагдаагүй байгаа барааг буцаан авч болно. Буцаан авсан барааны үнийг өрөөс хасна.`,
      law: ["264.1"],
    },
  ],
  missing: {
    title: "Төлбөр хоцорвол нийлүүлэлтээ зогсоох нь бичигдээгүй",
    why: "Худалдан авагч төлөх үүргээ биелүүлэх хүртэл барааг өгөхгүй байж болно гэж хуульд заасан. Гэрээндээ бичээгүй бол таныг хоцорлоо гэж торгууль нэхэж, маргаж болзошгүй.",
    text: (c) =>
      `${c.A.N} барааны үнийг хугацаанд нь төлөөгүй бол ${c.B.n} урьдчилан мэдэгдэж, төлбөрийг бүрэн төлөх хүртэл дараагийн бараа нийлүүлэхээ зогсоож болно. Ингэж зогсоосон хугацаанд нийлүүлээгүйг хугацаа хэтрүүлсэнд тооцохгүй.`,
    law: ["215.1"],
    words: ["зогсоо", "түдгэлз"],
    when: (c) => !buyer(c) && onCredit(c),
  },
};

const OWNER: Topic = {
  id: "owner",
  label: "Бараа хэзээ худалдан авагчийнх болох",
  find: "When ownership of the goods passes to the buyer (өмчлөх эрх шилжих), and whether the buyer may sell them before paying. One entry.",
  fields: [
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ шилжих",
      ask: "when ownership passes",
      options: [
        { id: "paid", label: "Үнийг бүрэн төлсний дараа", ask: "only when the price is fully paid" },
        { id: "hand", label: "Барааг авмагц", ask: "when the goods are handed over" },
      ],
    },
    {
      id: "sell",
      kind: "choice",
      label: "Төлөхөөс өмнө зарах",
      ask: "whether the buyer may sell the goods before paying for them",
      options: [
        { id: "banned", label: "Болохгүй", ask: "selling or handing them to others before full payment is forbidden" },
        { id: "free", label: "Болно", ask: "selling in the usual course of business is allowed" },
      ],
    },
  ],
  note: "Өөрөөр тохироогүй бол барааг өгснөөр өмчлөх эрх нь худалдан авагчид шилжинэ. Үнийг бүрэн төлснөөр шилжинэ гэж тохирсон бол төлж дуустал бараа нийлүүлэгчийнх хэвээр байна гэж хуульд заасан.",
  law: ["111.1", "112.1"],
  also: "өмчлөх эрх эзэн",
  rules: [
    {
      id: "banned",
      level: "care",
      when: (f, c) => buyer(c) && f.is("sell", "banned"),
      title: "Үнийг нь төлж дуустал барааг зарж болохгүй гэжээ",
      explain: "Бараагаа зараад төлдөг бол энэ заалтыг өдөр бүр зөрчихөд хүрнэ. Үнийг бүрэн төлснөөр бараа худалдан авагчийнх болно гэж тохирч болно гэж хуульд заасан ч төлөхөөс өмнө ердийн худалдаагаар зарахыг зөвшөөрч бичиж болно.",
      advice: "Ердийн худалдаагаар зарж болно гэж нэмж бичүүлээрэй. Болохгүй бол барааг төлөөд л зараарай.",
      text: (_, c) => `Барааг өмчлөх эрх үнийг бүрэн төлснөөр ${c.A.d} шилжинэ. Үүнээс өмнө ${c.A.n} барааг ердийн худалдаагаар бусдад худалдаж болно.`,
      law: ["112.1", "189.1"],
    },
  ],
};

const EQUIPMENT: Topic = {
  id: "equipment",
  label: "Түр өгсөн хөргөгч, тавиур, сав",
  find: "Things lent together with the goods: a refrigerator, stand, dispenser, crates, bottles, pallets (хөргөгч, тавиур, сав, хайрцаг): what may be kept in them and what is paid if they are broken, lost or not given back. One entry for each rule.",
  fields: [
    { id: "who", kind: "who", label: "Хэн түр авсан", ask: "the party that received them and must give them back" },
    {
      id: "what",
      kind: "choice",
      label: "Юу гэж заасан",
      ask: "what the clause says",
      options: [
        { id: "full", label: "Эвдэрвэл бүтэн үнийг нь төлнө", ask: "if they are broken, lost or not given back, the new or full price or a fixed sum is paid, and nothing is said about wear or age" },
        { id: "only", label: "Зөвхөн нийлүүлэгчийн барааг тавина", ask: "only the supplier's goods may be kept in them" },
        { id: "back", label: "Бүрэн бүтэн буцаана", ask: "only that they are kept well and given back" },
      ],
    },
  ],
  note: "Авахдаа зураг дарж, байсан эвдрэл, сэвийг хүлээлцэх хуудсанд бичүүлээрэй. Буцааж өгөхдөө ч мөн адил.",
  also: "хөргөгч тавиур сав хайрцаг тоног төхөөрөмж эвдрэх",
  rules: [
    {
      id: "full",
      level: "care",
      when: (f) => f.mine() && f.is("what", "full"),
      title: "Түр өгсөн хөргөгч, тавиур, сав эвдэрвэл бүтэн үнийг нь төлөхөөр байна",
      explain: "Хуучин, өөрөө эвдэрсэн байсан ч шинийнх нь үнээр нэхэж болзошгүй.",
      advice: "Зөвхөн таны буруугаас гэмтсэн үед, хуучирсныг нь тооцож төлөхөөр засуулаарай. Авахдаа зураг дарж, байсан эвдрэлийг бичүүлээрэй.",
      text: (_, c) => `${c.Me.N} өөрийн буруугаас гэмтээсэн, алдсан тоног төхөөрөмж, савны засварын зардлыг, эсхүл элэгдлийг нь тооцсон үнийг төлнө. Ердийн элэгдэл, үйлдвэрийн гэмтлийг ${c.You.n} хариуцна.`,
    },
    {
      id: "only",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "only"),
      title: "Өгсөн хөргөгч, тавиурт зөвхөн нийлүүлэгчийн барааг тавихаар байна",
      explain: "Өөр бараа тавибал торгох, хөргөгчөө авах шалтаг болж болзошгүй. Энэ нь таныг бусдаас бараа авахыг хориглосон хэрэг биш гэдгийг тодруулах нь зүйтэй.",
      advice: "Бусад бараагаа тавих өөрийн хөргөгч, тавиуртай байгаарай. Өөр бараа тавибал юу болохыг асууж, гэрээнд бичүүлээрэй.",
      text: (_, c) => `${c.A.N} түр авсан хөргөгч, тавиурт зөвхөн ${c.B.G} барааг байрлуулна. Энэ нь ${c.A.n} бусад нийлүүлэгчийн барааг өөр газар байрлуулж, худалдахыг хязгаарлахгүй.`,
    },
  ],
};

const GUARANTEE: Topic = {
  id: "guarantee",
  label: "Өрийг хувиараа хариуцах",
  find: "A person, for example the owner or director, answers personally for the debts of a party (батлан даалт, хувиараа хариуцах, хамтран хариуцах). One entry.",
  fields: [
    { id: "who", kind: "who", label: "Аль талын өр", ask: "the party whose debts the person answers for" },
    { id: "sum", kind: "money", label: "Дээд хэмжээ", ask: "the highest amount in төгрөг the person answers for" },
  ],
  note: "Батлан даалтын гэрээг бичгээр байгуулж, батлан даагчийн хариуцах дээд хэмжээг түүнд заана. Батлан даагч тэр хэмжээгээр хариуцна гэж хуульд заасан.",
  law: ["459.1", "459.3", "460.4"],
  also: "захирал эзэн хувиараа батлан даах өөрийн хөрөнгө",
  rules: [
    {
      id: "person",
      level: "care",
      when: (f) => f.mine(),
      title: "Бизнесийн өрийг эзэн, захирал нь хувиараа хариуцахаар байна",
      explain: (f) =>
        `Бизнес өрөө хугацаанд нь төлөөгүй бол хувийн хөрөнгөөс нь нэхэж болзошгүй. Бусдын үүргийг өөрөө хариуцахаар баталсан хүн батлан даагч болно гэж хуульд заасан. Батлан даагчийн хариуцах дээд хэмжээг гэрээнд заана гэж мөн заасан.${f.num("sum") !== null ? ` Энд ${group(f.num("sum")!)} төгрөг гэж бичсэн.` : f.none("sum") ? " Энд тэр нь бичигдээгүй байна." : ""}`,
      advice: "Энэ заалтыг хасуулахыг хүсээрэй. Болохгүй бол хариуцах дээд дүн, хугацааг нь бичүүлж, гэр бүлээрээ ярилцсаны дараа гарын үсэг зураарай.",
      text: (_, c) => `Батлан даагч ${c.Me.G} энэ гэрээний өрийг ____________________ төгрөгөөс ихгүй хэмжээгээр, 20___ оны ___ сарын ___-ны өдөр хүртэл хариуцна.`,
      law: ["458.1", "459.3"],
    },
  ],
};

const FINE: Topic = {
  ...PENALTY,
  find: "A penalty, fine or late fee (алданги, торгууль, анз) that a party must pay for being late, for delivering too little or for breaking the contract. Make one entry for each amount and each paying party. A fine for not reaching a minimum quantity belongs to minimum; what is paid for a broken refrigerator or crate belongs to equipment.",
  also: "хоцрох хоцорвол дутуу нийлүүлэх торгох шийтгэл",
  rules: [
    ...PENALTY.rules!,
    {
      id: "sum",
      level: "care",
      when: (f) => f.mine() && f.is("form", "once") && f.num("sum") !== null,
      title: "Торгуулийг тогтмол дүнгээр бичжээ",
      explain: (f) => `Гэрээнд ${group(f.num("sum")!)} төгрөг гэж бичсэн. Анзын нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй гэж хуульд заасан. Жишээ нь гүйцэтгээгүй хэсэг нь 400 000 төгрөгийн үнэтэй бол хуулийн дээд хэмжээ 200 000 төгрөг.`,
      advice: "Тогтмол дүнгийн оронд хувиар бичүүлбэл бага захиалгад хэтэрхий их торгууль ногдохгүй.",
      text: (_, c) => `${c.Me.N} үүргээ гүйцэтгээгүй бол гүйцэтгээгүй үүргийнхээ үнийн дүнгийн 10 хувийн торгууль төлнө.`,
      law: ["232.4"],
    },
  ],
};

const ENDS: Topic = {
  ...between(END),
  find: "Who may end the contract (цуцлах, татгалзах) before its term, for what reason and with how much notice. Make one entry for each party and each reason. Cancelling a single order belongs to order, stopping deliveries because of late payment belongs to late, ending because a minimum is not reached belongs to minimum.",
};

/** Хугацаанаас өмнө гарахад төлөх мөнгө хэдэн хувь болохыг нэмж асууна */
const LEAVING: Topic = between({ ...LOCKED, fields: [...LOCKED.fields!, LEAVE_RATE], rules: [...LOCKED.rules!, COSTLY] });

const QUIET: Topic = {
  ...SILENCE,
  find: "Silence counts as consent, or a notice counts as received or accepted although the party did not answer. An order that counts as accepted without an answer belongs to order.",
  rules: SILENCE.rules!.map((r) => ({ ...r, law: ["42.9"] })),
};

/** Бизнес эрхлэгч мэдэх боломжтой байсан бэлэн нөхцөл гэрээний хэсэг болно (200.4): ерөнхий сэдвийн үг энд буруу ойлголт өгнө */
const PAPER: Topic = {
  ...ANNEX,
  rules: [
    {
      id: "read",
      level: "care",
      when: () => true,
      title: "Гэрээнд өөр бичиг дагалдана",
      explain: "Тэр бичигт бичсэн зүйл танд мөн үйлчилнэ. Бизнес эрхэлдэг хүн ажлынхаа онцлогоор мэдэх боломжтой байсан бэлэн нөхцөл гэрээний хэсэг болно гэж хуульд заасан. Тиймээс уншаагүй гэдэг шалтаг болохгүй байж болно.",
      advice: "Дагалдах бичиг бүрийг авч уншаад, гэрээндээ хавсаргуулаарай.",
      law: ["200.4"],
    },
  ],
  law: ["200.4"],
};

export const SUPPLY: CheckDef = {
  key: "supply",
  what: "Regular or one-off supply of goods for business: a producer, importer or wholesaler delivers goods to a shop, restaurant, company or organisation that resells or uses them, usually by orders, a price list and payment after delivery. Not a purchase for private use, not the supply of workers.",
  topics: [
    OBJECT,
    PAY,
    ORDER,
    MINIMUM,
    ALTER,
    HANDOVER,
    DELIVERY,
    RISK,
    ACCEPT,
    WARRANTY,
    RETURNS,
    EXCLUSIVE,
    RESALE,
    FEES,
    LATE,
    OWNER,
    EQUIPMENT,
    GUARANTEE,
    FINE,
    LENGTH,
    ENDS,
    LEAVING,
    between(FREED),
    FOREIGN,
    QUIET,
    PAPER,
  ],
  before: [
    {
      text: "Барааг иргэдэд зарах бол тохирлын гэрчилгээ, шошго, хэрэглэж дуусах хугацааг гэрээ хийхээсээ өмнө үзэж, хуулбарыг нь аваарай. Бараа аюулгүй байдал, заавал мөрдөх стандартын шаардлага хангасан байх үүргийг худалдагч ч хүлээнэ, ийм бараа нийлүүлэхээр нийлүүлэгчтэйгээ гэрээ байгуулсан байна гэж хуульд заасан.",
      law: ["HEHT-12.1", "HEHT-12.2"],
      only: "a",
    },
    { text: "Худалдан авагч бусад нийлүүлэгчдээ цагт нь төлдөг эсэхийг асууж мэдээрэй. Анхны захиалгуудыг бага хэмжээгээр, урьдчилж төлүүлж эхэлбэл эрсдэл багасна.", only: "b" },
    { text: "Бараа хүлээлцэх бүрд нэр, тоо, өдрийг бичсэн хуудсанд хоёр тал гарын үсэг зурж, нэг хувийг нь хадгалаарай. Дараа нь юу өгч, юу авснаа түүгээр нотолно." },
    {
      text: "Тооцоогоо сар бүр нийлж, хоёр тал гарын үсэг зураарай. Гэрээний өрийг нэхэх хугацаа ерөнхийдөө гурван жил, харин нөгөө тал өрөө хүлээн зөвшөөрвөл тэр хугацаа шинээр эхэлдэг гэж хуульд заасан.",
      law: ["75.2.1", "79.1", "79.7"],
    },
  ],
};
