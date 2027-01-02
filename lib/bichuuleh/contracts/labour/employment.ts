import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askMany, askMoney, askYesNo, contract, when, type Ctx, type Part } from "@/lib/bichuuleh/kit/assemble";
import { CONTACT, LABOUR_DISPUTE, extras, listing } from "@/lib/bichuuleh/kit/parts";
import { joinPicked, picked } from "@/lib/bichuuleh/multi";
import { mnt, mntWords } from "@/lib/bichuuleh/text";
import { ABSENT, ACCOUNT, ADULT, ADVICE_RELIES, BONUS, BY_HOUR, CAMERA, CHILD, CHILD_STOP, COMPANY, COVER, FOREIGN, FOREIGN_STOP, FULL, HT, INSURE_RELIES, INSURE_STEP, KEEP, MONTHLY, NORMAL, OPEN, PART, PERSON, PROJECT, SEASON, SERIOUS, SERIOUS_ASK, STOP_RELIES, TEEN, TEMP, TOOLS, TRIAL, accident, baseWage, basisHT, bonusField, conditions, conduct, contractNotes, damage, damageTold, danger, dated, deductions, discipline, disciplineNote, dismissal, dismissalTold, disputeNote, entrusted, extraPay, extraPayTold, familyNote, forever, hardCare, hardNote, hardPay, idlePay, insurance, insuranceNotes, insuranceTold, isHard, isPart, isPerson, isTeen, keepSecret, lastWorkDay, latePay, latePayNotes, latePayTold, lawRules, leaving, loyalWork, notice, noticeNote, otherDuties, payDays, payDaysClause, payDaysTold, payWay, pledgeNote, privateAdvice, respect, rules, safety, secondJob, seriousClause, seriousTold, severance, shiftNote, shiftPay, shortPay, signer, termPart, trialPay, workTime, young } from "./shared-staff";

/**
 * Хөдөлмөрийн гэрээ (Хөдөлмөрийн тухай хууль, HT). Нэг загвар дотор: энгийн (49), туршилтын (64), бүтэн бус цагийн (66),
 * гэрээсээ (67), зайнаас (68) ажиллах, иргэд хоорондын (69), 15–17 настай ажилтны (142) гэрээ.
 *  - Гол нөхцөл: ажлын байр, ажил үүрэг, байршил, цалин хөлс, хөдөлмөрийн нөхцөл (49.1). Төрөл бүрийн нэмж ЗААВАЛ тусгах нөхцөл:
 *    66.2 (нийт цаг, эхлэх, дуусах цаг), 67.2 (хүлээлгэн өгөх хугацаа, хэлбэр, тариф, нөхөн төлбөр), 68.2, 69.1.
 *  - Хугацаатай гэрээ зөвхөн 50.1-д нэрлэсэн тохиолдолд; байнгын улирлын ажил — хугацаагүй (50.2).
 *  - Гэрээсээ ажиллах ажилтанд ажил, амралтын цагийн бүлэг (84–100) үйлчлэхгүй (67.5).
 *  - Ажилтны эрүүл мэнд, жирэмсэн эсэх, гэр бүлийн байдлыг АСУУХГҮЙ (6.4). Удирдах ажилтны гэрээ (65), дагалдан, туслах малчин,
 *    гэрийн үйлчилгээний ажилтан тусдаа загвартай. Өрсөлдөхгүй байх заалт энгийн ажилтанд хориотой (72.1).
 */
export const ANY_JOB = "Өөр ажил";
export const CHORES = "Гэрийн ажил, хүүхэд, өндөр настан асрах";
export const HERDING = "Мал маллах";
export const SITE = "Ажлын байран дээр";
export const REMOTE = "Зайнаас, интернэтээр";
export const HOME = "Гэртээ хийж, бэлэн ажлаа өгнө";
export const PIECE = "Хийсэн ажлын хэмжээгээр";
const GUARDIAN = "Ажилтны хууль ёсны төлөөлөгч";

type Get = (id: string) => string | undefined;
const home = (get: Get) => get("place") === HOME;
const remote = (get: Get) => get("place") === REMOTE;
const pieces = (get: Get) => home(get) || get("payType") === PIECE;
/** Түр ажилд цагаар: хөлсийг ажилласан бүрд нь (HT 66.5) */
const daily = (get: Get) => get("payEach") === YES;

