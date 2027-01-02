import { ASSIGN, CURRENCY, END, LIABILITY, LOCKED, PRICE, REFUND, TERM } from "@/lib/geree/check/topics/general";
import { ARBITRATION, NOT, RAISED_FIELDS, ask, group, isA, ownRate, pct, tooMuch, under } from "@/lib/geree/check/topics/shared-c-loan";
import type { CheckCtx, CheckDef, Facts, Topic } from "@/lib/geree/check/types";

/**
 * Санхүүгийн түрээс, лизинг. `a` — түрээслэгч, `b` — түрээслүүлэгч. Санхүүгийн түрээсийн тухай хууль (L447), Иргэний хууль 312–317,
 * 317.1-ээр эд хөрөнгө хөлслөх журам (287–301). «Лизинг» нэртэй ч зээл, эсвэл хэсэгчлэн төлж худалдан авах гэрээ байх нь элбэг тул
 * `deal` сэдвээс эхэлж ялгана: тийм бол зөвхөн санхүүгийн түрээст хамаарах хориг гарахгүй.
 */
const lease = (c: CheckCtx) => c.found("deal").every((f) => f.is("form", "lease"));
const num = (f: Facts, id: string) => f.num(id) ?? 0;
/** Эд зүйлийн үнэ, нийт төлөх дүн өөр өөр мөрөнд байж болно: сэдвийн бүх заалтаас цуглуулна */
const most = (c: CheckCtx, id: string) => Math.max(0, ...c.found("price").map((f) => num(f, id)));
const ACT = "L447";

const DEAL: Topic = {
  id: "deal",
  label: "Ямар гэрээ болох",
  find: "What kind of deal the contract really is, from its first clauses: who owns the thing while it is being paid. One entry.",
  fields: [
    {
      id: "form",
      kind: "choice",
      label: "Эд зүйл хэнийх байх",
      ask: "the kind of deal",
      options: [
        { id: "lease", label: "Түрээслүүлэгчийнх хэвээр", ask: "financial leasing: the lessor buys the thing and stays its owner while the other party uses it and pays" },
        { id: "loan", label: "Мөнгө зээлж авна", ask: "a loan: the other party gets money or the seller is paid for it, it owns the thing itself and the thing is only pledged" },
        { id: "sale", label: "Хэсэгчлэн төлж худалдаж авна", ask: "a sale on instalments: the seller sells the thing and the price is paid in parts" },
      ],
    },
  ],
  note: "Санхүүгийн түрээсийн хугацаанд эд зүйлийн эзэн нь түрээслүүлэгч байна. Түрээслэгч түүнийг барьцаалахыг хуулиар хориглосон.",
  law: [`${ACT}-3.1`, `${ACT}-6.3`, `${ACT}-17.3`],
  also: "лизинг зээл худалдах түрээс",
  rules: [
    {
      id: "loan",
      level: "care",
      when: (f) => f.is("form", "loan"),
      title: "Нэр нь лизинг ч зээлийн гэрээ байж болохоор байна",
      explain: "Санхүүгийн түрээст эд зүйлийн эзэн нь түрээслүүлэгч байдаг. Мөнгө зээлж, эд зүйлийг өөрийн нэр дээр авч барьцаалсан бол зээлийн дүрэм үйлчилж болно. Жишээ нь банк, ББСБ-ын зээлд алданги, торгууль хэрэглэхгүй гэж хуульд заасан.",
      advice: "Зээлийн гэрээ мөн эсэхийг асуугаарай. Мөн бол зээлийн гэрээгээр дахин шалгуулаарай.",
      law: [`${ACT}-3.1`, `${ACT}-6.3`, "281.1", "452.2"],
    },
    {
      id: "sale",
      level: "care",
      when: (f) => f.is("form", "sale"),
      title: "Нэр нь лизинг ч хэсэгчлэн төлж худалдан авах гэрээ байж болно",
      explain: "Ийм гэрээнд бэлнээр төлөх дүн, хэсэгчлэн төлөх дүн, хугацаа, хүү, үнийг заавал бичнэ гэж хуульд заасан. Бичгээр хийгээгүй, эсвэл эдгээрийг бичээгүй бол худалдан авагч хүү төлөхгүй, зөвхөн үнийг нь төлнө.",
      advice: "Худалдах гэрээ мөн эсэхийг асуугаарай. Мөн бол худалдах, худалдан авах гэрээгээр дахин шалгуулаарай.",
      law: ["262.1", "263.1", "263.2", "263.4"],
    },
  ],
};

const OBJECT: Topic = {
  id: "object",
  label: "Юуг лизингээр авах",
  find: "The thing that is leased, with its name, maker, year, number and condition. One entry.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу болох",
      ask: "what is leased",
      options: [
        { id: "car", label: "Машин, техник", ask: "a car, a truck, a motorcycle or another vehicle" },
        { id: "machine", label: "Тоног төхөөрөмж", ask: "equipment, a machine, an appliance or another movable thing" },
        { id: "home", label: "Барилга, байр", ask: "a building, a flat or a room" },
        { id: "land", label: "Газар", ask: "land" },
      ],
    },
  ],
  note: "Гэрээнд эд зүйлийн нэр, үйлдвэрлэгч, үйлдвэрлэсэн огноо, техникийн үзүүлэлт, чанар, дагалдах зүйлийг бичнэ гэж хуульд заасан.",
  law: [`${ACT}-8.2.4`],
  also: "машин тоног төхөөрөмж марк арлын дугаар",
  rules: [
    {
      id: "land",
      level: "limit",
      when: (f, c) => lease(c) && f.is("what", "land"),
      title: "Газрыг лизингээр авч, өгч болохгүй",
      explain: "Газар, газрын хэвлий зэрэг байгалийн баялаг санхүүгийн түрээсийн зүйл байж болохгүй гэж хуульд заасан.",
      advice: "Газар бол өөр төрлийн гэрээ хийнэ. Гарын үсэг зурахаасаа өмнө хуульчаас асуугаарай.",
      law: [`${ACT}-6.2.1`],
    },
  ],
  missing: {
    title: "Ямар эд зүйл авах нь тодорхой бичигдээгүй",
    why: "Гэрээнд эд зүйлийн нэр, үйлдвэрлэгч, үйлдвэрлэсэн огноо, техникийн үзүүлэлт, чанарыг бичнэ гэж хуульд заасан. Бичээгүй бол өөр, эсвэл чанар муутай зүйл ирэхэд маргах хэцүү.",
    text: "Түрээсийн зүйлийн нэр, марк ____________________, үйлдвэрлэсэн он ____, арлын, эсхүл серийн дугаар ____________________, гүйлт, байдал ____________________.",
    law: [`${ACT}-8.2.4`],
    words: ["арлын", "сериал", "серийн", "марк", "загвар", "үйлдвэрлэсэн"],
  },
};

const TOTAL: Topic = {
  ...PRICE,
  label: "Нийт үнэ, төлбөр",
  find: "The total that the lessee pays over the whole contract, the price of the thing itself, and the instalments. One entry for each clause that names one of these sums; if several of them stand in the same segment, make one entry with a quote that holds them all.",
  fields: [
    { id: "total", kind: "money", label: "Нийт төлөх дүн", ask: "the total of all payments of the contract in төгрөг, interest included, if the contract states it" },
    { id: "cash", kind: "money", label: "Эд зүйлийн үнэ", ask: "the price of the thing itself in төгрөг, without interest" },
  ],
  note: "Гэрээний нийт үнэ нь эд зүйлийг авах зардал буюу түрээсийн төлбөр, түрээсийн хүүгээс бүрдэнэ гэж хуульд заасан.",
  law: [`${ACT}-7.1`, `${ACT}-7.1.1`, `${ACT}-7.1.2`],
  also: "үнэ төлбөр нийт урьдчилгаа",
  whole: [
    {
      id: "more",
      level: "care",
      when: (all, c) => (isA(c) && most(c, "cash") > 0 && most(c, "total") > most(c, "cash") ? all.filter((f) => num(f, "cash") > 0 || num(f, "total") > 0) : []),
      title: (_, c) => `Нийтдээ эд зүйлийн үнээс ${group(most(c, "total") - most(c, "cash"))} төгрөгөөр их төлнө`,
      explain: (_, c) =>
        `Эд зүйлийн үнэ ${group(most(c, "cash"))} төгрөг, нийт төлөх дүн ${group(most(c, "total"))} төгрөг. Өөрөөр хэлбэл үнэ дээр нь ${pct(((most(c, "total") - most(c, "cash")) / most(c, "cash")) * 100)} хувь нэмж төлнө.`,
      advice: "Бэлнээр, эсвэл банкны зээлээр авбал хэд болохтой харьцуулаарай. Даатгал, бүртгэлийн зардал энэ дүнд орсон эсэхийг ч асуугаарай.",
    },
  ],
  missing: {
    title: "Гэрээний нийт үнэ, төлбөр бичигдээгүй",
    why: "Санхүүгийн түрээсийн гэрээнд нийт үнэ, түрээсийн төлбөр, төлөх журам, хугацаа, эрт дуусвал яаж төлж дуусгахыг бичнэ гэж хуульд заасан. Үүнийг зөрчсөн гэрээ хүчин төгөлдөр бус.",
    text: "Гэрээний нийт үнэ ____________________ төгрөг. Үүнээс түрээсийн төлбөр ____________________ төгрөг, түрээсийн хүү ____________________ төгрөг. Төлбөрийг гэрээнд хавсаргасан хуваариар сар бүр төлнө.",
    law: ["313.2", "313.3"],
    words: ["төгрөг", "₮", "нийт үнэ"],
  },
};

