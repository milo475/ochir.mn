import type { Answers, BuildContext, ContractDef, DraftQuestion } from "@/lib/bichuuleh/types";
import { BLANK_DATE, LINE, addMonths, byDayMn, dayMn, interestFor, mnt, mntWords, orLine, percent } from "@/lib/bichuuleh/text";

/**
 * Зээлийн гэрээ — хувь хүмүүсийн хооронд, төгрөгөөр. Иргэний хууль 281–284 (legalinfo.mn, 2026-12-28-нд уншсан;
 * 283.3, 283.4 хүчингүй болсон тул тулгуурлахгүй), анз 232, төлбөрийн дараалал 216.4, хохирол 219.1.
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

const interest = { id: "interest", is: [YES] };

const questions: DraftQuestion[] = [
  { id: "side", label: "Та аль тал вэ?", short: "Таны тал", kind: "choice", options: [LEND, BORROW], blankAllowed: false },
  { id: "amount", label: "Хэдэн төгрөг зээлэх вэ?", short: "Зээлийн дүн", kind: "money", example: "5 000 000", blankAllowed: false, help: "Гэрээнд тоогоор, үсгээр хоёуланг нь бичнэ." },
  { id: "handover", label: "Мөнгийг яаж өгөх вэ?", short: "Мөнгө өгөх хэлбэр", kind: "choice", options: [TRANSFER, CASH, GIVEN], blankAllowed: false, help: "Дансаар шилжүүлбэл мөнгө өгснийг нотлоход хамгийн амар." },
  { id: "handoverDate", label: "Мөнгийг хэзээ өгөх (өгсөн) вэ?", short: "Мөнгө өгөх өдөр", kind: "date", blankAllowed: true },
  { id: "repay", label: "Зээлийг яаж буцааж төлөх вэ?", short: "Буцааж төлөх", kind: "choice", options: [ONCE, MONTHLY, ON_DEMAND], blankAllowed: false, help: "Хугацаа тогтоохгүй бол зээлдүүлэгч шаардсанаас хойш нэг сарын дотор төлнө." },
  { id: "dueDate", label: "Хэдний дотор бүгдийг төлөх вэ?", short: "Төлөх сүүлийн өдөр", kind: "date", blankAllowed: true, showIf: [{ id: "repay", is: [ONCE] }] },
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
  { id: "interestPay", label: "Хүүг хэзээ төлөх вэ?", short: "Хүү төлөх", kind: "choice", options: [EACH_MONTH, WITH_LOAN], blankAllowed: false, showIf: [interest, { id: "repay", is: [ONCE, ON_DEMAND] }] },
  { id: "early", label: "Хугацаанаас нь өмнө буцааж төлж болох уу?", short: "Хугацаанаас өмнө төлөх", kind: "choice", options: [EARLY_FREE, EARLY_CONSENT], blankAllowed: false, showIf: [interest, { id: "repay", is: [ONCE, MONTHLY] }] },
  { id: "penalty", label: "Төлбөр хоцорвол алданги тооцох уу?", short: "Алданги", kind: "yesno", options: YES_NO, blankAllowed: false, help: "Алданги бол хоцорсон хоног бүрд нэмж төлөх мөнгө. Гэрээнд бичээгүй бол дараа нь шаардах эрхгүй." },
  { id: "penaltyRate", label: "Алданги хоногт хэдэн хувь вэ?", short: "Хоногийн алданги", kind: "percent", min: 0.01, max: 0.5, example: "0,1", blankAllowed: false, showIf: [{ id: "penalty", is: [YES] }], help: "Хуулиар хоногт 0,5 хувиас ихгүй. Хоцорсон дүнгээс тооцно." },
];

const roles = { a: "Зээлдүүлэгч", b: "Зээлдэгч" };

const num = (c: BuildContext, id: string) => Number(c.get(id));

export interface Installment {
  date: string;
  principal: number;
  /** null — мөнгө өгөх эсвэл төлөх өдөр хоосон тул эхний сарын хүүг тооцох боломжгүй */
  interest: number | null;
}