// ───────────────────────── Хэн, хэнтэй ─────────────────────────

const who: Part = {
  questions: [
    askChoice("employer", "Ажил олгогч хэн бэ?", "Ажил олгогч", [COMPANY, PERSON], { help: "Хувиараа бизнес эрхэлдэг хүн ажилтан авч байвал «Хувь хүн»-ийг сонгоно." }),
    askChoice("job", "Ямар ажил вэ?", "Ажлын төрөл", [ANY_JOB, CHORES, HERDING], {
      help: "Гэрийн ажил, асаргаа, мал маллахаас бусад бүх ажилд «Өөр ажил»-ыг сонгоно. Жишээ нь оффис, дэлгүүр, үйлдвэр, үйлчилгээний ажил.",
      showIf: [when("employer", PERSON)],
      stop: [
        { is: CHORES, message: "Гэрт ажиллах хүний гэрээнд амьдрах нөхцөл, амралтын тусгай дүрэм бий. Эдгээрийг оруулсан «Гэрийн үйлчлэгч, асрагчийн гэрээ»-г сонгоод үргэлжлүүлээрэй." },
        { is: HERDING, message: "Туслах малчны цалин, амралт, байр, хоолонд хуулийн тусгай дүрэм бий. Эдгээрийг оруулсан «Малчин ажиллуулах гэрээ»-г сонгоод үргэлжлүүлээрэй." },
      ],
    }),
    askChoice("worker", "Ажилтан хэн бэ?", "Ажилтан", [ADULT, TEEN, CHILD, FOREIGN], {
      help: "15–17 настай хүний гэрээнд эцэг, эх нь гурав дахь тал болж гарын үсэг зурна. Гүйцэтгэх захирлын гэрээ өөр дүрэмтэй тул энэ загвар тохирохгүй.",
      stop: [
        { is: CHILD, message: CHILD_STOP },
        { is: FOREIGN, message: FOREIGN_STOP },
      ],
    }),
  ],
  explain: (t) => (isPerson(t.get) ? [privateAdvice(t)] : []),
  before: (c) => (isPerson(c.get) ? [INSURE_STEP] : []),
  relies: [...STOP_RELIES, ...ADVICE_RELIES, ...INSURE_RELIES, ...HT("64.4", "65.1", "71.1", "71.6", "112.1")],
};

// ───────────────────────── Ажил, ажлын байр ─────────────────────────

/** Хувийн талбарын жишээ сонгосон ажлын байртай таарна: дэлгүүр, оффисын ажил, оёдол, цех */
const example = (get: Get) =>
  remote(get)
    ? { position: "Нягтлан бодогч", risks: "Компьютерын өмнө удаан сууна. Нүд, нуруу ядрах эрсдэлтэй", duty: "Сар бүрийн санхүүгийн тайлан гаргана", thing: "Зөөврийн компьютер, Lenovo T14, шинэ, 2 500 000 төгрөг" }
    : home(get)
      ? { position: "Оёдолчин", risks: "Оёдлын машин, цахилгаан индүүтэй ажиллана. Гараа хатгах, түлэх эрсдэлтэй", duty: "Цехээс өгсөн загвараар өмд оёно", thing: "Оёдлын машин, 1 ширхэг, шинэ, 1 800 000 төгрөг" }
      : isHard(get)
        ? { position: "Гагнуурчин", risks: "Дуу чимээ, тоос ихтэй цех. Эргэлддэг тоног төхөөрөмжтэй", duty: "Төмөр хийцийг зургийн дагуу огтолж, гагнана", thing: "Гагнуурын аппарат, 1 ширхэг, шинэ, 900 000 төгрөг" }
        : { position: "Худалдааны зөвлөх", risks: "Дулаан, гэрэлтэй дэлгүүр. Хүнд ачаа өргөхгүй", duty: "Үйлчлүүлэгчид бараа танилцуулж, борлуулна", thing: "Гар утас, Samsung A15, шинэ, 600 000 төгрөг" };