const INTEREST: Topic = {
  id: "interest",
  label: "Лизингийн хүү",
  find: "The ordinary interest or margin of the leasing (түрээсийн хүү, лизингийн хүү): its rate and how it is counted. One entry. A higher interest for being late is another topic.",
  fields: [
    { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the rate in percent" },
    {
      id: "per",
      kind: "choice",
      label: "Ямар хугацаанд",
      ask: "the period for which this rate is charged",
      options: [
        { id: "month", label: "Сард", ask: "for each month" },
        { id: "year", label: "Жилд", ask: "for each year" },
        { id: "once", label: "Нийт хугацаанд нэг удаа", ask: "once for the whole contract" },
      ],
    },
    {
      id: "on",
      kind: "choice",
      label: "Юунаас бодох",
      ask: "the sum from which the interest is counted",
      options: [
        { id: "balance", label: "Үлдэгдлээс", ask: "the part that is not yet paid (үлдэгдэл)" },
        { id: "first", label: "Анхны бүтэн дүнгээс", ask: "always the first full sum, even after a part is paid" },
      ],
    },
  ],
  note: "Түрээсийн хүү нь гэрээний нийт үнийн нэг хэсэг гэж хуульд заасан.",
  law: [`${ACT}-7.1.2`],
  also: "хүү хувь",
  rules: [
    {
      id: "month",
      level: "care",
      when: (f, c) => isA(c) && ((f.is("per", "month") && num(f, "rate") >= 2) || (f.is("per", "year") && num(f, "rate") >= 24)),
      title: (f) => (f.is("per", "year") ? `Жилийн хүү ${pct(num(f, "rate"))} хувь: сард ойролцоогоор ${pct(num(f, "rate") / 12)} хувь` : `Сарын хүү ${pct(num(f, "rate"))} хувь: жилд ${pct(num(f, "rate") * 12)} хувь`),
      explain: (f) => (f.is("per", "year") ? `10 000 000 төгрөгт нэг жилд ${group(num(f, "rate") * 100_000)} төгрөгийн хүү гарна.` : `Хүүг сараар бичихэд бага харагддаг. 10 000 000 төгрөгт нэг сард ${group(num(f, "rate") * 100_000)} төгрөгийн хүү гарна.`),
      advice: "Банк, ББСБ-ын машин, тоног төхөөрөмжийн зээлийн хүүтэй жилээр нь харьцуулаарай.",
    },
    {
      id: "first",
      level: "care",
      when: (f, c) => isA(c) && f.is("on", "first"),
      title: "Хүүг үлдэгдлээс биш, анхны бүтэн дүнгээс бодохоор байна",
      explain: "Ихэнхийг нь төлсөн ч хүү тань багасахгүй. Жишээ нь 20 000 000 төгрөгт сарын 2 хувийн хүү 400 000 төгрөг. Хагасыг нь төлсний дараа үлдэгдлээс бодвол 200 000 төгрөг болно.",
      advice: "Хүүг үлдэгдлээс бодуулахаар засуулаарай. Болохгүй бол нийт төлөх дүнгээр нь өөр газрынхтай харьцуулаарай.",
      text: "Түрээсийн хүүг түрээсийн зүйлийн үнийн төлөгдөөгүй үлдэгдлээс тооцно.",
    },
    {
      id: "unit",
      level: "care",
      when: (f) => num(f, "rate") > 0 && f.none("per"),
      title: "Хүү сарынх уу, жилийнх үү гэдэг нь бичигдээгүй",
      explain: (f) => `Гэрээнд зөвхөн ${pct(num(f, "rate"))} хувь гэж бичсэн. Сарынх уу, жилийнх үү гэдгээс хамаарч төлөх хүү 12 дахин зөрнө.`,
      advice: "Хэдэн хувь, ямар хугацаанд гэдгийг хамт бичүүлээрэй.",
      text: "Түрээсийн хүү сард ____ хувь байна. Хүүг түрээсийн зүйлийн үнийн төлөгдөөгүй үлдэгдлээс тооцно.",
    },
  ],
};

const TERMS: Topic = {
  ...TERM,
  label: "Хугацаа, төлөх хуваарь",
  find: "How long the contract runs and the days on which the instalments are paid (төлбөрийн хуваарь). One entry.",
  note: "Түрээслэгч төлбөрөө эд зүйлийг хүлээн авсан үеэс, үйлдвэрлэлийн тоног төхөөрөмж бол үйлдвэрлэл эхэлсний дараа төлж эхлэх эрхтэй гэж хуульд заасан.",
  law: [`${ACT}-8.2.2`, `${ACT}-10.1.4`],
  also: "хугацаа хуваарь сар бүр график",
  missing: {
    title: "Хугацаа, төлөх хуваарь бичигдээгүй",
    why: "Санхүүгийн түрээсийн гэрээнд гэрээний хугацаа, түрээсийн төлбөрийг төлөх журам, хугацааг бичнэ гэж хуульд заасан. Төлөх журам, хугацааг бичээгүй бол ийм гэрээ хүчин төгөлдөр бус.",
    text: (c) => `Гэрээний хугацаа ____ сар байна. ${c.A.N} түрээсийн төлбөрийг сар бүрийн ___-ны өдөр, гэрээнд хавсаргасан хуваариар төлнө.`,
    law: [`${ACT}-8.2.2`, "313.2", "313.3"],
    words: ["хугацаа", "хуваарь", "сар бүр", "сарын"],
  },
};

const HANDOVER: Topic = {
  id: "handover",
  label: "Хүлээлгэж өгөх",
  find: "When, where and in what condition the thing is handed over to the lessee, and the day from which the instalments are paid if it is tied to that or named apart from it. One entry for each clause. The down payment is not an instalment.",
  fields: [
    {
      id: "pay",
      kind: "choice",
      label: "Сарын төлбөр эхлэх",
      ask: "when the instalments start",
      options: [
        { id: "before", label: "Хүлээж авахаас өмнө", ask: "the contract says that the instalments start before the thing is handed over, or no matter when it is handed over" },
        { id: "after", label: "Хүлээж авсны дараа", ask: "the instalments start after the thing is handed over" },
      ],
    },
  ],
  note: "Хүлээж авахдаа доголдолтой байвал буцаах, үнэгүй засуулах, иж бүрэн болгох, төлбөрийг бууруулахыг шаардаж болно. Захиалсан зүйл биш бол хүлээн авахаас татгалзаж болно.",
  law: [`${ACT}-10.1.5`, `${ACT}-10.1.6`],
  also: "хүлээн авах хүргэх акт",
  rules: [
    {
      id: "before",
      level: "care",
      when: (f, c) => isA(c) && lease(c) && f.is("pay", "before"),
      title: "Эд зүйлээ авахаас өмнө сарын төлбөр эхлэхээр байна",
      explain: "Хүргэлт удвал хэрэглээгүй хугацаандаа мөнгө төлнө. Түрээслэгч төлбөрөө түрээсийн зүйлийг хүлээн авсан үеэс төлж эхлэх эрхтэй гэж хуульд заасан.",
      advice: "Эхний төлбөрийн өдрийг хүлээлцсэн өдрөөс тоолуулахаар засуулаарай.",
      text: (_, c) => `${c.A.N} анхны төлбөрийг түрээсийн зүйлийг хүлээлцэх актаар хүлээн авснаас нэг сарын дараа төлнө.`,
      law: [`${ACT}-10.1.4`],
    },
  ],
  missing: {
    title: "Эд зүйлийг хэзээ, хаана хүлээлгэж өгөх нь бичигдээгүй",
    why: "Санхүүгийн түрээсийн гэрээнд эд зүйлийг шилжүүлэх өдөр, газар, журмыг бичнэ гэж хуульд заасан. Бичээгүй бол хоцорсон эсэх дээр маргаан гарна.",
    text: (c) => `${c.B.N} түрээсийн зүйлийг 20___ оны ___ сарын ___-ны өдрийн дотор ____________________ хаягт хүлээлгэн өгнө. Талууд гүйлт, байдал, дагалдах зүйлийг бичсэн, гэрэл зураг хавсаргасан хүлээлцэх акт үйлдэнэ.`,
    law: [`${ACT}-8.2.6`],
    words: ["хүлээлгэн өг", "хүлээн ав", "хүлээлц", "хүргэж өг", "шилжүүлж өг"],
  },
};

const OWNER: Topic = {
  id: "owner",
  label: "Өмчлөл хэзээ шилжих",
  find: "Who owns the thing when the contract ends, and on what condition the ownership passes to the lessee. One entry.",
  fields: [
    {
      id: "end",
      kind: "choice",
      label: "Хугацаа дуусахад",
      ask: "what happens to the ownership when everything is paid",
      options: [
        { id: "own", label: "Түрээслэгчийнх болно", ask: "it passes to the lessee once everything is paid, without another price" },
        { id: "buy", label: "Нэмж төлж авна", ask: "the lessee may get it, but must pay another price or must ask for it" },
        { id: "back", label: "Буцааж өгнө", ask: "the thing goes back to the lessor" },
      ],
    },
  ],
  note: "Өмчлөлийг шилжүүлэхээр гэрээнд заасан бол нөхцөлийг нь хангасны дараа түрээслүүлэгч саадгүй шилжүүлэх үүрэгтэй гэж хуульд заасан.",
  law: [`${ACT}-9.2.4`],
  also: "өмчлөх өмч нэр шилжүүлэх",
  rules: [
    {
      id: "buy",
      level: "care",
      when: (f, c) => isA(c) && f.is("end", "buy"),
      title: "Бүх төлбөрөө төлсний дараа эд зүйлийг авахдаа нэмж төлнө",
      explain: "Сар бүрийн төлбөрөө дуусгасан ч эд зүйл шууд таных болохгүй. Дараа нь хэдэн төгрөг төлж авахыг одооноос мэдэж байх хэрэгтэй.",
      advice: "Төлөх дүнг тоогоор, хугацааг нь өдрөөр бичүүлээрэй. Боломжтой бол сүүлийн төлбөрөөр шууд таных болохоор засуулаарай.",
      text: (_, c) => `${c.A.N} гэрээний нийт үнийг төлж дуусмагц түрээсийн зүйлийн өмчлөл нэмэлт төлбөргүйгээр түүнд шилжинэ.`,
      law: ["312.3", "312.4"],
    },
    {
      id: "back",
      level: "care",
      when: (f, c) => isA(c) && f.is("end", "back"),
      title: "Бүх төлбөрөө төлсөн ч эд зүйл танд үлдэхгүй",
      explain: "Хугацаа дуусахад эд зүйлийг буцааж өгнө. Өөрийн болгох гэж байгаа бол энэ гэрээ тохирохгүй.",
      advice: "Өөрийн болгох бол өмчлөл шилжих нөхцөлийг нэмүүлээрэй. Үгүй бол энгийн түрээсийн үнэтэй харьцуулаарай.",
      text: (_, c) => `${c.A.N} гэрээний нийт үнийг төлж дуусмагц түрээсийн зүйлийн өмчлөл нэмэлт төлбөргүйгээр түүнд шилжинэ.`,
      law: [`${ACT}-5.1.1`, "312.3"],
    },
  ],
  missing: {
    title: "Эд зүйл хэзээ таных болох нь бичигдээгүй",
    why: "Гэрээний хугацаанд эд зүйлийн эзэн нь түрээслүүлэгч байдаг. Өмчлөл шилжих нөхцөлийг бичээгүй бол бүгдийг төлсөн ч маргаан гарч болзошгүй.",
    text: (c) => `${c.A.N} гэрээний нийт үнийг төлж дуусмагц түрээсийн зүйлийн өмчлөл нэмэлт төлбөргүйгээр түүнд шилжинэ. ${c.B.N} шаардлагатай баримтыг 10 хоногийн дотор гаргаж өгнө.`,
    law: [`${ACT}-6.3`, `${ACT}-8.2.12`, `${ACT}-9.2.4`],
    words: ["өмчлөл", "өмчлөх", "өмч болно"],
    when: (c) => isA(c) && lease(c),
  },
};

const DEFECT: Topic = {
  id: "defect",
  label: "Доголдол, баталгаа",
  find: "Who answers if the thing is defective or the supplier does not deliver properly (доголдол, чанар, баталгаат хугацаа), and whether the lessee must go on paying then. One entry for each clause that decides one of these; if both stand in the same segment, make one entry with a quote that holds both.",
  fields: [
    {
      id: "who",
      kind: "choice",
      label: "Хэн хариуцах",
      ask: "who answers for defects",
      options: [
        { id: "lessor", label: "Түрээслүүлэгч", ask: "the lessor" },
        { id: "supplier", label: "Худалдагч, нийлүүлэгч", ask: "only the seller, maker or supplier; the lessee must claim from them" },
        { id: "none", label: "Түрээслүүлэгч хариуцахгүй", ask: "the lessor does not answer for defects, and nobody else is named" },
      ],
    },
    {
      id: "pay",
      kind: "choice",
      label: "Ийм үед төлбөр",
      ask: "what happens to the instalments while the thing is defective",
      options: [
        { id: "on", label: "Төлсөөр байна", ask: "the lessee must go on paying in any case" },
        { id: "stop", label: "Зогсох, буурах", ask: "the lessee may stop or reduce the payments" },
      ],
    },
  ],
  note: "Шаардлага хангаагүй зүйл шилжүүлбэл түрээслүүлэгч хөлслүүлэгчийн адил хариуцна. Нийлүүлэгч үүргээ зөрчсөнөөс гарсан хохирлыг ч гэрээнд өөрөөр заагаагүй, нийлүүлэгчийг түрээслэгч өөрөө сонгоогүй бол түрээслүүлэгч арилгана гэж хуульд заасан.",
  law: ["314.1", `${ACT}-13.3`],
  also: "доголдол эвдрэл чанар баталгаа нийлүүлэгч",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f) => f.is("who", "none"),
      title: "Доголдлыг түрээслүүлэгч хариуцахгүй гэжээ",
      explain: (_, c) =>
        `${ask(c, "Доголдолтой зүйл ирвэл хэнээс нэхэхээ мэдэхгүй үлдэж болзошгүй. ", "")}Санхүүгийн түрээст шаардлага хангаагүй зүйл шилжүүлсний хариуцлагыг түрээслүүлэгч хөлслүүлэгчийн адил хүлээнэ гэж хуульд заасан. Нийлүүлэгчийн зөрчлөөс гарсан хохирлыг ч гэрээнд өөрөөр заагаагүй, нийлүүлэгчийг түрээслэгч сонгоогүй бол түрээслүүлэгч арилгана. Түрээслүүлэгч доголдлыг мэдсээр байж санаатай дуугүй өнгөрсөн бол хариуцлагаас нь чөлөөлсөн тохиролцоо хүчин төгөлдөр бус.`,
      advice: (_, c) => ask(c, "Доголдлыг хэн арилгахыг нэрлүүлж, нийлүүлэгчээс шууд нэхэх эрхээ бичүүлээрэй.", "Мэдэж байгаа доголдлоо хүлээлгэж өгөхөөс өмнө бичгээр хэлээрэй."),
      text: (_, c) => `Түрээсийн зүйл доголдолтой бол ${c.A.n} худалдагч, нийлүүлэгчээс шууд шаардах эрхтэй. ${c.B.N} холбогдох гэрээ, баталгааны баримтыг өгч, доголдлыг арилгуулахад хамтран ажиллана.`,
      law: ["314.1", `${ACT}-13.3`, "300.1.1"],
    },
    {
      id: "supplier",
      level: "care",
      when: (f, c) => isA(c) && f.is("who", "supplier"),
      title: "Доголдлыг нийлүүлэгчээс өөрөө нэхэхээр байна",
      explain: "Түрээслэгч хохирлоо худалдагч, нийлүүлэгчээс шууд нэхэж болно. Ингэхэд тэдэнтэй хийсэн гэрээ, баталгааны баримт хэрэг болно.",
      advice: "Худалдах гэрээний хуулбар, баталгаат хугацааны хуудсыг нэхээрэй. Нийлүүлэгчийг хэн сонгосныг гэрээнд бичүүлээрэй.",
      text: (_, c) => `${c.B.N} түрээсийн зүйлийг худалдан авсан гэрээний хуулбар, баталгааны баримтыг ${c.A.d} өгнө. ${c.A.N} доголдлын талаарх шаардлагаа худалдагч, нийлүүлэгчид шууд гаргана.`,
      law: [`${ACT}-10.1.3`, `${ACT}-8.2.5`, `${ACT}-8.4`],
    },
    {
      id: "on",
      level: "care",
      when: (f, c) => isA(c) && f.is("pay", "on"),
      title: "Эд зүйл ажиллахгүй байсан ч төлбөрөө төлсөөр байхаар байна",
      explain: "Санхүүгийн түрээст түрээслүүлэгч үүргээ биелүүлээгүй бол төлбөрөө түр зогсоож, доголдолтой зүйл хүлээж авсан бол төлбөрийг бууруулахыг шаардаж болно гэж хуульд заасан. Эд зүйлтэй холбоотой өөрийн шаардлагаа төлбөртэйгөө тооцуулах эрхийг хязгаарласан нөхцөл хүчин төгөлдөр бус. Харин өөрийн буруугаас эвдэрсэн бол төлбөр зогсохгүй.",
      advice: "Таны буруугүйгээр ажиллахгүй болсон хугацаанд төлбөр зогсохоор засуулаарай.",
      text: (_, c) => `${c.A.G} буруугүйгээр түрээсийн зүйлийг ашиглах боломжгүй болсон хугацаанд төлбөр тооцохгүй.`,
      law: [`${ACT}-10.1.5`, `${ACT}-10.1.7`, `${ACT}-13.2`, "289.2.1", "292.5", "317.1"],
    },
  ],
  missing: {
    title: "Эд зүйл доголдолтой бол хэн хариуцах нь бичигдээгүй",
    why: "Шаардлага хангаагүй зүйл шилжүүлбэл түрээслүүлэгч хөлслүүлэгчийн адил хариуцна гэж хуульд заасан. Харин нийлүүлэгчийг та өөрөө сонгосон бол нийлүүлэгчийн зөрчлөөс гарсан хохирлыг хэн арилгах дээр маргаан гарч болзошгүй.",
    text: (c) => `Түрээсийн зүйл доголдолтой бол ${c.B.n} 10 хоногийн дотор үнэ төлбөргүй засуулах, эсхүл солих арга хэмжээ авна.`,
    law: ["314.1", `${ACT}-13.3`],
    words: ["доголдол", "баталгаат", "чанарын"],
    when: (c) => isA(c) && lease(c),
  },
};

