import type { Answers, BuildContext, ContractDef, DraftQuestion, Note } from "@/lib/bichuuleh/types";
import { BLANK_DATE, LINE, addMonths, byDayMn, dayMn, daysBetween, interestFor, monthlyDayMn, monthsBetween, mnt, mntWords, orLine, percent } from "@/lib/bichuuleh/text";

/**
 * Зээлийн гэрээ — хувь хүмүүсийн хооронд, төгрөгөөр. Иргэний хууль 281–284 (legalinfo.mn, 2026-12-28-нд уншсан;
 * 283.3, 283.4 хүчингүй болсон тул тулгуурлахгүй), анз 232, төлбөрийн дараалал 216.4, хохирол 219.1.
 * Алдангийг зөвхөн үндсэн зээлээс тооцно: 222.6 «Хүүгээс анз тооцохгүй».
 */

const YES = "Тийм";
const NO = "Үгүй";
const YES_NO = [YES, NO] as const;

export const LEND = "Мөнгө зээлдүүлж байна";
export const BORROW = "Мөнгө зээлж авч байна";
export const TRANSFER = "Дансаар шилжүүлнэ";
export const CASH = "Бэлнээр өгнө";
export const GIVEN = "Аль хэдийн өгсөн";
export const ONCE = "Нэг дор бүгдийг";
export const MONTHLY = "Сар бүр хэсэгчлэн";
export const ON_DEMAND = "Хугацаа тогтоохгүй, шаардахад нь";
export const EACH_MONTH = "Сар бүр";
export const WITH_LOAN = "Зээлээ буцааж төлөхдөө хамт";
export const EARLY_FREE = "Болно, тэр өдрийг хүртэлх хүүг л төлнө";
export const EARLY_CONSENT = "Зөвхөн зээлдүүлэгч зөвшөөрвөл";
export const NO_RECALL = "Ийм нөхцөл оруулахгүй";
export const NO_CALLBACK = "Болохгүй, тохирсон хугацаандаа";
export const CALLBACK = "Болно, урьдчилж мэдэгдээд";
export const FROM_START = "Мөнгө авсан өдрөөс";
export const FREE_FIRST = "Эхний хэдэн сарыг хүүгүй";

const interest = { id: "interest", is: [YES] };

const questions: DraftQuestion[] = [
  { id: "side", label: "Та аль тал вэ?", short: "Таны тал", kind: "choice", options: [LEND, BORROW], blankAllowed: false },
  { id: "amount", label: "Хэдэн төгрөг зээлэх вэ?", short: "Зээлийн дүн", kind: "money", example: "5 000 000", blankAllowed: false, help: "Гэрээнд тоогоор, үсгээр хоёуланг нь бичнэ." },
  { id: "handover", label: "Мөнгийг яаж өгөх вэ?", short: "Мөнгө өгөх хэлбэр", kind: "choice", options: [TRANSFER, CASH, GIVEN], blankAllowed: false, help: "Дансаар шилжүүлбэл мөнгө өгснийг нотлоход хамгийн амар." },
  { id: "handoverDate", label: "Мөнгийг хэзээ өгөх (өгсөн) вэ?", short: "Мөнгө өгөх өдөр", kind: "date", blankAllowed: true },
  { id: "repay", label: "Зээлийг яаж буцааж төлөх вэ?", short: "Буцааж төлөх", kind: "choice", options: [ONCE, MONTHLY, ON_DEMAND], blankAllowed: false, help: "Хугацаа тогтоохгүй бол зээлдүүлэгч шаардсанаас хойш нэг сарын дотор төлнө. Зээлдэгч түүнээс өмнө хүссэн үедээ төлж болно." },
  { id: "dueDate", label: "Хэдний дотор бүгдийг төлөх вэ?", short: "Төлөх сүүлийн өдөр", kind: "date", blankAllowed: true, showIf: [{ id: "repay", is: [ONCE] }] },
  { id: "callback", label: "Зээлдүүлэгч мөнгөө тохирсон өдрөөс өмнө буцааж авч болох уу?", short: "Зээлдүүлэгч эрт буцааж авах", kind: "choice", options: [NO_CALLBACK, CALLBACK], blankAllowed: false, showIf: [{ id: "repay", is: [ONCE] }], help: "Жишээ нь, зээлдүүлэгчид мөнгө яаралтай хэрэг болбол." },
  { id: "callbackDays", label: "Мэдэгдсэнээс хойш хэд хоногийн дотор буцааж төлөх вэ?", short: "Эрт буцааж төлөх хоног", kind: "count", unit: "хоног", min: 3, max: 180, example: "30", blankAllowed: false, showIf: [{ id: "callback", is: [CALLBACK] }] },
  { id: "months", label: "Хэдэн сар хувааж төлөх вэ?", short: "Төлөх сарын тоо", kind: "count", min: 2, max: 60, example: "12", blankAllowed: false, showIf: [{ id: "repay", is: [MONTHLY] }], help: "Үндсэн зээлийг сар бүр тэнцүү хуваана. 2–60 сар." },
  { id: "firstPay", label: "Эхний төлөлтийг хэзээ хийх вэ?", short: "Эхний төлөлт", kind: "date", blankAllowed: true, showIf: [{ id: "repay", is: [MONTHLY] }], help: "Дараагийн төлөлтүүд сар бүрийн мөн энэ өдөр болно." },
  { id: "recall", label: "Төлөлт хэд хоног хоцорвол үлдсэн зээлийг бүгдийг нь шаардаж болох вэ?", short: "Үлдэгдлийг бүхэлд нь шаардах", kind: "choice", options: ["30 хоног", "60 хоног", "90 хоног", NO_RECALL], blankAllowed: false, showIf: [{ id: "repay", is: [MONTHLY] }] },
  { id: "interest", label: "Хүүтэй юу?", short: "Хүүтэй эсэх", kind: "yesno", options: YES_NO, blankAllowed: false, help: "Хүүг гэрээнд бичихгүй бол зээлдүүлэгч хүү авах эрхээ алдана." },
  {
    id: "regular",
    label: "Зээлдүүлэгч хүмүүст хүүтэй мөнгө тогтмол зээлдүүлдэг үү?",
    short: "Тогтмол хүүтэй зээл өгдөг эсэх",
    kind: "yesno",
    options: YES_NO,
    blankAllowed: false,
    showIf: [interest],
    stop: {
      is: YES,
      message: "Уучлаарай, энэ гэрээ танд тохирохгүй. Манай загвар нэг удаагийн эсвэл ашиг олох зорилгогүй зээлд зориулагдсан. Тогтмол хүүтэй зээл өгдөг бол хуульчаас зөвлөгөө аваарай.",
    },
  },
  { id: "rate", label: "Хүү сард хэдэн хувь вэ?", short: "Сарын хүү", kind: "percent", min: 0.01, max: 20, example: "2", blankAllowed: false, showIf: [interest], help: "Хэт өндөр хүүг зээлдэгчийн хүсэлтээр шүүх багасгаж болно." },
  { id: "interestFrom", label: "Хүүг хэзээнээс тооцох вэ?", short: "Хүү тооцож эхлэх", kind: "choice", options: [FROM_START, FREE_FIRST], blankAllowed: false, showIf: [interest] },
  { id: "freeMonths", label: "Эхний хэдэн сарыг хүүгүй байлгах вэ?", short: "Хүүгүй сарын тоо", kind: "count", min: 1, max: 36, example: "3", blankAllowed: false, showIf: [{ id: "interestFrom", is: [FREE_FIRST] }], help: "Мөнгө авсан өдрөөс хойш тоолно." },
  { id: "interestPay", label: "Хүүг хэзээ төлөх вэ?", short: "Хүү төлөх", kind: "choice", options: [EACH_MONTH, WITH_LOAN], blankAllowed: false, showIf: [interest, { id: "repay", is: [ONCE, ON_DEMAND] }] },
  { id: "early", label: "Хугацаанаас нь өмнө буцааж төлж болох уу?", short: "Хугацаанаас өмнө төлөх", kind: "choice", options: [EARLY_FREE, EARLY_CONSENT], blankAllowed: false, showIf: [interest, { id: "repay", is: [ONCE, MONTHLY] }] },
  { id: "defer", label: "Зээлдэгч ажилгүй болбол төлбөрөө хойшлуулж болох уу?", short: "Ажилгүй болбол хойшлуулах", kind: "yesno", options: YES_NO, blankAllowed: false, showIf: [{ id: "repay", is: [MONTHLY] }], help: "Болно гэвэл үлдсэн төлөлт бүрийн өдөр хойшилно. Зээлийн хугацаанд нэг удаа ашиглана." },
  { id: "deferMonths", label: "Хэдэн сараар хойшлуулах вэ?", short: "Хойшлуулах сарын тоо", kind: "count", min: 1, max: 12, example: "2", blankAllowed: false, showIf: [{ id: "defer", is: [YES] }] },
  { id: "deferNotice", label: "Ажилгүй болсноосоо хойш хэд хоногийн дотор мэдэгдэх вэ?", short: "Ажилгүй болсныг мэдэгдэх хоног", kind: "count", unit: "хоног", min: 1, max: 60, example: "7", blankAllowed: false, showIf: [{ id: "defer", is: [YES] }] },
  { id: "deferInterest", label: "Хойшлуулсан хугацаанд хүү тооцох уу?", short: "Хойшлуулсан хугацааны хүү", kind: "yesno", options: YES_NO, blankAllowed: false, showIf: [interest, { id: "defer", is: [YES] }] },
  { id: "penalty", label: "Төлбөр хоцорвол алданги тооцох уу?", short: "Алданги", kind: "yesno", options: YES_NO, blankAllowed: false, help: "Алданги бол хоцорсон хоног бүрд нэмж төлөх мөнгө. Гэрээнд бичээгүй бол дараа нь шаардах эрхгүй." },
  { id: "penaltyRate", label: "Алданги хоногт хэдэн хувь вэ?", short: "Хоногийн алданги", kind: "percent", min: 0.01, max: 0.5, example: "0,1", blankAllowed: false, showIf: [{ id: "penalty", is: [YES] }], help: "Хуулиар хоногт 0,5 хувиас ихгүй. Зөвхөн хоцорсон үндсэн зээлээс тооцно, хүүгээс тооцохгүй." },
];

