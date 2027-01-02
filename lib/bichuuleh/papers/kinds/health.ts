import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMoney, askSome, askYesNo, when, type Ctx, type Tell } from "@/lib/bichuuleh/kit/assemble";
import type { Said } from "@/lib/bichuuleh/kit/words";
import { picked } from "@/lib/bichuuleh/multi";
import { IMMATERIAL } from "@/lib/bichuuleh/papers/kinds/harm";
import { joined, type Ask, type Get, type Ground, type Kind, type Office, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { HEALTH_LAW, RIGHTS_LAW, drugOffice, healthOffice, insuredOffice, rightsOffice } from "@/lib/bichuuleh/papers/kinds/offices";
import { CHILD, CHILD_LAW, GAVE_LETTER, LATE, childFact, childField, type Whose } from "@/lib/bichuuleh/papers/kinds/shared-k-self";
import { dayMn, mntWords } from "@/lib/bichuuleh/text";
import type { ClauseSource, Note, PrivateField } from "@/lib/bichuuleh/types";

/**
 * Эмнэлэг, эмийн сантай маргах: эрүүл мэндийн хохирол, нас баралт, тусламж үзүүлээгүй, төлбөр, баримт, нууц.
 * Эмч буруутай гэж хаана ч бичихгүй: болсон явдал, шаардлага, «гэж үзэж байна». Тусламж стандартад нийцсэн эсэхийг шинжээч тогтооно.
 */
const DATA = "L16390288615991";

const HARM = "Эмчилгээ, мэс засал, эмээс болж эрүүл мэнд хохирсон";
const DEATH = "Гэр бүлийн хүн маань нас барсан";
const REFUSED = "Тусламж үзүүлээгүй, буцаасан";
const PAID = "Төлөх ёсгүй төлбөр авсан";
const RECORDS = "Өвчний түүх, шинжилгээний хариуг өгөхгүй байна";
const SECRET = "Өвчний нууцыг маань бусдад задруулсан";

const ME = "Би өөрөө";
const KID = "16 нас хүрээгүй хүүхэд маань";
const TEEN = "16, 17 настай хүүхэд маань";

const HUSBAND = "Нөхөр";
const WIFE = "Эхнэр";
const FATHER = "Эцэг";
const MOTHER = "Эх";
const SON = "Хүүхэд";
const KIN = "Ах, эгч, дүү, өвөө, эмээ, ач, зээ";

const SURGERY = "Мэс засал, нарийн төвөгтэй оношилгоо";
const TREAT = "Бусад эмчилгээ, онош, тариа, шүдний эмчилгээ";
const DELAY = "Яаралтай тусламжийг оройтуулсан, үзүүлээгүй";
const DRUG = "Эмийн сангаас авсан эм";
const UNSIGNED = "Үгүй";

const NO_CASE = "Үгүй";
const FINED = "Зөрчлөөр шийтгэсэн";
const CONVICTED = "Шүүх гэм буруутайд тооцсон, хохирлыг шийдээгүй";
/** Эрүүгийн шүүх хангасан, хэрэгсэхгүй болгосон хохирлыг дахин нэхэмжлэхгүй (L12694-36.4#1) */
const SETTLED = "Шүүх гэм буруутайд тооцож, хохирлыг бас шийдсэн";
const OPEN = "Эрүүгийн хэрэг нь шийдэгдээгүй байна";

const CURE = "Эмчилгээнд зарцуулсан мөнгө";
const NEXT = "Цаашдын эмчилгээний мөнгө";
const WAGE = "Авч чадаагүй цалин, орлого";
const MONTHLY = "Хөдөлмөрийн чадвар алдсаны сар бүрийн төлбөр";
const MORAL = "Сэтгэл санааны хохирол";
const BURIAL = "Оршуулгын зардал";
const LAST = "Нас барахаас өмнөх эмчилгээний зардал";
const KEEP = "Асрамжид нь байсан хүнд сар бүр төлөх мөнгө";
const FOR_KIDS = "Хүүхдэд нь: би тэднийг төлөөлж байгаа";
const FOR_ME = "Надад: хөдөлмөрийн чадваргүй, түүний асрамжид байсан";
const FOR_CARE = "Надад: 8 нас хүрээгүй хүүхэд, дүү, ачийг нь асарч байгаа";

const URGENT = "Яаралтай тусламж хэрэгтэй байсан";
const LABOUR = "Төрөх гэж очсон";
const SENT = "Өрх, сумын эмчийн илгээх бичигтэй очсон";
const DENTAL = "Шүд, эрүү, нүүрний өвчнөөр очсон";
const OWN_CLINIC = "Өөрийн минь харьяа өрх, сумын эмнэлэг";
const UNSENT = "Илгээх бичиггүй очсон";

const MEDS = "Хэвтэж эмчлүүлэхэд эм, хэрэгслийг өөрөөр авахуулсан";
const SHARE = "Даатгалаас төлөх хэсгийг өөрөөр төлүүлсэн";
const FREE_URGENT = "Яаралтай, түргэн тусламжид мөнгө авсан";
const BIRTH = "Жирэмсэн, төрөх үеийн тусламжид мөнгө авсан";
const CLINIC = "Өрх, сумын эмнэлэг мөнгө авсан";
const OTHER_FEE = "Бусад";

const MY_PAPERS = "Миний";
const KID_PAPERS = "18 нас хүрээгүй хүүхдийн минь";
const LATE_PAPERS = "Нас барсан гэр бүлийн хүний минь";
const STATE = "Улсын, аймаг, дүүрэг, сумын эмнэлэг";
const PRIVATE = "Хувийн эмнэлэг, өрхийн эмнэлэг";

const ONLINE = "Сошиал сүлжээ, цахим хуудас, мэдээллийн хэрэгсэлд";
const AT_WORK = "Ажлын газар, сургууль, бусад байгууллагад";
const PEOPLE = "Хамаатан, танил, бусад хүнд";
const HUSH = "Цаашид задруулахыг зогсоох";
const PAY = "Мөнгөн нөхөн төлбөр авах";

const BODILY = [HARM, DEATH];
const wantsId = (get: Get) => (get("healthWhat") === DEATH ? "healthLoss" : get("healthWho") === KID ? "healthWantsKid" : "healthWants");
const wants = (get: Get, option: string) => BODILY.includes(get("healthWhat")) && picked(get(wantsId(get))).includes(option);
const isKid = (get: Get) => (get("healthWhat") === RECORDS ? get("healthWhose") === KID_PAPERS : get("healthWhat") !== DEATH && [KID, TEEN].includes(get("healthWho")));
/** Тусламж авсан, мэдээлэл нь байгаа хүн */
const patient = (c: Ctx, me: Said): Whose => (c.is("healthWhat", DEATH) || (c.is("healthWhat", RECORDS) && c.is("healthWhose", LATE_PAPERS)) ? LATE : isKid(c.get) ? CHILD : me);
const kid = (c: Ctx, me: Said): ClauseSource[] => (isKid(c.get) ? [childFact(c, "healthKid", me, "Өвчтөн")] : []);
const on = (c: Ctx) => dayMn(c.get("healthOn"));
const care = (c: Ctx) => c.field("healthCare");

interface Case {
  subject: string;
  fields(a: Record<string, string>): PrivateField[];
  asks(c: Ctx, w: Who, p: Whose): Ask[];
  facts(c: Ctx, w: Who, p: Whose): ClauseSource[];
  grounds(c: Ctx, w: Who, p: Whose): Ground[];
  office(c: Ctx, w: Who, p: Whose): Office | null;
  explain(t: Tell): string[];
  warn?(t: Tell): Note[];
}

// ───────────────────────── Эрүүл мэндийн хохирол, нас баралт ─────────────────────────

/** Ямар тусламжтай холбоотой: асуух үг, баримт, эмнэлгийн үүрэг */
const HOW: Record<string, { label: string; holder: string; fact(c: Ctx, w: Who, p: Whose): string; duty(w: Who, p: Whose): Omit<Ground, "key"> }> = {
  [SURGERY]: {
    label: "Ямар мэс засал, оношилгоо хийсэн бэ?",
    holder: "Мухар олгойн мэс засал",
    fact: (c, { you }, p) => `${you.N} ${when_(c)}${p.d} дараах мэс засал, нарийн төвөгтэй оношилгоо хийсэн: ${care(c)}.`,
    duty: standard,
  },
  [TREAT]: {
    label: "Ямар эмчилгээ, тусламж авсан бэ?",
    holder: "Шүдний сувгийн эмчилгээ",
    fact: (c, { you }, p) => `${you.N} ${when_(c)}${p.d} дараах тусламж, үйлчилгээ үзүүлсэн: ${care(c)}.`,
    duty: standard,
  },
  [DELAY]: {
    label: "Ямар шалтгаанаар, ямар тусламж хэрэгтэй болсон бэ?",
    holder: "Цээжээр хүчтэй өвдөж, амьсгаадсан",
    fact: (c, { you }, p) => `${when_(c) ? `${when_(c)}${p.d}` : p.D} яаралтай тусламж шаардлагатай болсон: ${care(c)}. ${you.N} энэ тусламжийг цаг тухайд нь үзүүлээгүй.`,
    duty: ({ you }, p) => ({ text: `Иймд ${you.n} ${p.d} яаралтай тусламжийг цаг алдалгүй үзүүлэх үүрэгтэй байсан.`, law: ["L49-28.4.2", "L11929-10.2"] }),
  },
  [DRUG]: {
    label: "Ямар эм авсан бэ? Нэр, тун, тоо",
    holder: "Амоксициллин 500 мг, 20 ширхэг",
    fact: (c, { you }, p) => `${p.N} ${when_(c)}${you.abl} авсан дараах эмийг хэрэглэсэн: ${care(c)}.`,
    duty: ({ you }) => ({ text: `Иймд ${you.n} аюулгүй, стандартад нийцсэн эм олгож, түүнийг хэрэглэх аргыг тайлбарлах үүрэгтэй.`, law: ["HEHT-12.1", "L17140713569541-29.4.1"] }),
  },
};
function standard({ you }: Who): Omit<Ground, "key"> {
  return { text: `Иймд ${you.n} тусламж, үйлчилгээг стандарт, мөрдөх удирдамжийн дагуу үзүүлэх үүрэгтэй.`, law: ["L49-20.2.3", "L49-28.4.3"] };
}
/** Нас баралтад асуусан өдөр нь нас барсан өдөр тул тусламжийн өдөр болгож бичихгүй */
function when_(c: Ctx): string {
  return c.is("healthWhat", HARM) ? `${on(c)} ` : "";
}
const how = (c: Ctx) => HOW[c.get("healthHow")] ?? HOW[TREAT]!;
const caseFact = (c: Ctx): ClauseSource[] =>
  c.is("healthCase", FINED) ? [{ key: "police", text: "Энэ асуудлаар зөрчлийн хэргээр шийтгэл оногдуулсан." }] : c.is("healthCase", CONVICTED) ? [{ key: "police", text: "Энэ асуудлаар эрүүгийн хэргийн шүүхийн шийтгэх тогтоол гарсан." }] : [];
/** 498.1: зөвхөн ажил үүргээ гүйцэтгэх явцад, буруугаасаа учруулсан гэм хор */
const staff = (you: Said): Ground => ({ key: "staff", text: `Ажилтан нь ажил үүргээ гүйцэтгэх явцад буруугаасаа учруулсан гэм хорыг ${you.n} ажил олгогчийн хувьд хариуцна.`, law: ["498.1"] });
const liable = (c: Ctx, { me, you, court }: Who): Ground[] => [
  { key: "cause", text: `Иймд ${you.n} дээрх гэм хорыг хариуцан арилгах үүрэгтэй гэж ${me.n} үзэж байна.`, law: ["497.1"] },
  staff(you),
  ...(court && c.is("healthCase", CONVICTED) ? [{ key: "separate", text: "Энэ хохирлыг эрүүгийн хэрэгтэй хамт шийдвэрлээгүй байна.", law: ["IHSH-17.2"] }] : []),
];
const bodilyOffice = (c: Ctx, { you }: Who): Office => (c.is("healthHow", DRUG) ? drugOffice() : healthOffice(`${you.G} үзүүлсэн тусламж, үйлчилгээ хууль тогтоомж, стандарт, удирдамжид нийцсэн эсэхийг шалгаж өгнө үү.`, { ethics: true }));
const DECIDED = "Шийтгэх тогтоол, тэр хэрэгт гарсан шинжээчийн дүгнэлтийнхээ хуулбарыг хавсаргаарай.";
const PROVE = "Тусламж стандартад нийцсэн эсэх, хохирол түүнээс болсон эсэхийг шинжээч тогтооно. Шинжээчийг шүүх, мөрдөгч зэрэг эрх бүхий байгууллага томилдог, та өөрөө захиалж чадахгүй. Нэхэмжлэлд энэ хүсэлт өөрөө орно.";
const ASK_THERE = "Тусламж стандартад нийцсэн эсэх, хохирол түүнээс болсон эсэхийг шинжээч тогтооно. Эрүүгийн хэрэг явж байгаа тул шинжилгээ хийлгэх хүсэлтээ мөрдөгч, прокурорт бичгээр гаргаарай.";
const proof = (t: Tell) => (t.is("healthCase", CONVICTED) ? DECIDED : t.is("healthCase", OPEN) ? ASK_THERE : PROVE);
const NAME_FIRM = "Нөгөө талд эмчийн биш, эмнэлэг, эмийн сангийн нэр, хаягийг бичээрэй. Ажилтных нь учруулсан хохирлыг ажил олгогч нь хариуцдаг.";
const COPIES = "Өвчний түүх, шинжилгээний хариуныхаа хуулбарыг эхлээд аваарай. Өгөхгүй бол шүүхээр гаргуулж болно.";
const bodilyWarn = (t: Tell): Note[] => [
  ...(t.is("healthWhat", HARM) && t.is("healthHow", SURGERY) && t.is("healthConsent", UNSIGNED) ? [{ text: "Бичгээр зөвшөөрөл авалгүй хийсэн мэс заслын зөрчлийг хийснээс нь хойш зургаан сарын дотор л шалгаж, торгодог. Байцаагчид хандах бол хойшлуулж болохгүй.", law: "L12695-1.5#1.1" }] : []),
  { text: "Хохирлоо хойшлуулалгүй нэхэмжлээрэй. Ерөнхий хугацаа арван жил боловч төлбөртэй тусламж, эмийг гэрээгээр авсан гэж үзвэл гурван жил болно.", law: "75.2.1" },
  { text: "Гэм хор өөрийнх нь буруугаас болоогүй гэдгийг нөгөө тал нотолж чадвал хариуцлагаас чөлөөлөгдөнө. Тиймээс баримт, гэрчээ сайн бүрдүүлээрэй.", law: "497.2" },
  ...(t.is("healthCase", NO_CASE) ? [{ text: "Гэмт хэргийн шинжтэй гэж үзвэл цагдаад мэдэгдэж болно. Эрүүгийн хэрэг үүсвэл хохирлыг тэр хэрэгт нь хамт шийддэг тул түүнийг дуустал иргэний шүүх нэхэмжлэлийг хэлэлцэхгүй.", law: "IHSH-17.3" }] : []),
  { text: `${t.is("healthHow", DRUG) ? "Эмийн сангийн" : "Эмнэлгийн"} нэр хүндийг унагаах зорилготой худал мэдээлэл өгч болохгүй. Сошиал сүлжээнд бичихээсээ өмнө баримтаа бүрдүүлээрэй.`, law: "L49-43.2.9" },
];

const harm: Case = {
  subject: "Эрүүл мэндэд учирсан хохирлыг арилгуулах тухай",
  fields: (a) => [
    { key: "healthCare", label: (HOW[a.healthHow ?? ""] ?? HOW[TREAT]!).label, placeholder: (HOW[a.healthHow ?? ""] ?? HOW[TREAT]!).holder },
    { key: "healthHarm", label: "Эрүүл мэндэд ямар хохирол учирсан бэ? Мөр бүрд нэг", placeholder: "Хагалгааны шарх идээлж, 21 хоног хэвтсэн", multiline: true },
  ],
  asks: ({ get, num }, { you }, p) => [
    ...(wants(get, CURE) ? [{ key: "cure", what: "эмчилгээ, сувилгааны зардал", sum: num("healthCure") }] : []),
    ...(wants(get, NEXT) ? [{ key: "next", what: "цаашдын эмчилгээний зайлшгүй зардал", sum: num("healthNext") }] : []),
    ...(wants(get, WAGE) ? [{ key: "wage", what: "дутуу авсан цалин хөлс, орлого", sum: num("healthWage") }] : []),
    ...(wants(get, MONTHLY) ? [{ key: "monthly", claim: `${you.Abl} ${p.d} хөдөлмөрийн чадвар алдсаны төлбөрт сар бүр ${mntWords(num("healthMonthly"))} хөдөлмөрийн чадвар алдалт тогтоогдсон хугацаанд гаргуулах.`, letter: `${p.D} хөдөлмөрийн чадвар алдсаны төлбөрт сар бүр ${mntWords(num("healthMonthly"))} хөдөлмөрийн чадвар алдалт тогтоогдсон хугацаанд төлөх.`, worth: num("healthMonthly") * 12, pay: true }] : []),
    ...(wants(get, MORAL) ? [{ key: "moral", what: "сэтгэцэд учирсан хор уршгийн нөхөн төлбөр", sum: num("healthMoral") }] : []),
  ],
  facts: (c, w, p) => [
    { key: "care", text: how(c).fact(c, w, p) },
    ...(c.is("healthHow", SURGERY) && c.is("healthConsent", UNSIGNED) ? [{ key: "consent", text: `${w.you.N} үүнээс өмнө ${w.me.abl} бичгээр зөвшөөрөл аваагүй.` }] : []),
    { key: "harm", text: `Үүний улмаас ${p.g} эрүүл мэндэд дараах хохирол учирсан гэж ${w.me.n} үзэж байна: ${joined(c, "healthHarm")}.` },
    ...(wants(c.get, CURE) ? [{ key: "cure", text: `${w.me.N} ${isKid(c.get) ? `${p.g} эмчилгээнд` : "эмчилгээндээ"} ${mntWords(c.num("healthCure"))} зарцуулсан.` }] : []),
    ...(wants(c.get, NEXT) ? [{ key: "next", text: `${p.D} цаашид эмчилгээ шаардлагатай байна.` }] : []),
    ...(wants(c.get, WAGE) ? [{ key: "wage", text: `${p.N} үүнээс болж ${mntWords(c.num("healthWage"))}ийн цалин, орлого дутуу авсан.` }] : []),
    ...(wants(c.get, MONTHLY) ? [{ key: "monthly", text: `Үүнээс болж ${p.g} хөдөлмөрийн чадвар алдагдсан, эсхүл буурсан.` }] : []),
    ...(wants(c.get, MORAL) ? [{ key: "moral", text: `${p.G} сэтгэцэд үүнээс болж хор уршиг учирсан гэж ${w.me.n} үзэж байна.` }] : []),
    ...caseFact(c),
  ],
  grounds: (c, w, p) => {
    const [cure, wage] = [wants(c.get, CURE), wants(c.get, WAGE)];
    return [
      { key: "duty", ...how(c).duty(w, p) },
      ...(c.is("healthHow", SURGERY) && c.is("healthConsent", UNSIGNED) ? [{ key: "consent", text: `Иймд ${w.you.n} ${w.me.abl} урьдчилан бичгээр зөвшөөрөл авах ёстой байсан.`, law: ["L49-36.2"] }] : []),
      ...liable(c, w),
      ...(cure || wage ? [{ key: "cost", text: `Иймд ${w.you.n} үүнтэй холбогдон гарсан ${cure ? (wage ? "зардал, дутуу авсан цалин, орлогыг" : "зардлыг") : "дутуу авсан цалин, орлогыг"} төлөх үүрэгтэй.`, law: c.is("healthWho", KID) ? ["505.1", "506.1"] : ["505.1"] }] : []),
      ...(wants(c.get, NEXT) ? [{ key: "next", text: `Иймд ${w.me.n} цаашдын эмчилгээний зайлшгүй зардлыг урьдчилан төлүүлэхээр шаардаж байна.`, law: ["228.4"] }] : []),
      ...(wants(c.get, MONTHLY) ? [{ key: "monthly", text: `Иймд ${w.you.n} хөдөлмөрийн чадвар алдсаны төлбөрийг сар бүр төлөх үүрэгтэй.`, law: ["228.3", "509.1"] }] : []),
      ...(wants(c.get, MORAL) ? [{ key: "moral", text: `Иймд ${w.you.n} сэтгэцэд учирсан хор уршгийг мөнгөөр арилгах үүрэгтэй.`, law: ["230.2", "511.3"] }] : []),
    ];
  },
  office: bodilyOffice,
  explain: (t) => [NAME_FIRM, COPIES, proof(t), ...(wants(t.get, MORAL) ? ["Сэтгэл санааны хохирлын хэмжээг шүүх тогтооно. Таны бичсэн дүнгээс бага гарч болно."] : []), ...(t.is("healthWho", KID) ? ["Хүүхэд 16 нас хүртэл эдгэрэхгүй бол хөдөлмөрийн чадвар алдсаны төлбөрийг тэр үед нэмж нэхэмжилж болно."] : []),
    ...(wants(t.get, MONTHLY) ? ["Хөдөлмөрийн чадвар хэдэн хувь алдагдсаныг харуулах эмнэлгийн дүгнэлтээ хавсаргаарай. Чадвар нь өөрчлөгдвөл сар бүрийн төлбөрийг нэмэх, эсвэл бууруулахыг шаардаж болно."] : []),
    ...(t.is("healthHow", SURGERY) && t.is("healthConsent", UNSIGNED) ? ["Бичгээр зөвшөөрөл авалгүй мэс засал, нарийн төвөгтэй оношилгоо хийвэл торгох зөрчил болдог. Түүнийг эмчилгээний чанарын хяналтын улсын байцаагч шалган шийдвэрлэнэ."] : []),
    ...(!t.is("healthHow", DRUG) && wants(t.get, CURE) ? ["Эмнэлгийн буруугаас хүндрэл гарсан нь тогтоогдвол даатгалтай хүний тусламж, үйлчилгээний зардлыг тэр эмнэлэг төлдөг. Энэ талаар эрүүл мэндийн даатгалын байгууллагад ч гомдол гаргаж болно."] : []),
  ],
  warn: bodilyWarn,
};

const KIN_WORD: Record<string, string> = { [HUSBAND]: "нөхөр", [WIFE]: "эхнэр", [FATHER]: "эцэг", [MOTHER]: "эх", [SON]: "хүүхэд", [KIN]: "төрөл садан" };
const KEPT: Record<string, { fact(c: Ctx, me: Said): string; term: string }> = {
  [FOR_KIDS]: { fact: (c, me) => `Талийгаачийн асрамжид дараах насанд хүрээгүй хүүхэд байсан бөгөөд ${me.n} түүнийг хууль ёсоор төлөөлж байна: ${joined(c, "healthKept")}.`, term: "508.4.1" },
  [FOR_ME]: { fact: (_, me) => `${me.N} хөдөлмөрийн чадваргүй бөгөөд талийгаачийн асрамжид байсан.`, term: "508.4" },
  [FOR_CARE]: { fact: (c, me) => `${me.N} байнгын цалин хөлс, орлогогүй бөгөөд талийгаачийн найман нас хүрээгүй дараах хүүхэд, дүү, ачийг асран хүмүүжүүлж байна: ${joined(c, "healthKept")}.`, term: "508.4.4" },
};
const death: Case = {
  subject: "Нас барсантай холбогдсон гэм хорыг арилгуулах тухай",
  fields: (a) => [
    { key: "healthDead", label: "Талийгаачийн овог, нэр, төрсөн огноо", placeholder: "Дамбын Болд, 1970-03-08" },
    { key: "healthCare", label: (HOW[a.healthHow ?? ""] ?? HOW[TREAT]!).label, placeholder: (HOW[a.healthHow ?? ""] ?? HOW[TREAT]!).holder },
    ...(picked(a.healthLoss ?? "").includes(KEEP) && a.healthKeep !== FOR_ME ? [{ key: "healthKept", label: "Хүүхэд бүрийн овог, нэр, төрсөн огноо. Мөр бүрд нэг", placeholder: "Болдын Тэмүүлэн, 2016-05-12", multiline: true }] : []),
  ],
  asks: ({ get, num, is, yes }, { me, you }) => [
    ...(wants(get, BURIAL) ? [{ key: "burial", what: "оршуулгын зайлшгүй зардал", sum: num("healthBurial") }] : []),
    ...(wants(get, LAST) ? [{ key: "last", what: "талийгаачийн эмчилгээний зардал", sum: num("healthLast") }] : []),
    ...(wants(get, KEEP)
      ? [
          {
            key: "keep",
            claim: `${you.Abl} ${is("healthKeep", FOR_KIDS) ? "доор нэр дурдсан хүүхдэд" : me.d} тэжээгчээ алдсаны төлбөрт сар бүр ${mntWords(num("healthKeepSum"))} хуульд заасан хугацааны туршид гаргуулах.`,
            letter: `${is("healthKeep", FOR_KIDS) ? "Дээрх хүүхдэд" : me.D} тэжээгчээ алдсаны төлбөрт сар бүр ${mntWords(num("healthKeepSum"))} хуульд заасан хугацааны туршид төлөх.`,
            worth: num("healthKeepSum") * 12,
            pay: true,
          },
        ]
      : []),
    ...(is("healthCase", CONVICTED) && yes("healthGrief") ? [{ key: "grief", what: "сэтгэцэд учирсан гэм хорын нөхөн төлбөр", sum: num("healthGriefSum") }] : []),
  ],
  facts: (c, w, p) => [
    { key: "dead", text: `Талийгаач ${c.field("healthDead")} нь ${w.me.g} ${KIN_WORD[c.get("healthKin")] ?? KIN_WORD[KIN]} бөгөөд ${on(c)} нас барсан.` },
    { key: "care", text: how(c).fact(c, w, p) },
    { key: "why", text: `Энэ нь түүний нас барахад нөлөөлсөн гэж ${w.me.n} үзэж байна.` },
    ...(wants(c.get, BURIAL) ? [{ key: "burial", text: `${w.me.N} талийгаачийн оршуулгад ${mntWords(c.num("healthBurial"))} зарцуулсан.` }] : []),
    ...(wants(c.get, LAST) ? [{ key: "last", text: `${w.me.N} талийгаачийн эмчилгээнд ${mntWords(c.num("healthLast"))} зарцуулсан.` }] : []),
    ...(wants(c.get, BURIAL) || wants(c.get, LAST) ? [{ key: "heir", text: `${w.me.N} талийгаачийн өв залгамжлагч мөн.` }] : []),
    ...(wants(c.get, KEEP) ? [{ key: "kept", text: KEPT[c.get("healthKeep")]!.fact(c, w.me) }] : []),
    ...(c.is("healthCase", CONVICTED) && c.yes("healthGrief") ? [{ key: "grief", text: `${w.me.N} талийгаачтай хамт амьдарч байсан гэр бүлийн насанд хүрсэн гишүүн.` }] : []),
    ...caseFact(c),
  ],
  grounds: (c, w, p) => [
    { key: "duty", ...how(c).duty(w, p) },
    ...liable(c, w),
    ...(wants(c.get, BURIAL) || wants(c.get, LAST) ? [{ key: "heir", text: `Иймд ${w.me.n} өв залгамжлагчийн хувьд энэ зардлыг ${w.you.abl} шаардаж байна.`, law: ["508.1"] }] : []),
    ...(wants(c.get, KEEP) ? [{ key: "keep", text: `Иймд ${w.you.n} энэ төлбөрийг сар бүр төлөх үүрэгтэй.`, law: ["508.2", KEPT[c.get("healthKeep")]!.term, "509.1"] }] : []),
    ...(c.is("healthCase", CONVICTED) && c.yes("healthGrief") ? [{ key: "grief", text: `Иймд ${w.me.n} сэтгэцэд учирсан гэм хорыг арилгуулахаар шаардаж байна.`, law: ["508.5", "511.5"] }] : []),
  ],
  office: bodilyOffice,
  explain: (t) => [NAME_FIRM, COPIES, proof(t), ...(t.is("healthCase", CONVICTED) ? [] : [`Гэр бүлийн гишүүн сэтгэл санааны хохирлоо зөвхөн гэмт хэргийн улмаас нас барсан үед шаардаж чадна. Тиймээс энэ бичигт оруулаагүй.${t.is("healthCase", OPEN) ? " Эрүүгийн хэрэгт гаргах нэхэмжлэлдээ оруулж болно." : ""}`])],
  warn: (t) => [...(t.is("healthKin", KIN) && (wants(t.get, BURIAL) || wants(t.get, LAST)) ? [{ text: "Талийгаачийн эхнэр, нөхөр, хүүхэд, эцэг, эх байгаа бол зардлыг тэд өвлөгчийн хувьд нэхэмжилнэ. Ах, эгч, дүү, ач, зээ, өвөө, эмээ тийм өвлөгч байхгүй, эсвэл татгалзсан үед л өвлөгч болдог.", law: "520.1.2" }] : []), ...bodilyWarn(t)],
};

// ───────────────────────── Тусламж үзүүлээгүй ─────────────────────────

const mustHelp = ({ you }: Who, p: Whose) => `Иймд ${you.n} ${p.d} энэ тусламжийг үзүүлэх үүрэгтэй байсан.`;
const REASON: Record<string, { fact(w: Who, p: Whose): string; text(w: Who, p: Whose): string; law: string[] }> = {
  [URGENT]: { fact: () => "Энэ нь эмнэлгийн яаралтай тусламж байсан.", text: mustHelp, law: ["L49-28.4.2", "L11929-10.2"] },
  [LABOUR]: { fact: () => "Энэ нь төрөх үеийн яаралтай тусламж байсан.", text: mustHelp, law: ["L49-28.4.2", "L11929-10.2"] },
  [SENT]: { fact: (_, p) => `${p.N} өрх, сум, тосгоны эмчийн илгээх бичигтэй байсан.`, text: ({ you }, p) => `Иймд ${p.n} илгээх бичгийн дагуу ${you.abl} тусламж авах эрхтэй байсан.`, law: ["L49-43.1.1", "L49-43.2.7"] },
  [DENTAL]: { fact: () => "Энэ нь шүд, эрүү, нүүр амны өвчин эмгэгийн улмаас авах тусламж байсан.", text: ({ you }, p) => `Иймд ${p.n} ${you.d} илгээх бичиггүйгээр шууд хандаж, тусламж авах эрхтэй байсан.`, law: ["L49-43.1.1", "L11929-7.5.3"] },
  [OWN_CLINIC]: { fact: ({ you }, p) => `${you.N} өрх, сум, тосгоны эрүүл мэндийн төвийн үйл ажиллагаа эрхэлдэг бөгөөд ${p.n} энэ төвд харьяалагддаг.`, text: ({ you }, p) => `Иймд ${you.n} ${p.d} өрх, сум, тосгоны эрүүл мэндийн төвийн тусламжийг үзүүлэх үүрэгтэй.`, law: ["L11929-6.1.1", "L11929-7.4"] },
};
const reason = (c: Ctx) => REASON[c.get("healthWhy")] ?? REASON[URGENT]!;
const refused: Case = {
  subject: "Эмнэлгийн тусламж үзүүлээгүй тухай",
  fields: () => [{ key: "healthCare", label: "Ямар шалтгаанаар, ямар тусламж хэрэгтэй байсан бэ?", placeholder: "Гар хугарсан, рентген зураг авахуулж, боолгох" }],
  // Иргэний шүүхээр эмчилгээ хийлгүүлэх шаардлага тавихгүй: шүүхэд зөвхөн гарсан зардал
  asks: (c, { me, court }, p) => [
    ...(!court && c.yes("healthStill") ? [{ key: "care", claim: `${p.D} энэ тусламжийг үзүүлэх.`, letter: `${p.D} энэ тусламжийг үзүүлэх.` }] : []),
    ...(court ? [] : [{ key: "why", claim: `Тусламж үзүүлээгүй шалтгаанаа ${me.d} бичгээр тайлбарлах.`, letter: `Тусламж үзүүлээгүй шалтгаанаа ${me.d} бичгээр тайлбарлах.` }]),
    ...(c.yes("healthSpent") ? [{ key: "spent", what: "өөр газраас тусламж авахад гарсан зардал", sum: c.num("healthSpentSum") }] : []),
  ],
  facts: (c, w, p) => [
    { key: "need", text: `${on(c)} ${p.d} дараах тусламж шаардлагатай болж, ${w.you.d} хандсан: ${care(c)}.` },
    { key: "reason", text: reason(c).fact(w, p) },
    { key: "no", text: `${w.you.N} энэ тусламжийг үзүүлээгүй.${c.yes("healthStill") ? " Тусламж одоо ч шаардлагатай байна." : ""}` },
    ...(c.yes("healthSpent") ? [{ key: "spent", text: `${w.me.N} энэ тусламжийг өөр газраас ${mntWords(c.num("healthSpentSum"))} төлж авсан.` }] : []),
  ],
  grounds: (c, w, p) => [
    { key: "duty", text: reason(c).text(w, p), law: reason(c).law },
    ...(c.yes("healthSpent")
      ? [
          { key: "cause", text: `Иймд ${w.you.n} өөр газраас тусламж авахад гарсан зардлыг хариуцах үүрэгтэй гэж ${w.me.n} үзэж байна.`, law: ["497.1", "229.1"] },
          staff(w.you),
        ]
      : []),
    ...(w.court ? [] : [{ key: "why", text: `Иймд ${w.you.n} тусламж үзүүлээгүй талаараа ${w.me.d} мэдээлэл өгөх үүрэгтэй.`, law: ["L49-20.2.6"] }]),
  ],
  office: (c, { you }, p) =>
    healthOffice(`${you.N} тусламж үзүүлээгүй нь хууль тогтоомжид нийцсэн эсэхийг шалгаж өгнө үү.`, { ethics: true, more: c.yes("healthStill") ? [{ key: "care", text: `${p.D} шаардлагатай тусламжийг яаралтай үзүүлүүлэх арга хэмжээ авна уу.`, law: ["L49-12.1.4"] }] : [] }),
  explain: (t) => [
    NAME_FIRM,
    ...(t.yes("healthStill") || t.is("healthWhy", URGENT) ? ["Амь насанд аюултай бол бичгийн хариу хүлээлгүй, хамгийн ойр эмнэлэгт шууд очоорой. Амь насанд аюултай хүнд ямар ч эмнэлэг тусламж үзүүлэх үүрэгтэй."] : []),
    ...(t.yes("healthSpent") ? ["Өөр эмнэлэгт төлсөн баримт, эмчийн дүгнэлтээ хавсаргаарай. Тэнд авсан тусламж тань татгалзсан тусламжтай ижил гэдгийг харуулна."] : []),
  ],
  warn: (t) => (t.yes("healthSpent") ? [{ text: "Гарсан зардлаа таван жилийн дотор шаардах ёстой. Хугацаа өнгөрсөн бол нөгөө тал төлөхөөс татгалзах эрхтэй болдог.", law: "75.2.4" }] : []),
};

// ───────────────────────── Төлөх ёсгүй төлбөр ─────────────────────────

const FEE: Record<string, { fact(w: Who, p: Whose): string; text(w: Who): string; law: string[] }> = {
  [MEDS]: { fact: () => "Эдгээр эм, хэрэгсэл хэвтүүлэн эмчлэх үеийн өвчний түүхэнд бичигдсэн.", text: ({ me, you }) => `Иймд ${you.n} эм, эмнэлгийн хэрэгслийн зардлыг ${me.d} буцаан олгох үүрэгтэй.`, law: ["L10922-13.1.8"] },
  [SHARE]: { fact: ({ you }) => `${you.N} эрүүл мэндийн даатгалын сангаас төлөх хэсгийг төлбөрөөс хасаагүй.`, text: ({ me, you }) => `Иймд ${you.n} даатгалын сангаас төлөх хэсгийг ${me.abl} авах ёсгүй байсан.`, law: ["L10922-13.1.9"] },
  [FREE_URGENT]: { fact: () => "Энэ нь эмнэлгийн яаралтай, түргэн тусламжид хамаарна.", text: ({ me }) => `Иймд ${me.n} энэ тусламжийн төлбөрийг төлөх үүрэггүй байсан.`, law: ["L49-24.6.10"] },
  [BIRTH]: { fact: () => "Энэ нь жирэмсэн, төрөлт, төрсний дараах үетэй холбоотой эх барихын тусламж, үйлчилгээ байсан.", text: ({ me }) => `Иймд ${me.n} энэ тусламжийн төлбөрийг төлөх үүрэггүй байсан.`, law: ["L49-24.6.1"] },
  [CLINIC]: { fact: ({ you }) => `${you.N} өрх, сум, тосгоны эрүүл мэндийн төвийн үйл ажиллагаа эрхэлдэг.`, text: ({ me, you }) => `Иймд ${you.n} энэ тусламжид ${me.abl} төлбөр авах эрхгүй байсан.`, law: ["L11929-17.3"] },
};
/** Нөгөө талын эмнэлэг: шаардах бичигт «танай» */
const ward = ({ you, letter }: Who) => `${letter ? "танай" : you.g} эмнэлэгт`;
const fee = (c: Ctx) => FEE[c.get("healthFee")] ?? FEE[SHARE]!;
const noSlip = (c: Ctx) => c.is("healthFee", SHARE, BIRTH, CLINIC) && c.is("healthSlip", "Үгүй");
const paid: Case = {
  subject: "Эмнэлгийн тусламжид авсан төлбөрийг буцаан гаргуулах тухай",
  fields: (a) => [a.healthFee === MEDS ? { key: "healthCare", label: "Ямар эм, хэрэгсэл худалдаж авсан бэ?", placeholder: "Цефтриаксон 10 ширхэг, дусаалгын систем 5 ширхэг" } : { key: "healthCare", label: "Ямар тусламж, үйлчилгээнд төлсөн бэ?", placeholder: "Хэвтэн эмчлүүлсэн 7 хоног, компьютер томограф" }],
  asks: (c, { me, court }) => [
    { key: "fee", what: c.is("healthFee", MEDS) ? "эм, эмнэлгийн хэрэгсэлд зарцуулсан мөнгө" : "үндэслэлгүй авсан төлбөр", sum: c.num("healthFeeSum") },
    ...(!court && noSlip(c) ? [{ key: "slip", claim: `Төлсөн төлбөрийн баримтыг ${me.d} гаргаж өгөх.`, letter: `Төлсөн төлбөрийн баримтыг ${me.d} гаргаж өгөх.` }] : []),
  ],
  facts: (c, w, p) => [
    c.is("healthFee", MEDS)
      ? { key: "paid", text: `${p.N} ${ward(w)} хэвтэн эмчлүүлэх ${isKid(c.get) ? `үед ${w.me.n}` : "үедээ"} дараах эм, эмнэлгийн хэрэгслийг ${on(c)} ${mntWords(c.num("healthFeeSum"))}өөр худалдаж авсан: ${care(c)}.` }
      : { key: "paid", text: `${w.me.N} ${w.you.d} дараах тусламж, үйлчилгээний төлбөрт ${on(c)} ${mntWords(c.num("healthFeeSum"))} төлсөн: ${care(c)}.` },
    { key: "reason", text: fee(c).fact(w, p) },
    ...(c.is("healthFee", FREE_URGENT) ? [] : [{ key: "insured", text: `${p.N} тухайн үед эрүүл мэндийн даатгалтай байсан.` }]),
    ...(noSlip(c) ? [{ key: "slip", text: `${w.you.N} төлбөрийн баримт өгөөгүй.` }] : []),
  ],
  grounds: (c, w) => [
    { key: "fee", text: fee(c).text(w), law: fee(c).law },
    ...(c.is("healthFee", MEDS) ? [] : [{ key: "back", text: `Иймд ${w.me.n} төлсөн мөнгөө буцааж авах эрхтэй.`, law: ["492.1.1"] }]),
    ...(noSlip(c) && !w.court ? [{ key: "slip", text: `Иймд ${w.you.n} төлбөрийн баримтыг гаргаж өгөх үүрэгтэй.`, law: ["L10922-7.1.5"] }] : []),
  ],
  office: (c, { you }) => (c.is("healthFee", FREE_URGENT) ? healthOffice(`${you.N} яаралтай, түргэн тусламжид төлбөр авсан нь хууль тогтоомжид нийцсэн эсэхийг шалгаж өгнө үү.`) : insuredOffice()),
  explain: (t) => [
    ...(t.is("healthFee", MEDS) ? ["Эмнэлэг өвчний түүхэнд бичсэн эм, хэрэгслийн зардлыг л буцаана. Дүнг зах зээлийн жишиг үнээр тооцдог тул таны төлснөөс бага гарч болно."] : []),
    ...(t.is("healthFee", FREE_URGENT) ? ["Яаралтай, түргэн тусламжийн төлбөрийг төр хариуцдаг нь Монгол Улсын иргэнд хамаарна."] : []),
    ...(noSlip(t) ? ["Баримтгүй бол банкны хуулга, шилжүүлгийн баримтаа хавсаргаарай."] : []),
  ],
  warn: (t) => [
    { text: "Мөнгөө хойшлуулалгүй шаардаарай. Ерөнхий хугацаа арван жил боловч эмнэлэгтэй гэрээ байгуулсан гэж үзвэл гурван жил болно.", law: "75.2.1" },
    ...(t.is("healthFee", MEDS) ? [] : [{ text: "Улсын эмнэлэгт өөрөө хүсэж авсан нэмэлт, төлбөртэй үйлчилгээний мөнгийг та өөрөө хариуцна. Тэр мөнгийг дүндээ бүү оруулаарай.", law: "L11929-21.5" }]),
  ],
};

// ───────────────────────── Баримт өгөхгүй байгаа ─────────────────────────

const records: Case = {
  subject: "Эрүүл мэндийн мэдээлэл, баримтын хуулбар гаргуулах тухай",
  fields: (a) => [...(a.healthWhose === LATE_PAPERS ? [{ key: "healthDead", label: "Талийгаачийн овог, нэр, төрсөн огноо", placeholder: "Дамбын Болд, 1970-03-08" }] : []), { key: "healthPapers", label: "Ямар баримт авах вэ? Мөр бүрд нэг", placeholder: "2026 оны 9 дүгээр сард хэвтэн эмчлүүлсэн өвчний түүх", multiline: true }],
  asks: (c, { me, you }) => [{ key: "papers", claim: `Дараах баримтын хуулбарыг ${me.d} гаргаж өгөхийг ${you.d} даалгах: ${joined(c, "healthPapers")}.`, letter: `Дараах баримтын хуулбарыг ${me.d} гаргаж өгөх: ${joined(c, "healthPapers")}.` }],
  facts: (c, w, p) => [
    ...(c.is("healthWhose", LATE_PAPERS) ? [{ key: "dead", text: `Талийгаач ${c.field("healthDead")} нь ${w.me.g} гэр бүлийн гишүүн байсан.` }] : []),
    { key: "treated", text: `${p.N} ${w.you.abl} эмнэлгийн тусламж, үйлчилгээ авсан.` },
    { key: "asked", text: c.yes("healthAsked") ? `${w.me.N} үүнтэй холбоотой баримтын хуулбарыг ${w.you.abl} бичгээр хүссэн боловч ${w.you.n} өгөөгүй.` : `${w.me.N} үүнтэй холбоотой баримтын хуулбарыг ${w.you.abl} авах шаардлагатай байна.` },
  ],
  grounds: (c, w, p) =>
    c.is("healthWhose", LATE_PAPERS)
      ? [{ key: "late", text: `Иймд ${w.me.n} ар гэрийнхний хувьд нас барагчийн өвчин, эмчилгээний мэдээллийг авах эрхтэй.`, law: ["L49-28.4.5"] }]
      : [
          { key: "own", text: `Иймд ${w.you.n} ${p.g} эрүүл мэндийн мэдээллийг өгөх үүрэгтэй.`, law: ["L49-43.1.3"] },
          { key: "copy", text: `Иймд ${w.me.n} эдгээр баримтын хуулбарыг цаасаар, эсхүл цахимаар авах эрхтэй.`, law: [`${DATA}-16.1.8`, `${DATA}-18.2.11`] },
        ],
  // Бичгээр хүсээгүй байхад гомдох зүйл алга: эхлээд шаардах бичиг
  office: (c, { you }, p) => (c.yes("healthAsked") ? healthOffice(`${you.N} ${p.g} эрүүл мэндийн мэдээллийг өгөхгүй байгаа нь хууль тогтоомжид нийцсэн эсэхийг шалгаж, баримтын хуулбарыг гаргуулж өгнө үү.`) : null),
  explain: (t) => [
    ...(t.is("healthWhose", LATE_PAPERS) ? [] : ["Эмнэлэг мэдээллийн цахим хуулбарыг үнэ төлбөргүй өгөх үүрэгтэй. Цаасаар биш, цахимаар өгөхийг хүсэж болно.", "Мэдээллийг тань өгөхгүй байгаа талаар Хүний эрхийн Үндэсний Комисст ч гомдол гаргаж болно."]),
    "Өвчний тухай мэдээллийг өвчтөн, ар гэрт нь өгөх үүргээ биелүүлээгүй бол торгох зөрчил болдог. Түүнийг эмчилгээний чанарын хяналтын улсын байцаагч шалган шийдвэрлэнэ.",
    "Баримт авахдаа иргэний үнэмлэхээ, хүүхэд, талийгаачийн бол төрөл садан болохоо харуулах баримтаа авч очоорой.",
  ],
  warn: (t) => [
    t.is("healthOwner", STATE)
      ? { text: "Улсын эмнэлгийн захиргааны татгалзсан шийдвэрт дээд байгууллагад нь, дараа нь захиргааны хэргийн шүүхэд гомдол гаргана. Хариу авснаас хойш 30 хоногийн дотор хандаарай.", law: "L11259-94.1" }
      : { text: "Хувийн мэдээллийн гомдлыг эхлээд эрх бүхий байгууллага, эсвэл Хүний эрхийн Үндэсний Комисс шийдэх ёстой гэж шүүх үзэж болзошгүй. Тиймээс шүүхэд хандахаас өмнө эрүүл мэндийн газарт гомдлоо өгч, хариуг нь нэхэмжлэлдээ хавсаргаарай.", law: "L16390288615991-28.2" },
    { text: "Мэдээлэл өгөөгүй зөрчлийг үйлдсэнээс нь хойш зургаан сарын дотор л шалгаж, торгодог. Байцаагчид хандах бол хойшлуулж болохгүй.", law: "L12695-1.5#1.1" },
  ],
};

// ───────────────────────── Нууц задруулсан ─────────────────────────

const WHERE: Record<string, string> = { [ONLINE]: "цахим орчин, мэдээллийн хэрэгслээр бусдад", [AT_WORK]: "өөр байгууллагад", [PEOPLE]: "бусад хүнд" };
const secret: Case = {
  subject: "Эрүүл мэндийн нууц задруулсны гэм хорыг арилгуулах тухай",
  fields: () => [{ key: "healthTold", label: "Ямар мэдээллийг хэнд, яаж задруулсан бэ?", placeholder: "Шинжилгээний хариуг ажлын газрын хүний нөөцөд утсаар хэлсэн", multiline: true }],
  asks: (c, { you }, p) => [
    ...(c.has("healthSecret", HUSH)
      ? [
          c.is("healthLeak", ONLINE)
            ? { key: "hush", claim: `${p.G} эрүүл мэндийн талаар тараасан мэдээллийг устгахыг ${you.d} даалгаж, цаашид задруулахыг хориглох.`, letter: `${p.G} эрүүл мэндийн талаар тараасан мэдээллийг устгаж, цаашид задруулахгүй байх.` }
            : { key: "hush", claim: `${p.G} эрүүл мэндийн мэдээллийг цаашид бусдад задруулахыг ${you.d} хориглох.`, letter: `${p.G} эрүүл мэндийн мэдээллийг цаашид бусдад задруулахгүй байх.` },
        ]
      : []),
    ...(c.has("healthSecret", PAY) ? [{ key: "pay", what: "эдийн бус гэм хорын нөхөн төлбөр", sum: c.num("healthSecretSum") }] : []),
  ],
  facts: (c, w, p) => [
    { key: "told", text: `${w.you.N} ${p.g} эрүүл мэндийн мэдээллийг ${on(c)} ${WHERE[c.get("healthLeak")] ?? WHERE[PEOPLE]} задруулсан: ${joined(c, "healthTold")}.` },
    { key: "without", text: `${w.me.N} үүнийг зөвшөөрөөгүй.` },
  ],
  grounds: (c, w, p) => [
    { key: "secret", text: `Иймд ${p.n} эрүүл мэндийн мэдээллийнхээ нууцыг хадгалуулах эрхтэй.`, law: ["L49-43.1.7", `${DATA}-9.1`] },
    { key: "ban", text: `Иймд ${w.you.n} энэ мэдээллийг бусдад задруулах эрхгүй байсан.`, law: [`${DATA}-29.3`, ...(c.is("healthLeak", ONLINE) ? ["L49-44.1.7"] : [])] },
    { key: "harm", text: `Иймд ${w.me.n} учирсан гэм хорыг арилгуулахаар шаардаж байна.`, law: ["21.4", "21.9", `${DATA}-16.2`] },
    staff(w.you),
    ...(c.has("healthSecret", PAY) ? [{ key: "pay", text: `Иймд ${w.you.n} эдийн бус гэм хорыг мөнгөөр арилгах үүрэгтэй.`, law: ["511.6", "511.2"] }] : []),
  ],
  office: (_, { you }, p) => rightsOffice(`${you.N} ${p.g} эрүүл мэндийн мэдээллийг бусдад задруулсан эсэхийг шалгаж, шийдвэрлэж өгнө үү.`, { law: ["L15152-20.1", `${DATA}-24.1.2`] }),
  explain: (t) => [
    NAME_FIRM,
    t.is("healthLeak", ONLINE) ? "Нийтлэлийг устгахаас нь өмнө дэлгэцийн зургийг нь огноо, холбоостой нь хадгалаарай." : "Хэн, хэзээ, хэнд хэлснийг харуулах зурвас, бичиг, гэрчээ бүрдүүлээрэй.",
    "Эрүүл мэндийн мэдээллийг хууль бусаар задруулбал торгох зөрчил болдог. Цагдаад мэдэгдэж болно.",
    ...(t.has("healthSecret", PAY) ? [IMMATERIAL] : []),
  ],
  warn: (t) => [
    ...(t.has("healthSecret", PAY)
      ? [
          { text: "Мөнгөн нөхөн төлбөрийн хэмжээг шүүх тараасан хэрэгсэл, тарсан хүрээ, учирсан үр дагаврыг харж тогтооно.", law: "511.2" },
          { text: "Мөнгөн нөхөн төлбөр шаардах ерөнхий хугацаа арван жил. Гэхдээ баримт алга болохоос өмнө хойшлуулалгүй шаардаарай.", law: "75.1" },
        ]
      : []),
    { text: "Эрүүл мэндийн мэдээлэл задруулсан зөрчлийг үйлдсэнээс нь хойш нэг жилийн дотор л шалгаж, торгодог. Цагдаад мэдэгдэх бол хойшлуулж болохгүй.", law: "L12695-1.5#1.2" },
  ],
};

const CASES: Record<string, Case> = { [HARM]: harm, [DEATH]: death, [REFUSED]: refused, [PAID]: paid, [RECORDS]: records, [SECRET]: secret };
const caseOf = (get: Get): Case => CASES[get("healthWhat")] ?? harm;
const ON: Record<string, string> = { [DEATH]: "Хэзээ нас барсан бэ?", [REFUSED]: "Хэзээ хандсан бэ?", [PAID]: "Хэзээ төлсөн бэ?", [SECRET]: "Хэзээ задруулсан бэ?" };
/** Нэхэмжлэлийн «Шинжээч томилуулах» хүсэлтийг хүн өөрөө сонгосон бол давхар бичихгүй (papers/claim.ts) */
const OWN_EXPERT = "Шинжээч томилуулах";

export const HEALTH: Kind = {
  key: "health",
  option: "Эмнэлгийн тусламжаас болж хохирсон",
  group: "Хохирол, хувийн эрх",
  subject: (c) => caseOf(c.get).subject,
  questions: [
    askChoice("healthWhat", "Юу болсон бэ?", "Болсон явдал", [HARM, DEATH, REFUSED, PAID, RECORDS, SECRET], { help: "Эмнэлэг, шүдний эмнэлэг, эмийн сан бүгд хамаарна. Гоо сайхны салонд гэмтсэн бол «Биед маань гэмтэл учруулсан» гэсэн төрлийг сонгоорой." }),
    askChoice("healthWho", "Өвчтөн нь хэн бэ?", "Өвчтөн", [ME, KID, TEEN], { help: "Насанд хүрсэн өөр хүний өмнөөс итгэмжлэлээр гаргаж байгаа бол «Би өөрөө» гэж сонгоод, бичгийг тэр хүний нэрээр бөглөөрэй.", showIf: [when("healthWhat", HARM, REFUSED, PAID, SECRET)] }),
    askChoice("healthKin", "Талийгаач таны хэн байсан бэ?", "Талийгаачийн хэн болох", [HUSBAND, WIFE, FATHER, MOTHER, SON, KIN], { showIf: [when("healthWhat", DEATH)] }),
    askChoice("healthHow", "Юутай холбоотой вэ?", "Тусламжийн төрөл", [SURGERY, TREAT, DELAY, DRUG], { showIf: [when("healthWhat", HARM, DEATH)] }),
    askChoice("healthConsent", "Мэс засал, оношилгоо хийхээс өмнө бичгээр зөвшөөрөл авсан уу?", "Бичгээр өгсөн зөвшөөрөл", ["Тийм", UNSIGNED, "Амь насанд аюултай тул шууд хийсэн"], { help: "Хүүхдийн өмнөөс эцэг, эх, асран хамгаалагч нь зөвшөөрдөг.", showIf: [when("healthWhat", HARM), when("healthHow", SURGERY)] }),
    askChoice("healthWhy", "Аль нь таны тохиолдол вэ?", "Тусламж авах үндэслэл", [URGENT, LABOUR, SENT, DENTAL, OWN_CLINIC, UNSENT], {
      showIf: [when("healthWhat", REFUSED)],
      stop: { is: UNSENT, message: "Яаралтай тусламж, төрөлт, шүдний өвчнөөс бусад үед эхлээд өөрийн харьяа өрх, сумын эмчид үзүүлж, илгээх бичиг авдаг. Илгээх бичиггүй хүнийг буцаасныг буруутгах үндэслэлгүй. Эхлээд өрх, сумын эмчдээ хандаарай." },
    }),
    askChoice("healthFee", "Ямар төлбөр авсан бэ?", "Авсан төлбөр", [MEDS, SHARE, FREE_URGENT, BIRTH, CLINIC, OTHER_FEE], {
      showIf: [when("healthWhat", PAID)],
      help: "Хувийн эмнэлэг төр, эрүүл мэндийн даатгалтай гэрээтэй үед л эдгээр хамаарна. Гэрээгүй хувийн эмнэлэг бол «Бусад» гэж сонгоорой.",
      stop: { is: OTHER_FEE, message: "Хийгээгүй, муу хийсэн, тохирсноос их үнэ авсан төлбөртэй үйлчилгээний мөнгийг «Төлсөн мөнгөө буцааж авмаар байна» гэсэн төрлөөр шаардана. Тэр төрлийг сонгоорой." },
    }),
    askYesNo("healthInsured", "Тэр үед эрүүл мэндийн даатгалтай байсан уу?", "Эрүүл мэндийн даатгал", {
      showIf: [when("healthFee", MEDS, SHARE, BIRTH, CLINIC)],
      help: "Хүүхэд, тэтгэвэр авагч, хоёр нас хүрээгүй хүүхдээ өсгөж байгаа эх, эцгийн шимтгэлийг төр төлдөг. Тийм бол «Тийм» гэж сонгоно.",
      stop: { is: "Үгүй", message: "Даатгалгүй хүн яаралтай, түргэн тусламж, халдварт өвчний эмчилгээ, өрх, сумын зарим тусламжаас бусад төлбөрийг өөрөө төлдөг. Ямар тусламж үнэгүй болохыг эрүүл мэндийн газраас лавлаарай." },
    }),
    askChoice("healthWhose", "Хэний баримт вэ?", "Баримтын эзэн", [MY_PAPERS, KID_PAPERS, LATE_PAPERS], { showIf: [when("healthWhat", RECORDS)] }),
    askChoice("healthOwner", "Ямар эмнэлэг вэ?", "Эмнэлгийн өмч", [STATE, PRIVATE], { showIf: [when("healthWhat", RECORDS)] }),
    askYesNo("healthAsked", "Баримтаа бичгээр хүссэн үү?", "Бичгээр хүссэн эсэх", { showIf: [when("healthWhat", RECORDS)], help: "Цахим шуудан, зурвасаар хүссэн бол «Тийм»." }),
    askChoice("healthLeak", "Хаана, хэнд задруулсан бэ?", "Задруулсан газар", [ONLINE, AT_WORK, PEOPLE], { showIf: [when("healthWhat", SECRET)] }),
    askDate("healthOn", "Хэзээ болсон бэ?", "Болсон өдөр", { showIf: [when("healthWhat", HARM, DEATH, REFUSED, PAID, SECRET)], ask: (get) => ({ label: ON[get("healthWhat")] ?? "Хэзээ болсон бэ?" }) }),
    askChoice("healthCase", "Цагдаа, шүүх үүнийг шийдсэн үү?", "Цагдаа, шүүхийн шийдвэр", [NO_CASE, FINED, CONVICTED, SETTLED, OPEN], {
      showIf: [when("healthWhat", HARM, DEATH)],
      help: "Хэргийг хаасан, цагаатгасан, эсвэл зөрчил нь шийдэгдээгүй бол «Үгүй» гэж сонгоно.",
      stop: { is: SETTLED, message: `Эрүүгийн хэргийн шүүх хохирлыг шийдсэн бол түүнийг дахин нэхэмжлэх боломжгүй. Мөнгөө аваагүй бол шүүхээс гүйцэтгэх хуудас авч, шийдвэр гүйцэтгэх байгууллагад хандаарай. Шүүх зарим хохирлыг хэлэлцээгүй орхисон бол «${CONVICTED}» гэж сонгоод, зөвхөн түүнийгээ бичээрэй.` },
    }),
    askSome("healthWants", "Юуны мөнгө авах вэ?", "Гаргуулах мөнгө", [CURE, NEXT, WAGE, MONTHLY, MORAL], { showIf: [when("healthWhat", HARM), when("healthWho", ME, TEEN)] }),
    askSome("healthWantsKid", "Юуны мөнгө авах вэ?", "Гаргуулах мөнгө", [CURE, NEXT, MORAL], { showIf: [when("healthWhat", HARM), when("healthWho", KID)] }),
    askSome("healthLoss", "Юуны мөнгө авах вэ?", "Гаргуулах мөнгө", [BURIAL, LAST, KEEP], { showIf: [when("healthWhat", DEATH)] }),
    askMoney("healthCure", "Хохирлоо эмчлүүлэхэд хэдэн төгрөг зарцуулсан бэ?", "Эмчилгээний зардал", { example: "850 000", showIf: [when("healthWhat", HARM)], skip: (get) => !wants(get, CURE), help: "Эмчилгээ, эм, сувилгааны баримттай зардлаа нэмнэ. Даатгал, эмнэлгээс авсан мөнгөө хасна." }),
    askMoney("healthNext", "Цаашдын эмчилгээнд хэдэн төгрөг хэрэгтэй вэ?", "Цаашдын эмчилгээ", { example: "2 500 000", showIf: [when("healthWhat", HARM)], skip: (get) => !wants(get, NEXT), help: "Эмчийн дүгнэлт, эмнэлгийн үнийн саналаас харж бичнэ." }),
    askMoney("healthWage", "Үүнээс болж хэдэн төгрөгийн цалин, орлого аваагүй вэ?", "Аваагүй цалин, орлого", { example: "1 200 000", showIf: [when("healthWants", WAGE)], help: "Одоог хүртэл аваагүй орлогоо нэмнэ. Цаашдын сар бүрийн төлбөрийг энд бүү оруулаарай." }),
    askMoney("healthMonthly", "Сард хэдэн төгрөгийн төлбөр авах вэ?", "Сар бүрийн төлбөр", { example: "600 000", showIf: [when("healthWants", MONTHLY)], help: "Өмнө авч байсан сарын цалин, орлогоос одоо авч байгаагаа хасаж бодно. Тэр үед орлогогүй байсан бол хөдөлмөрийн хөлсний доод хэмжээнээс багагүйгээр бодуулж болно." }),
    askMoney("healthMoral", "Сэтгэл санааны хохиролд хэдэн төгрөг шаардах вэ?", "Сэтгэл санааны хохирол", { example: "3 000 000", showIf: [when("healthWhat", HARM)], skip: (get) => !wants(get, MORAL), help: "Та дүнгээ бичнэ, эцсийн хэмжээг шүүх тогтооно." }),
    askMoney("healthBurial", "Оршуулгад хэдэн төгрөг зарцуулсан бэ?", "Оршуулгын зардал", { example: "3 500 000", showIf: [when("healthLoss", BURIAL)], help: "Зайлшгүй, баримттай зардлаа нэмнэ." }),
    askMoney("healthLast", "Талийгаачийн эмчилгээнд хэдэн төгрөг зарцуулсан бэ?", "Эмчилгээний зардал", { example: "1 400 000", showIf: [when("healthLoss", LAST)], help: "Баримттай зардлаа нэмнэ. Даатгал, эмнэлгээс авсан мөнгөө хасна." }),
    askChoice("healthKeep", "Сар бүрийн мөнгийг хэнд авах вэ?", "Сар бүр авах хүн", [FOR_KIDS, FOR_ME, FOR_CARE], { showIf: [when("healthLoss", KEEP)], help: "Насанд хүрсэн өөр хүн авах бол өөрөө, эсвэл итгэмжлэлээр нэхэмжилнэ." }),
    askMoney("healthKeepSum", "Сард нийт хэдэн төгрөг авах вэ?", "Сар бүрийн төлбөр", { example: "700 000", showIf: [when("healthLoss", KEEP)], help: "Талийгаачийн сарын дундаж цалин, орлогоос өөрт нь ногдох хэсгийг хасаж бодно. Тэжээгчээ алдсаны тэтгэвэр авч байгаа бол түүнийг бас хасна." }),
    askYesNo("healthGrief", "Сэтгэл санааны хохирлоо бас авах уу?", "Сэтгэл санааны хохирол", { showIf: [when("healthWhat", DEATH), when("healthCase", CONVICTED)], help: "Талийгаачтай хамт амьдарч байсан, насанд хүрсэн гэр бүлийн гишүүн шаардана. Насанд хүрээгүй хүүхдийн өмнөөс хууль ёсны төлөөлөгч нь тусад нь нэхэмжилнэ." }),
    askMoney("healthGriefSum", "Сэтгэл санааны хохиролд хэдэн төгрөг шаардах вэ?", "Сэтгэл санааны хохирлын дүн", { example: "120 000 000", showIf: [when("healthGrief", YES)], help: "Хуулиар дараах хоёр дүнгийн танд ашигтайг нь тогтооно. Нэг дэх нь: хөдөлмөрийн хөлсний доод хэмжээ × 150. Хоёр дахь нь: хөдөлмөрийн хөлсний доод хэмжээ × 5 × талийгаачийн наснаас хүн амын дундаж наслалт хүртэлх жилийн тоо." }),
    askYesNo("healthStill", "Тусламж одоо ч хэрэгтэй байна уу?", "Тусламж хэрэгтэй эсэх", { showIf: [when("healthWhy", SENT, DENTAL, OWN_CLINIC)], help: "Өөр газраас бүрэн авсан бол «Үгүй»." }),
    askYesNo("healthSpent", "Энэ тусламжийг өөр газар мөнгө төлж авсан уу?", "Өөр газар төлсөн эсэх", { showIf: [when("healthWhat", REFUSED)], skip: (get) => get("healthStill") === YES }),
    askMoney("healthSpentSum", "Өөр газар хэдэн төгрөг төлсөн бэ?", "Өөр газар төлсөн мөнгө", { example: "480 000", showIf: [when("healthSpent", YES)], help: "Баримттай зардлаа нэмнэ. Эхний эмнэлэгт ч төлөх байсан мөнгөө хасна." }),
    askMoney("healthFeeSum", "Хэдэн төгрөг буцааж авах вэ?", "Буцааж авах мөнгө", { example: "320 000", showIf: [when("healthWhat", PAID)], help: "Зөвхөн төлөх ёсгүй байсан дүнгээ бичнэ." }),
    askYesNo("healthSlip", "Төлсөн мөнгөний баримтаа авсан уу?", "Төлбөрийн баримт", { showIf: [when("healthFee", SHARE, BIRTH, CLINIC)] }),
    askSome("healthSecret", "Юу хийлгэх вэ?", "Шаардлага", [HUSH, PAY], { showIf: [when("healthWhat", SECRET)] }),
    askMoney("healthSecretSum", "Хэдэн төгрөгийн нөхөн төлбөр шаардах вэ?", "Нөхөн төлбөр", { example: "5 000 000", showIf: [when("healthSecret", PAY)], help: "Та дүнгээ бичнэ, эцсийн хэмжээг шүүх тогтооно." }),
  ],
  sample: { healthOn: "2026-10-05", healthCure: "850000", healthNext: "2500000", healthWage: "1200000", healthMonthly: "600000", healthMoral: "3000000", healthBurial: "3500000", healthLast: "1400000", healthKeepSum: "700000", healthGriefSum: "120000000", healthSpentSum: "480000", healthFeeSum: "320000", healthSecretSum: "5000000" },
  early: {
    healthCase: { is: OPEN, message: "Эрүүгийн хэрэг шийдэгдээгүй байхад хохирлын нэхэмжлэлийг иргэний шүүх хэлэлцдэггүй. Хохирлоо тэр хэрэгт нь хамт шийдүүлэхээр мөрдөгч, прокурорт нэхэмжлэлээ гаргаарай." },
    healthStill: { is: YES, message: "Тусламж одоо хэрэгтэй бол шүүхийн шийдвэрийг хүлээх нь удна. Шаардах бичгээ эмнэлэгт, гомдлоо эрүүл мэндийн газарт өгөөрэй. Өөр газар мөнгө төлж эмчлүүлбэл зардлаа дараа нь нэхэмжилж болно." },
    healthSpent: { is: "Үгүй", message: "Өөр газар мөнгө төлөөгүй бол шүүхээр гаргуулах зардал алга. Шаардах бичгээ эмнэлэгт, гомдлоо эрүүл мэндийн газарт өгөөрэй. Эрүүл мэнд тань хохирсон бол энэ төрлийн эхний сонголтыг сонгоно." },
    healthOwner: { is: STATE, message: "Улсын эмнэлгийн татгалзлыг иргэний шүүх биш, захиргааны хэргийн шүүх шийддэг. Эхлээд шаардах бичгээ эмнэлэгт, гомдлоо эрүүл мэндийн газарт өгөөрэй. Шийдвэрийг нь зөвшөөрөхгүй бол «Төрийн байгууллагын шийдвэрийг эсэргүүцэж байна» гэсэн төрлийг сонгоорой." },
    healthAsked: { is: "Үгүй", message: "Эмнэлгээс бичгээр хүсээгүй бол татгалзсан гэдгийг харуулах баримт алга. Эхлээд шаардах бичгээ өгөөд, баримтаа өгөхгүй бол нэхэмжлэлээ гаргаарай." },
  },
  later: { healthAsked: { from: "Үгүй", to: "Тийм" } },
  check: (a) => (a.healthWhat === DEATH && picked(a.healthLoss ?? "").includes(KEEP) && a.healthKeep === FOR_CARE && ![HUSBAND, WIFE, SON].includes(a.healthKin ?? "") ? { id: "healthKeep", message: "Хүүхэд асарч байгаагийн төлбөрийг зөвхөн талийгаачийн эцэг, эх, эхнэр, нөхрийн аль нэг нь авдаг. Хүүхдийг нь төлөөлж байгаа бол «Хүүхдэд нь» гэж сонгоорой." } : null),
  fields: (a) => [...(isKid((id) => a[id] ?? "") ? [childField("healthKid")] : []), ...caseOf((id) => a[id] ?? "").fields(a)],
  asks: (c, w) => caseOf(c.get).asks(c, w, patient(c, w.me)),
  facts: (c, w) => [...kid(c, w.me), ...caseOf(c.get).facts(c, w, patient(c, w.me))],
  grounds: (c, w) => caseOf(c.get).grounds(c, w, patient(c, w.me)),
  closing: (c) =>
    c.is("healthWhat", HARM, DEATH) && c.is("healthCase", OPEN)
      ? "Энэ хугацаанд биелүүлэхгүй бол би хохирлоо эрүүгийн хэрэгт нь хамт шийдүүлэхээр нэхэмжлэл гаргана."
      : (c.is("healthWhat", REFUSED) && !c.yes("healthSpent")) || c.is("healthWhat", RECORDS)
        ? "Энэ хугацаанд биелүүлэхгүй бол би эрүүл мэндийн газарт гомдол гаргана."
        : "",
  office: (c, w) => caseOf(c.get).office(c, w, patient(c, w.me)),
  requests: (c, w) =>
    c.is("healthWhat", HARM, DEATH)
      ? [
          ...(c.is("healthHow", DRUG) ? [] : [{ key: "records", text: `${patient(c, w.me).G} өвчний түүх, шинжилгээний хариу, эмчилгээний бусад баримтыг ${w.you.abl} гаргуулж өгнө үү.`, law: ["IHSH-38.3", "IHSH-38.6"] }]),
          ...(c.has("wishes", OWN_EXPERT) || c.is("healthCase", CONVICTED) ? [] : [{ key: "expert", text: `Шинжээч томилж, ${c.is("healthHow", DRUG) ? "эм нь стандартад нийцсэн эсэх" : "тусламж, үйлчилгээ стандарт, удирдамжид нийцсэн эсэх"}, учирсан хохирол үүнтэй шалтгаант холбоотой эсэх талаар дүгнэлт гаргуулж өгнө үү.`, law: ["IHSH-47.1"] }]),
          ...(wants(c.get, MORAL) ? [{ key: "mind", text: "Сэтгэцэд учирсан хор уршгийг тогтоолгохоор шинжээч томилж, дүгнэлт гаргуулж өгнө үү.", law: ["IHSH-47.1"] }] : []),
        ]
      : [],
  docs: [
    { option: "Өвчний түүх, эмнэлгийн карт", text: "Өвчний түүх, эмнэлгийн картын хуулбар" },
    { option: "Шинжилгээний хариу, эмчийн дүгнэлт", text: "Шинжилгээний хариу, эмчийн дүгнэлтийн хуулбар" },
    { option: "Төлбөрийн баримт, дансны хуулга", text: "Төлбөрийн баримт, дансны хуулга" },
    { option: "Ажлын газрын тодорхойлолт, цалингийн баримт", text: "Ажлын газрын тодорхойлолт, цалингийн баримт" },
    { option: "Төрсний, гэрлэлтийн, нас барсны гэрчилгээ", text: "Төрсний, гэрлэлтийн, нас барсны гэрчилгээний хуулбар" },
    { option: "Цагдаа, шүүхийн шийдвэр", text: "Цагдаа, шүүхийн шийдвэрийн хуулбар" },
    { option: "Зураг, зурвас, гэрчийн жагсаалт", text: "Зураг, зурвасын хэвлэмэл хуулбар, гэрчүүдийн жагсаалт" },
    GAVE_LETTER,
  ],
  venue: (get) => (BODILY.includes(get("healthWhat")) ? "mine" : "defendant"),
  quick: (c) => c.is("healthWhat", HARM, REFUSED),
  free: (c) => (c.is("healthWhat", HARM, DEATH) && c.is("healthCase", CONVICTED) ? { why: "Гэмт хэргийн хохирлын нэхэмжлэл тул улсын тэмдэгтийн хураамж төлөхгүй.", law: "L515-41.1.7" } : null),
  explain: (t) => caseOf(t.get).explain(t),
  warn: (t) => caseOf(t.get).warn?.(t) ?? [],
  relies: [
    ...CHILD_LAW, ...HEALTH_LAW, ...RIGHTS_LAW, "75.1", "75.2.1", "505.2", "506.2", "506.3", "507.1", "507.2", "508.3", "508.5", "520.1.1", "IHSH-15.1", "IHSH-17.1", "IHSH-17.3", "IHSH-65.1.8", "IHSH-75¹.1.4", "L12694-8.2#1.3", "L12694-8.5#2", "L12694-8.5#6", "L12694-27.1#1", "L12694-36.4#1", "L12694-36.4#2", "L12701-6.2.1", "L12701-19.1",
    "L49-16.2", "L49-16.4", "L49-24.4", "L10922-6.1.5", "L10922-6.1.6", "L10922-6.1.8", "L10922-8.2.3", "L11929-7.5.1", "L11929-21.6", "L11259-5.1.4", "L16532614235741-6.1", "L16532614235741-6.2", `${DATA}-4.1.5`, `${DATA}-4.1.12`, `${DATA}-28.1`, `${DATA}-28.2`, "L12695-6.7#2", "L12695-6.7#5", "L12695-6.27#3", "L12696-1.8#6.8", "L12696-1.8#6.58", "L10922-12.1.2", "L10922-23.2.2",
  ],
};