const REPAIR: Topic = {
  id: "repair",
  label: "Засвар, үйлчилгээ",
  find: "Who pays for repairs, service and maintenance of the thing during the contract. One entry.",
  fields: [{ id: "who", kind: "who", label: "Хэн хариуцах", ask: "the party that pays for repairs and maintenance; both if it is shared" }],
  note: "Гэрээнд өөрөөр заагаагүй бол засвар, үйлчилгээг түрээслүүлэгч хийнэ гэж хуульд заасан.",
  law: ["288.1.3", "317.1"],
  also: "засвар үйлчилгээ тос сэлбэг",
  rules: [
    {
      id: "mine",
      level: "care",
      when: (f, c) => isA(c) && f.is("who", "a"),
      title: "Засвар, үйлчилгээг та хариуцахаар байна",
      explain: "Санхүүгийн түрээсийн гэрээнд өөрөөр заагаагүй бол засвар, үйлчилгээг түрээслүүлэгч хийдэг ч ийнхүү тохирч болно. Том эвдрэл гарвал сарын төлбөр дээрээ нэмж мөнгө олох болно.",
      advice: "Баталгаат хугацаанд гарсан эвдрэл, үйлдвэрийн доголдлыг та хариуцахгүй гэдгийг бичүүлээрэй. Заавал тодорхой газар засуулах бол үнийг нь асуугаарай.",
      text: (_, c) => `${c.A.N} өдөр тутмын засвар, үйлчилгээг хариуцна. Үйлдвэрийн доголдол, баталгаат хугацаанд хамаарах засварыг ${c.A.n} хариуцахгүй.`,
      law: ["288.1.3", `${ACT}-8.2.7`],
    },
  ],
};