const roles = { a: "Зээлдүүлэгч", b: "Зээлдэгч" };

const num = (c: BuildContext, id: string) => Number(c.get(id));

export interface Installment {
  date: string;
  principal: number;
  /** null — мөнгө өгөх эсвэл төлөх өдөр хоосон тул эхний сарын хүүг тооцох боломжгүй */
  interest: number | null;
}

/** Эхний хэдэн сар хүүгүй вэ; тохироогүй бол 0 */
const freeMonths = (c: Pick<BuildContext, "get">) => (c.get("interest") === YES && c.get("interestFrom") === FREE_FIRST ? Number(c.get("freeMonths")) : 0);

/** Нэг дор төлөхөд, хүүг зээлтэй хамт төлөх бол нийт хүү; өдөр нь хоосон бол null */
function onceInterest(c: BuildContext): number | null {
  if (c.get("interestPay") !== WITH_LOAN || c.get("repay") !== ONCE) return null;
  const [from, to] = [c.get("handoverDate"), c.get("dueDate")];
  return from && to ? interestFor(num(c, "amount"), num(c, "rate"), from, to, freeMonths(c)) : null;
}

/** Үндсэн зээл тэнцүү, хүү үлдэгдлээс; хуваахад гарсан үлдэгдэл сүүлийн төлөлтөд */
export function schedule(c: Pick<BuildContext, "get">): Installment[] {
  const [amount, n] = [Number(c.get("amount")), Number(c.get("months"))];
  const rate = c.get("interest") === YES ? Number(c.get("rate")) : 0;
  const [given, first] = [c.get("handoverDate"), c.get("firstPay")];
  const free = freeMonths(c);
  const freeUntil = given && free ? addMonths(given, free) : "";
  const part = Math.floor(amount / n);
  return Array.from({ length: n }, (_, i) => {
    const balance = amount - part * i;
    const whole = Math.round((balance * rate) / 100);
    const date = first ? addMonths(first, i) : "";
    // Хүүгүй хугацаа тухайн төлөлтийн өмнөх сард дуусаагүй бол зөвхөн түүнээс хойшхи хэсгийг тооцно
    const partial = (): number | null => {
      if (!given || !date) return null;
      const sum = interestFor(balance, rate, given, date, free);
      return i > 0 ? Math.min(whole, sum) : sum;
    };
    return {
      date,
      principal: i === n - 1 ? balance : part,
      interest: !rate ? 0 : i > 0 && (!free || (freeUntil && first && freeUntil <= addMonths(first, i - 1))) ? whole : partial(),
    };
  });
}

