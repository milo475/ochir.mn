import { mnt, percent } from "@/lib/bichuuleh/text";
import { END, LOCKED, PENALTY, PRICE, REFUND, STANDARD, TERM } from "@/lib/geree/check/topics/general";
import { giver, over, says } from "@/lib/geree/check/topics/shared-c-agent";
import type { CheckCtx, CheckDef, Facts, Rule, Topic } from "@/lib/geree/check/types";

/**
 * Зуучлалын гэрээ (Иргэний хууль 410–414). `a` — зуучлуулж байгаа хүн, `b` — зуучлагч.
 *  - 5 хувийн хязгаар (411.3) онцгой эрхийн зүйлд, «зуучлагчийн тусламжгүйгээр өөрөө гэрээ байгуулбал» гэсний дараа бий. Тэр тохиолдолд нь
 *    хязгаар гэж хэлнэ (`own.cap`). Ердийн хөлсөнд хамаарах эсэхийг хоёр янзаар уншиж болох тул `price.high` нь анхааруулга.
 *  - Хөлс авах эрх хэзээ үүсэхийг хууль зөвхөн зээлд заасан (412.4), бусдад нь талууд тохирно.
 *  - 413 дугаар зүйл зөвхөн худалдааны зуучлагчид; үл хөдлөхөд хамаарахгүй (413.2).
 *  - Гадаадад ажилд, сургуульд зуучлах нь өөр багц (`abroad`).
 */
const trade = (c: CheckCtx) => says(c, "object", "what", "home", "goods");
const loan = (c: CheckCtx) => says(c, "object", "what", "loan");
const job = (c: CheckCtx) => says(c, "object", "what", "job");
/** Хөлс нь үнийн зөрүү бол дүн, хувь, төлөх өдөр тусад нь бичигдэхгүй */
const margin = (c: CheckCtx) => says(c, "diff", "who", "broker");
/** Хөлсийг зөвхөн нөгөө тал төлнө, эсвэл үнэгүй */
const free = (c: CheckCtx) => says(c, "price", "free", "yes");
/** Өөр зуучлагчаар үйлчлүүлэхгүй гэж тохирсон */
const only = (c: CheckCtx) => says(c, "exclusive", "how", "only");
/** 100 сая төгрөгийн гэрээнд хэдэн төгрөг болох */
const of100 = (f: Facts, field: string) => mnt(over(f, field) * 1_000_000);
const pct = (f: Facts, field: string) => percent(String(over(f, field)));

const OBJECT: Topic = {
  id: "object",
  label: "Юуг зуучлах",
  find: "What the broker is to arrange for the client: the sale, purchase or lease of a flat, land, car or goods, a loan, a job. One entry.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг зуучлах",
      ask: "what the broker is to arrange",
      options: [
        { id: "home", label: "Байр, байшин, газар, оффис", ask: "real estate is to be sold, bought, let or rented: a flat, house, land, garage, shop, office" },
        { id: "goods", label: "Машин, бараа, тоног төхөөрөмж", ask: "a car, goods, equipment or another movable thing is to be sold, bought or hired" },
        { id: "loan", label: "Зээл", ask: "a loan or credit is to be found for the client" },
        { id: "job", label: "Ажлын байр", ask: "a job is to be found for the client, who is the one looking for work" },
        { id: "other", label: "Бусад", ask: "something else, for example workers for an employer, a buyer for a business, a service" },
      ],
    },
  ],
  also: "байр машин зээл ажил зуучлах",
  missing: {
    title: "Юуг, ямар нөхцөлөөр зуучлах нь бичигдээгүй",
    why: "Юуг, ямар үнэ, нөхцөлөөр зуучлах нь тодорхойгүй бол зуучлагч ажлаа хийсэн эсэхийг тогтооход хэцүү.",
    text: (c) => `${c.B.N} дараах зүйлээр хэлцэл хийх этгээдийг олж, ${c.A.com} холбож өгнө: ____________________. ${c.A.G} хүсэж байгаа үнэ, нөхцөл: ____________________.`,
    words: ["хаяг", "тоот", "талбай", "м²", "марк", "арлын", "зээл", "ажлын байр"],
  },
};

const JOB: Rule = {
  id: "job",
  level: "care",
  when: (f, c) => job(c) && !f.is("free", "yes") && !(f.none("pct") && f.none("sum") && !f.is("of", "month")),
  title: "Ажилд зуучилсны төлөө хөлс заасан байна",
  explain: (_, c) =>
    giver(c)
      ? "Хөдөлмөрийн хувийн бирж ажилд зуучлуулсан иргэнээс шууд ч, шууд бусаар ч үйлчилгээний төлбөр авахыг хуулиар хориглосон, зөрчвөл торгодог. Ийм биржийг төрийн байгууллага бүртгэдэг."
      : "Та хөдөлмөрийн хувийн бирж бол ажилд зуучлуулсан иргэнээс шууд ч, шууд бусаар ч үйлчилгээний төлбөр авахыг хуулиар хориглосон, зөрчвөл торгодог.",
  advice: (_, c) =>
    giver(c)
      ? "Мөнгө төлөхөөсөө өмнө биржийн бүртгэлийг нь үзүүлэхийг хүсэж, энэ нь яг юуны төлбөр болохыг бичгээр тодруулаарай."
      : "Ажил хайж байгаа хүнээс төлбөр авах заалтыг хасаарай. Биржийн бүртгэлтэй эсэхээ ч шалгаарай.",
  text: (_, c) => `${c.B.N} ажилд зуучилсны төлөө ${c.A.abl} хөлс, шимтгэл, хураамж авахгүй.`,
  law: ["L563-9.2", "L563-9.4", "L12695-10.12#1"],
};