const RISK: Topic = {
  id: "risk",
  label: "Эд зүйл эвдэрч, алдагдвал",
  find: "Who bears the loss if the thing is damaged, destroyed or stolen after it was handed over. One entry.",
  fields: [
    {
      id: "bears",
      kind: "choice",
      label: "Түрээслэгч юу хариуцах",
      ask: "what the lessee must pay for",
      options: [
        { id: "all", label: "Шалтгаан харгалзахгүй бүгдийг", ask: "every damage and loss whatever the cause, also a disaster or another person's fault" },
        { id: "fault", label: "Өөрийн буруугаас гарсныг", ask: "only damage and loss that the lessee causes" },
      ],
    },
  ],
  note: "Хүлээж авснаас хойш эвдсэн, гэмтээсэн, алдсан, зөвшөөрөлгүй өөрчилсөн, өөр зориулалтаар ашигласнаас гарсан хохирлыг түрээслэгч хариуцна. Энэ нь төлбөрөө зогсоох шалтгаан болохгүй гэж хуульд заасан.",
  law: [`${ACT}-13.1`, `${ACT}-13.2`],
  also: "эвдрэх осол хулгай устах хохирол",
  rules: [
    {
      id: "all",
      level: "care",
      when: (f, c) => isA(c) && f.is("bears", "all"),
      title: "Таны буруугүй хохирлыг ч танаар төлүүлэхээр байна",
      explain: "Гамшиг, бусдын буруутай ослоос болсон ч та эд зүйлгүй үлдээд төлбөрөө үргэлжлүүлж төлөх болж болзошгүй. Түрээслэгчид учруулсан хохирлоос нь илүүг төлөх үүрэг болгосон тохиролцоо хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Зөвхөн өөрийн буруугаас гарсан хохирлыг хариуцахаар засуулаарай. Бусад тохиолдолд даатгалаас нөхөхөөр тохироорой.",
      text: (_, c) => `${c.A.N} зөвхөн өөрийн буруугаас үүссэн эвдрэл, гэмтэл, алдагдлын хохирлыг хариуцна. Бусад тохиолдолд хохирлыг даатгалын нөхөн төлбөрөөс барагдуулна.`,
      law: ["300.1.3", "317.1"],
    },
  ],
};

const INSURANCE: Topic = {
  id: "insurance",
  label: "Даатгал",
  find: "The thing must be insured, who pays for the insurance, and whether the insurance company is fixed. One entry.",
  fields: [
    { id: "who", kind: "who", label: "Хураамжийг хэн төлөх", ask: "the party that pays the insurance premium" },
    {
      id: "firm",
      kind: "choice",
      label: "Компанийг хэн сонгох",
      ask: "whether the insurance company is fixed",
      options: [
        { id: "named", label: "Түрээслүүлэгч заасан", ask: "the contract names the insurance company, or the lessor chooses it" },
        { id: "free", label: "Түрээслэгч сонгоно", ask: "the lessee may choose the insurance company" },
      ],
    },
  ],
  note: "Түрээсийн зүйлийг талууд тохиролцож даатгуулж болно гэж хуульд заасан.",
  law: [`${ACT}-18.3`],
  also: "даатгал даатгуулах хураамж каско",
  rules: [
    {
      id: "pay",
      level: "care",
      when: (f, c) => isA(c) && f.is("who", "a"),
      title: "Даатгалын хураамжийг та төлөхөөр байна",
      explain: (f) => `Хураамж сарын төлбөр дээр нэмэгдэнэ.${f.is("firm", "named") ? " Компанийг нь түрээслүүлэгч заасан тул хямдыг нь сонгоход хүндрэлтэй." : ""}`,
      advice: "Жилд хэдэн төгрөг болох, ямар тохиолдлыг даатгахыг асуугаарай. Эд зүйл бүрэн устаж, алдагдвал нөхөн төлбөрөөр үлдсэн өрийг хааж, илүүг нь танд өгөхөөр бичүүлээрэй.",
      text: (_, c) => `Түрээсийн зүйл бүрэн устсан, эсхүл алдагдсан бол даатгалын нөхөн төлбөрийг ${c.A.G} үлдсэн төлбөрт тооцож, илүү гарсан хэсгийг ${c.A.d} олгоно.`,
    },
  ],
};