const subject: Part = {
  questions: [
    askChoice("place", "Ажилтан хаанаас ажиллах вэ?", "Ажиллах газар", [SITE, REMOTE, HOME], { help: "Компьютер, интернэтээр ажиллах бол «Зайнаас». Гэртээ оёдол, гар урлал, угсралт хийж өгөх бол сүүлийнхийг сонгоно. Жолооч, хүргэгч, явуулын ажилтан бол эхнийхийг сонгоно." }),
    askYesNo("allRemote", "Ажлаа бүхэлд нь зайнаас хийх үү?", "Бүхэлд нь зайнаас", { showIf: [when("place", REMOTE)], help: "Зарим өдөр нь оффист ажиллах бол «Үгүй»-г сонгоно." }),
    askYesNo("gear", "Ажилтан өөрийн компьютер, машин, багажаа ашиглах уу?", "Өөрийн багаж ашиглах", { showIf: [when("place", REMOTE, HOME)], help: "Өөрийнхийг ашиглавал ажил олгогч нөхөн төлбөр өгөх ёстой. Хэмжээг нь гэрээнд заавал бичдэг." }),
    askMoney("gearPay", "Багаж, интернэтийнх нь нөхөн төлбөрт сард хэдэн төгрөг өгөх вэ?", "Багажийн нөхөн төлбөр", { showIf: [when("place", REMOTE, HOME), when("gear", YES)], example: "50 000" }),
  ],
  fields: (a) => [
    { key: "position", label: "Ажлын байрны нэр", placeholder: `Ж: ${example((k) => a[k]).position}` },
    {
      key: "where",
      label: remote((k) => a[k]) ? "Хаанаас ажиллах вэ?" : home((k) => a[k]) ? "Ажиллах газрын хаяг" : "Ажиллах газрын хаяг, эсвэл чиглэл",
      placeholder: remote((k) => a[k]) ? (a.allRemote === YES ? "Ж: Дархан хот дахь гэртээ" : "Ж: Мягмар, пүрэв гарагт гэртээ, бусад өдөр Сүхбаатар дүүрэг дэх оффист") : "Ж: Сүхбаатар дүүрэг, 1 дүгээр хороо, 12 дугаар байр, 1 давхар",
    },
    ...(remote((k) => a[k]) || home((k) => a[k]) ? [{ key: "deliver", label: "Хийсэн ажлаа хэзээ, яаж өгөх вэ?", placeholder: home((k) => a[k]) ? "Ж: Долоо хоног бүрийн баасан гарагт цехэд авчирч өгнө" : "Ж: Ажлын өдөр бүрийн төгсгөлд дундын системд оруулна" }] : []),
    { key: "risks", label: "Ажлын орчин, болзошгүй эрсдэл", placeholder: `Ж: ${example((k) => a[k]).risks}` },
  ],
  clauses(c) {
    const own = c.yes("gear");
    const far = remote(c.get);
    return [
      { key: "position", text: `${c.A.N} ${c.B.acc} дараах ажлын байранд ажиллуулна: ${c.field("position")}. ${c.B.G} гүйцэтгэх ажил үүргийг ${c.att("duties", "d")} (ажлын байрны тодорхойлолт) заана.`, law: HT("43.2.2", "49.1.1") },
      home(c.get)
        ? { key: "place", text: `${c.B.N} ажлаа ${c.A.g} удирдлага, хяналтын доор гэртээ, эсхүл өөрийн сонгосон дараах байршилд гүйцэтгэнэ: ${c.field("where")}. Хуульд тусгайлан зааснаас бусад тохиолдолд ${c.B.N} ${c.A.g} байранд ажилладаг ажилтантай адил эрх эдэлж, үүрэг хүлээнэ.`, law: HT("67.1", "67.2", "67.4") }
        : far
          ? { key: "place", text: `${c.B.N} ${c.yes("allRemote") ? "ажлаа цахим сүлжээгээр байнга зайнаас гүйцэтгэнэ. Ажиллах байршил" : `ажлынхаа зарим хэсгийг цахим сүлжээгээр зайнаас, үлдсэнийг ${c.A.g} байранд гүйцэтгэнэ. Ажиллах байршил, зайнаас ажиллах өдөр`}: ${c.field("where")}. ${c.B.N} ижил ажил гүйцэтгэдэг бусад ажилтантай адил эрх эдэлж, үүрэг хүлээнэ.`, law: HT("68.1", "68.2", "68.3") }
          : { key: "place", text: `${c.B.N} дараах байршилд ажиллана: ${c.field("where")}.`, law: HT("49.1.2") },
      ...(far || home(c.get)
        ? [
            { key: "deliver", text: `${c.B.N} гүйцэтгэсэн ажлаа дараах хугацаанд, дараах хэлбэрээр хүлээлгэн өгнө: ${c.field("deliver")}.`, law: HT(far ? "68.2" : "67.2") },
            own
              ? { key: "gear", text: `${c.B.N} ажилдаа өөрийн тоног төхөөрөмж, эд хөрөнгийг ашиглана. ${c.A.N} үүний нөхөн төлбөрт ${c.B.d} сар бүр ${mntWords(c.num("gearPay"))} олгоно.${home(c.get) ? ` ${c.B.N} өөрийн материал хэрэглэсэн бол ${c.A.N} зардлыг нь баримтаар нөхөн төлнө.` : ""}`, law: HT(far ? "68.2" : "67.2", "126.1") }
              : { key: "gear", text: `${c.A.N} ажилд шаардлагатай тоног төхөөрөмж${home(c.get) ? ", багаж, материалаар" : ", программ хангамжаар"} ${c.B.acc} өөрийн зардлаар хангана.`, law: HT("43.2.6") },
          ]
        : []),
      ...(home(c.get) ? [{ key: "homeSafe", text: `${c.A.N} ${c.B.g} гэртээ ашиглах тоног төхөөрөмж, хэрэгслийн аюулгүй байдлыг шалгаж, аюулгүй ажиллагааны зааварчилгаа өгнө. Ажлын нөхцөлд тохирсон тусгай хувцас, хамгаалах хэрэгслийг үнэгүй олгоно.`, law: [...HT("67.3"), "L564-15.1"] }] : []),
      conditions(c),
      otherDuties(c),
    ];
  },
  explain(t) {
    const out = [`Хийх ажлыг гэрээний хавсралтад мөр мөрөөр бичнэ. Тэнд байхгүй ажлыг ${t.b.g} зөвшөөрөлгүйгээр хийлгэхгүй, хийлгэвэл хөлсийг нь урьдчилан тохирно.`];
    if (remote(t.get)) out.push(`${t.b.N} ${t.yes("allRemote") ? "бүх ажлаа" : "ажлынхаа нэг хэсгийг"} зайнаас хийнэ. Оффист ажилладаг ажилтантай эрх, амралт нь адил.`);
    if (home(t.get)) out.push(`${t.b.N} гэртээ ажиллаж, бэлэн болсон ажлаа гэрээнд бичсэн хугацаанд хүлээлгэж өгнө. ${t.a.N} багажийн аюулгүй байдлыг шалгаж, заавар өгнө.`);
    if (remote(t.get) || home(t.get)) out.push(t.yes("gear") ? `${t.b.N} өөрийн багажаар ажиллах тул сар бүр ${mnt(t.num("gearPay"))}ийн нөхөн төлбөр авна.` : `Ажлын багаж, төхөөрөмжийг ${t.a.n} өөрийн зардлаар өгнө.`);
    return out;
  },
  warnings: (t) => [...contractNotes(t), ...hardNote(t)],
};
const duties = listing({
  key: "duties",
  title: "Ажлын байрны тодорхойлолт",
  intro: ["Ажилтан дараах ажил үүргийг гүйцэтгэнэ."],
  field: { label: "Ажилтны хийх ажлууд", placeholder: (get) => `Мөр бүрд нэг ажил бичнэ. Ж: ${example(get).duty}` },
});