const FEE_TEXT = (c: CheckCtx) => `${c.A.N} зуучлалын хөлсөнд ____________________ төгрөг, эсхүл ${c.B.G} олсон этгээдтэй байгуулсан гэрээний үнийн ____ хувийг төлнө.`;
const FEE: Topic = {
  ...PRICE,
  label: "Зуучлалын хөлс",
  find: "How much the client pays the broker (зуучлалын хөлс, шимтгэл, шагнал, урамшуулал), or that the client pays nothing. One entry for each amount. When it falls due and advances on it belong to the topic due. What is paid for using another broker, for a buyer whom the client found itself or after the end of the contract, and a price difference that the broker keeps, belong to the topics another, own, tail and diff.",
  fields: [
    { id: "pct", kind: "percent", label: "Хэдэн хувь", ask: "the fee as a percentage" },
    {
      id: "of",
      kind: "choice",
      label: "Юунаас бодох",
      ask: "what the fee is counted from",
      options: [
        { id: "price", label: "Зарсан, худалдаж авсан үнээс", ask: "a percentage of the price for which the thing is sold or bought" },
        { id: "month", label: "Сарын түрээс, цалингаас", ask: "one or more months' rent or wage, or a percentage of it" },
        { id: "other", label: "Зээлийн дүн, бусад", ask: "the loan or something else" },
      ],
    },
    { id: "sum", kind: "money", label: "Тогтмол дүн", ask: "the whole fee, or the lowest fee, as an amount in төгрөг" },
    {
      id: "free",
      kind: "choice",
      label: "Үйлчлүүлэгчээс авахгүй",
      ask: "whether the contract says that the client pays no fee at all",
      options: [{ id: "yes", label: "Авахгүй", ask: "the client pays nothing: only the other side of the main contract pays, or the service is free of charge" }],
    },
  ],
  note: "Хөлсний хэмжээг тохироогүй бол тогтсон нийтлэг жишиг хэмжээгээр тохирсон гэж үзнэ. Онцгой эрх өгсөн үйлчлүүлэгч хүнээ өөрөө олж худалдсан, худалдаж авсан үед төлөх хөлс гэрээний үнийн 5 хувиас хэтрэхгүй гэж хуульд заасан.",
  law: ["410.2", "411.3"],
  also: "хөлс шимтгэл хувь үнэ төлбөр",
  rules: [
    {
      id: "high",
      level: "care",
      when: (f) => f.is("of", "price") && over(f, "pct") > 5,
      title: "Зуучлалын хөлс үнийн 5 хувиас өндөр байна",
      explain: (f) =>
        `Гэрээнд үнийн ${pct(f, "pct")} хувь гэж бичсэн: 100 000 000 төгрөгийн гэрээнд ${of100(f, "pct")} болно. Хуульд худалдах, худалдан авахад зуучлах хөлс гэрээний үнийн 5 хувиас хэтрэхгүй гэсэн заалт бий. Гэхдээ энэ нь онцгой эрх өгсөн үйлчлүүлэгч хүнээ өөрөө олсон тохиолдлын тухай хэсэгт бичигдсэн тул зуучлагч хүн олсон үеийн хөлсөнд хамаарах эсэх дээр маргаан гарч болно.`,
      advice: (_, c) =>
        giver(c)
          ? "Хуулийн энэ хэмжээг хэлж, 5 хувь, эсвэл түүнээс бага болгуулахыг хүсээрэй. Ижил ажлыг хэдэн хувиар хийдгийг өөр хоёр, гурван газраас асуугаад үзээрэй."
          : "5 хувьд багтаавал хөлсөө нэхэхэд энэ талаар маргаан гарахгүй.",
      text: "Зуучлалын хөлс худалдах-худалдан авах гэрээний үнийн ____ хувь байна. Энэ нь үнийн 5 хувиас хэтрэхгүй.",
      law: ["411.3"],
    },
    JOB,
  ],
  whole: [
    {
      id: "vague",
      level: "care",
      when: (all, c) => (!margin(c) && !job(c) && !free(c) && all.length > 0 && all.every((f) => f.none("pct") && f.none("sum") && !f.is("of", "month")) ? all : []),
      title: "Хөлс хэдэн төгрөг, хэдэн хувь болох нь бичигдээгүй",
      explain: "Хуулиар хөлсний хэмжээг тохироогүй бол тогтсон нийтлэг жишиг хэмжээгээр тохирсон гэж үздэг. Тэр нь яг хэд болох дээр маргаан гардаг.",
      advice: "Хувь, эсвэл дүнг тоогоор бичүүлээрэй.",
      text: (_, c) => FEE_TEXT(c),
      law: ["410.2"],
    },
  ],
  missing: {
    title: "Зуучлалын хөлс бичигдээгүй",
    why: "Гэрээнд өөрөөр заагаагүй бол зуучлуулсан тал хөлс төлнө, хэмжээг нь тохироогүй бол тогтсон нийтлэг жишиг хэмжээгээр тохирсон гэж үздэг. Тэр нь яг хэд болох дээр маргаан гардаг.",
    text: FEE_TEXT,
    law: ["410.1", "410.2"],
    words: ["хөлс", "шимтгэл", "шагнал", "урамшуулал"],
    when: (c) => !margin(c) && !job(c),
  },
};

const LOAN_LAW = "Хуульд зээлийн зуучлагчид зуучлалынх нь дагуу зээл авсан тохиолдолд хөлс төлнө гэж заасан.";
const DUE: Topic = {
  id: "due",
  label: "Хөлсийг хэзээ, юуны төлөө төлөх",
  find: "When or for what the client owes the broker's fee: in advance, for searching or showing, for refusing the person found, when the main contract is signed, or when it is carried out. The main contract is the one with the buyer, seller, tenant, landlord, lender or employer. One entry per case.",
  fields: [
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ, юуны төлөө",
      ask: "when or for what it is owed",
      options: [
        { id: "start", label: "Урьдчилж", ask: "the fee, a part of it, an advance or a registration fee is paid before the broker has found anybody" },
        { id: "nodeal", label: "Гэрээ бүтээгүй ч", ask: "it is owed for searching, advertising, showing or introducing even if no main contract is made" },
        { id: "refuse", label: "Олсон хүнтэй нь гэрээ хийхгүй бол", ask: "the fee or a fine is owed if the client refuses to make the main contract with the person whom the broker found" },
        { id: "deal", label: "Гэрээ байгуулахад", ask: "it is owed when the main contract is signed" },
        { id: "done", label: "Мөнгө, зүйлээ авсны дараа", ask: "it is owed after the main contract is carried out: the price is paid, the thing is handed over, the loan money is received" },
      ],
    },
  ],
  note: "Зуучлагч хэлцэл хийх хүнтэй холбож өгч, үйлчлүүлэгч хөлс төлнө. Зээлийн зуучлагчид зуучлалын дагуу зээл авсан тохиолдолд хөлс төлнө гэж хуульд заасан.",
  law: ["410.1", "412.4"],
  also: "урьдчилгаа хураамж хэзээ төлөх",
  rules: [
    { ...JOB, when: (f, c) => job(c) && !free(c) && !f.none("when") },
    {
      id: "loan",
      level: "care",
      when: (f, c) => loan(c) && f.is("when", "start", "nodeal", "refuse"),
      title: (f) => (f.is("when", "start") ? "Зээл авахаас өмнө хөлс төлөхөөр байна" : "Зээл аваагүй ч хөлс төлөхөөр байна"),
      explain: (f, c) =>
        `${LOAN_LAW} ${
          !giver(c)
            ? "Зээл аваагүй хүнээс авсан мөнгөө буцааж өгөх маргаан гарч болзошгүй."
            : f.is("when", "refuse")
              ? "Энэ заалтаар санал болгосон хүү, нөхцөл нь танд таарахгүй байсан ч мөнгө төлөх болж мэднэ."
              : "Бүртгэл, материал бүрдүүлэх, баталгааны мөнгө гэх мэт нэрээр төлчихөөд зээл гарахгүй бол мөнгөө нэхэж явах болно."
        }`,
      advice: (f, c) => (!giver(c) ? "Хөлсөө зээл гарсны дараа авахаар бичээрэй." : `${f.is("when", "start") ? "Урьдчилж мөнгө шилжүүлэхгүй байгаарай. " : ""}Хөлсийг зээлийн мөнгө дансанд тань орсны дараа төлөхөөр засуулаарай.`),
      text: (_, c) => `${c.A.N} зуучлалын хөлсийг ${c.B.G} зуучилсан зээлийн мөнгө дансанд орсны дараа төлнө. Зээл аваагүй бол хөлс, урьдчилгаа, хураамж төлөхгүй.`,
      law: ["412.4"],
    },
    {
      id: "start",
      level: "care",
      when: (f, c) => giver(c) && !loan(c) && !job(c) && f.is("when", "start"),
      title: "Зуучлагч хүн олоогүй байхад мөнгө төлөхөөр байна",
      explain: "Зуучлагчийн үүрэг бол хэлцэл хийх хүнтэй тань холбож өгөх. Хүн олдохгүй, гэрээ бүтэхгүй бол урьдчилж төлсөн мөнгөө буцааж авахад хэцүү болдог.",
      advice: "Хөлсийг гэрээ хийсний дараа төлөхөөр засуулаарай. Урьдчилж өгөх бол дүнг нь бага байлгаж, бүтэхгүй бол хэд хоногийн дотор буцаахыг бичүүлээрэй.",
      text: (_, c) => `${c.A.N} зуучлалын хөлсийг ${c.B.G} олсон этгээдтэй гэрээ байгуулсны дараа төлнө. Энэ гэрээний хугацаанд тийм гэрээ байгуулагдаагүй бол ${c.B.n} урьдчилж авсан мөнгийг 10 хоногийн дотор буцаан өгнө.`,
      law: ["410.1"],
    },
    {
      id: "nodeal",
      level: "care",
      when: (f, c) => giver(c) && !loan(c) && !job(c) && f.is("when", "nodeal"),
      title: "Гэрээ бүтээгүй ч хөлс төлөхөөр байна",
      explain: "Зар тавьсан, үзүүлсэн, утас өгсөн төдийд ч хөлс нэхэгдэж болзошгүй. Та хүссэн зүйлээ зарж, авч чадаагүй байж мөнгө төлнө.",
      advice: "Хөлсийг зөвхөн зуучлагчийн олсон хүнтэй гэрээ хийсэн үед төлөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} зуучлалын хөлсийг зөвхөн ${c.B.G} олсон этгээдтэй гэрээ байгуулсан тохиолдолд төлнө.`,
    },
    {
      id: "refuse",
      level: "care",
      when: (f, c) => giver(c) && !loan(c) && !job(c) && f.is("when", "refuse"),
      title: "Олсон хүнтэй нь гэрээ хийхгүй бол мөнгө төлөхөөр байна",
      explain: "Зуучлагч хүн олж, холбож өгдөг. Гэрээ хийх эсэхээ та чөлөөтэй шийднэ. Энэ заалтаар тухайн хүн, нөхцөл нь танд таарахгүй байсан ч мөнгө төлөх болж мэднэ.",
      advice: "Энэ заалтыг хасуулаарай. Болохгүй бол зөвхөн таны бичгээр зөвшөөрсөн үнэ, нөхцөлийг бүрэн хангасан саналаас шалтгаангүй татгалзсан үед хамаарахаар болгоорой.",
      text: (_, c) => `Гэрээ байгуулах эсэхийг ${c.A.n} өөрөө шийднэ. ${c.B.G} олсон этгээдтэй гэрээ байгуулаагүйн төлөө ${c.A.n} хөлс, торгууль төлөхгүй.`,
      law: ["189.1", "410.1"],
    },
  ],
  missing: {
    title: "Хөлсийг хэзээ төлөх нь бичигдээгүй",
    why: (c) =>
      giver(c)
        ? "Гарын үсэг зурмагц, эсвэл хүн танилцуулмагц хөлс нэхвэл маргаан болно. Гэрээ бүтсэний дараа төлөхөөр бичүүлбэл танд аюулгүй."
        : "Гэрээ байгуулагдсаны дараа хөлсөө авч чадахгүй удаашрах тохиолдол гардаг. Төлөх өдрийг нь бичвэл нэхэхэд амар.",
    text: (c) =>
      loan(c)
        ? `${c.A.N} зуучлалын хөлсийг ${c.B.G} зуучилсан зээлийн мөнгө дансанд орсноос хойш ____ хоногийн дотор төлнө.`
        : `${c.A.N} зуучлалын хөлсийг ${c.B.G} олсон этгээдтэй гэрээ байгуулснаас хойш ____ хоногийн дотор төлнө.`,
    words: ["урьдчил", "байгуулсны", "байгуулснаас", "байгуулагдсан"],
    when: (c) => !margin(c) && !job(c) && !free(c),
  },
};