function repayment(c: BuildContext): { key: string; text: string; law?: string[] }[] {
  const withInterest = c.get("interest") === YES;
  const out: { key: string; text: string; law?: string[] }[] = [];
  switch (c.get("repay")) {
    case MONTHLY:
      out.push({
        key: "term",
        text: `Зээлдэгч зээлийг сар бүр, нийт ${c.get("months")} удаа хувааж төлнө. Эхний төлөлтийг ${dayMn(c.get("firstPay"))} хийнэ. Төлөх өдөр, дүнг Хавсралт 2-т заасан хуваариар тогтооно.`,
        law: ["281.1"],
      });
      break;
    case ON_DEMAND:
      out.push({
        key: "term",
        text: "Зээлийг буцаан төлөх хугацаа тогтоогоогүй. Зээлдүүлэгч зээлийг буцаан төлөхийг бичгээр эсвэл мессежээр шаардсанаас хойш нэг сарын дотор Зээлдэгч зээлийг бүрэн төлнө.",
        law: ["283.1"],
      });
      break;
    default:
      out.push({ key: "term", text: `Зээлдэгч зээлийг ${byDayMn(c.get("dueDate"))} нэг дор бүрэн төлнө.`, law: ["281.1"] });
  }
  if (withInterest && c.get("interestPay") === EACH_MONTH) {
    // Мөнгийг аль хэдийн өгсөн үед л өдөр нь тогтсон; бусад үед бодитоор хүлээж авсан өдрөөс хамаарна
    const given = c.get("handover") === GIVEN ? c.get("handoverDate") : "";
    out.push({
      key: "interestPay",
      text:
        `Зээлдэгч хүүг ${given ? `сар бүрийн ${monthlyDayMn(given)}` : "сар бүр, мөнгө хүлээн авсан өдөртэй ижил тоотой өдөр"} төлнө.` +
        (given && Number(given.slice(-2)) <= 28 ? "" : " Тухайн сард тийм өдөр байхгүй бол сарын сүүлийн өдөр төлнө.") +
        " Сүүлийн хүүг зээлийн хамт төлнө." +
        (freeMonths(c) ? " Хүүгүй хугацаанд хүү төлөхгүй." : "") +
        (c.get("handover") === GIVEN ? " Энэ гэрээнд гарын үсэг зурахаас өмнөх хугацаанд ногдох хүүг гарын үсэг зурснаас хойшхи хамгийн эхний хүү төлөх өдөр нэмж төлнө." : ""),
      law: ["282.1"],
    });
  }
  if (withInterest && c.get("interestPay") === WITH_LOAN) {
    const sum = onceInterest(c);
    const total = sum === null ? "" : ` Энэ гэрээний 3.1-д заасан сүүлийн өдөр төлвөл хүү ${mnt(sum)} болох бөгөөд зээл, хүү хоёрын нийлбэр ${mnt(num(c, "amount") + sum)} байна.${c.get("handover") === GIVEN ? "" : " Мөнгийг энэ гэрээний 2.1-д зааснаас өөр өдөр өгсөн бол хүүг Хавсралт 1-д бичсэн өдрөөс дахин тооцно."}`;
    out.push({ key: "interestPay", text: `Зээлдэгч хүүг зээлийн хамт төлнө.${total}`, law: ["282.1"] });
  }
  if (c.get("callback") === CALLBACK) {
    out.push({
      key: "callback",
      text: `Зээлдүүлэгч зээлийг энэ гэрээний 3.1-д заасан хугацаанаас өмнө буцаан төлөхийг бичгээр эсвэл мессежээр шаардах эрхтэй. Энэ тохиолдолд Зээлдэгч шаардлагыг хүлээн авсан өдрөөс хойш ${c.get("callbackDays")} хоногийн дотор, гэхдээ анх тохирсон хугацаанаас хэтрүүлэхгүйгээр үлдсэн зээл${withInterest ? " болон төлсөн өдрийг хүртэл тооцсон хүүг" : "ийг"} бүрэн төлнө.`,
      law: ["189.1"],
    });
  }
  if (c.get("repay") === ON_DEMAND) {
    // Хугацаагүй зээлийн хүү зогсоох аргагүй үргэлжлэхээс сэргийлнэ
    out.push({
      key: "early",
      text: `Зээлдэгч Зээлдүүлэгчийн шаардлагыг хүлээлгүй, зээлийг хэдийд ч бүтнээр эсвэл хэсэгчлэн буцаан төлж болно.${withInterest ? " Энэ тохиолдолд буцаан төлсөн дүнгийн хүүг төлсөн өдрийг хүртэл тооцно." : ""}`,
      ...(withInterest ? {} : { law: ["283.2"] }),
    });
  } else if (!withInterest) out.push({ key: "early", text: "Зээлдэгч зээлийг хугацаанаас нь өмнө, бүтнээр эсвэл хэсэгчлэн буцаан төлж болно.", law: ["283.2"] });
  if (c.get("early") === EARLY_FREE) {
    out.push({ key: "early", text: "Зээлдэгч зээлийг хугацаанаас нь өмнө, бүтнээр эсвэл хэсэгчлэн буцаан төлж болно. Энэ тохиолдолд буцаан төлсөн дүнгийн хүүг төлсөн өдрийг хүртэл тооцно." });
  }
  if (c.get("early") === EARLY_CONSENT) out.push({ key: "early", text: "Зээлдэгч зээлийг хугацаанаас нь өмнө зөвхөн Зээлдүүлэгч бичгээр эсвэл мессежээр зөвшөөрсөн тохиолдолд буцаан төлж болно." });
  if (c.get("repay") === MONTHLY) {
    out.push({
      key: "earlyPart",
      text: `${c.get("early") === EARLY_CONSENT ? "Зээлдүүлэгчийн зөвшөөрснөөр ээлжит" : "Ээлжит"} төлөлтөөс илүү төлсөн мөнгийг хуваарийн хамгийн сүүлийн төлөлтөөс эхлэн үндсэн зээлээс хасна. Дараагийн төлөлтүүдийг хуваарьт заасан өдөр үргэлжлүүлэн төлнө.${withInterest ? " Үлдсэн төлөлтийн хүүг шинэ үлдэгдлээс дахин тооцно." : ""}`,
    });
  }
  out.push({ key: "account", text: `Зээлдэгч төлбөрийг Зээлдүүлэгчийн ${orLine(c.details.extra.lenderAccount ?? "")} дансанд шилжүүлнэ. Бэлнээр төлсөн бол Зээлдүүлэгч хүлээн авсан дүн, өдрөө бичиж, гарын үсэг зурсан баримт өгнө.` });
  if (withInterest) out.push({ key: "order", text: "Төлсөн мөнгө хугацаа нь болсон бүх төлбөрт хүрэлцэхгүй бол эхлээд үндсэн зээл, дараа нь хүүг хаасанд тооцно.", law: ["216.4"] });
  return out;
}