// ───────────────────────── Хугацаа ─────────────────────────

const term = termPart({
  options: [OPEN, TRIAL, SEASON, COVER, TEMP, PROJECT],
  help: "Байнгын ажилд хугацаагүй гэрээ хийх ёстой. Хугацаатай гэрээг зөвхөн энд нэрлэсэн тохиолдолд хийж болно. Ажилд сургаж авах бол «Дагалдан суралцах гэрээ» тохирно.",
  reason: {
    [SEASON]: { label: "Ямар улирлын ажил вэ?", placeholder: "Ж: Хүлэмжийн ногоо хураах ажил" },
    [TEMP]: { label: "Ямар түр ажил вэ?", placeholder: "Ж: Агуулахын бараа шилжүүлэх нэг удаагийн ажил" },
    [PROJECT]: { label: "Төсөл, санхүүжилт, ажлын нэр", placeholder: "Ж: Сургуулийн өргөтгөлийн барилгын ажил" },
  },
});

// ───────────────────────── Ажил, амралтын цаг ─────────────────────────

const inside = when("place", SITE, REMOTE);
const week = workTime({ inside: [inside], site: [when("place", SITE)] });
/** Гэрээсээ ажиллах хүн цагаа өөрөө зохицуулна (HT 67.5); бусад нь нийтлэг дүрмээр */
const hours: Part = {
  questions: week.questions!,
  check: (a) => (a.worker === TEEN && a.place === HOME ? { id: "place", message: "Гэртээ ажиллах хүний гэрээнд ажлын цагийн хуулийн хязгаар үйлчилдэггүй. Тиймээс 15–17 настай хүнд ажлын байран дээр эсвэл зайнаас ажиллахыг сонгоорой." } : week.check!(a)),
  fields: (a, c) => (a.place === HOME ? [] : week.fields!(a, c)),
  clauses: (c) => (home(c.get) ? [{ key: "hours", text: `${c.B.N} ажиллах, амрах цагаа өөрөө зохицуулна. Гэртээ ажиллах ${c.B.d} Хөдөлмөрийн тухай хуулийн ажлын болон амралтын цагийн тухай бүлэг үйлчлэхгүй.`, law: HT("67.5") }] : week.clauses!(c)),
  explain: (t) => (home(t.get) ? [`${t.b.N} хэзээ ажиллах, амрахаа өөрөө шийднэ. Ажлын цаг, илүү цаг, ээлжийн амралтын хуулийн дүрэм гэртээ ажиллах хүнд үйлчилдэггүй.`] : week.explain!(t)),
  warnings: (t) => (!home(t.get) ? week.warnings!(t) : t.me("b") ? [{ text: "Гэртээ ажиллах хүний гэрээнд ээлжийн амралт, илүү цагийн хөлс байхгүй. Нэгж ажлын хөлсөө тохирохдоо үүнийг бодолцоорой.", law: "HT-67.5" }] : []),
};