const FEES: Topic = {
  id: "fees",
  label: "Нэмэлт шимтгэл, зардал",
  find: "A fee or cost on top of the instalments and the interest: for the application, for the contract, registration, a GPS device, every month. One entry per fee. Insurance, repairs, a penalty and the cost of paying early are other topics." + NOT,
  fields: [
    { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the fee as a percentage; empty if it is a fixed sum" },
    { id: "sum", kind: "money", label: "Тогтсон дүн", ask: "the fee as a fixed sum in төгрөг; empty if it is a percentage" },
  ],
  note: "Гэрээний нийт үнэ нь эд зүйлийг авах, хүргэх, ашиглалтад оруулах зардал, түрээсийн хүүгээс бүрдэнэ гэж хуульд заасан.",
  law: [`${ACT}-7.1`, `${ACT}-7.1.1`, `${ACT}-7.1.2`],
  also: "шимтгэл хураамж зардал нэмэлт",
  rules: [
    {
      id: "extra",
      level: "care",
      when: (_, c) => isA(c),
      title: "Сарын төлбөрөөс гадна шимтгэл, зардал төлөхөөр байна",
      explain: (f) => `${num(f, "rate") ? `10 000 000 төгрөгийн ${pct(num(f, "rate"))} хувь нь ${group(num(f, "rate") * 100_000)} төгрөг. ` : ""}Ийм төлбөр нэмэгдэх тусам лизинг тань хүүгээр нь тооцсоноос илүү үнэтэй болно.`,
      advice: "Нийт үнэд орсон эсэхийг асууж, давхардсан бол хасуулаарай. Бүх төлбөрийг нэмсэн нийт дүнг гэрээнд бичүүлээрэй.",
      text: (_, c) => `${c.A.N} гэрээний нийт үнэд бичсэнээс өөр шимтгэл, зардал төлөхгүй.`,
    },
  ],
};

const RAISED: Topic = {
  id: "increased",
  label: "Нэмэгдүүлсэн хүү",
  find: "A higher interest for being late (нэмэгдүүлсэн хүү). One entry. A daily penalty called алданги or торгууль is another topic.",
  fields: RAISED_FIELDS,
  also: "хоцрох нэмэгдүүлсэн хүү",
  rules: [
    {
      id: "high",
      level: "care",
      when: (f, c) => {
        const own = ownRate(f, c.found("interest"));
        return isA(c) && (tooMuch(f) || (own !== null && own.over !== false));
      },
      title: (f, c) => (tooMuch(f) || ownRate(f, c.found("interest"))?.over ? "Хоцорвол өндөр хүү нэмж төлөхөөр байна" : "Хоцорвол нэмэгдүүлсэн хүү төлөхөөр байна"),
      explain: "Банк, зээлийн байгууллагын зээлд нэмэгдүүлсэн хүү үндсэн хүүгийн 20 хувиас хэтрэхгүй гэж хуульд заасан. Санхүүгийн түрээст ийм хязгаар тусгайлан бичээгүй ч тохиролцохдоо жишиг болгож болно.",
      advice: "Үндсэн хүүгийн 20 хувиас хэтрүүлэхгүй байхыг санал болгоорой. Үүн дээр алданги давхар бодох эсэхийг ч асуугаарай.",
      text: (_, c) => `${c.A.N} төлбөрөө хоцроовол хэтэрсэн хугацаанд үндсэн хүүгийн 20 хувиас хэтрэхгүй хэмжээний нэмэгдүүлсэн хүү төлнө.`,
      law: ["452.2"],
    },
  ],
};

const TAKE: Topic = {
  id: "take",
  label: "Эд зүйлийг буцааж авах",
  find: "When the lessor may take the thing back during the contract, after how many days of delay, with how much notice, and whether the lessee gets it again after paying. One entry for each reason; a separate clause about notice or about giving it back is an entry of its own.",
  fields: [
    {
      id: "ground",
      kind: "choice",
      label: "Ямар үед",
      ask: "the reason",
      options: [
        { id: "late", label: "Төлбөр хоцорвол", ask: "an instalment is late or not paid" },
        { id: "other", label: "Бусад шалтгаанаар", ask: "another reason, for example the thing is given to somebody else or used in another way" },
      ],
    },
    { id: "late", kind: "count", unit: "хоног", label: "Хэд хоног хоцорвол", ask: "the number of days of delay after which it may be taken (one missed monthly instalment is 30, three are 90; 0 if from the first day)" },
    { id: "notice", kind: "count", unit: "хоног", label: "Урьдчилж мэдэгдэх хоног", ask: "days of notice before it is taken; 0 only if the contract says that no notice is given" },
    {
      id: "after",
      kind: "choice",
      label: "Төлбөрөө төлвөл",
      ask: "what happens if the lessee then pays what is due",
      options: [
        { id: "back", label: "Буцааж өгнө", ask: "the thing is given back" },
        { id: "kept", label: "Буцааж өгөхгүй", ask: "the thing is not given back" },
      ],
    },
  ],
  note: "Түрээсийн төлбөрийг гурван удаа дараалан төлөөгүй, эд зүйлийг зөвшөөрөлгүй бусдад шилжүүлсэн, өөр зориулалтаар ашигласан гэх мэт үед түрээслүүлэгч урьдчилж мэдэгдээд түр буцаан авч болно. Гэрээгээр өөр тохиолдол нэмж болно.",
  law: [`${ACT}-15.1`, `${ACT}-15.1.1`, `${ACT}-15.1.4`, `${ACT}-15.1.5`],
  also: "буцаан авах хураах булааж авах төлөхгүй бол",
  rules: [
    {
      id: "silent",
      level: "limit",
      when: (f, c) => lease(c) && f.num("notice") === 0,
      title: "Эд зүйлийг урьдчилж мэдэгдэхгүйгээр авахаар байна",
      explain: "Түрээслүүлэгч түрээсийн зүйлийг урьдчилан мэдэгдсэний үндсэн дээр буцаан авна гэж хуульд заасан. Гэрээг цуцлах бол энэ тухайгаа мөн нөгөө талдаа мэдэгдэнэ.",
      advice: (_, c) => ask(c, "Хэд хоногийн өмнө, ямар хаягаар мэдэгдэхийг бичүүлээрэй.", "Урьдчилж мэдэгдэх хугацаа, аргыг нэмээрэй."),
      text: (_, c) => `${c.B.N} түрээсийн зүйлийг буцаан авахаас 10-аас доошгүй хоногийн өмнө ${c.A.d} бичгээр мэдэгдэж, зөрчлийг арилгах боломж олгоно.`,
      law: [`${ACT}-15.1`, `${ACT}-16.2`],
    },
    {
      id: "soon",
      level: "care",
      when: (f, c) => isA(c) && lease(c) && f.is("ground", "late") && under(f, "late", 60) && !(f.none("late") && f.is("after", "back", "kept")),
      title: "Нэг төлбөр хоцроход ч эд зүйлийг авч болохоор байна",
      explain: "Хуульд түрээсийн төлбөрийг гурван удаа дараалан төлөөгүй үед түр буцаан авч болно гэж нэрлэсэн. Гэрээгээр өөр тохиолдол нэмж болдог тул энэ заалт үйлчилж болно.",
      advice: "Гурван удаа дараалан төлөөгүй бол гэж засуулаарай. Хоцрохоор болбол урьдчилж хэлж, хуваариа өөрчлөх хүсэлтээ бичгээр өгөөрэй.",
      text: (_, c) => `${c.A.N} түрээсийн төлбөрийг гурван удаа дараалан төлөөгүй бол ${c.B.n} 10-аас доошгүй хоногийн өмнө бичгээр мэдэгдэж, түрээсийн зүйлийг түр буцаан авч болно.`,
      law: [`${ACT}-15.1.4`, `${ACT}-15.1.5`],
    },
    {
      id: "kept",
      level: "care",
      when: (f, c) => lease(c) && f.is("after", "kept"),
      title: "Хоцорсон төлбөрөө төлсөн ч эд зүйлийг буцааж өгөхгүй гэжээ",
      explain: "Буцаан авсан шалтгаан арилмагц түрээслүүлэгч эд зүйлийг буцааж өгч, гэрээг үргэлжлүүлнэ гэж хуульд заасан. Буцааж өгөөгүй бол түрээслэгч хохирлоо нэхэж болно. Гэрээг бүр мөсөн цуцалсан бол өөр журам үйлчилнэ.",
      advice: (_, c) => ask(c, "Төлбөрөө төлвөл хэд хоногийн дотор буцааж өгөхийг бичүүлээрэй.", "Төлбөрөө төлсөн бол буцааж өгөх хугацааг бичээрэй."),
      text: (_, c) => `${c.A.N} хугацаа хэтэрсэн төлбөрөө төлсөн өдрөөс хойш 3 хоногийн дотор ${c.B.n} түрээсийн зүйлийг буцаан өгч, гэрээг үргэлжлүүлнэ.`,
      law: [`${ACT}-15.2`, `${ACT}-15.3`],
    },
  ],
  missing: {
    title: "Эд зүйлийг ямар үед буцааж авах нь бичигдээгүй",
    why: "Түрээсийн зүйлийг буцаан авах нөхцөл, журмыг гэрээнд бичнэ гэж хуульд заасан. Бичээгүй ч төлбөрийг гурван удаа дараалан төлөөгүй гэх мэт үед урьдчилж мэдэгдээд түр буцаан авч болно.",
    text: (c) => `${c.A.N} түрээсийн төлбөрийг гурван удаа дараалан төлөөгүй бол ${c.B.n} 10-аас доошгүй хоногийн өмнө бичгээр мэдэгдэж, түрээсийн зүйлийг түр буцаан авч болно. Төлбөрийг төлсөн даруй түрээсийн зүйлийг буцаан өгнө.`,
    law: [`${ACT}-8.2.9`, `${ACT}-15.1`, `${ACT}-15.1.4`, `${ACT}-15.2`],
    words: ["буцаан ав", "буцааж ав", "хураан ав", "хурааж ав"],
    when: lease,
  },
};

const LOCK: Topic = {
  id: "lock",
  label: "GPS, алсаас түгжих",
  find: "The lessor may follow where the thing is (GPS, байршил хянах), or stop or lock it from a distance. One entry for each." + NOT,
  fields: [
    {
      id: "act",
      kind: "choice",
      label: "Юу хийх",
      ask: "what the lessor may do",
      options: [
        { id: "track", label: "Байршлыг хянах", ask: "follow its location" },
        { id: "lock", label: "Алсаас унтрааж, түгжих", ask: "stop, switch off or lock it from a distance" },
      ],
    },
  ],
  also: "gps байршил түгжих унтраах",
  rules: [
    {
      id: "lock",
      level: "care",
      when: (f, c) => isA(c) && f.is("act", "lock"),
      title: "Машин, төхөөрөмжийг алсаас унтрааж, түгжихээр байна",
      explain: "Явж байхад, эсвэл яаралтай хэрэгтэй үед унтарвал аюултай. Санхүүгийн түрээсийн зүйлийг буцаан авахаас өмнө урьдчилж мэдэгдэнэ гэж хуульд заасан тул түгжихийн өмнө ч мэдэгдэхээр тохирвол дээр.",
      advice: "Зөвхөн зогсож байх үед, хэд хоногийн өмнө мэдэгдсэний дараа түгжихээр засуулаарай.",
      text: (_, c) => `${c.B.N} түрээсийн зүйлийг алсаас түгжих бол ${c.A.d} 3-аас доошгүй хоногийн өмнө бичгээр мэдэгдэнэ. Хөдөлгөөнд байгаа үед түгжихийг хориглоно.`,
      law: [`${ACT}-15.1`],
    },
    {
      id: "track",
      level: "care",
      when: (f, c) => isA(c) && f.is("act", "track"),
      title: "Байршлыг тань хянахаар байна",
      explain: "Хүний байршил хувийн мэдээлэлд хамаарна. Ямар зорилгоор, хэдий хугацаанд ашиглах, хэнд дамжуулахыг танилцуулж, зөвшөөрөл авна гэж хуульд заасан.",
      advice: "Зөвхөн эд зүйл алдагдсан, эсвэл төлбөр удаан хоцорсон үед харахаар, гэрээ дуусахад төхөөрөмжийг нь салгахаар засуулаарай.",
      text: (_, c) => `${c.B.N} түрээсийн зүйлийн байршлыг зөвхөн алдагдсан, эсхүл буцаан авах үндэслэл бүрдсэн үед шалгана. Байршлын мэдээллийг бусдад дамжуулахгүй.`,
      law: ["L16390288615991-4.1.11", "L16390288615991-8.1", "L16390288615991-8.2.1", "L16390288615991-8.2.4", "L16390288615991-8.2.6"],
    },
  ],
};

const SETTLE: Topic = {
  id: "settle",
  label: "Цуцлахад үлдсэн төлбөр",
  find: "What the lessee must still pay if the contract is ended early because of the lessee. One entry. What happens to money that is already paid is another topic.",
  fields: [
    {
      id: "pays",
      kind: "choice",
      label: "Юу төлөх",
      ask: "what the lessee must still pay",
      options: [
        { id: "both", label: "Эд зүйлээ өгөөд, үлдсэн бүх төлбөрийг ч", ask: "the thing is taken back and all remaining instalments must be paid too, without taking off the value of the thing" },
        { id: "late", label: "Хоцорсон төлбөр, хохирлыг", ask: "only the overdue instalments, the damage or the difference after the value of the thing is taken off" },
      ],
    },
  ],
  note: "Түрээслэгчийн буруугаас гэрээ эрт дуусвал нэхэх дүнг эд зүйлийн элэгдлийг тооцсон үнэ, төлөөгүй төлбөр, хэмнэгдсэн бусад зардлыг харгалзаж тогтооно гэж хуульд заасан.",
  law: ["315.1", `${ACT}-16.4`],
  also: "цуцлах үлдэгдэл бүгдийг төлөх хохирол",
  rules: [
    {
      id: "both",
      level: "care",
      when: (f) => f.is("pays", "both"),
      title: "Эд зүйлийг буцааж авсан ч үлдсэн бүх төлбөрийг нэхэхээр байна",
      explain: (_, c) =>
        `Санхүүгийн түрээст нэхэх дүнг эд зүйлийн элэгдлийг тооцсон үнэ, төлөөгүй төлбөр, хэмнэгдсэн зардлыг харгалзаж тогтооно гэж хуульд заасан. Ийм гэрээнд учруулсан хохирлоос илүүг төлөхөөр үүрэг болгосон тохиролцоо хүчин төгөлдөр бус. ${ask(c, "Буцааж өгсөн эд зүйлийн үнийг хасахгүй бол та эд зүйлээ ч, мөнгөө ч алдана.", "Ийм заалтад тулгуурлан бүтэн дүнг нэхвэл маргаан гарна.")}`,
      advice: (_, c) => ask(c, "Буцааж өгсөн эд зүйлийн үнийг өрөөс хасахаар засуулаарай.", "Буцааж авсан эд зүйлийн үнийг хасаж тооцохоор засаарай."),
      text: (_, c) => `Гэрээ ${c.A.G} буруугаас хугацаанаас өмнө дуусгавар болбол буцаан авсан түрээсийн зүйлийн элэгдлийг тооцсон үнийг ${c.A.G} үлдсэн төлбөрөөс хасаж тооцно.`,
      law: ["315.1", `${ACT}-16.4`, "300.1.3", "317.1"],
    },
  ],
};

const PAID: Topic = {
  ...REFUND,
  label: "Төлсөн мөнгө, урьдчилгаа",
  find: "What happens to the down payment (урьдчилгаа) and the instalments already paid if the contract ends early or the thing is taken back: kept, given back or counted.",
  note: "Гэрээ эрт дуусвал төлсөн мөнгө, буцааж өгсөн эд зүйлийн үнийг хоёуланг нь тооцоонд оруулаарай. Нийт үнийн 50 буюу түүнээс дээш хувийг төлсөн байхад эд зүйл хэнд үлдэх талаар маргаан гарвал гэрээнд өөрөөр заагаагүй бол шүүх, эсвэл арбитр шийднэ.",
  law: [`${ACT}-16.3`, `${ACT}-16.4`],
  also: "урьдчилгаа буцаах төлсөн мөнгө",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => isA(c) && f.mine() && f.is("back", "never"),
      title: "Урьдчилгаа, төлсөн мөнгийг буцаахгүй гэжээ",
      explain: "Эд зүйлээ ч, төлсөн мөнгөө ч алдаж болзошгүй. Санхүүгийн түрээс түрээслэгчийн буруугаас эрт дуусвал нэхэх дүнг эд зүйлийн элэгдлийг тооцсон үнийг харгалзаж тогтооно гэж хуульд заасан. Түрээслүүлэгчийн буруугаас болж гэрээнээс татгалзвал талууд авсан зүйл, олсон ашгаа харилцан буцаана.",
      advice: "Гэрээ эрт дуусвал яаж тооцоо нийлэхийг бичүүлээрэй. Ихэнхийг нь төлсөн бол энэ нь бүр ч чухал.",
      text: (_, c) => `Гэрээ хугацаанаас өмнө дуусгавар болбол талууд төлсөн дүн, буцаан авсан түрээсийн зүйлийн элэгдлийг тооцсон үнэ, төлөөгүй төлбөрөөр тооцоо нийлж, ${c.B.n} илүү төлсөн дүнг 10 хоногийн дотор ${c.A.d} буцаан өгнө.`,
      law: ["315.1", `${ACT}-16.2`, `${ACT}-16.4`, "205.1"],
    },
    ...REFUND.rules!.filter((r) => r.id === "noTerm"),
  ],
  missing: {
    title: "Гэрээ эрт дуусвал төлсөн мөнгө яах нь бичигдээгүй",
    why: "Урьдчилгаа, сар бүрийн төлбөрөө төлж яваад гэрээ цуцлагдвал яаж тооцоо нийлэх нь тодорхойгүй. Гэрээ эрт дуусвал үнийг төлж дуусах журмыг бичнэ гэж хуульд заасан.",
    text: (c) => `Гэрээ хугацаанаас өмнө дуусгавар болбол талууд төлсөн дүн, буцаан авсан түрээсийн зүйлийн элэгдлийг тооцсон үнэ, төлөөгүй төлбөрөөр тооцоо нийлж, ${c.B.n} илүү төлсөн дүнг 10 хоногийн дотор ${c.A.d} буцаан өгнө.`,
    law: ["313.2", `${ACT}-16.4`],
    words: ["буцаан олг", "буцаан өгөх", "буцаан төл", "буцаагдахгүй", "буцаахгүй", "үл буцаан"],
    when: (c) => isA(c) && lease(c),
  },
};