/** Үндсэн зээл тэнцүү, хүү үлдэгдлээс; хуваахад гарсан үлдэгдэл сүүлийн төлөлтөд */
export function schedule(c: Pick<BuildContext, "get">): Installment[] {
  const [amount, n] = [Number(c.get("amount")), Number(c.get("months"))];
  const rate = c.get("interest") === YES ? Number(c.get("rate")) : 0;
  const [given, first] = [c.get("handoverDate"), c.get("firstPay")];
  const part = Math.floor(amount / n);
  return Array.from({ length: n }, (_, i) => {
    const balance = amount - part * i;
    const whole = Math.round((balance * rate) / 100);
    return {
      date: first ? addMonths(first, i) : "",
      principal: i === n - 1 ? balance : part,
      interest: !rate ? 0 : i > 0 ? whole : given && first ? interestFor(balance, rate, given, first) : null,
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
        text: "Зээлийг буцаан төлөх хугацаа тогтоогоогүй. Зээлдүүлэгч зээлийг буцаан төлөхийг бичгээр шаардсанаас хойш нэг сарын дотор Зээлдэгч зээлийг бүрэн төлнө.",
        law: ["283.1"],
      });
      break;
    default:
      out.push({ key: "term", text: `Зээлдэгч зээлийг ${byDayMn(c.get("dueDate"))} нэг дор бүрэн төлнө.`, law: ["281.1"] });
  }
  if (withInterest && c.get("interestPay") === EACH_MONTH) {
    out.push({
      key: "interestPay",
      text: "Зээлдэгч хүүг сар бүр, мөнгө хүлээн авсан өдөртэй ижил өдөр төлнө. Тухайн сард тийм өдөр байхгүй бол сарын сүүлийн өдөр төлнө. Сүүлийн хүүг зээлийн хамт төлнө.",
      law: ["282.1"],
    });
  }
  if (withInterest && c.get("interestPay") === WITH_LOAN) {
    const [from, to] = [c.get("handoverDate"), c.get("repay") === ONCE ? c.get("dueDate") : ""];
    const sum = from && to ? ` Энэ гэрээний 3.1-д заасан хугацаанд төлвөл хүүгийн нийт дүн ${mnt(interestFor(num(c, "amount"), num(c, "rate"), from, to))} байна.` : "";
    out.push({ key: "interestPay", text: `Зээлдэгч хүүг зээлийн хамт төлнө.${sum}`, law: ["282.1"] });
  }
  if (!withInterest && c.get("repay") !== ON_DEMAND) out.push({ key: "early", text: "Зээлдэгч зээлийг хугацаанаас нь өмнө, бүтнээр эсвэл хэсэгчлэн буцаан төлж болно.", law: ["283.2"] });
  if (c.get("early") === EARLY_FREE) {
    out.push({ key: "early", text: "Зээлдэгч зээлийг хугацаанаас нь өмнө, бүтнээр эсвэл хэсэгчлэн буцаан төлж болно. Энэ тохиолдолд буцаан төлсөн дүнгийн хүүг төлсөн өдрийг хүртэл тооцно." });
  }
  if (c.get("early") === EARLY_CONSENT) out.push({ key: "early", text: "Зээлдэгч зээлийг хугацаанаас нь өмнө зөвхөн Зээлдүүлэгч бичгээр зөвшөөрсөн тохиолдолд буцаан төлж болно." });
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
    if (a.repay === MONTHLY && Number(a.amount) < Number(a.months)) return { id: "months", message: "Зээлийн дүн, сарын тоогоо шалгаарай." };
    return null;
  },
  privateFields: (a) => [
    ...(a.handover === TRANSFER ? [{ key: "borrowerAccount", label: "Зээлдэгчийн данс (мөнгө авах)", placeholder: "Банк, дансны дугаар" }] : []),
    { key: "lenderAccount", label: "Зээлдүүлэгчийн данс (буцааж төлөх)", placeholder: "Банк, дансны дугаар" },
  ],
  articles: ["IH-189", "IH-195", "IH-216", "IH-219", "IH-232", "IH-281", "IH-282", "IH-283", "IH-284"],
  situationExamples: ["Мөнгийг зөвхөн машин засварлуулахад зарцуулна.", "Би гадагшаа явбал ах маань миний өмнөөс төлбөрийг хүлээж авна."],

  sections(c) {
    const amount = num(c, "amount");
    const withInterest = c.get("interest") === YES;
    const recall = /^\d+/.exec(c.get("recall"))?.[0];
    const penalty = c.get("penalty") === YES;
    return [
      {
        key: "subject",
        heading: "Гэрээний зүйл",
        clauses: [
          { key: "loan", text: `Зээлдүүлэгч ${mntWords(amount)}ийг Зээлдэгчийн өмчлөлд шилжүүлж, Зээлдэгч уг мөнгийг энэ гэрээнд заасан хугацаа, журмаар буцаан төлөх үүргийг хүлээнэ.`, law: ["281.1"] },
          withInterest
            ? { key: "interest", text: `Зээлийн хүү сард ${percent(c.get("rate"))} хувь байна. Хүүг мөнгө хүлээн авсан өдрөөс эхлэн үндсэн зээлийн төлөгдөөгүй үлдэгдлээс тооцно. Бүтэн бус сарын хүүг хоногоор тооцох бөгөөд нэг хоногийн хүү нь сарын хүүгийн гучны нэгтэй тэнцэнэ.`, law: ["282.1", "282.3"] }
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
          { key: "formed", text: "Зээлийн мөнгийг Зээлдэгчид шилжүүлэн өгснөөр энэ гэрээг байгуулсанд тооцно.", law: ["282.4"] },
          { key: "receipt", text: "Зээлдэгч мөнгө хүлээн авснаа Хавсралт 1-д гарын үсэг зурж баталгаажуулна." },
        ],
      },
      { key: "repay", heading: "Зээл буцаан төлөх", clauses: repayment(c) },
      {
        key: "duties",
        heading: "Талуудын эрх, үүрэг",
        clauses: [
          ...(recall ? [{ key: "recall", text: `Зээлдэгч Хавсралт 2-т заасан аль нэг төлөлтийг ${recall} хоногоос дээш хугацаагаар хоцроовол Зээлдүүлэгч үлдсэн зээл${withInterest ? ", тэр өдрийг хүртэл тооцсон хүүг" : "ийг"} нэн даруй бүрэн төлөхийг бичгээр шаардах эрхтэй.` }] : []),
          { key: "decline", text: "Зээлдэгчийн эд хөрөнгийн байдал доройтож, зээлийг буцаан төлөх чадваргүй болох нөхцөл байдал бий болсон бол Зээлдүүлэгч зээлийг нэн даруй буцаан шаардах эрхтэй.", law: ["284.1"] },
          { key: "contact", text: "Тал хаяг, утас, дансны дугаараа өөрчилбөл нөгөө талдаа нэн даруй бичгээр эсвэл мессежээр мэдэгдэнэ." },
        ],
      },
      {
        key: "liability",
        heading: "Хариуцлага",
        clauses: [
          ...(penalty
            ? [
                { key: "penalty", text: `Зээлдэгч төлбөрөө хугацаанд нь төлөөгүй бол хоцорсон хоног тутамд хугацаа хэтэрсэн төлбөрийн дүнгийн ${percent(c.get("penaltyRate"))} хувиар тооцсон алданги төлнө.`, law: ["232.3", "232.6"] },
                { key: "cap", text: "Алдангийн нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй.", law: ["232.4"] },
              ]
            : [{ key: "noPenalty", text: "Талууд энэ гэрээгээр анз тохироогүй.", law: ["232.7"] }]),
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
          ...(withInterest ? ["Хүүг төлөлт бүрийг хуваарийн өдөр нь хийнэ гэж тооцсон."] : []),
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
      "Барьцаа, батлан даагч тохирсон бол тусдаа гэрээ хэрэгтэй. Энэ гэрээнд ороогүй.",
      "Их дүнтэй эсвэл эргэлзээтэй зүйл байвал гарын үсэг зурахаасаа өмнө хуульчид үзүүлээрэй.",
    ];
  },
};