// ───────────────────────── Цалин хөлс ─────────────────────────

const pay: Part = {
  questions: [
    askChoice("payType", "Цалинг яаж бодох вэ?", "Цалин бодох арга", [MONTHLY, BY_HOUR, PIECE], { showIf: [inside] }),
    askMoney("wage", "Сарын үндсэн цалин хэдэн төгрөг вэ?", "Сарын үндсэн цалин", { example: "2 000 000", showIf: [inside, when("payType", MONTHLY)], help: "Татвар, даатгал суутгахаас өмнөх дүнг бичнэ. Бүтэн цагийн цалин хөдөлмөрийн хөлсний доод хэмжээнээс бага байж болохгүй." }),
    askMoney("hourWage", "Нэг цагийн үндсэн цалин хэдэн төгрөг вэ?", "Цагийн үндсэн цалин", { example: "15 000", showIf: [inside, when("payType", BY_HOUR)], help: "Татвар, даатгал суутгахаас өмнөх дүнг бичнэ. Нэг цагт ногдох хөдөлмөрийн хөлсний доод хэмжээнээс бага байж болохгүй." }),
    askYesNo("payEach", "Хөлсийг ажилласан өдөр бүрд нь өгөх үү?", "Өдөр бүр олгох", { showIf: [inside, when("term", TEMP), when("hours", PART), when("payType", BY_HOUR)], help: "Түр ажилд цагаар ажиллах хүний хөлсийг ажилласан бүрд нь өгч болно. «Үгүй» гэвэл сард хоёр удаа өгнө." }),
    ...payDays({ skip: daily }),
  ],
  fields: () => [ACCOUNT],
  clauses(c) {
    const rate = pieces(c.get);
    return [
      rate
        ? { key: "wage", text: `${c.A.N} ${c.B.g} үндсэн цалинг гүйцэтгэсэн ажлынх нь хэмжээгээр, ${c.att("rates", "d")} заасан нэгж ажлын хөлсөөр тооцож олгоно. Нэг цагт ногдох үндсэн цалин хөдөлмөрийн хөлсний доод хэмжээнээс багагүй байна.`, law: HT("49.1.3", "107.1", "107.3", "107.4", ...(home(c.get) ? ["67.2"] : [])) }
        : baseWage(c),
      ...shortPay(c, rate),
      ...(isPart(c.get) && !home(c.get) ? [{ key: "samePay", text: `${c.B.G} нэг цаг, эсхүл нэгж ажилд ногдох үндсэн цалин ижил ажлын байранд бүтэн цагаар ажилладаг ажилтныхаас багагүй байна.`, law: HT("111.1") }] : []),
      ...(c.is("term", TRIAL) ? [trialPay] : []),
      ...hardPay(c),
      daily(c.get) ? { key: "payDays", text: `${c.A.N} гүйцэтгэсэн ажил, ажилласан цагт тохирсон цалин хөлсийг ажилласан өдөр бүр, ажил дуусмагц тооцож олгоно.`, law: HT("66.5", "104.4") } : payDaysClause(c),
      payWay(c),
      ...(home(c.get) ? [] : [extraPay(c, { young: isTeen(c.get) })]),
      ...shiftPay(c),
      latePay(c),
      deductions(c),
      idlePay(c),
    ];
  },
  explain(t) {
    const sum = pieces(t.get) ? "Цалинг хийсэн ажлын тоо, хэмжээгээр бодно. Нэгж ажил бүрийн хөлсийг гэрээний хавсралтад бичнэ." : t.is("payType", BY_HOUR) ? `Нэг цагийн үндсэн цалин ${mnt(t.num("hourWage"))}. Даатгал, татвараа суутгасны дараа гар дээр арай бага очно.` : `Сарын үндсэн цалин ${mnt(t.num("wage"))}. Даатгал, татвараа суутгасны дараа гар дээр арай бага очно.`;
    return [sum, daily(t.get) ? `Хөлсийг ажилласан өдөр бүр, ажил дуусмагц ${t.b.d} өгнө.` : payDaysTold(t), latePayTold(t), ...(home(t.get) ? [] : [extraPayTold({ young: isTeen(t.get) })])];
  },
  warnings: (t) => [
    ...latePayNotes(t),
    ...(t.is("term", TRIAL) && t.me("b") ? [{ text: "«Туршилтын үед бага цалинтай» гэвэл хууль зөрчиж байна. Туршилтын цалин тухайн ажлын байрны үндсэн цалингаас бага байж болохгүй.", law: "HT-64.3" }] : []),
    ...shiftNote(t),
  ],
};
const rates = listing({
  key: "rates",
  title: "Нэгж ажлын хөлс",
  intro: ["Ажил олгогч Ажилтанд нэгж бүтээгдэхүүн, ажил, үйлчилгээ бүрд дараах хөлсийг олгоно. Хөлс нь Ажилтны төлөх даатгалын шимтгэл, орлогын албан татварыг хасаагүй дүн байна."],
  field: { label: "Нэгж ажил бүрийн хөлс", placeholder: "Мөр бүрд нэгийг бичнэ. Ж: Өмд оёх, 1 ширхэг: 15 000 төгрөг" },
  when: (c) => pieces(c.get),
  fieldWhen: (a) => pieces((k) => a[k]),
});