const EARLY: Topic = {
  id: "early",
  label: "Хугацаанаас өмнө төлөх",
  find: "Whether and how the lessee may pay everything before the term and become the owner. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж бичсэн",
      ask: "what the contract says about paying early",
      options: [
        { id: "banned", label: "Болохгүй", ask: "it is not allowed" },
        { id: "fee", label: "Болно, гэхдээ нэмж төлнө", ask: "it costs a fee or a fine" },
        { id: "full", label: "Болно, гэхдээ бүх хүүг төлнө", ask: "the interest of the whole term must still be paid" },
        { id: "free", label: "Чөлөөтэй", ask: "it is allowed without extra cost, or only notice is needed" },
      ],
    },
    { id: "rate", kind: "percent", label: "Нэмж төлөх хувь", ask: "the fee for paying early, as a percentage" },
  ],
  note: "Өмчлөл нь түрээслэгчид шилжих гэрээ бол үнийг хугацаанаас өмнө төлж, өөрийн болгох хүсэлт гаргаж болно. Түрээслүүлэгч бичгээр, эсвэл цахимаар хариу өгнө гэж хуульд заасан.",
  law: [`${ACT}-10.1.2`, `${ACT}-10.3`],
  also: "эрт төлөх хугацаанаас өмнө хаах",
  rules: [
    {
      id: "banned",
      level: "care",
      when: (f) => f.is("how", "banned"),
      title: "Хугацаанаас өмнө төлж, өөрийн болгохыг хориглосон байна",
      explain: "Өмчлөл нь түрээслэгчид шилжих санхүүгийн түрээс бол үнийг хугацаанаас өмнө төлж авах хүсэлт гаргах эрхтэй, түрээслүүлэгч хариу өгнө гэж хуульд заасан. Хориглосон заалттай ч хүсэлтээ бичгээр өгч үзэж болно.",
      advice: (_, c) => ask(c, "Эрт төлж болохоор, хүүг зөвхөн төлсөн өдөр хүртэл бодохоор засуулаарай.", "Хүсэлтийг яаж шийдвэрлэхийг бичээрэй."),
      text: (_, c) => `${c.A.N} гэрээний үлдсэн үнийг хугацаанаас өмнө төлж, түрээсийн зүйлийг өмчлөлдөө шилжүүлэн авч болно. Хүүг бүрэн төлсөн өдөр хүртэл тооцно.`,
      law: [`${ACT}-10.1.2`, `${ACT}-10.3`],
    },
    {
      id: "full",
      level: "care",
      when: (f, c) => isA(c) && f.is("how", "full"),
      title: "Эрт төлсөн ч бүх хугацааны хүүг төлөхөөр байна",
      explain: "Хугацаанаас нь өмнө төлөөд хэмнэх зүйл гарахгүй.",
      advice: "Хүүг төлсөн өдөр хүртэл л бодохоор засуулаарай.",
      text: (_, c) => `${c.A.N} үлдсэн үнийг хугацаанаас өмнө төлбөл хүүг бүрэн төлсөн өдөр хүртэл тооцно.`,
    },
    {
      id: "fee",
      level: "care",
      when: (f, c) => isA(c) && f.is("how", "fee"),
      title: "Эрт төлбөл нэмж мөнгө авахаар байна",
      explain: (f) => `${num(f, "rate") ? `10 000 000 төгрөгийг эрт төлөхөд ${pct(num(f, "rate"))} хувь нь ${group(num(f, "rate") * 100_000)} төгрөг болно. ` : ""}Энэ дүнг эрт төлөөд хэмнэх хүүтэйгээ харьцуулж үзээрэй.`,
      advice: "Энэ төлбөрийг хасуулахыг хүсээрэй.",
      text: (_, c) => `${c.A.N} үлдсэн үнийг хугацаанаас өмнө нэмэлт төлбөргүйгээр төлж болно.`,
    },
  ],
  missing: {
    title: "Эрт төлж болох эсэх нь бичигдээгүй",
    why: "Гэрээ хугацаанаас өмнө дуусвал үнийг төлж дуусах журмыг гэрээнд бичнэ гэж хуульд заасан. Бичүүлбэл эрт төлөх үед хүүг яаж бодох нь маргаангүй болно.",
    text: (c) => `${c.A.N} гэрээний үлдсэн үнийг хугацаанаас өмнө төлж, түрээсийн зүйлийг өмчлөлдөө шилжүүлэн авч болно. Хүүг бүрэн төлсөн өдөр хүртэл тооцно.`,
    law: ["313.2", `${ACT}-10.1.2`],
    words: ["хугацаанаас өмнө төл", "хугацаанаас нь өмнө төл", "урьдчилан төл", "эрт төл"],
    when: (c) => isA(c) && lease(c),
  },
};