const BACK: Topic = {
  ...REFUND,
  label: "Урьдчилж төлсөн мөнгийг буцаах",
  find: "Whether, how much and when money that was paid to the broker in advance (an advance, a registration, viewing or document fee) is given back if nobody is found or the main contract is not made.",
  rules: [
    {
      id: "loan",
      level: "care",
      when: (f, c) => giver(c) && loan(c) && f.mine() && f.is("back", "never"),
      title: "Зээл аваагүй ч урьдчилж төлсөн мөнгийг буцаахгүй гэжээ",
      explain: `${LOAN_LAW} Энэ заалтаар зуучлагч ямар ч зээл олоогүй байсан мөнгө тань буцахгүй.`,
      advice: "Зээл гарахгүй бол буцаахаар засуулаарай. Засахгүй бол урьдчилж мөнгө өгөхгүй байгаарай.",
      text: (_, c) => `${c.A.N} ${c.B.G} зуучилсан зээлийг аваагүй бол ${c.B.n} урьдчилж авсан мөнгийг 10 хоногийн дотор буцаан өгнө.`,
      law: ["412.4"],
    },
    {
      id: "never",
      level: "care",
      when: (f, c) => giver(c) && !loan(c) && f.mine() && f.is("back", "never"),
      title: "Гэрээ бүтээгүй ч урьдчилж төлсөн мөнгийг буцаахгүй гэжээ",
      explain: "Зуучлагч юу ч олоогүй, эсвэл үүргээ зөрчсөн байсан ч мөнгө тань буцахгүй мэт бичигджээ. Хуулиар гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцаадаг.",
      advice: "Гэрээ бүтэхгүй бол буцаахаар засуулаарай. Засахгүй бол алдахад харамсахгүй дүнгээс илүүг урьдчилж өгөхгүй байгаарай.",
      text: (_, c) => `Энэ гэрээний хугацаанд ${c.B.G} олсон этгээдтэй гэрээ байгуулагдаагүй бол ${c.B.n} урьдчилж авсан мөнгийг 10 хоногийн дотор ${c.A.d} буцаан өгнө.`,
      law: ["205.1"],
    },
    ...REFUND.rules!.filter((r) => r.id === "noTerm"),
  ],
};

const LONG: Pick<Rule, "level" | "explain" | "advice" | "text" | "law"> = {
  level: "care",
  explain: "Энэ хугацаанд өөр зуучлагчаар үйлчлүүлбэл хохирол нэхэгдэж болно, гэрээг ч зөвхөн онцгой нөхцөл байдал гарсан үед цуцална. Гэрээнд өөрөөр заагаагүй бол даалгавраа өгснөөс хойш зургаан сар өнгөрөхөд та хугацаа харгалзахгүй цуцалж болно гэж хуульд заасан.",
  advice: "Хугацааг 2–3 сар болгуулаарай. Зуучлагч сайн ажиллавал дараа нь сунгаж болно.",
  text: (_, c) => `${c.A.N} ${c.B.d} зуучлах онцгой эрхийг ____ сарын хугацаагаар олгоно. Хугацаа дуусахад онцгой эрх дуусгавар болно.`,
  law: ["411.2", "411.5", "411.6"],
};
const EXCLUSIVE: Topic = {
  id: "exclusive",
  label: "Зөвхөн нэг зуучлагчтай ажиллах (онцгой эрх)",
  find: "Whether the client may use only this broker (онцгой эрх, зөвхөн энэ зуучлагч) or may use others too, and for how long. One entry. What the client pays for using another broker belongs to the topic another.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Өөр зуучлагч",
      ask: "whether the client may use other brokers at the same time",
      options: [
        { id: "only", label: "Болохгүй, зөвхөн энэ зуучлагч", ask: "no, this broker has the exclusive right" },
        { id: "free", label: "Болно", ask: "yes, others may be used too" },
      ],
    },
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "how long the exclusive right lasts, in months (a year is 12)" },
  ],
  note: "Онцгой эрх өгсөн хугацаанд өөр зуучлагчаар үйлчлүүлэхгүй, харин зуучлагч гэрээ байгуулахад тусална. Ийм гэрээг зөвхөн онцгой нөхцөл байдал гарсан үед цуцалж болно. Харин өөрөөр заагаагүй бол зургаан сар өнгөрсний дараа хугацаа харгалзахгүй цуцалж болно гэж хуульд заасан.",
  law: ["411.1", "411.5", "411.6"],
  also: "онцгой эрх өөр зуучлагч агент",
  rules: [
    { ...LONG, id: "long", when: (f, c) => giver(c) && f.is("how", "only") && over(f, "months") > 6, title: (f) => `Зөвхөн энэ зуучлагчтай ${f.num("months")} сар ажиллахаар байна` },
    {
      id: "noTerm",
      level: "care",
      when: (f, c) => f.is("how", "only") && f.none("months") && !c.found("term").length,
      title: "Онцгой эрх хэдэн сар үргэлжлэх нь бичигдээгүй",
      explain: "Онцгой эрхийг тодорхой хугацаагаар өгдөг гэж хуульд заасан. Хугацаагүй бол хэзээнээс өөр зуучлагчтай ажиллаж болох нь тодорхойгүй, маргаантай болно.",
      advice: "Хэдэн сар гэдгийг тоогоор бичүүлээрэй.",
      text: LONG.text,
      law: ["411.1"],
    },
  ],
};

const ANOTHER_TEXT = (c: CheckCtx) =>
  `${c.A.N} онцгой эрхийн хугацаанд өөр зуучлагчаар үйлчлүүлэх гэрээ байгуулсан бол ${c.B.d} учирсан хохирлыг нотлогдсон хэмжээгээр нөхөн төлнө. Худалдах-худалдан авах гэрээ байгуулахад зуучлах бол энэ нь гэрээний үнийн 2 хувиас хэтрэхгүй.`;