// ───────────────────────── Талуудын үүрэг ─────────────────────────

const sides: Part = {
  questions: [askYesNo("things", "Ажилтанд утас, компьютер, багаж зэрэг эд зүйл хариуцуулж өгөх үү?", "Хариуцуулах эд зүйл", { help: "Тийм бол жагсаалтыг нь гэрээнд хавсаргана. Ингэснээр ажлаас гарахад юуг буцааж өгөх нь тодорхой байна." })],
  clauses(c) {
    return [
      insurance(c, { tax: !isPerson(c.get) }),
      ...(home(c.get) ? [] : [safety(c, { own: remote(c.get) && c.yes("gear") })]),
      ...hardCare(c),
      danger(c),
      accident(c),
      respect(c),
      ...rules(c),
      loyalWork(c, { free: home(c.get) }),
      conduct(c),
      keepSecret(c),
      secondJob(c, { free: home(c.get), young: isTeen(c.get) }),
      ...(c.yes("things") ? [entrusted(c, "things")] : []),
      lawRules(c),
    ];
  },
  explain: (t) => [
    insuranceTold(t),
    `Ажлын хувцас, хамгаалах хэрэгсэл, аюулгүй ажиллах зааврыг ${t.a.n} үнэгүй өгнө. Аюултай болвол ${t.b.n} ажлаа зогсоож болно.`,
    `${t.b.N} өөр газар давхар ажиллаж болно. Гэхдээ ${t.a.d} хэлж, өрсөлдөгч газар бол зөвшөөрөл авна.`,
    ...(t.yes("things") ? [`Хавсралтад бичсэн эд зүйлийг ${t.b.n} хариуцаж авна. Алдвал элэгдлийг нь хасаад үнийг нь төлнө, ажлаас гарахдаа буцааж өгнө.`] : []),
  ],
  warnings: (t) => [...insuranceNotes(t), ...pledgeNote(t)],
};
const things = listing({
  key: "things",
  title: "Ажилтанд хариуцуулсан эд зүйл",
  intro: ["Ажилтан дараах эд зүйлийг ажил үүргээ гүйцэтгэхэд зориулан хүлээн авав."],
  field: { label: "Хариуцуулах эд зүйлийн жагсаалт", placeholder: (get) => `Мөр бүрд нэгийг бичнэ. Ж: ${example(get).thing}` },
  lines: 5,
  when: (c) => c.yes("things"),
  fieldWhen: (a) => a.things === YES,
});