const STAY: Topic = {
  ...LOCKED,
  find: "A clause that says that a party has no right to end or leave the contract early. Money that is lost, kept or still to be paid when the contract ends early is another topic.",
  fields: [{ id: "who", kind: "who", label: "Хэнд хамаатай", ask: "the party that may not leave" }],
  rules: LOCKED.rules!.filter((r) => r.id === "banned").map((r) => ({ ...r, when: (f: Facts) => f.mine() })),
};

const USE: Topic = {
  id: "use",
  label: "Ашиглахад тавьсан хязгаар",
  find: "Limits on how the thing may be used: no other driver, no subletting, no changes, no sale or pledge, not outside a certain area, inspections by the lessor. One entry for each limit.",
  note: "Эд зүйлийг зөвшөөрөлгүй бусдад шилжүүлэх, хийцийг нь өөрчлөх, өөр зориулалтаар ашиглахаас гарсан хохирлыг түрээслэгч хариуцна. Түрээслэгч түүнийг барьцаалахыг хуулиар хориглосон.",
  law: [`${ACT}-13.1`, `${ACT}-17.3`, "289.1.3"],
  also: "ашиглах хориглох жолооч бусдад өгөх",
};

const SURETY: Topic = {
  id: "surety",
  label: "Батлан даагч, хамтран төлөгч",
  find: "Another person who answers for the payments: a guarantor (батлан даагч) or a co-lessee or joint debtor (хамтран түрээслэгч, хамтран үүрэг гүйцэтгэгч). One entry for each.",
  fields: [
    {
      id: "role",
      kind: "choice",
      label: "Ямар үүрэгтэй",
      ask: "what the contract calls this person",
      options: [
        { id: "surety", label: "Батлан даагч", ask: "a guarantor (батлан даагч)" },
        { id: "co", label: "Хамтран төлөгч", ask: "a co-lessee or joint debtor" },
      ],
    },
    { id: "max", kind: "money", label: "Хариуцах дээд дүн", ask: "the highest sum in төгрөг for which this person answers, if the contract names it" },
  ],
  note: "Түрээслүүлэгч барьцаа, батлан даалт, баталгаа авч болно. Ийм гэрээг тусад нь хуульд заасан журмаар хийж, лизингийн гэрээнд хавсаргана.",
  law: [`${ACT}-18.1`, `${ACT}-18.2`, `${ACT}-8.6`],
  also: "батлан даагч хамтран баталгаа",
  rules: [
    {
      id: "max",
      level: "care",
      when: (f) => f.is("role", "surety") && f.none("max"),
      title: "Батлан даагчийн хариуцах дээд дүн бичигдээгүй",
      explain: (_, c) => `Батлан даагчийн хариуцлагын дээд хэмжээг батлан даалтын гэрээнд заана гэж хуульд заасан. Бичээгүй бол ${ask(c, "таны төлөө батлан дааж байгаа хүн хэдийг хариуцахаа мэдэхгүй үлдэнэ.", "хэдийг шаардаж болох дээр маргаан гарна.")}`,
      advice: "Батлан даагчтай бичгээр тусдаа гэрээ хийж, дээд дүнг тоогоор бичээрэй.",
      text: "Батлан даагч энэ гэрээний дагуу нийт ____________________ төгрөгөөс хэтрэхгүй хэмжээнд хариуцлага хүлээнэ.",
      law: ["459.1", "459.3", "460.4"],
    },
    {
      id: "co",
      level: "care",
      when: (f, c) => isA(c) && f.is("role", "co"),
      title: "Хамтран төлөгч бүх өрийг хариуцна",
      explain: "Хамтран үүрэг хүлээсэн хүмүүсийн аль нэгээс нь бүх өрийг шаардаж болно гэж хуульд заасан. Эд зүйлийг нэг нь хэрэглэсэн ч нөгөө нь бүтэн дүнг төлөх болж болзошгүй.",
      advice: "Хамтран төлөгчид энэ эрсдэлийг урьдчилж хэлээрэй. Хэн хэдийг төлөхөө хоорондоо бичгээр тохироорой.",
      law: ["242.1", "242.3"],
    },
  ],
};