const ANOTHER_LAW = "Хуулиар зуучлагч онцгой эрхийн хугацаанд учирсан хохирлоо нотлогдсон хэмжээгээр нэхнэ, худалдах, худалдан авах гэрээнд энэ нь үнийн 2 хувиас хэтрэхгүй.";
const ANOTHER: Topic = {
  id: "another",
  label: "Өөр зуучлагчаар үйлчлүүлбэл төлөх мөнгө",
  find: "What the client pays or loses for using another broker while this contract is in force. Enter such a fine here and not under penalty.",
  fields: [
    { id: "pct", kind: "percent", label: "Үнийн хэдэн хувь", ask: "the amount as a percentage of the price for which the thing is sold or bought" },
    {
      id: "how",
      kind: "choice",
      label: "Өөрөөр тогтоосон бол",
      ask: "how the amount is set if it is not a percentage of that price",
      options: [
        { id: "fee", label: "Зуучлалын хөлстэй тэнцүү", ask: "the brokerage fee, in full or several times over" },
        { id: "loss", label: "Учирсан хохирлоор", ask: "the damage that the broker proves" },
      ],
    },
    { id: "sum", kind: "money", label: "Тогтмол дүн", ask: "the amount in төгрөг" },
  ],
  note: "Онцгой эрх өгсөн хугацаанд өөр зуучлагчаар үйлчлүүлэх гэрээ хийвэл зуучлагч хохирлоо нотлогдсон хэмжээгээр нэхэж болно. Худалдах, худалдан авах гэрээнд энэ нь үнийн 2 хувиас хэтрэхгүй гэж хуульд заасан.",
  law: ["411.2"],
  also: "өөр зуучлагч торгууль хохирол",
  rules: [
    {
      id: "high",
      level: "care",
      when: (f, c) => !loan(c) && !job(c) && over(f, "pct") > 2,
      title: "Өөр зуучлагчаар үйлчлүүлбэл төлөх мөнгө үнийн 2 хувиас өндөр байна",
      explain: (f) => `Гэрээнд үнийн ${pct(f, "pct")} хувь гэж бичсэн. ${ANOTHER_LAW} Жишээ нь 100 000 000 төгрөгийн гэрээнд 2 хувь нь 2 000 000 төгрөг, гэрээнд бичсэнээр ${of100(f, "pct")} болно.`,
      advice: (_, c) => (giver(c) ? "Нотлогдсон хохирлын хэмжээгээр, үнийн 2 хувиас хэтрэхгүйгээр төлөхөөр засуулаарай." : "2 хувиас илүүг нэхэхэд маргаан гарч болно. Хуульд заасан хэмжээнд оруулж бичээрэй."),
      text: (_, c) => ANOTHER_TEXT(c),
      law: ["411.2"],
    },
    {
      id: "fixed",
      level: "care",
      when: (f, c) => giver(c) && f.none("pct") && (f.num("sum") !== null || f.is("how", "fee")),
      title: (f) => (f.num("sum") !== null ? "Өөр зуучлагчаар үйлчлүүлбэл тогтмол дүн төлөхөөр байна" : "Өөр зуучлагчаар үйлчлүүлсэн ч энэ зуучлагчийн хөлсийг төлөхөөр байна"),
      explain: (f) => `${f.num("sum") !== null ? `Гэрээнд ${mnt(f.num("sum")!)} гэж бичсэн. ` : "Тэгвэл та хоёр зуучлагчид зэрэг хөлс төлж мэднэ. "}${ANOTHER_LAW} Гэрээнд бичсэн нь түүнээс их эсэхийг тооцоолоорой.`,
      advice: "Оронд нь нотлогдсон хохирлын хэмжээгээр төлөхөөр засуулаарай.",
      text: (_, c) => ANOTHER_TEXT(c),
      law: ["411.2"],
    },
  ],
};

const OWN_FREE = (c: CheckCtx) => `${c.A.N} ${c.B.G} тусламжгүйгээр өөрөө олсон этгээдтэй гэрээ байгуулж болно. Энэ тохиолдолд ${c.A.n} зуучлалын хөлс төлөхгүй.`;
const OWN: Topic = {
  id: "own",
  label: "Хүнээ өөрөө олбол",
  find: "What applies if the client finds the buyer, seller, tenant, landlord, lender or employer without this broker's help: whether the client may do so and whether the broker is still paid. A ban on dealing behind the broker's back with a person whom the broker introduced does not belong here: a fine for that is a penalty.",
  fields: [
    {
      id: "fee",
      kind: "choice",
      label: "Юу болох",
      ask: "what the contract says for that case",
      options: [
        { id: "none", label: "Хөлс төлөхгүй", ask: "the client may do so and pays no fee" },
        { id: "fee", label: "Хөлс төлнө", ask: "the client still pays the broker a fee, a part of it or a fine" },
        { id: "banned", label: "Өөрөө гэрээ хийж болохгүй", ask: "the client may not deal with anybody directly" },
      ],
    },
    { id: "pct", kind: "percent", label: "Үнийн хэдэн хувь", ask: "what is paid in that case, as a percentage of the price for which the thing is sold or bought" },
  ],
  note: "Онцгой эрх өгсөн байсан ч үйлчлүүлэгч зуучлагчийн тусламжгүйгээр өөрөө гэрээ хийж болно. Энэ тохиолдолд хөлс төлөхөөр талууд тохирч болно гэж хуульд заасан.",
  law: ["411.3"],
  also: "өөрөө олох шууд зарах танил",
  rules: [
    {
      id: "cap",
      level: "limit",
      when: (f, c) => !loan(c) && !job(c) && f.is("fee", "fee") && over(f, "pct") > 5 && only(c),
      title: "Хүнээ өөрөө олоход төлөх хөлс хуулийн дээд хэмжээнээс өндөр",
      explain: (f) => `Гэрээнд үнийн ${pct(f, "pct")} хувь гэж бичсэн. Онцгой эрх өгсөн үйлчлүүлэгч зуучлагчийн тусламжгүйгээр зарж, худалдаж авбал төлөхөөр тохирч болох хөлс үнийн 5 хувиас хэтрэхгүй гэж хуульд заасан.`,
      advice: (_, c) => (giver(c) ? "Хөлс төлөхгүй, эсвэл 5 хувиас доош болгуулаарай." : "5 хувиас илүүг нь нэхэхэд маргаан гарна. Хуулийн хэмжээнд оруулж бичээрэй."),
      text: (_, c) => `${c.A.N} ${c.B.G} тусламжгүйгээр өөрөө олсон этгээдтэй гэрээ байгуулбал ${c.B.d} үнийн ____ хувийг төлнө. Энэ нь үнийн 5 хувиас хэтрэхгүй.`,
      law: ["411.3"],
    },
    {
      id: "banned",
      level: "care",
      when: (f, c) => giver(c) && f.is("fee", "banned"),
      title: "Зуучлагчгүйгээр өөрөө гэрээ хийхийг хориглосон байна",
      explain: "Хуулиар бол онцгой эрх өгсөн байсан ч та зуучлагчийн тусламжгүйгээр өөрөө гэрээ хийх эрхтэй. Энэ заалт тэр эрхийг тань хааж байна.",
      advice: "Энэ заалтыг хасуулж, өөрөө олсон хүнтэйгээ чөлөөтэй гэрээ хийхээр бичүүлээрэй.",
      text: (_, c) => OWN_FREE(c),
      law: ["411.3"],
    },
    { ...JOB, when: (f, c) => job(c) && f.is("fee", "fee") },
    {
      id: "loan",
      level: "care",
      when: (f, c) => giver(c) && loan(c) && f.is("fee", "fee"),
      title: "Зээлээ өөрөө олж авсан ч хөлс төлөхөөр байна",
      explain: `Зуучлагчийн тусламжгүйгээр банкнаас өөрөө зээл авсан ч мөнгө өгөхөөр бичигджээ. ${LOAN_LAW}`,
      advice: "Хөлсийг зөвхөн зуучлагчийн олсон зээлийг авсан үед төлөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} зуучлалын хөлсийг зөвхөн ${c.B.G} зуучилсан зээлийг авсан тохиолдолд төлнө.`,
      law: ["412.4"],
    },
    {
      id: "fee",
      level: "care",
      when: (f, c) => giver(c) && !loan(c) && !job(c) && f.is("fee", "fee") && !(over(f, "pct") > 5 && only(c)),
      title: "Хүнээ өөрөө олсон ч хөлс төлөхөөр байна",
      explain: "Найз, танилтайгаа гэрээ хийсэн ч зуучлагчид мөнгө өгөхөөр бичигджээ. Ингэж тохирч болно, гэхдээ заавал зөвшөөрөх албагүй. Онцгой эрх өгсөн гэрээгээр зарж, худалдаж авах бол энэ хөлс үнийн 5 хувиас хэтрэхгүй гэж хуульд заасан.",
      advice: "Өөрөө олсон хүнийхээ төлөө хөлс төлөхгүй, эсвэл хөлсний талыг төлөхөөр санал болгоорой.",
      text: (_, c) => OWN_FREE(c),
      law: ["411.3"],
    },
  ],
  missing: {
    title: "Хүнээ өөрөө олбол хөлс төлөх эсэх нь бичигдээгүй",
    why: (c) =>
      giver(c)
        ? "Танилтайгаа гэрээ хийсэн ч зуучлагч хөлс нэхэх маргаан гардаг. Онцгой эрх өгсөн байсан ч та зуучлагчийн тусламжгүйгээр өөрөө гэрээ хийж болно гэж хуульд заасан."
        : "Үйлчлүүлэгч тань онцгой эрх өгсөн байсан ч таны тусламжгүйгээр өөрөө гэрээ хийж болно гэж хуульд заасан. Тэр үед хөлс авахыг хүсвэл гэрээндээ тохирно.",
    text: (c) => `${c.A.N} ${c.B.G} тусламжгүйгээр өөрөө олсон этгээдтэй гэрээ байгуулж болно. Энэ тохиолдолд ${c.A.n} зуучлалын хөлс ____________________ (төлөхгүй, эсхүл төлөх дүн).`,
    law: ["411.3"],
    words: ["өөрөө", "шууд", "тусламжгүй"],
    when: trade,
  },
};