export const loan: ContractDef = {
  type: "loan",
  label: "Мөнгө зээлэх гэрээ",
  hint: "Танил, найз, хамаатан хоорондоо мөнгө зээлэхэд",
  title: "ЗЭЭЛИЙН ГЭРЭЭ",
  basis: "Иргэний хуулийн 281, 282 дугаар зүйлийг",
  roles,
  questions,
  side: (a: Answers) => (a.side === BORROW ? "b" : "a"),
  check(a) {
    const given = a.handoverDate ?? "";
    for (const id of ["dueDate", "firstPay"]) {
      if (given && a[id] && a[id]! <= given) return { id, message: "Буцааж төлөх өдрийг мөнгө өгөх өдрөөс хойш сонгоорой." };
    }
    if (given && a.dueDate && a.callback === CALLBACK && Number(a.callbackDays) >= daysBetween(given, a.dueDate)) {
      return { id: "callbackDays", message: "Энэ хоног зээлийн нийт хугацаанаас богино байх хэрэгтэй." };
    }
    if (a.interestFrom === FREE_FIRST) {
      const first = a.repay === MONTHLY ? a.firstPay : undefined;
      if (a.repay === MONTHLY && (!given || !first)) {
        return { id: given ? "firstPay" : "handoverDate", message: "Эхний саруудыг хүүгүй байлгах бол хуваариа гаргахын тулд мөнгө өгөх, эхний төлөлт хийх өдрөө сонгоорой." };
      }
      const last = first ? addMonths(first, Number(a.months) - 1) : a.repay === ONCE ? a.dueDate : undefined;
      if (given && last && addMonths(given, Number(a.freeMonths)) >= last) return { id: "freeMonths", message: "Хүүгүй хугацаа зээлийн нийт хугацаанаас богино байх хэрэгтэй. Огт хүүгүй бол «Хүүтэй юу?» гэсэн асуултад «Үгүй» гэж хариулаарай." };
    }
    if (a.repay === MONTHLY && Number(a.amount) < Number(a.months)) return { id: "months", message: "Зээлийн дүн, сарын тоогоо шалгаарай." };
    return null;
  },
  privateFields: (a) => [
    ...(a.handover === TRANSFER ? [{ key: "borrowerAccount", label: "Зээлдэгчийн данс (мөнгө авах)", placeholder: "Банк, дансны дугаар" }] : []),
    { key: "lenderAccount", label: "Зээлдүүлэгчийн данс (буцааж төлөх)", placeholder: "Банк, дансны дугаар" },
  ],
  articles: ["IH-64", "IH-75", "IH-76", "IH-189", "IH-195", "IH-211", "IH-216", "IH-219", "IH-222", "IH-232", "IH-281", "IH-282", "IH-283", "IH-284"],
  situationExamples: ["Мөнгийг зөвхөн машин засварлуулахад зарцуулна.", "Намайг гадаадад байхад ах маань миний өмнөөс төлбөрийг хүлээж авч болно."],

  sections(c) {
    const amount = num(c, "amount");
    const withInterest = c.get("interest") === YES;
    const recall = /^\d+/.exec(c.get("recall"))?.[0];
    const penalty = c.get("penalty") === YES;
    const free = freeMonths(c);
    const defer = c.get("defer") === YES;
    return [
      {
        key: "subject",
        heading: "Гэрээний зүйл",
        clauses: [
          { key: "loan", text: `Зээлдүүлэгч ${mntWords(amount)}ийг Зээлдэгчийн өмчлөлд шилжүүлж, Зээлдэгч уг мөнгийг энэ гэрээнд заасан хугацаа, журмаар буцаан төлөх үүргийг хүлээнэ.`, law: ["281.1"] },
          withInterest
            ? { key: "interest", text: `Зээлийн хүү сард ${percent(c.get("rate"))} хувь байна. ${free ? `Мөнгө хүлээн авсан өдрөөс хойш эхний ${free} сард хүү тооцохгүй. Түүнээс хойш хүүг` : "Хүүг мөнгө хүлээн авсан өдрөөс эхлэн"} үндсэн зээлийн төлөгдөөгүй үлдэгдлээс тооцно. Бүтэн бус сарын хүүг хоногоор тооцох бөгөөд нэг хоногийн хүү нь сарын хүүгийн гучны нэгтэй тэнцэнэ.`, law: ["282.1", "282.3"] }
            : { key: "interest", text: "Энэ зээл хүүгүй байна.", law: ["282.1"] },
          ...(withInterest ? [{ key: "oneOff", text: "Энэ зээл нэг удаагийн шинжтэй бөгөөд Зээлдүүлэгч хүүтэй зээл олгох үйл ажиллагаа тогтмол эрхэлдэггүй болохоо мэдэгдэж байна.", law: ["282.1"] }] : []),
        ],
      },
      {
        key: "handover",
        heading: "Мөнгө шилжүүлэх",
        clauses: [
          c.get("handover") === GIVEN
            ? { key: "give", text: `Зээлдүүлэгч зээлийн мөнгийг ${dayMn(c.get("handoverDate"))} Зээлдэгчид шилжүүлэн өгсөн бөгөөд Зээлдэгч бүрэн хүлээн авсан.`, law: ["281.1"] }
            : c.get("handover") === CASH
            ? { key: "give", text: `Зээлдүүлэгч зээлийн мөнгийг ${dayMn(c.get("handoverDate"))} Зээлдэгчид бэлнээр хүлээлгэн өгнө.`, law: ["281.1"] }
            : { key: "give", text: `Зээлдүүлэгч зээлийн мөнгийг ${dayMn(c.get("handoverDate"))} Зээлдэгчийн ${orLine(c.details.extra.borrowerAccount ?? "")} дансанд шилжүүлнэ.`, law: ["281.1"] },
          ...(c.get("handover") === GIVEN
            ? [{ key: "confirmed", text: withInterest ? "Талууд энэ зээл болон энэ гэрээний 1.2-т заасан хүүгийн нөхцөл мөнгө хүлээн авсан өдрөөс хойшхи бүх хугацаанд хамаарахыг бичгээр баталгаажуулж байна." : "Талууд энэ зээлийг бичгээр баталгаажуулж байна.", law: withInterest ? ["282.3"] : ["281.1"] },
               { key: "paidBefore", text: `Зээлдэгч энэ гэрээнд гарын үсэг зурахаас өмнө мөнгө төлсөн бол түүнийг төлсөн өдрөөр нь тооцож, төлөх ${withInterest ? "зээл, хүүгээс" : "зээлээс"} хасна.` }]
            : []),
          { key: "formed", text: "Зээлийн мөнгийг Зээлдэгчид шилжүүлэн өгснөөр энэ гэрээг байгуулсанд тооцно.", law: ["282.4"] },
          { key: "receipt", text: "Зээлдэгч мөнгө хүлээн авснаа Хавсралт 1-д гарын үсэг зурж баталгаажуулна." },
        ],
      },
      { key: "repay", heading: "Зээл буцаан төлөх", clauses: repayment(c) },
      {
        key: "duties",
        heading: "Талуудын эрх, үүрэг",
        clauses: [
          ...(recall ? [{ key: "recall", text: `Зээлдэгч Хавсралт 2-т заасан аль нэг төлөлтийг ${recall} хоногоос дээш хугацаагаар хоцроовол Зээлдүүлэгч үлдсэн зээл${withInterest ? " болон төлсөн өдрийг хүртэл тооцсон хүүг" : "ийг"} нэн даруй бүрэн төлөхийг бичгээр эсвэл мессежээр шаардах эрхтэй.` }] : []),
          ...(defer
            ? [
                {
                  key: "defer",
                  text: `Зээлдэгч ажилгүй болсон бол энэ тухайгаа ажилгүй болсон өдрөөс хойш ${c.get("deferNotice")} хоногийн дотор Зээлдүүлэгчид бичгээр эсвэл мессежээр мэдэгдэж, мэдэгдэхээс өмнө төлөх өдөр нь болоогүй бүх төлөлтийг ${c.get("deferMonths")} сараар хойшлуулах эрхтэй. Мэдэгдэхээс өмнө төлөх өдөр нь болсон төлөлт хойшлохгүй. Зээлдэгч энэ эрхийг зээлийн хугацаанд нэг удаа эдэлнэ. ${
                    !withInterest
                      ? "Төлөлтийн дүн өөрчлөгдөхгүй."
                      : c.get("deferInterest") === YES && free
                        ? // Хүүгүй сард таарсан төлөлт хойшилбол хуваарийн «0 хүү» хэвээр үлдэж 1.2-той зөрнө — шинэ өдрөөр дахин тооцно
                          "Хойшлуулсан төлөлтүүдийн хүүг Хавсралт 2-т заасан дүнгийн оронд шинэ төлөх өдрүүдээр, энэ гэрээний 1.2-т заасан журмаар дахин тооцож, тухайн төлөлттэй хамт төлнө. Хүүгүй хугацаа үүнээс болж уртсахгүй. Төлөлт бүрийн үндсэн зээлийн дүн өөрчлөгдөхгүй."
                      : c.get("deferInterest") === YES
                        ? `Хойшлуулсан хугацааны хүүг үлдсэн үндсэн зээлээс тооцож, хойшилсны дараах эхний төлөлттэй хамт нэмж төлнө. Хавсралт 2-т заасан бусад дүн өөрчлөгдөхгүй.`
                        : "Хойшлуулсан хугацаанд хүү тооцохгүй, төлөлтийн дүн өөрчлөгдөхгүй."
                  } Ингэж хойшлуулсан төлөлт хоцорсон эсэхийг шинэ төлөх өдрөөс нь тооцно.`,
                  law: ["189.1"],
                },
              ]
            : []),
          { key: "decline", text: "Зээлдэгчийн эд хөрөнгийн байдал доройтож, зээлийг буцаан төлөх чадваргүй болох нөхцөл байдал бий болсон бол Зээлдүүлэгч зээлийг нэн даруй буцаан шаардах эрхтэй." + (defer ? " Зээлдэгч ажилгүй болж, энэ гэрээнд заасны дагуу төлөлтөө хойшлуулсан нь дангаараа ийм нөхцөл байдалд тооцогдохгүй." : ""), law: ["284.1"] },
          { key: "contact", text: "Аль нэг тал хаяг, утас, дансны дугаараа өөрчилбөл нөгөө талдаа нэн даруй бичгээр эсвэл мессежээр мэдэгдэнэ." },
        ],
      },
      {
        key: "liability",
        heading: "Хариуцлага",
        clauses: [
          ...(penalty
            ? [
                { key: "penalty", text: `Зээлдэгч үндсэн зээлийг хугацаанд нь төлөөгүй бол хоцорсон хоног тутамд хугацаа хэтэрсэн үндсэн зээлийн дүнгийн ${percent(c.get("penaltyRate"))} хувиар тооцсон алданги төлнө.${withInterest ? " Хүүгээс алданги тооцохгүй." : ""}`, law: withInterest ? ["222.6", "232.3", "232.6"] : ["232.3", "232.6"] },
                { key: "cap", text: "Алдангийн нийт дүн хугацаа хэтэрсэн үндсэн зээлийн дүнгийн 50 хувиас хэтрэхгүй.", law: ["232.4"] },
              ]
            : [{ key: "noPenalty", text: "Талууд энэ гэрээгээр анз (торгууль, алданги) тохироогүй.", law: ["232.7"] }]),
          { key: "damage", text: "Үүргээ зөрчсөн тал нөгөө талдаа учруулсан хохирлыг хуульд заасны дагуу арилгана.", law: ["219.1"] },
        ],
      },
      {
        key: "other",
        heading: "Бусад зүйл",
        clauses: [
          { key: "change", text: "Гэрээнд нэмэлт, өөрчлөлтийг талууд бичгээр хийж, гарын үсэг зурна." },
          { key: "dispute", text: "Талууд маргаанаа эхлээд харилцан ярилцаж шийдвэрлэнэ. Тохиролцож чадахгүй бол шүүхээр шийдвэрлүүлнэ." },
          { key: "copies", text: "Энэ гэрээг хоёр хувь үйлдэж, хувь бүрд нь талууд гарын үсэг зурж, тал тус бүр нэг хувийг хадгална. Хоёр хувь адил хүчинтэй.", law: ["42.7"] },
          { key: "attachments", text: "Хавсралт нь энэ гэрээний салшгүй хэсэг байна." },
        ],
      },
    ];
  },

  attachments(c) {
    const how = c.get("handover");
    const receipt = {
      key: "receipt",
      title: "Мөнгө хүлээн авсан баримт",
      paragraphs: [
        `Зээлдүүлэгч: ${orLine(c.details.a.name)}`,
        `Зээлдэгч: ${orLine(c.details.b.name)}`,
        `Зээлдэгч нь зээлийн гэрээгээр тохирсон ${mntWords(num(c, "amount"))}ийг Зээлдүүлэгчээс ${how === CASH ? "бэлнээр, тоолж " : how === TRANSFER ? "дансаар " : ""}бүрэн хүлээн авсныг баталж байна.`,
        `Мөнгө хүлээн авсан өдөр: ${how === GIVEN ? dayMn(c.get("handoverDate")) : BLANK_DATE}`,
        ...(how === CASH ? [] : [`Гүйлгээний дугаар эсвэл тайлбар: ${LINE}`]),
      ],
      sign: ["a", "b"] as ("a" | "b")[],
    };
    if (c.get("repay") !== MONTHLY) return [receipt];
    const rows = schedule(c);
    const withInterest = c.get("interest") === YES;
    const known = rows.every((r) => r.interest !== null);
    const total = rows.reduce((s, r) => s + r.principal + (r.interest ?? 0), 0);
    return [
      receipt,
      {
        key: "schedule",
        title: "Зээл төлөх хуваарь",
        paragraphs: [
          ...(!withInterest
            ? []
            : c.get("handoverDate") && how !== GIVEN
              ? ["Хүүг тооцохдоо мөнгийг энэ гэрээний 2.1-д заасан өдөр өгч, төлөлт бүрийг хуваарьт заасан өдөр нь хийнэ гэж үзсэн. Мөнгийг өөр өдөр өгсөн бол хүүг Хавсралт 1-д бичсэн өдрөөс дахин тооцно."]
              : ["Хүүг тооцохдоо төлөлт бүрийг хуваарьт заасан өдөр нь хийнэ гэж үзсэн."]),
          known ? `Нийт төлөх дүн: ${mnt(total)}.` : "Эхний төлөлтийн хүүг мөнгө өгсөн өдрөөс эхний төлөх өдрийг хүртэлх хоногоор тооцож бөглөнө.",
        ],
        items: rows.map((r) => {
          const when = r.date ? dayMn(r.date) : BLANK_DATE;
          if (!withInterest) return `${when}: ${mnt(r.principal)}`;
          return `${when}: үндсэн зээл ${mnt(r.principal)}, хүү ${r.interest === null ? "__________ төгрөг, нийт __________ төгрөг" : `${mnt(r.interest)}, нийт ${mnt(r.principal + r.interest)}`}`;
        }),
        sign: ["a", "b"],
      },
    ];
  },

  explain(c, side) {
    const me = side === "b";
    const [who, loanOf] = me ? ["Та", "зээлээ"] : ["Зээлдэгч", "зээлийг"];
    const amount = num(c, "amount");
    const withInterest = c.get("interest") === YES;
    const [given, how, repay] = [c.get("handoverDate"), c.get("handover"), c.get("repay")];
    const when = given ? `${dayMn(given)} ` : "";
    const out: string[] = [];

    if (how === GIVEN) out.push(`Та ${when}${mnt(amount)}ийг аль хэдийн ${me ? "авсан" : "өгсөн"}. Энэ гэрээ тэр зээлийг бичгээр баталгаажуулж байна.`);
    else out.push(`${me ? "Зээлдүүлэгч танд" : "Та зээлдэгчид"} ${when}${mnt(amount)}ийг ${how === CASH ? "бэлнээр өгнө" : "дансаар шилжүүлнэ"}.`);

    if (repay === MONTHLY) {
      const rows = schedule(c);
      const sums = rows.map((r) => (r.interest === null ? null : r.principal + r.interest));
      const [first, last] = [sums[0], sums.at(-1)];
      const start = c.get("firstPay") ? ` Эхний төлөлтийг ${dayMn(c.get("firstPay"))} хийнэ.` : "";
      out.push(`${who} ${loanOf} сар бүр, нийт ${c.get("months")} удаа хувааж төлнө.${start}`);
      if (sums.includes(null)) out.push("Төлөлт бүрийн дүнг Хавсралт 2-т бичсэн. Эхний төлөлтийн хүүг мөнгө өгсөн өдрөөс хамаарч бөглөнө.");
      else {
        const total = mnt(sums.reduce<number>((x, y) => x + y!, 0));
        if (sums.every((x) => x === first)) out.push(`Сар бүр ${mnt(first!)}, нийт ${total} төлнө.`);
        else if (!withInterest) out.push(`Сар бүр ${mnt(first!)}, хамгийн сүүлд ${mnt(last!)}, нийт ${total} төлнө.`);
        else {
          // Эхний саруудыг хүүгүй тохирвол төлөлт дундаа өснө — хамгийн их дүнг нь хэлнэ
          const most = Math.max(...sums.map((x) => x!));
          out.push(`Хүүтэйгээ эхний удаа ${mnt(first!)}, ${most > first! && most > last! ? `хамгийн ихдээ ${mnt(most)}, ` : ""}хамгийн сүүлд ${mnt(last!)}, нийт ${total} төлнө. Төлөлт бүрийн дүнг Хавсралт 2-т бичсэн.`);
        }
      }
    } else if (repay === ON_DEMAND) {
      out.push(me ? "Зээлдүүлэгч бичгээр эсвэл мессежээр шаардсанаас хойш нэг сарын дотор та зээлээ бүрэн төлнө." : "Та бичгээр эсвэл мессежээр шаардсанаас хойш нэг сарын дотор зээлдэгч зээлийг бүрэн төлнө.");
      out.push(`${me ? "Та зээлдүүлэгч шаардахыг хүлээлгүй" : "Зээлдэгч таныг шаардахыг хүлээлгүй"}, хүссэн үедээ төлж болно.${withInterest ? " Тэгвэл хүүг төлсөн өдрийг хүртэл л бодно." : ""}`);
    } else out.push(c.get("dueDate") ? `${who} ${loanOf} ${byDayMn(c.get("dueDate"))} нэг дор бүрэн төлнө.` : `${who} ${loanOf} нэг дор бүрэн төлнө. Төлөх өдрийг гэрээн дээр бөглөнө.`);

    if (!withInterest) out.push(me ? "Зээл хүүгүй. Хугацаандаа төлбөл зөвхөн авсан мөнгөө буцааж төлнө." : "Зээл хүүгүй. Зөвхөн өгсөн мөнгөө буцааж авна.");
    else {
      const free = freeMonths(c);
      const rate = `${free ? `${me ? "Мөнгө авснаас" : "Мөнгө өгснөөс"} хойш эхний ${free} сард хүү бодогдохгүй. Түүнээс хойш төлөөгүй` : "Төлөөгүй"} үлдсэн зээлээс сард ${percent(c.get("rate"))} хувийн хүү бодогдоно.`;
      if (repay !== MONTHLY) out.push(`${rate} Зээл бүтнээрээ үлдсэн сард энэ нь ${mnt(Math.round((amount * num(c, "rate")) / 100))}.`);
      else {
        // Эхний хугацаа яг нэг сар биш бол эхний хүү бусдаасаа зөрдөг — шалтгааныг нь хэлнэ
        const first = schedule(c)[0]!.interest;
        const span = given && c.get("firstPay") ? monthsBetween(given, c.get("firstPay")) : null;
        const odd = !free && first && span && !(span.months === 1 && span.days === 0);
        const long = span ? [span.months ? `${span.months} сар` : "", span.days ? `${span.days} хоног` : ""].filter(Boolean).join(" ") : "";
        out.push(`${rate}${free ? "" : " Үлдсэн зээл багасах тусам хүү ч багасна."}${odd ? ` Эхний төлөлтийн хүүг ${long}оор тооцсон тул ${mnt(first)} болсон.`.replace("сароор", "сараар") : ""}`);
      }
      const sum = onceInterest(c);
      if (c.get("interestPay") === EACH_MONTH) {
        const day = how === GIVEN && given ? `сар бүрийн ${monthlyDayMn(given)}` : `сар бүр, мөнгө ${me ? "авсан" : "өгсөн"} өдөртэй ижил тоотой өдөр`;
        out.push(`${me ? "Та" : "Зээлдэгч"} хүүг ${day} төлнө.${how === GIVEN ? " Гарын үсэг зурахаас өмнөх хугацааны хүүг эхний хүү төлөх өдөр нэг дор нэмж төлнө." : ""}`);
      }
      if (c.get("interestPay") === WITH_LOAN) out.push(sum === null ? "Хүүг зээлтэй хамт төлнө." : `Хүүг зээлтэй хамт төлнө. Хугацаандаа төлбөл хүү ${mnt(sum)}, зээлтэй нийлээд ${mnt(amount + sum)} болно.`);
    }

    if (c.get("callback") === CALLBACK) out.push(`${me ? "Зээлдүүлэгч" : "Та"} тохирсон өдрөөс өмнө мөнгөө бичгээр эсвэл мессежээр шаардаж болно. ${me ? "Та" : "Зээлдэгч"} шаардлагыг хүлээн авснаас хойш ${c.get("callbackDays")} хоногийн дотор төлнө, гэхдээ анх тохирсон өдрөөс хоцрохгүй.${withInterest ? " Энэ үед хүүг төлсөн өдрийг хүртэл л бодно." : ""}`);
    if (c.get("early") === EARLY_CONSENT) out.push(me ? "Хугацаанаас өмнө төлөхөд зээлдүүлэгчийн бичгээр эсвэл мессежээр өгсөн зөвшөөрөл хэрэгтэй." : "Зээлдэгч хугацаанаас өмнө төлөхөд таны бичгээр эсвэл мессежээр өгсөн зөвшөөрөл хэрэгтэй.");
    else if (c.get("early") === EARLY_FREE) out.push(`${who} хугацаанаас өмнө төлж болно. Тэгвэл хүүг төлсөн өдрийг хүртэл л бодно.`);
    else if (!withInterest && repay !== ON_DEMAND) out.push(`${who} хүссэн үедээ хугацаанаас өмнө төлж болно.`);

    if (repay === MONTHLY && c.get("early") === EARLY_CONSENT) {
      out.push(`Нэг сард тогтоосон дүнгээс илүү төлөхөд ч ${me ? "зээлдүүлэгчийн" : "таны"} зөвшөөрөл хэрэгтэй. Зөвшөөрөлтэй илүү төлсөн мөнгийг хамгийн сүүлийн төлөлтөөс хасна, дараагийн сарын төлөлт хэвээр үлдэнэ.`);
    } else if (repay === MONTHLY) out.push(`${me ? "Нэг сард илүү төлсөн ч" : "Зээлдэгч нэг сард илүү төлсөн ч"} дараагийн сарын төлөлт хэвээр үлдэнэ. Илүү төлсөн мөнгийг хамгийн сүүлийн төлөлтөөс хасна.`);

    const recall = /^\d+/.exec(c.get("recall"))?.[0];
    if (recall) out.push(`Аль нэг төлөлт ${recall} хоногоос дээш хоцорвол ${me ? "зээлдүүлэгч" : "та"} үлдсэн зээлийг бүгдийг нь нэн даруй шаардаж болно.`);
    if (c.get("defer") === YES) {
      const rate = withInterest ? (c.get("deferInterest") === YES ? freeMonths(c) ? ` Хойшлуулбал хүүг шинэ өдрүүдээр дахин бодно. Хүүгүй эхний ${freeMonths(c)} сар уртсахгүй.` : " Хойшлуулсан хугацаанд хүү бодогдоно." : " Хойшлуулсан хугацаанд хүү бодогдохгүй.") : "";
      out.push(`${me ? "Та ажилгүй болбол" : "Зээлдэгч ажилгүй болбол"} түүнээс хойш ${c.get("deferNotice")} хоногийн дотор ${me ? "зээлдүүлэгчид" : "танд"} бичгээр эсвэл мессежээр мэдэгдээд, дараагийн бүх төлөлтөө ${c.get("deferMonths")} сараар хойшлуулж болно. Мэдэгдэхээс өмнө төлөх өдөр нь болсон төлөлт хойшлохгүй. Энэ эрхийг нэг л удаа ашиглана.${rate}`);
    }
    if (c.get("penalty") === YES) {
      const rate = num(c, "penaltyRate");
      out.push(`Үндсэн зээлийн төлөлт хоцорвол хоцорсон дүнгээс хоногт ${percent(c.get("penaltyRate"))} хувийн алданги нэмэгдэнэ. Жишээлбэл ${mnt(100_000)} хоцорвол хоногт ${mnt(Math.round(rate * 1000))}. Нийт алданги хоцорсон үндсэн зээлийн 50 хувиас хэтрэхгүй.`);
    } else out.push(`${me ? "Төлбөрөө хоцроовол" : "Зээлдэгч төлбөрөө хоцроовол"} хоног тутам нэмж төлөх алданги тохироогүй.`);
    return out;
  },

  warnings(c, side) {
    const withInterest = c.get("interest") === YES;
    const penalty = c.get("penalty") === YES;
    const given = c.get("handover") === GIVEN;
    const out: Note[] = [];
    if (given) out.push({ text: "Гарын үсэг зурахаас өмнө буцааж төлсөн мөнгө байвал хэзээ, хэдэн төгрөг төлснийг хоёулаа бичгээр тэмдэглэж, гарын үсэг зураарай." });
    if (side === "b") {
      const monthly = c.get("repay") === MONTHLY;
      const defer = c.get("defer") === YES;
      if (withInterest && given) {
        out.push({ text: `Гарын үсэг зурснаар та үүнээс өмнөх хугацааны хүүг ч${freeMonths(c) ? " (хүүгүй саруудаас бусад)" : ""} төлөхийг зөвшөөрнө. Мөнгө авахдаа ийм хүү тохирсон эсэхээ гарын үсэг зурахаасаа өмнө бодоорой.`, law: "282.3" });
      }
      out.push({
        text: `${c.get("recall") === NO_RECALL ? "Нэг төлөлт хоцорсон төдийд үлдсэн зээлийг бүгдийг нь шаардах нөхцөл гэрээнд байхгүй. Харин таны" : "Таны"} эд хөрөнгийн байдал доройтож, зээлээ төлөх чадваргүй болох нөхцөл байдал бий болбол зээлдүүлэгч хугацаа нь болоогүй зээлийг ч нэн даруй буцааж шаардах эрхтэй.${
          defer ? " Ажилгүй болж, тохирсны дагуу төлөлтөө хойшлуулсан нь дангаараа ийм шалтгаан болохгүй гэж энэ гэрээнд заасан." : ""
        }`,
        law: "284.1",
      });
      if (monthly && !defer) out.push({ text: "Ажил, орлогогүй болсон ч төлөх өдөр өөрөө хойшлохгүй. Тийм үед төлөх өдрөө болохоос өмнө зээлдүүлэгчтэй бичгээр тохироорой." });
      if (c.get("callback") === CALLBACK) out.push({ text: `Зээлдүүлэгч шаардвал танд мөнгөө бэлдэх хамгийн ихдээ ${c.get("callbackDays")} хоног байна. Энэ хугацаанд амжих эсэхээ бодоорой.` });
      if (withInterest) out.push({ text: `Төлбөрөө хоцроовол төлөөгүй үлдсэн зээлийн хүү үргэлжлэн бодогдоно.${penalty ? " Алданги түүн дээр нэмэгдэнэ." : ""}`, law: "222.5" });
      if (c.get("early") === EARLY_CONSENT) out.push({ text: "Зээлдүүлэгчийн зөвшөөрөлгүйгээр зээлээ эрт төлбөл хугацаа хэтрүүлсэнтэй адил үзэж болзошгүй. Эхлээд зөвшөөрлийг нь бичгээр эсвэл мессежээр авч хадгалаад, дараа нь мөнгөө шилжүүлээрэй.", law: "222.8" });
      if (!penalty) out.push({ text: "Алданги тохироогүй ч хугацаандаа төлөхгүй бол зээлдүүлэгч үүнээс учирсан хохирлоо нотолж, шаардаж болно.", law: "232.7" });
      if (penalty) {
        if (num(c, "penaltyRate") === 0.5) out.push({ text: "Хоногийн 0,5 хувь бол хуулиар зөвшөөрөх хамгийн өндөр алданги. 100 хоног хоцорвол алданги дээд хязгаартаа хүрнэ.", law: "232.6" });
        out.push({ text: "Алдангийн хэмжээ илт их бол шүүх нөхцөл байдлыг харгалзан багасгаж болно.", law: "232.8" });
      }
      if (withInterest) out.push({ text: "Хүүгийн хэмжээ танд илт хохиролтой бол шүүхээс багасгаж өгөхийг хүсэж болно.", law: "282.2" });
      if (!given) out.push({ text: "Хавсралт 1 бол мөнгө авсны баримт. Мөнгөө бүрэн авсныхаа дараа гарын үсэг зураарай." });
    } else {
      if (withInterest && given) out.push({ text: "Өмнө нь хүүг бичгээр тохироогүй байсан бол гарын үсэг зурахаас өмнөх хугацааны хүү маргаантай байж болзошгүй. Тиймээс энэ гэрээндээ хоёулаа гарын үсэг зурж, эх хувиа хадгалаарай.", law: "282.3" });
      else if (withInterest) out.push({ text: "Хүүгээ авах эрхтэй байхын тулд хүүгийн тохиролцоо бичгээр байх хэрэгтэй. Тиймээс энэ гэрээнд хоёулаа гарын үсэг зурж, эх хувиа хадгалаарай.", law: "282.3" });
      if (penalty && withInterest) out.push({ text: "Алдангийг зөвхөн хоцорсон үндсэн зээлээс бодно. Хоцорсон хүүгээс алданги шаардах эрхгүй.", law: "222.6" });
      if (!penalty) out.push({ text: "Алданги тохироогүй тул зээлдэгч хоцорсон ч алданги шаардах эрхгүй. Харин учирсан хохирлоо нотолж нэхэмжилж болно.", law: "232.7" });
      if (withInterest) out.push({ text: "Зээлдэгч төлбөрөө хоцроовол төлөөгүй үлдсэн зээлийн хүү үргэлжлэн бодогдоно.", law: "222.5" });
      out.push({
        text: `Зээлдэгчийн эд хөрөнгийн байдал доройтож, зээлээ төлөх чадваргүй болох нөхцөл байдал бий болбол та хугацаа болохыг хүлээлгүй мөнгөө буцааж шаардаж болно.${c.get("defer") === YES ? " Харин ажилгүй болж, тохирсны дагуу төлөлтөө хойшлуулсан нь дангаараа ийм шалтгаан болохгүй." : ""}`,
        law: "284.1",
      });
      out.push({ text: "Мөнгөө буцааж шаардахдаа амаар хэлээд орхилгүй, бичгээр эсвэл мессежээр шаардаж, илгээснээ хадгалаарай." });
      out.push({ text: "Энэ зээлд барьцаа, батлан даагч байхгүй. Зээлдэгч төлөхгүй бол та мөнгөө шүүхээр нэхэмжлэх шаардлага гарч болзошгүй." });
      out.push(
        c.get("repay") === ON_DEMAND
          ? { text: "Мөнгөө олон жил шаардалгүй орхивол дараа нь шүүхээр авахад хүндрэлтэй болж болзошгүй.", law: "76.4" }
          : { text: "Зээлдэгч хугацаандаа төлөхгүй бол шүүхэд хандахаа удаалгүй шийдээрэй. Ерөнхийдөө 3 жил өнгөрвөл зээлдэгч төлөхөөс татгалзах эрхтэй болж болзошгүй.", law: "75.2.1" },
      );
    }
    return out;
  },
  /** «Таны зээлсэн мөнгө» гэвэл зээлдүүлэгчийг зээлдэгч болгож ойлгуулна */
  wording: (text, side) => (side === "a" ? text.replace(/(?<!\p{L})(та|таны|танай)(\s+)зээлсэн(?!\p{L})/giu, "$1$2зээлдүүлсэн") : text.replace(/(?<!\p{L})(та|таны|танай)(\s+)зээлдүүлсэн(?!\p{L})/giu, "$1$2зээлсэн")),
  noteLaws: ["75.2.1", "76.4", "222.5", "222.6", "222.8", "232.6", "232.7", "232.8", "282.2", "282.3", "284.1"],

  beforeSigning(c) {
    const how = c.get("handover");
    return [
      "Гэрээг хоёулаа эхнээс нь дуустал уншаарай. Ойлгомжгүй зүйл байвал гарын үсэг зурахаасаа өмнө тодруулна.",
      "Хоосон зураас бүрийг бөглөөрэй. Хоосон үлдвэл дараа нь өөр тоо, нэр бичигдэх эрсдэлтэй.",
      "Нөгөө талын иргэний үнэмлэхийг үзэж, нэр, регистрийн дугаарыг нь гэрээтэй тулгаарай.",
      "Хоёр хувь хэвлээд, хувь бүрд нь хоёулаа гарын үсэг зураарай. Тус бүр нэг хувийг хадгална.",
      how === GIVEN
        ? "Мөнгө өгснийг харуулах баримт (гүйлгээ, мессеж) байвал хадгалаад, Хавсралт 1-ийг хоёулаа бөглөөрэй."
        : how === CASH
        ? "Бэлэн мөнгийг хамт тоолоод, Хавсралт 1-д мөнгө өгсөн өдрөө бичиж гарын үсэг зуруулаарай."
        : "Мөнгө шилжүүлэхдээ гүйлгээний утганд «Зээлийн гэрээгээр» гэж бичээд, баримтаа хадгалаарай. Дараа нь Хавсралт 1-ийг бөглөнө.",
      "Барьцаа, батлан даалт энэ гэрээнд ороогүй. Тохирсон бол тусад нь бичгээр гэрээ хийгээрэй.",
      "Их дүнтэй эсвэл эргэлзээтэй зүйл байвал гарын үсэг зурахаасаа өмнө хуульчид үзүүлээрэй.",
    ];
  },
};