const HANDS: Topic = {
  ...ASSIGN,
  find: "A party may hand over the contract, its duties, the ownership of the thing or its right to collect the money to a third party. Using the thing by another person is another topic.",
  note: "Түрээслүүлэгч эрх, үүргээ, эсвэл эд зүйлийн өмчлөлийг шилжүүлэхдээ түрээслэгчид урьдчилж бичгээр мэдэгдэнэ, шинэ эзэн нь гэрээг хэвээр үргэлжлүүлнэ. Түрээслэгч шилжүүлэх бол урьдчилж зөвшөөрөл авна гэж хуульд заасан.",
  law: [`${ACT}-12.1`, `${ACT}-12.2`, `${ACT}-12.3`],
  rules: [
    {
      id: "free",
      level: "care",
      when: (f) => f.theirs() && !f.mine() && f.is("consent", "free"),
      title: "Нөгөө тал гэрээг танаас асуухгүйгээр өөр хүнд шилжүүлж болно",
      explain: (_, c) =>
        ask(
          c,
          "Санхүүгийн түрээст түрээслүүлэгч танаас зөвшөөрөл авахгүй ч урьдчилж бичгээр мэдэгдэнэ гэж хуульд заасан. Эд зүйлийн шинэ эзэн нь гэрээг анхны нөхцөлөөр нь үргэлжлүүлэх үүрэгтэй.",
          "Санхүүгийн түрээст түрээслэгч гэрээг бусдад шилжүүлэх бол түрээслүүлэгчээс урьдчилж бичгээр зөвшөөрөл авна гэж хуульд заасан.",
        ),
      advice: (_, c) => ask(c, "Урьдчилж мэдэгдэх хоногийг бичүүлээрэй. Мэдэгдэл ирсэн ч шинэ дансанд мөнгө шилжүүлэхийн өмнө түрээслүүлэгчээс өөрөөс нь лавлаарай.", "Зөвхөн таны бичгээр өгсөн зөвшөөрлөөр шилжүүлэхээр засаарай."),
      text: (_, c) =>
        ask(
          c,
          `${c.B.N} гэрээгээр хүлээсэн эрх, үүргээ бусдад шилжүүлэх бол ${c.A.d} 30 хоногийн өмнө бичгээр мэдэгдэнэ. Гэрээний нөхцөл өөрчлөгдөхгүй.`,
          `${c.A.N} гэрээгээр хүлээсэн эрх, үүргээ ${c.B.G} урьдчилан бичгээр өгсөн зөвшөөрөлгүйгээр бусдад шилжүүлэхгүй.`,
        ),
      law: [`${ACT}-12.1`, `${ACT}-12.2`, `${ACT}-12.3`],
    },
  ],
};

const PLEDGED: Topic = {
  id: "pledged",
  label: "Түрээслүүлэгч эд зүйлийг барьцаалах",
  find: "The lessor may pledge the leased thing to a bank or another person. One entry." + NOT,
  note: "Түрээслүүлэгч эд зүйлийг түрээслэгчийн бичгээр өгсөн зөвшөөрлөөр барьцаалж болно. Барьцаагаар эзэмшил нь шилжсэн ч шинэ эзэмшигч лизингийн гэрээг үргэлжлүүлнэ гэж хуульд заасан.",
  law: [`${ACT}-17.1`, `${ACT}-17.2`],
  also: "барьцаалах банк",
  rules: [
    {
      id: "risk",
      level: "care",
      when: (_, c) => isA(c) && lease(c),
      title: "Таны ашиглаж байгаа эд зүйлийг өөр газар барьцаалахаар байна",
      explain: "Түрээслүүлэгч ингэхэд таны бичгээр өгсөн зөвшөөрөл шаардлагатай гэж хуульд заасан. Энэ гэрээнд гарын үсэг зурснаар та зөвшөөрч байж болзошгүй.",
      advice: "Хасуулаарай. Болохгүй бол төлбөрөө төлж дуусахад барьцаанаас чөлөөлж өгөхийг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} түрээсийн зүйлийг барьцаалах бол ${c.A.G} тухай бүр бичгээр өгсөн зөвшөөрлийг авна. ${c.A.N} гэрээний нийт үнийг төлж дуусмагц түрээсийн зүйлийг барьцаанаас чөлөөлж шилжүүлнэ.`,
      law: [`${ACT}-17.1`, `${ACT}-17.2`],
    },
  ],
};

const FOREIGN: Topic = {
  ...CURRENCY,
  law: ["L484-4.1", "L484-4.4"],
  rules: [
    {
      id: "foreign",
      level: "care",
      when: () => true,
      title: "Төлбөр гадаад валюттай холбоотой байна",
      explain: (_, c) =>
        `Банк, ББСБ-ын зээл, түүнтэй адилтгах үйлчилгээг гадаад валютаар тохирч болно. Бусад үед Монголбанкны зөвшөөрөлгүйгээр үнийг гадаад валютаар тогтоохыг хуулиар хориглосон. ${ask(c, "Орлого тань төгрөгөөр байвал ханш өсөх бүрд төлөх дүн тань өснө.", "Аль тохиолдолд хамаарахаа урьдчилж шалгаарай.")}`,
      advice: (_, c) => ask(c, "Төгрөгөөр бичүүлэхийг хүсээрэй. Үгүй бол ханш 10 хувиар өсөхөд сарын төлбөр хэд болохыг тооцоорой.", "Төгрөгөөр тогтоосон нь маргаангүй."),
      text: "Гэрээний нийт үнэ, сар бүрийн төлбөрийг төгрөгөөр тогтоож, төгрөгөөр төлнө.",
      law: ["L484-4.1", "L484-4.4"],
    },
  ],
};

export const LEASING: CheckDef = {
  key: "leasing",
  what: "Financial leasing (санхүүгийн түрээс, лизинг) of a car, a machine or another thing: one party buys it, the other uses it and pays in instalments.",
  topics: [
    DEAL,
    OBJECT,
    TOTAL,
    INTEREST,
    TERMS,
    HANDOVER,
    OWNER,
    DEFECT,
    REPAIR,
    RISK,
    INSURANCE,
    FEES,
    RAISED,
    TAKE,
    LOCK,
    SETTLE,
    PAID,
    EARLY,
    STAY,
    USE,
    SURETY,
    HANDS,
    PLEDGED,
    FOREIGN,
    { ...END, find: "Who may end the contract (цуцлах, татгалзах) before its term, for what reason and with how much notice. Make one entry for each party and each reason. Taking the thing back for a time is another topic." },
    {
      ...LIABILITY,
      find: "A clause that frees a party from paying for damage or for breaking the contract, limits how much it pays, or puts every risk on the other party. Defects of the leased thing, and damage to it or its loss, are other topics.",
    },
    ARBITRATION,
  ],
  before: [
    { text: "Урьдчилгаа, сарын төлбөр, даатгал, шимтгэлийг бүгдийг нь нэмээд, эд зүйлийг бэлнээр авах үнэтэй харьцуулаарай.", only: "a" },
    { text: "Эд зүйлийг хүлээж авахаасаа өмнө шалгаж, гүйлт, эвдрэл, дагалдах зүйлийг бичсэн акт үйлдэж, зургийг нь аваарай. Доголдолтой бол засуулах, буцаахыг шаардаж болно.", law: [`${ACT}-10.1.5`], only: "a" },
    { text: "Түрээслүүлэгчийн худалдагчтай хийсэн гэрээний хуулбарыг аваарай. Тэр гэрээ лизингийн гэрээний салшгүй хэсэг болдог бөгөөд баталгаат засвар нэхэхэд хэрэг болно.", law: [`${ACT}-8.4`], only: "a" },
    { text: "Эд зүйл барьцаанд байгаа эсэх, бичиг баримт нь хэний нэр дээр байгааг шалгаарай.", only: "a" },
    { text: "Лизингийн компани төлбөрийн тань мэдээллийг зөвшөөрөл авсан эсэхээс үл хамааран Монголбанкны мэдээллийн санд өгдөг. Хоцорвол дараа нь зээл авахад хүндрэлтэй болж болзошгүй.", law: ["L9175-28.2"], only: "a" },
    { text: "Түрээсийн зүйл, түүнтэй холбоотой эрхээ бүртгүүлж болно. Ингэвэл бусдын шаардлагаас хамгаалахад дөхөм.", law: [`${ACT}-19.1`, "L11220-3.2"], only: "b" },
    { text: "Хоцролт гарвал мэдэгдлээ бичгээр өгч, хүргэсэн баримтаа хадгалаарай. Эд зүйлийг буцаан авахаас өмнө урьдчилж мэдэгдэх шаардлагатай.", law: [`${ACT}-15.1`], only: "b" },
  ],
};