const TAIL_TEXT = (c: CheckCtx) => `Энэ гэрээний хугацаанд ${c.B.G} танилцуулж, жагсаалтад нэрийг нь бичсэн этгээдтэй ${c.A.n} энэ гэрээ дууссанаас хойш ____ сарын дотор гэрээ байгуулсан бол зуучлалын хөлс төлнө.`;
const TAIL: Topic = {
  id: "tail",
  label: "Гэрээ дууссаны дараах хөлс",
  find: "Whether the broker is still paid if the client makes a contract with somebody after this brokerage contract has ended, with whom and for how long afterwards.",
  fields: [
    {
      id: "whom",
      kind: "choice",
      label: "Хэнтэй хийвэл",
      ask: "with whom the later contract is made",
      options: [
        { id: "known", label: "Зуучлагчийн танилцуулсан хүнтэй", ask: "only a person whom the broker introduced or found" },
        { id: "any", label: "Хэнтэй ч", ask: "anybody, or it is not said that the broker must have introduced them" },
      ],
    },
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сарын дотор", ask: "for how many months after the end (a year is 12)" },
  ],
  also: "дууссаны дараа хожим",
  rules: [
    {
      id: "any",
      level: "care",
      when: (f, c) => giver(c) && f.is("whom", "any"),
      title: "Гэрээ дууссаны дараа хэнтэй ч гэрээ хийсэн хөлс төлөхөөр байна",
      explain: "Зуучлагчийн огт танилцуулаагүй хүнтэй гэрээ хийсэн ч хөлс нэхэгдэж болзошгүй.",
      advice: "Зөвхөн зуучлагчийн танилцуулсан, жагсаалтад нэр нь бичигдсэн хүнтэй, 3 сарын дотор хийсэн гэрээнд хамаарахаар засуулаарай.",
      text: (_, c) => TAIL_TEXT(c),
    },
    {
      id: "open",
      level: "care",
      when: (f, c) => giver(c) && f.is("whom", "known") && (f.none("months") || over(f, "months") > 12),
      title: (f) => (f.none("months") ? "Гэрээ дууссаны дараа хэдэн сар хөлс нэхэх нь бичигдээгүй" : `Гэрээ дууссаны дараа ${f.num("months")} сарын турш хөлс нэхэж болохоор байна`),
      explain: "Олон сарын дараа ч хөлс нэхэгдэж болзошгүй. Зуучлагч хэнийг танилцуулсныг тогтооход ч хугацаа өнгөрөх тусам хэцүү болно.",
      advice: "Хугацааг богино, тоогоор бичүүлээрэй, жишээ нь 3 сар. Танилцуулсан хүн бүрийн нэрийг жагсаалтад бичиж байвал маргаангүй.",
      text: (_, c) => TAIL_TEXT(c),
    },
  ],
  missing: {
    title: "Гэрээ дууссаны дараа таны олсон хүнтэй хийсэн гэрээний хөлс бичигдээгүй",
    why: "Гэрээ дуусахыг хүлээж байгаад таны танилцуулсан хүнтэй шууд гэрээ хийх тохиолдол гардаг. Танилцуулсан хүн бүрийн нэрийг бүртгэж, хэдэн сарын дотор хамаарахыг тохирвол хөлсөө нэхэхэд амар.",
    text: TAIL_TEXT,
    words: ["дууссан", "дуусгавар", "танилцуул"],
    when: (c) => !giver(c) && !job(c),
  },
};

const DIFF: Topic = {
  id: "diff",
  label: "Үнийн зөрүү",
  find: "Who keeps the difference when the thing is sold or bought at a better price than the client asked for, including a clause that the broker's pay is that difference.",
  fields: [
    {
      id: "who",
      kind: "choice",
      label: "Хэн авах",
      ask: "who keeps the difference",
      options: [
        { id: "broker", label: "Зуучлагч", ask: "the broker keeps all of it or a part of it" },
        { id: "client", label: "Үйлчлүүлэгч", ask: "it stays with the client" },
      ],
    },
  ],
  note: "Машин, бараа мэт зүйлийн худалдаанд зуучлахыг үндсэн ажлаа болгосон хүн зуучлалын хөлс авна, харин талуудын хооронд байгуулсан гэрээнээс өөрөө ашиг олох, мөнгө авах эрхгүй гэж хуульд заасан. Үл хөдлөх хөрөнгөд энэ журам хамаарахгүй.",
  law: ["413.1", "413.2", "413.10", "413.12"],
  also: "зөрүү нэмж зарах үнэ нуух",
  rules: [
    {
      id: "broker",
      level: "care",
      when: (f, c) => giver(c) && f.is("who", "broker"),
      title: "Үнийн зөрүүг зуучлагч авахаар байна",
      explain: "Жишээ нь таны 100 000 000 төгрөгөөр зарна гэсэн зүйлийг зуучлагч 115 000 000 төгрөгөөр зарвал 15 000 000 төгрөг нь танд үлдэхгүй. Жинхэнэ үнийг танд хэлэхгүй байх эрсдэл ч бий. Машин, бараа мэт зүйлийн худалдаанд зуучлахыг үндсэн ажлаа болгосон хүн ийм ашиг авах эрхгүй гэж хуульд заасан, харин үл хөдлөх хөрөнгөд энэ журам хамаарахгүй.",
      advice: "Хөлсийг хувь, эсвэл тогтмол дүнгээр бичүүлээрэй. Жинхэнэ үнийг гэрээнээс нь өөрийн нүдээр хараарай.",
      text: (_, c) => `${c.B.N} нөгөө талын санал болгосон үнийг ${c.A.d} үнэн зөв мэдэгдэнэ. ${c.A.G} хүссэнээс ашигтай үнээр гэрээ байгуулсан бол зөрүү нь ${c.A.d} үлдэнэ.`,
      law: ["413.1", "413.2", "413.10"],
    },
    {
      id: "goods",
      level: "care",
      when: (f, c) => !giver(c) && f.is("who", "broker") && says(c, "object", "what", "goods"),
      title: "Үнийн зөрүүг зуучлагч авахаар бичжээ",
      explain: "Машин, бараа мэт зүйлийн худалдаанд зуучлахыг үндсэн ажлаа болгосон хүн талуудын хооронд байгуулсан гэрээнээс өөрөө ашиг олох, мөнгө авах эрхгүй гэж хуульд заасан. Та ийм ажлыг байнга хийдэг бол зөрүүгээ нэхэхэд маргаан гарч болно.",
      advice: "Хөлсөө хувь, эсвэл тогтмол дүнгээр бичээрэй.",
      text: (_, c) => FEE_TEXT(c),
      law: ["413.1", "413.10"],
    },
  ],
};