// ───────────────────────── Зөрчил, дуусгавар болох ─────────────────────────

const named = (c: Ctx) => picked(c.get(home(c.get) ? "seriousHome" : "serious")).flatMap((x) => SERIOUS[x] ?? []);
const breach: Part = {
  questions: [
    askMany("serious", SERIOUS_ASK.label, SERIOUS_ASK.short, Object.keys(SERIOUS), { showIf: [inside], help: SERIOUS_ASK.help }),
    // Гэрээсээ ажиллах хүн цагаа өөрөө зохицуулдаг тул «таслах» зөрчил байхгүй (HT 67.5)
    askMany("seriousHome", SERIOUS_ASK.label, SERIOUS_ASK.short, Object.keys(SERIOUS).filter((x) => x !== ABSENT), { showIf: [when("place", HOME)], help: SERIOUS_ASK.help }),
  ],
  clauses(c) {
    return [
      discipline(c, { org: !isPerson(c.get) }),
      ...seriousClause(named(c)),
      damage(c, { person: isPerson(c.get) }),
    ];
  },
  explain: (t) => [damageTold(t), seriousTold(t, named(t).length)],
  warnings: (t) =>
    t.me("a")
      ? [
          ...disciplineNote(t),
          { text: "Касс, агуулах хариуцуулах бол «Эд хөрөнгийн бүрэн хариуцлагын гэрээ»-г нэмж байгуулаарай. Үгүй бол дутагдлыг бүтнээр нь төлүүлж чадахгүй байж магадгүй.", law: "HT-75.1" },
          { text: "Ажлаас гарсны дараа өрсөлдөгч газар ажиллахыг хорих заалтыг зөвхөн онцгой нөхцөлтэй гэрээтэй удирдах ажилтантай тохирч болно. Энэ гэрээнд бүү нэмээрэй.", law: "HT-72.1" },
        ]
      : [],
};

const ending: Part = {
  clauses(c) {
    const p = { person: isPerson(c.get) };
    const cover = c.is("term", COVER);
    return [
      leaving(c, p),
      dismissal(c, { ...p, serious: named(c).length > 0 }),
      notice(c, p),
      ...(c.is("term", TRIAL) ? [] : cover ? [{ key: "severance", text: `Эзгүй байсан ажилтан ажилдаа эргэж орсноор гэрээ дуусгавар болоход ${c.A.N} ажлаас гарсны тэтгэмж олгохгүй.${home(c.get) ? "" : " Үлдсэн цалин хөлс, ээлжийн амралтын цалинг бүрэн олгоно."}`, law: HT("82.6", ...(home(c.get) ? [] : ["110.3"])) }] : [severance(c, { ...p, short: !forever(c.get), part: isPart(c.get) })]),
      lastWorkDay(c, { leave: !home(c.get) }),
    ];
  },
  explain: (t) => [
    `${t.b.N} ажлаас гарах бол 30 хоногийн өмнө бичгээр, эсвэл цахимаар мэдэгдэнэ. Тохиролцвол эрт гарч болно.`,
    dismissalTold(t, isPerson(t.get)),
    ...(forever(t.get) || dated(t.get) ? [`Ажлын байр хасагдсан зэрэг ${t.b.g} буруугүй шалтгаанаар халбал ${t.a.n} 30 хоногийн өмнө хэлж, зургаан сараас дээш ажилласан бол тэтгэмж өгнө.`] : []),
  ],
  warnings: (t) => [...disputeNote(t, isPerson(t.get)), ...familyNote(t), ...(t.is("term", TRIAL, COVER) ? [] : noticeNote(t))],
};

// ───────────────────────── Нэмж тохирсон зүйл ─────────────────────────

const more: Part = {
  ...extras([BONUS, KEEP, TOOLS, CAMERA, CONTACT]),
  check: (a) => (picked(a.extras).includes(CAMERA.option) && (a.place === HOME || (a.place === REMOTE && a.allRemote === YES)) ? { id: "extras", message: "Камерын заалт ажил олгогчийн байранд ажиллах хүнд л тохирно. Ажилтан гэртээ, эсвэл зайнаас ажиллах тул «Ажлын байр камертай» гэсэн сонголтыг хасаарай." } : null),
  fields: (_, c) => bonusField(c),
};

export const employment = contract({
  type: "employment",
  title: "ХӨДӨЛМӨРИЙН ГЭРЭЭ",
  titleOf: (c) => (c.get("term") === TRIAL ? "ТУРШИЛТААР АЖИЛЛУУЛАХ ХӨДӨЛМӨРИЙН ГЭРЭЭ" : home(c.get) ? "ГЭРЭЭСЭЭ АЖИЛЛАХ ХӨДӨЛМӨРИЙН ГЭРЭЭ" : remote(c.get) ? "ЗАЙНААС АЖИЛЛАХ ХӨДӨЛМӨРИЙН ГЭРЭЭ" : isPart(c.get) ? "АЖЛЫН БҮТЭН БУС ЦАГААР АЖИЛЛУУЛАХ ХӨДӨЛМӨРИЙН ГЭРЭЭ" : "ХӨДӨЛМӨРИЙН ГЭРЭЭ"),
  basis: basisHT(48, 49),
  basisOf: (c) => basisHT(48, 49, ...(c.get("term") === TRIAL ? [64] : []), ...(home(c.get) ? [67] : isPart(c.get) ? [66] : []), ...(remote(c.get) ? [68] : []), ...(isPerson(c.get) ? [69] : []), ...(isTeen(c.get) ? [142] : [])),
  roles: { a: "Ажил олгогч", b: "Ажилтан" },
  side: { a: "Ажилтан авч байна", b: "Ажилд орж байна" },
  more: (c) => (isTeen(c.get) ? [GUARDIAN] : []),
  first: [who],
  sections: [
    { key: "subject", heading: "Ажил үүрэг, ажлын байр", parts: [signer, subject, duties, young({ on: isTeen, who: "Ажилтны" })] },
    { key: "term", heading: "Гэрээний хугацаа", parts: [term] },
    { key: "hours", heading: "Ажил, амралтын цаг", parts: [hours] },
    { key: "pay", heading: "Цалин хөлс", parts: [pay, rates] },
    { key: "sides", heading: "Талуудын үүрэг", parts: [sides, things] },
    { key: "breach", heading: "Сахилга, хохирол", parts: [breach] },
    { key: "ending", heading: "Гэрээ дуусгавар болох", parts: [ending] },
    { key: "extras", heading: "Нэмж тохирсон зүйл", parts: [more] },
  ],
  dispute: LABOUR_DISPUTE,
  sample: { employer: COMPANY, job: ANY_JOB, worker: ADULT, place: SITE, allRemote: YES, gear: YES, gearPay: "50000", term: OPEN, trialMonths: "3", yearly: YES, seasonMonths: "5", months: "6", start: "2027-02-01", hours: FULL, shiftHours: "12", weekHours: "20", conditions: NORMAL, shortWeek: "36", hardPay: "20", payType: MONTHLY, wage: "2000000", hourWage: "15000", payEach: YES, payMid: "20", payEnd: "5", things: YES, serious: joinPicked(Object.keys(SERIOUS), Object.keys(SERIOUS).slice(0, 3)), seriousHome: joinPicked(Object.keys(SERIOUS), Object.keys(SERIOUS).slice(0, 2)) },
  situationExamples: ["Хүүхдээ цэцэрлэгт хүргэх тул 09:30 цагт ажилдаа ирнэ.", "Ажлын утасны төлбөрийг компани сар бүр төлнө."],
});