const MONEY: Topic = {
  id: "money",
  label: "Үнэ, урьдчилгааг зуучлагчаар дамжуулах",
  find: "Whether the price, rent, deposit or advance of the main contract goes through the broker's hands or account. The broker's own fee does not belong here.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Мөнгө яаж явах",
      ask: "how the money of the main contract moves",
      options: [
        { id: "takes", label: "Нөгөө талын төлснийг зуучлагч авна", ask: "the broker receives or holds what the other side pays to the client" },
        { id: "pays", label: "Үйлчлүүлэгч зуучлагчид төлнө", ask: "the client pays the price, rent or deposit to the broker instead of paying it to the other side" },
        { id: "direct", label: "Шууд бие биедээ", ask: "the client and the other side pay each other directly, or the broker may not take the money" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор дамжуулах", ask: "days within which the broker passes the money on" },
  ],
  note: "Мөнгийг авах эрхтэй хүнд нь, эсвэл хууль, гэрээ, шүүхийн шийдвэрээр эрх олгосон хүнд төлнө. Эрхгүй хүнд төлсөн бол авах эрхтэй хүн нь зөвшөөрсөн, эсвэл үүнээс ашиг олсон үед л төлсөнд тооцно гэж хуульд заасан.",
  law: ["211.1", "211.2"],
  also: "урьдчилгаа дэнчин данс дамжуулах",
  rules: [
    {
      id: "takes",
      level: "care",
      when: (f, c) => giver(c) && f.is("how", "takes"),
      title: "Танд орох мөнгийг зуучлагч авахаар байна",
      explain: (f) =>
        `Гэрээгээр ингэж эрх өгсөн бол нөгөө тал зуучлагчид төлснөөр танд төлсөнд тооцогдоно. Зуучлагч мөнгийг дамжуулахгүй бол та түүнээс нэхэж явах болно.${f.none("days") ? " Хэд хоногийн дотор танд өгөх нь ч бичигдээгүй байна." : ""}`,
      advice: "Мөнгийг таны дансанд шууд шилжүүлэхээр засуулаарай.",
      text: (_, c) => `Нөгөө тал үнэ, урьдчилгаа, дэнчинг ${c.A.G} ____________________ банкны ____________________ дансанд шууд шилжүүлнэ. ${c.B.N} энэ мөнгийг хүлээн авахгүй.`,
      law: ["211.1"],
    },
    {
      id: "pays",
      level: "care",
      when: (f, c) => giver(c) && f.is("how", "pays"),
      title: "Нөгөө талд төлөх мөнгөө зуучлагчид өгөхөөр байна",
      explain: "Худалдагч, түрээслүүлэгч зуучлагчид мөнгө авах эрх өгөөгүй бол таны төлсөн мөнгө тэдэнд төлсөнд тооцогдохгүй байж болно. Тэгвэл та дахин төлөх эрсдэлтэй.",
      advice: "Мөнгийг нөгөө талын өөрийнх нь дансанд шууд шилжүүлэхээр засуулаарай. Болохгүй бол зуучлагчид мөнгө авах эрх өгсөн бичгийг нь эхлээд үзээрэй.",
      text: (_, c) => `${c.A.N} үнэ, урьдчилгаа, дэнчинг нөгөө талын дансанд шууд шилжүүлнэ. ${c.B.N} энэ мөнгийг хүлээн авахгүй.`,
      law: ["211.1", "211.2"],
    },
  ],
};

const POWER: Topic = {
  id: "power",
  label: "Өмнөөс гэрээ хийх, итгэмжлэл",
  find: "Whether the broker may sign, sell, buy or register property in the client's name, or gets a power of attorney (итгэмжлэл), and whether the client may take it back. Receiving money belongs to the topic money.",
  fields: [
    {
      id: "can",
      kind: "choice",
      label: "Өмнөөс гарын үсэг зурах",
      ask: "whether the broker may conclude contracts in the client's name",
      options: [
        { id: "yes", label: "Зурж болно", ask: "yes, or a power of attorney is given" },
        { id: "no", label: "Болохгүй", ask: "no, the client signs itself" },
      ],
    },
    {
      id: "back",
      kind: "choice",
      label: "Буцааж авах",
      ask: "whether the client may withdraw the power",
      options: [
        { id: "never", label: "Болохгүй", ask: "it may not be withdrawn" },
        { id: "free", label: "Болно", ask: "it may be withdrawn" },
      ],
    },
  ],
  note: "Итгэмжлэлийг гурван жилээс илүүгүй хугацаагаар өгнө, хугацаа заагаагүй бол нэг жил хүчинтэй. Өгсөн хүн нь түүнийгээ хэдийд ч хүчингүй болгож болно гэж хуульд заасан.",
  law: ["64.5", "67.3"],
  also: "итгэмжлэл гарын үсэг өмнөөс",
  rules: [
    {
      id: "never",
      level: "limit",
      when: (f) => f.is("back", "never"),
      title: "Итгэмжлэлээ хүчингүй болгох эрхийг хассан байна",
      explain: "Итгэмжлэл өгсөн хүн түүнийгээ хэдийд ч хүчингүй болгох эрхтэй. Энэ эрхийг эдлэхгүй гэж тохирсон нь хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: (_, c) => (giver(c) ? "Энэ заалтыг хасуулаарай." : "Энэ заалтыг хасаарай. Ийм тохиролцоонд найдаж болохгүй."),
      text: (_, c) => `${c.A.N} ${c.B.d} олгосон итгэмжлэлээ хэдийд ч хүчингүй болгож болно.`,
      law: ["67.3"],
    },
    {
      id: "yes",
      level: "care",
      when: (f, c) => giver(c) && f.is("can", "yes"),
      title: "Зуучлагч таны өмнөөс гэрээ хийж болохоор байна",
      explain: "Итгэмжлэлтэй хүн олгосон эрхийнхээ хүрээнд таны нэрийн өмнөөс гэрээ хийвэл эрх, үүрэг нь танд үүснэ гэж хуульд заасан. Үнэ, нөхцөл нь танд таалагдахгүй байсан ч гэрээ хийгдчихсэн байж болзошгүй. Зуучлахад ийм эрх заавал шаардлагагүй.",
      advice: "Гэрээндээ өөрөө гарын үсэг зурахаар засуулаарай. Эрх өгөх бол доод үнэ, хугацааг заагаад, мөнгө авах эрхийг оруулахгүй байгаарай.",
      text: (_, c) => `${c.B.N} ${c.A.G} нэрийн өмнөөс гэрээ байгуулах, гарын үсэг зурах эрхгүй. Нөгөө талтай хийх гэрээг ${c.A.n} өөрөө байгуулна.`,
      law: ["63.2"],
    },
  ],
};

const TIES: Topic = {
  id: "ties",
  label: "Нөгөө талтай холбоо, хоёр талаас хөлс авах",
  find: "The broker is paid by the other side of the main contract as well as by the client (if only the other side pays, use the topic price), or the broker itself, its company, relative or employee may be that other side, or must tell the client about such links. One entry per case.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу гэж бичсэн",
      ask: "what the clause says",
      options: [
        { id: "fee", label: "Нөгөө талаас ч хөлс авна", ask: "the broker also takes a fee from the other side" },
        { id: "self", label: "Зуучлагч өөрөө нөгөө тал байж болно", ask: "the broker, its company, relative or employee may itself be the buyer, seller, tenant, landlord or lender" },
        { id: "clean", label: "Хэлэх үүрэгтэй, эсвэл хориглосон", ask: "the broker must tell the client about such links or fees beforehand, or may not have them" },
      ],
    },
  ],
  note: "Зуучилсан зүйл нь зуучлагчийн өөрийнх, эсвэл нөгөө тал нь зуучлагч өөрөө, түүний оролцдог компани, гэр бүлийн гишүүн, албан тушаал, хөдөлмөрийн харилцаатай хүн нь бол зуучлагч үүнийг гэрээ хийхээс өмнө хэлсэн үед л хөлс, зардлаа авна гэж хуульд заасан.",
  law: ["411.7", "411.8"],
  also: "хоёр талаас хамаатан ашиг сонирхол",
  rules: [
    {
      id: "fee",
      level: "care",
      when: (f, c) => giver(c) && f.is("what", "fee"),
      title: "Зуучлагч нөгөө талаас ч хөлс авахаар байна",
      explain: "Хоёр талаас хөлс авдаг хүн хэний ашиг сонирхлыг түрүүлж бодох нь тодорхойгүй болдог. Зуучлагч гэрээгээ зөрчиж, нөгөө талын ашиг сонирхлын төлөө ажиллавал хөлс, зардлаа авах эрхээ алдана гэж хуульд заасан.",
      advice: "Нөгөө талаас хэдийг авахаа урьдчилж бичгээр хэлэхээр засуулаарай.",
      text: (_, c) => `${c.B.N} нөгөө талаас хөлс авах бол дүнг нь тэр гэрээг байгуулахаас өмнө ${c.A.d} бичгээр мэдэгдэнэ. Мэдэгдээгүй бол ${c.B.n} энэ гэрээгээр хөлс авахгүй.`,
      law: ["411.9"],
    },
    {
      id: "self",
      level: "care",
      when: (f) => f.is("what", "self"),
      title: "Зуучлагч өөрөө, эсвэл ойрын хүн нь нөгөө тал байж болохоор байна",
      explain: (_, c) =>
        giver(c)
          ? "Тэгвэл зуучлагч үнийг танд биш, өөртөө ашигтайгаар тогтоох сонирхолтой болно. Ийм холбоогоо гэрээ хийхээс өмнө танд хэлээгүй зуучлагч хөлс, зардлаа авах эрхгүй, энэ журмыг зөрчсөн хэлцэл хүчин төгөлдөр бус гэж хуульд заасан. Итгэмжлэлтэй хүн таны нэрийн өмнөөс өөртэйгөө гэрээ хийхийг ч хуулиар хориглосон."
          : "Ийм холбоогоо гэрээ хийхээс өмнө үйлчлүүлэгчид хэлээгүй бол та хөлс, зардлаа авах эрхгүй, энэ журмыг зөрчсөн хэлцэл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: (_, c) => (giver(c) ? "Ийм холбоо байвал гэрээ хийхээс өмнө бичгээр хэлж, танаас зөвшөөрөл авахаар засуулаарай." : "Холбоогоо гэрээ хийхээс өмнө бичгээр хэлж, хүлээн авсныг нь гарын үсгээр баталгаажуулаарай."),
      text: (_, c) => `Зуучилсан зүйл нь ${c.B.G} өөрийнх, эсхүл нөгөө тал нь ${c.B.n} өөрөө, түүний оролцдог хуулийн этгээд, гэр бүлийн гишүүн, түүнтэй албан тушаал, хөдөлмөрийн харилцаатай этгээд бол энэ тухай тэр гэрээг байгуулахаас өмнө ${c.A.d} бичгээр мэдэгдэнэ. Мэдэгдээгүй бол ${c.B.n} хөлс, зардал авахгүй.`,
      law: ["411.7", "411.8", "411.10", "70.1"],
    },
  ],
};

const COSTS: Topic = {
  id: "costs",
  label: "Зар, үзүүлэх зэрэг зардал",
  find: "Who pays the broker's expenses, apart from the fee: advertising, photos, showing the place, transport, valuation, documents.",
  fields: [{ id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays these expenses" }],
  also: "зардал зар сурталчилгаа",
  rules: [
    {
      id: "mine",
      level: "care",
      when: (f, c) => giver(c) && f.mine(),
      title: "Зуучлагчийн гаргах зардлыг та төлөхөөр байна",
      explain: "Энэ нь хөлснөөс гадна гарах мөнгө. Гэрээ бүтэхгүй байсан ч нэхэгдэж болзошгүй.",
      advice: "Юуны зардал, хамгийн ихдээ хэдэн төгрөг болохыг бичүүлж, зөвхөн баримттай, таны зөвшөөрсөн зардлыг төлөхөөр болгоорой.",
      text: (_, c) => `${c.B.N} зар, үзүүлэх, бичиг баримтын зардлыг өөрөө хариуцна. ${c.A.N} зөвхөн урьдчилан бичгээр зөвшөөрсөн, баримттай зардлыг төлнө.`,
    },
  ],
};

const WORK: Topic = {
  id: "work",
  label: "Зуучлагчийн хийх ажил",
  find: "What the broker itself must do: advertise, search, show the thing, check the other side, collect papers, help with the contract, report to the client. One entry per clause.",
  note: "Зуучлагч үйлчлүүлэгчийн ашиг сонирхлын төлөө ажиллаж, хэлцэл хийх хүнтэй нь холбож өгнө. Онцгой эрхтэй бол гэрээ байгуулахад нь туслах үүрэгтэй гэж хуульд заасан.",
  law: ["410.1", "411.1"],
  also: "зар үзүүлэх мэдээлэх хийхгүй",
  missing: {
    title: "Зуучлагч яг юу хийх нь бичигдээгүй",
    why: "Зар тавих, хүн хайх, мэдээ өгөх үүргийг бичээгүй бол удаан хугацаанд юу ч хийхгүй байсан ч шаардахад хэцүү.",
    text: (c) =>
      trade(c)
        ? `${c.B.N} зар байршуулж, сонирхсон хүнд үзүүлж, ирсэн санал бүрийг ${c.A.d} даруй мэдэгдэнэ. Хийсэн ажлаа 14 хоног тутам бичгээр мэдээлнэ.`
        : `${c.B.N} ${c.A.d} тохирох саналыг хайж, олсон санал бүрийн нөхцөл, нөгөө талын нэр, хаягийг бичгээр мэдэгдэнэ. Хийсэн ажлаа 14 хоног тутам бичгээр мэдээлнэ.`,
    words: ["сурталчил", "зар байршуул", "зар тавь", "үзүүлэх", "тайлагна"],
    when: giver,
  },
};

const TERMS_TEXT = "Зуучлах зээл: ____________________ төгрөг, сарын хүү ____ хувь, хугацаа ____ сар, нэмэлт зардал ____________________. Зээлдүүлэгч: ____________________ (хаяг ____________________).";
const TERMS_LAW = "Зээл зуучлах гэрээнд зээлийн хэмжээ, хүү, төлөх хугацаа, нэмэлт зардал, зээлдүүлэгчийн нэр, хаяг зэргийг заана гэж хуульд бичсэн.";
const TERMS: Topic = {
  id: "terms",
  label: "Авах зээлийн нөхцөл",
  find: "The loan that the broker is to find: its amount, interest and term, extra costs, the name and address of the lender. One entry.",
  fields: [
    { id: "sum", kind: "money", label: "Зээлийн хэмжээ", ask: "the amount of the loan in төгрөг" },
    { id: "rate", kind: "percent", label: "Хүү", ask: "the interest rate of the loan" },
    {
      id: "lender",
      kind: "choice",
      label: "Зээл өгөх тал",
      ask: "whether the lender is named",
      options: [{ id: "named", label: "Нэрлэсэн", ask: "the name of the lender is written" }],
    },
  ],
  note: TERMS_LAW,
  law: ["412.3"],
  also: "зээл хүү банк",
  whole: [
    {
      id: "gaps",
      level: "care",
      when: (all) => (all.length > 0 && ["sum", "rate", "lender"].some((id) => all.every((f) => f.none(id))) ? all : []),
      title: "Авах зээлийн хэмжээ, хүү, зээлдүүлэгчийн нэрийн аль нэг нь дутуу байна",
      explain: `${TERMS_LAW} Дутуу бол ямар зээл зуучилбал хөлс төлөх нь маргаантай болно.`,
      advice: (_, c) => (giver(c) ? "Дутууг нь тоо, нэрээр бөглүүлээрэй. Ингэвэл танд таарахгүй зээл санал болгоод хөлс нэхэх маргаан багасна." : "Дутууг нь тоо, нэрээр бөглөөрэй."),
      text: TERMS_TEXT,
      law: ["412.3"],
    },
  ],
  missing: {
    title: "Авах зээлийн хэмжээ, хүү, хугацаа бичигдээгүй",
    why: `${TERMS_LAW} Эдгээр байхгүй бол ямар зээл зуучилбал хөлс төлөх нь маргаантай болно.`,
    text: TERMS_TEXT,
    law: ["412.3"],
    words: ["хүү", "зээлдүүлэгч", "зээлийн хэмжээ"],
    when: loan,
  },
};

const LICENCE: Topic = {
  id: "licence",
  label: "Зуучлагчийн зөвшөөрөл",
  find: "The broker's own permit, licence or registration as a broker (зөвшөөрөл, Санхүүгийн зохицуулах хороо), with its number.",
  note: "Үл хөдлөх хөрөнгө зуучлах байгууллага Санхүүгийн зохицуулах хорооны зөвшөөрөлтэй ажиллана. Зөвшөөрлийн бүртгэлийг хороо хөтөлдөг.",
  law: ["L16530780109311-8.2#2.52", "L446-3.1.10", "L446-22.1", "L446-23.1"],
  also: "зөвшөөрөл лиценз",
  missing: {
    title: "Зуучлагчийн зөвшөөрөл бичигдээгүй",
    why: (c) =>
      giver(c)
        ? "Байр, газар зуучлах байгууллага Санхүүгийн зохицуулах хорооны зөвшөөрөлтэй ажиллана. Зөвшөөрөлтэй байгууллага, үйлчлүүлэгч хоёрын маргааныг тэр хороо бүрэн эрхийнхээ хүрээнд урьдчилан шийддэг тул танд гомдлоо тавих газар бий болно."
        : "Байр, газар зуучлах байгууллага Санхүүгийн зохицуулах хорооны зөвшөөрөлтэй ажиллана. Дугаараа бичвэл үйлчлүүлэгч эргэлзэхгүй.",
    text: (c) => `${c.B.N} нь үл хөдлөх эд хөрөнгө зуучлалын үйл ажиллагаа эрхлэх, Санхүүгийн зохицуулах хорооноос олгосон ____________________ дугаартай зөвшөөрөлтэй болно.`,
    law: ["L16530780109311-8.2#2.52", "L446-3.1.10", "L446-22.1", "L446-33.1"],
    words: ["зөвшөөрөлтэй", "зөвшөөрлийн", "лиценз", "зохицуулах хороо"],
    when: (c) => says(c, "object", "what", "home"),
  },
};

const ENDS_ON: Topic = {
  ...TERM,
  fields: [{ id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "the length of this brokerage contract in months (a year is 12); empty if only dates are given" }],
  rules: [{ ...LONG, id: "long", when: (f, c) => giver(c) && over(f, "months") > 6 && c.found("exclusive").some((x) => x.is("how", "only") && x.none("months")), title: (f) => `Зөвхөн энэ зуучлагчтай ${f.num("months")} сар ажиллахаар байна` }],
  missing: {
    title: "Гэрээ хэзээ дуусах нь бичигдээгүй",
    why: "Хугацаа тохироогүй бол зуучлалын гэрээг хэдийд ч дуусгавар болгож болно. Харин онцгой эрхийг тодорхой хугацаагаар өгдөг гэж хуульд заасан.",
    text: TERM.missing!.text,
    law: ["410.3", "411.1"],
    words: TERM.missing!.words,
  },
};

const LEAVE_LAW = "Хугацаа тохироогүй зуучлалын гэрээг хэдийд ч дуусгаж болно. Онцгой эрх өгсөн гэрээг зөвхөн онцгой нөхцөл байдал гарсан үед цуцалж болно. Харин өөрөөр заагаагүй бол зургаан сар өнгөрсний дараа хугацаа харгалзахгүй цуцалж болно гэж хуульд заасан.";
const LEAVE: Topic = {
  ...END,
  note: LEAVE_LAW,
  law: ["410.3", "411.5", "411.6"],
  missing: {
    title: "Гэрээг яаж цуцлах нь бичигдээгүй",
    why: LEAVE_LAW,
    text: (c) =>
      only(c)
        ? "Нэг тал үүргээ зөрчиж, бичгээр өгсөн 10 хоногийн хугацаанд арилгаагүй, эсхүл өөр онцгой нөхцөл байдал бий болсон бол нөгөө тал гэрээг цуцалж болно."
        : "Гэрээг цуцлах тал энэ тухайгаа нөгөө талдаа 10 хоногийн өмнө бичгээр мэдэгдэнэ. Нэг тал үүргээ зөрчиж, бичгээр өгсөн хугацаанд арилгаагүй бол нөгөө тал гэрээг цуцалж болно.",
    law: ["410.3", "411.5", "411.6"],
    words: END.missing!.words,
  },
};

const TIED: Topic = {
  ...LOCKED,
  find: "A clause that forbids a party to end the brokerage contract early, or makes that party lose or pay money for ending it early. What the client pays for using another broker or for refusing the person found belongs to the topics another and due.",
  note: "Онцгой эрх өгсөн гэрээг онцгой нөхцөл байдал гарсан үед, өөрөөр заагаагүй бол зургаан сар өнгөрсний дараа хугацаа харгалзахгүй цуцалж болно гэж хуульд заасан.",
  law: ["411.5", "411.6"],
  rules: [
    {
      id: "banned",
      level: "care",
      when: (f) => f.mine() && f.is("how", "banned"),
      title: "Та гэрээг хугацаанаас өмнө цуцлах эрхгүй гэжээ",
      explain: `Хуулиар онцгой эрх өгсөн гэрээг онцгой нөхцөл байдал гарсан үед, бусад урт хугацаатай гэрээг хүндэтгэн үзэх шалтгаан гарсан үед хугацаанаас нь өмнө дуусгаж болно. ${STANDARD}`,
      advice: "Нөгөө тал үүргээ биелүүлэхгүй, эсвэл онцгой шалтгаан гарвал цуцлах эрхээ бичүүлээрэй.",
      text: "Нэг тал үүргээ зөрчиж, бичгээр өгсөн 10 хоногийн хугацаанд арилгаагүй, эсхүл өөр онцгой нөхцөл байдал бий болсон бол нөгөө тал гэрээг цуцалж болно.",
      law: ["411.5", "221.1", "202.2.8"],
    },
    ...LOCKED.rules!.filter((r) => r.id === "pay"),
  ],
};

const FINE: Topic = {
  ...PENALTY,
  find: "A penalty, fine or late fee (алданги, торгууль, анз) that a party must pay for being late or for breaking the contract. Make one entry for each amount and each paying party. What the client pays for using another broker, for finding the buyer itself or for refusing the person found belongs to the topics another, own and due. What the client pays for dealing behind the broker's back with a person whom the broker introduced belongs here.",
};

export const BROKER: CheckDef = {
  key: "broker",
  what: "A brokerage contract: an agent or broker finds a buyer, seller, tenant, landlord, lender or a job in Mongolia for a client and is paid a fee for it.",
  topics: [OBJECT, FEE, DUE, BACK, EXCLUSIVE, ANOTHER, OWN, TAIL, DIFF, MONEY, POWER, TIES, COSTS, WORK, TERMS, LICENCE, ENDS_ON, FINE, LEAVE, TIED],
  before: [
    { text: "Байр, машин зарах, авах гэж байгаа бол ижил төстэйг нь хэдээр зарж байгааг хэд хэдэн зараас өөрөө хараарай. Зуучлагчийн хэлсэн үнэ бодитой эсэхийг мэдэхэд амар.", only: "a" },
    { text: "Гэрчилгээ, машины бичиг баримтынхаа эхийг зуучлагчид үлдээхгүй байгаарай. Хуулбар нь хангалттай.", only: "a" },
    { text: "Нөгөө талтай хийх гэрээгээ өөрөө уншаад, үнэ, мөнгө шилжүүлэх данс нь зуучлагчийн хэлснээс өөр биш эсэхийг хараарай.", only: "a" },
    { text: "Үйлчлүүлэгч жинхэнэ эзэн мөн эсэх, тухайн зүйл барьцаанд байгаа эсэхийг бичиг баримт, лавлагаагаар нь шалгаарай.", only: "b" },
    { text: "Танилцуулсан хүн бүрийн нэр, өдрийг бичиж, үйлчлүүлэгчээр гарын үсэг зуруулж байгаарай. Хөлсөө нэхэхэд хэрэг болно.", only: "b" },
    { text: "Хөлс, урьдчилгааг дансаар шилжүүлж, гүйлгээний утга дээр юуны мөнгө болохыг бичээрэй." },
  ],
};
