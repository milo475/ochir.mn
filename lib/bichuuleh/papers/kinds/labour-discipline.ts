import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMoney, askSome, askYesNo, when, type Ctx } from "@/lib/bichuuleh/kit/assemble";
import { picked } from "@/lib/bichuuleh/multi";
import type { Get, Ground, Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { MOVED, PUNISH_LIMITS, RETURN, gone, leaves, type Topic } from "@/lib/bichuuleh/papers/kinds/labour-topic";
import { dayMn, mntWords } from "@/lib/bichuuleh/text";

/** Цалингаас суутгасан мөнгө (HT-119, 129–134), сахилгын шийтгэл (HT-123) */

// ───────────────────────── Цалингаас суутгасан мөнгө ─────────────────────────

const CUT = "Цалингаас суутгасан мөнгө";
const FINE = "Торгууль, шийтгэл гэж";
const LOSS = "Хохирол, дутагдал гэж";
const DEPOSIT = "Барьцаа гэж";
const RISK = "Эд хөрөнгийн даатгал, эрсдэлийн санд";
const TOO_BIG = "Суутгаж болох хэмжээнээс их авсан";
const SILENT = "Шалтгаанаа хэлээгүй";
const OTHER = "Өөр зүйлд: хувцас, хоол, багаж гэх мэт";
/** Үйл баримтад: «цалин хөлснөөс … суутгасан» */
const AS: Record<string, string> = {
  [FINE]: "торгууль, шийтгэл гэж",
  [LOSS]: "учирсан хохиролд тооцож",
  [DEPOSIT]: "барьцаа болгож",
  [RISK]: "эд хөрөнгийн даатгал, эрсдэлийн санд зориулж",
  [TOO_BIG]: "хуульд заасан хэмжээнээс хэтрүүлж",
  [SILENT]: "үндэслэлээ мэдэгдэлгүйгээр",
  [OTHER]: "өөр зүйлийн төлбөрт тооцож",
};
const CUT_LAW: Record<string, (w: Who) => Omit<Ground, "key">> = {
  [FINE]: ({ you }) => ({ text: `Сахилгын шийтгэлийн энэ жагсаалтад мөнгөн торгууль байхгүй тул ${you.n} суутгасан мөнгийг буцааж олгох үүрэгтэй.`, law: ["HT-119.1.3", "HT-123.2"] }),
  [DEPOSIT]: ({ you }) => ({ text: `Иймд ${you.n} барьцаа болгож суутгасан мөнгийг буцааж олгох үүрэгтэй.`, law: ["HT-10.1"] }),
  [RISK]: ({ you }) => ({ text: `${you.N} энэ хоригийг зөрчсөн тул суутгасан мөнгийг буцааж олгох үүрэгтэй.`, law: ["HT-134.1"] }),
  [TOO_BIG]: ({ you }) => ({ text: `Иймд ${you.n} энэ хязгаараас илүү суутгасан мөнгийг буцааж олгох үүрэгтэй.`, law: ["HT-119.2"] }),
  [SILENT]: ({ me, you }) => ({ text: `${you.N} суутгалын үндэслэлийг мэдэгдээгүй тул ${me.n} суутгасан мөнгийг бүрэн олгохыг шаардаж байна.`, law: ["HT-104.3", "HT-119.1"] }),
  [OTHER]: ({ you }) => ({ text: `Ажил олгогчийн суутгаж болох эдгээр тохиолдолд ийм төлбөр хамаарахгүй тул ${you.n} суутгасан мөнгийг буцааж олгох үүрэгтэй.`, law: ["HT-119.1"] }),
};

const NO_WORD = "Урьдчилж мэдэгдээгүй";
const NOT_ME = "Хохирол өөрийн буруугаас болоогүй";
const STORAGE = "Хадгалах, хамгаалах нөхцөлийг нь бүрдүүлээгүй";
const BAD_SUM = "Бодит хохирлоос их тооцсон";
const OVER_MONTH = "Шүүхгүйгээр сарын дундаж цалингаас их суутгасан";
/** Хохиролд тооцсон суутгал юугаараа буруу вэ: үйл баримт, үндэслэл нь */
const LOSS_FLAWS: Record<string, { fact(w: Who): string; ground(w: Who): Omit<Ground, "key"> }> = {
  [NO_WORD]: {
    fact: ({ me, you }) => `${you.N} суутгал хийх тухай ${me.d} урьдчилан мэдэгдээгүй.`,
    ground: ({ you }) => ({ text: `${you.N} урьдчилан мэдэгдэлгүй суутгаж, энэ журмыг зөрчсөн.`, law: ["HT-119.1.1", "HT-119.5"] }),
  },
  [NOT_ME]: {
    fact: ({ me }) => `Энэ хохирол ${me.g} буруугаас учраагүй.`,
    ground: ({ me }) => ({ text: `Хохирол ${me.g} буруугаас учраагүй тул ${me.abl} суутгах үндэслэлгүй.`, law: ["HT-129.2"] }),
  },
  [STORAGE]: {
    fact: ({ me, you }) => `${you.N} ${me.d} хариуцуулсан эд хөрөнгийг бүрэн бүтэн байлгах нөхцөлийг бүрдүүлээгүй.`,
    ground: ({ me, you }) => ({ text: `Иймд ${you.n} энэ хохирлыг ${me.g} цалингаас суутгах эрхгүй.`, law: ["HT-132.4"] }),
  },
  [BAD_SUM]: {
    fact: ({ you }) => `${you.N} хохирлыг бодит хэмжээнээс нь илүү тооцсон.`,
    ground: ({ you }) => ({ text: `Иймд ${you.n} бодит хохирлоос илүү суутгасан мөнгийг буцааж олгох үүрэгтэй.`, law: ["HT-132.2"] }),
  },
  [OVER_MONTH]: {
    fact: ({ me }) => `Суутгасан мөнгө ${me.g} нэг сарын дундаж цалин хөлснөөс хэтэрсэн бөгөөд энэ талаар шүүхийн шийдвэр гараагүй.`,
    ground: ({ you }) => ({ text: `${you.N} шүүхэд хандалгүй хэтрүүлж суутгасан тул энэ хэсгийг буцааж олгох үүрэгтэй.`, law: ["HT-119.1.1", "HT-119.4"] }),
  },
};
/** Зөвхөн хэтэрсэн хэсгийг нь буцааж авдаг тохиолдлууд: дүнг нь өөрөөр асууна */
const EXCESS: Record<string, { label: string; help: string }> = {
  [TOO_BIG]: { label: "Хэдэн төгрөг илүү суутгасан бэ?", help: "Шимтгэл, татвараа хассан сарын цалингийн 20 хувиас давсан хэсэг. Хүүхдийн тэтгэлэг суутгадаг, эсвэл хэд хэдэн суутгал зэрэг хийсэн бол 50 хувиас давсан хэсэг." },
  [BAD_SUM]: { label: "Бодит хохирлоос хэдэн төгрөг илүү суутгасан бэ?", help: "Бодит хохиролд элэгдэл, хорогдлыг нь хассан үнэ орно. Олох байсан ашиг орохгүй." },
  [OVER_MONTH]: { label: "Сарын дундаж цалингаас хэдэн төгрөг илүү суутгасан бэ?", help: "Нийт суутгасан мөнгөнөөс нэг сарын дундаж цалингаа хасна." },
};
const cutWhy = (get: Get): string => (get("jobCutWhy") === LOSS ? get("jobCutFlaw") : get("jobCutWhy"));

export const DEDUCTION: Topic = {
  want: CUT,
  subject: () => "цалингаас суутгасан мөнгийг буцаан гаргуулах",
  questions: [
    askChoice("jobCutWhy", "Цалингаас юу гэж суутгасан бэ?", "Суутгалын шалтгаан", [FINE, LOSS, DEPOSIT, RISK, OTHER, TOO_BIG, SILENT], {
      showIf: [when("jobWants", CUT)],
      help: "Татвар, даатгалын шимтгэлийг хуулиар суутгадаг. Үндсэн цалинг хувиар бууруулсан шийтгэл бол дээр «Сахилгын шийтгэлээ хүчингүй болгуулах» гэж сонгоорой.",
    }),
    askChoice("jobCutFlaw", "Энэ суутгал юугаараа буруу вэ?", "Суутгалын зөрчил", Object.keys(LOSS_FLAWS), { showIf: [when("jobWants", CUT), when("jobCutWhy", LOSS)], help: "Хэд хэд нь таарвал хамгийн голыг нь сонгоно. Бусдыг нь дараа өөрийн үгээр бичиж болно." }),
    askMoney("jobCut", "Хэдэн төгрөг суутгасан бэ?", "Суутгасан мөнгө", { example: "300 000", showIf: [when("jobWants", CUT)], ask: (get) => EXCESS[cutWhy(get)] ?? { label: "Хэдэн төгрөг суутгасан бэ?", help: "Хэд хэдэн удаа суутгасан бол нийлбэрийг нь бичнэ." } }),
    askDate("jobCutOn", "Хамгийн түрүүнд хэзээ суутгасан бэ?", "Анх суутгасан өдөр", { showIf: [when("jobWants", CUT)] }),
  ],
  sample: { jobCut: "300000", jobCutOn: "2026-12-05" },
  fields: (a) => (a.jobCutWhy === OTHER ? [{ key: "jobCutFor", label: "Юуны төлбөр гэж суутгасан бэ?", placeholder: "Ажлын хувцас, өдрийн хоол" }] : []),
  facts: (c, w) => [
    {
      key: "cut",
      text: `${w.you.N} ${w.me.g} цалин хөлснөөс ${AS[c.get("jobCutWhy")]} ${mntWords(c.num("jobCut"))}ийг ${EXCESS[cutWhy(c.get)] ? "илүү " : ""}суутгасан. Анх ${dayMn(c.get("jobCutOn"))} суутгасан.${c.is("jobCutWhy", LOSS) ? ` ${LOSS_FLAWS[c.get("jobCutFlaw")]!.fact(w)}` : c.is("jobCutWhy", OTHER) ? ` Суутгалын шалтгаан гэж хэлсэн нь: ${c.field("jobCutFor")}.` : ""}`,
    },
  ],
  asks: (c) => [{ key: "cut", what: `цалингаас ${EXCESS[cutWhy(c.get)] ? "илүү " : ""}суутгасан мөнгө`, sum: c.num("jobCut") }],
  grounds: (c, w) => [{ key: "cut", ...(c.is("jobCutWhy", LOSS) ? LOSS_FLAWS[c.get("jobCutFlaw")]!.ground(w) : CUT_LAW[c.get("jobCutWhy")]!(w)) }],
  // Хохирол төлүүлэх шийдвэрийн гомдлыг шүүхэд шууд ч гаргаж болно; бусад суутгалыг хороо эхэлж шийднэ (119.3)
  straight: (get) => (get("jobCutWhy") === LOSS ? ["HT-133.5"] : []),
  explain: (t) => [
    "Цалин олгох бүрд суутгалын хэмжээ, шалтгааныг бичгээр, эсвэл цахимаар мэдэгдэх ёстой. Мэдэгдээгүй бол цалингийн хуудсаа хүсэж аваарай.",
    ...(t.is("jobCutWhy", LOSS) ? ["Хохирол төлүүлсэн шийдвэрийг комисс, гурван талт хороонд, эсвэл шууд шүүхэд гомдоллож болно. Аль нэгийг нь сонгоно."] : []),
  ],
  relies: ["HT-104.3", "HT-119.1", "HT-119.3", "HT-123.2.3", "HT-133.5"],
};

// ───────────────────────── Сахилгын шийтгэл ─────────────────────────

const PENALTY_WANT = "Сахилгын шийтгэлээ хүчингүй болгуулах";
const WARNED = "Сануулга өгсөн";
const PAY_CUT = "Үндсэн цалин бууруулсан";
const DEMOTED = "Албан тушаал бууруулсан";
const DISMISSED = "Ажлаас халсан";
/** Үйл баримтад: «… сахилгын шийтгэл ногдуулсан» */
const KIND_OF: Record<string, string> = { [WARNED]: "сануулах", [PAY_CUT]: "үндсэн цалинг бууруулах", [DEMOTED]: "албан тушаал бууруулах" };

const UNHEARD = "Тайлбар авалгүй шийтгэсэн";
const TOO_LATE = "Хугацаа өнгөрсний дараа шийтгэсэн";
const TWICE = "Нэг зөрчилд хоёр удаа шийтгэсэн";
const NO_FAULT = "Тийм зөрчил гаргаагүй";
const TOO_MUCH = "20 хувиас их, эсвэл 3 сараас урт хугацаагаар бууруулсан";
const FLAW_LABEL = "Шийтгэл юугаараа буруу вэ?";
const flaws = (get: Get): string[] => picked(get(get("jobPenalty") === PAY_CUT ? "jobPenaltyFlawPay" : "jobPenaltyFlaw"));

/** Албан тушаал бууруулсныг «өөр ажилд шилжүүлсэн» гэж аль хэдийн маргаж байгаа: зөрүүг нь тэнд шаардсан */
const sameMove = (get: Get): boolean => picked(get("jobWants")).includes(RETURN) && get("jobFlaw") === MOVED;
/** Албан тушаал буурснаас цалин нь ч буурсан бол л зөрүү авна (HT-127.2) */
const lessPay = (get: Get): boolean => get("jobPenalty") === DEMOTED && !sameMove(get) && get("jobPenaltyGap") === YES;
/** Өмнөх албан тушаалдаа эгүүлэн тогтоолгох: халагдсан хүн ажилдаа эгүүлэн тогтоолгохдоо тэр албан тушаалаа бичнэ, гарсан хүнд хэрэггүй */
const restores = (get: Get): boolean => get("jobPenalty") === DEMOTED && !picked(get("jobWants")).includes(RETURN) && !leaves(get);
/** Албан тушаал бууруулсныг өөр ажилд шилжүүлсэнтэй адил үзэж болзошгүй тул гомдлын хугацааг богиноор нь, 30 хоногоор хэлнэ (HT-154.2.1) */
export const demoted = (get: Get): boolean => picked(get("jobWants")).includes(PENALTY_WANT) && get("jobPenalty") === DEMOTED;
/** Зөрүү авах хугацаа */
const gapTime = (get: Get): string => `Албан тушаал бууруулснаас ${!gone(get) ? "хойших" : `хойш ажлаас ${picked(get("jobWants")).includes(RETURN) ? "халах" : "гарах"} хүртэлх`} хугацааны`;

const flawFact = (c: Ctx, { me, you }: Who, flaw: string): string =>
  flaw === UNHEARD
    ? `${you.N} шийтгэл ногдуулахаас өмнө ${me.abl} тайлбар аваагүй.`
    : flaw === TOO_LATE
      ? c.yes("jobPenaltyFull")
        ? `${you.N} шийдвэрт дурдсан зөрчил гарсан гэх өдрөөс хойш нэг жил өнгөрсний дараа шийтгэл ногдуулсан.`
        : `${you.N} шийдвэрт дурдсан зөрчил гарсан гэх өдрөөс хойш зургаан сар, эсхүл зөрчлийг илрүүлснээс хойш нэг сар өнгөрсний дараа шийтгэл ногдуулсан.`
      : flaw === TWICE
        ? `${you.N} нэг зөрчилд ${me.d} шийтгэл давхардуулан ногдуулсан.`
        : flaw === NO_FAULT
          ? `${me.N} шийдвэрт дурдсан зөрчлийг гаргаагүй.`
          : `${you.N} үндсэн цалинг 20 хувиас их хэмжээгээр, эсхүл гурван сараас урт хугацаагаар бууруулсан.`;
const flawGround = (c: Ctx, { me, you }: Who, flaw: string): Ground =>
  flaw === UNHEARD
    ? { key: "penalty_unheard", text: `${you.N} тайлбар авалгүй шийтгэл ногдуулж, энэ журмыг зөрчсөн.`, law: ["HT-123.3"] }
    : flaw === TOO_LATE
      ? { key: "penalty_late", text: `${you.N} энэ хугацааг өнгөрөөж шийтгэл ногдуулсан.`, law: [c.yes("jobPenaltyFull") ? "HT-123.5" : "HT-123.4"] }
      : flaw === TWICE
        ? { key: "penalty_twice", text: `Иймд ${you.n} нэг зөрчилд дахин шийтгэл ногдуулах эрхгүй.`, law: ["HT-123.7"] }
        : flaw === NO_FAULT
          ? { key: "penalty_fault", text: `${me.N} буруутай үйлдэл, эс үйлдэхүй гаргаагүй тул сахилгын шийтгэл ногдуулах үндэслэлгүй.`, law: ["HT-123.1"] }
          : { key: "penalty_over", text: `${you.N} үндсэн цалинг энэ хязгаараас хэтрүүлж бууруулсан.`, law: ["HT-123.2.3"] };

export const PENALTY: Topic = {
  want: PENALTY_WANT,
  subject: () => "сахилгын шийтгэлийг хүчингүй болгуулах",
  questions: [
    askChoice("jobPenalty", "Ямар шийтгэл өгсөн бэ?", "Сахилгын шийтгэл", [WARNED, PAY_CUT, DEMOTED, DISMISSED], {
      showIf: [when("jobWants", PENALTY_WANT)],
      stop: { is: DISMISSED, message: "Ажлаас халсан шийдвэрийн талаар өөр шаардлага гаргаж маргана. Дээр «Юу шаардах вэ?» гэсэнд «Ажилдаа эргэж орох» гэж сонгоорой." },
    }),
    askSome("jobPenaltyFlaw", FLAW_LABEL, "Шийтгэлийн зөрчил", [UNHEARD, TOO_LATE, TWICE, NO_FAULT], { showIf: [when("jobWants", PENALTY_WANT), when("jobPenalty", WARNED, DEMOTED)], help: PUNISH_LIMITS }),
    askSome("jobPenaltyFlawPay", FLAW_LABEL, "Шийтгэлийн зөрчил", [UNHEARD, TOO_LATE, TWICE, NO_FAULT, TOO_MUCH], { showIf: [when("jobWants", PENALTY_WANT), when("jobPenalty", PAY_CUT)], help: PUNISH_LIMITS }),
    askYesNo("jobPenaltyFull", "Мөнгө, бараагаа бүрэн хариуцах гэрээтэй байсан уу?", "Эд хөрөнгийн бүрэн хариуцлага", {
      showIf: [when("jobWants", PENALTY_WANT)],
      skip: (get) => !flaws(get).includes(TOO_LATE),
      help: "Нярав, кассчин зэрэг ийм гэрээтэй хүнийг зөрчил гаргаснаас хойш нэг жилийн дотор шийтгэж болдог.",
    }),
    askDate("jobPenaltyOn", "Шийтгэлийн шийдвэрийг хэзээ авсан бэ?", "Шийтгэлийн шийдвэр авсан өдөр", { showIf: [when("jobWants", PENALTY_WANT)] }),
    askYesNo("jobPenaltyGap", "Албан тушаал буурснаас болж цалин тань буурсан уу?", "Албан тушаал буурснаас цалин буурсан", { showIf: [when("jobWants", PENALTY_WANT), when("jobPenalty", DEMOTED)], skip: sameMove }),
    askMoney("jobPenaltySum", "Шийтгэлээс болж цалин нийт хэдэн төгрөгөөр буурсан бэ?", "Буурсан цалин", { example: "450 000", showIf: [when("jobWants", PENALTY_WANT), when("jobPenalty", PAY_CUT)], help: "Өнөөдрийг хүртэл дутуу авсан цалингийн нийлбэр." }),
  ],
  sample: { jobPenaltyOn: "2026-12-10", jobPenaltySum: "450000" },
  fields: (a) => [
    { key: "jobPenaltyAct", label: "Шийтгэлийн шийдвэрийн огноо, дугаар", placeholder: "2026-12-10, дугаар Б/15" },
    ...(restores((id) => a[id] ?? "") ? [{ key: "jobPenaltyPost", label: "Бууруулахаас өмнөх албан тушаал", placeholder: "Ахлах нягтлан бодогч" }] : []),
    ...(lessPay((id) => a[id] ?? "")
      ? [
          { key: "jobPostPay", label: "Албан тушаал бууруулахаас өмнөх сарын дундаж цалин", placeholder: "1 800 000 төгрөг" },
          { key: "jobPostPayNow", label: "Албан тушаал бууруулсны дараах сарын дундаж цалин", placeholder: "1 300 000 төгрөг" },
        ]
      : []),
  ],
  facts: (c, w) => [
    { key: "penalty", text: `${w.you.N} ${w.me.d} ${KIND_OF[c.get("jobPenalty")]} сахилгын шийтгэл ногдуулсан. Шийдвэрийн огноо, дугаар: ${c.field("jobPenaltyAct")}. ${w.me.N} шийдвэрийг ${dayMn(c.get("jobPenaltyOn"))} хүлээн авсан.` },
    {
      key: "penaltyFlaw",
      text: [
        ...flaws(c.get).map((x) => flawFact(c, w, x)),
        ...(c.is("jobPenalty", PAY_CUT) ? [`Шийтгэлийн улмаас ${w.me.g} цалин хөлс нийт ${mntWords(c.num("jobPenaltySum"))}өөр буурсан.`] : []),
        ...(lessPay(c.get) ? [`Албан тушаал бууруулснаас ${w.me.g} цалин хөлс буурсан. Сарын дундаж цалин хөлс бууруулахаас өмнө: ${c.field("jobPostPay")}, бууруулсны дараа: ${c.field("jobPostPayNow")}.`] : []),
      ].join(" "),
    },
  ],
  asks: (c, { me, you }) => [
    { key: "penalty", claim: `${me.D} сахилгын шийтгэл ногдуулсан дараах шийдвэрийг хүчингүй болгох: ${c.field("jobPenaltyAct")}.`, letter: `${me.D} сахилгын шийтгэл ногдуулсан дараах шийдвэрээ хүчингүй болгох: ${c.field("jobPenaltyAct")}.` },
    ...(c.is("jobPenalty", PAY_CUT) ? [{ key: "penaltyPay", what: "сахилгын шийтгэлээр бууруулсан цалин хөлс", sum: c.num("jobPenaltySum") }] : []),
    ...(restores(c.get) ? [{ key: "penaltyPost", claim: `${me.Acc} бууруулахаас өмнө эрхэлж байсан дараах албан тушаалд эгүүлэн тогтоох: ${c.field("jobPenaltyPost")}.`, letter: `${me.Acc} бууруулахаас өмнө эрхэлж байсан дараах албан тушаалд эгүүлэн томилох: ${c.field("jobPenaltyPost")}.` }] : []),
    ...(lessPay(c.get) ? [{ key: "penaltyGap", claim: `${gapTime(c.get)} дундаж цалин хөлсний зөрүүтэй тэнцэх олговрыг ${you.abl} гаргуулах.`, letter: `${gapTime(c.get)} дундаж цалин хөлсний зөрүүг ${me.d} нөхөж олгох.`, worth: "later" as const, pay: true }] : []),
  ],
  grounds: (c, w) => [
    ...flaws(c.get).map((x) => flawGround(c, w, x)),
    ...(c.is("jobPenalty", PAY_CUT) ? [{ key: "penaltyPay", text: `Үндэслэлгүй шийтгэлээр цалинг бууруулах боломжгүй тул ${w.you.n} бууруулсан цалин хөлсийг нөхөж олгох үүрэгтэй.`, law: ["HT-119.1.3"] }] : []),
    ...(restores(c.get) ? [{ key: "penaltyPost", text: `Иймд ${w.me.n} өмнөх албан тушаалдаа эгүүлэн тогтоолгох үндэслэлтэй.`, law: ["HT-61.1.2"] }] : []),
    ...(lessPay(c.get) ? [{ key: "penaltyGap", text: `Албан тушаал бууруулснаар ${w.me.g} ажил өөрчлөгдөж, цалин хөлс буурсан тул ${w.you.n} зөрүүг олгох үүрэгтэй.`, law: ["HT-127.2"] }] : []),
    ...(w.court ? [{ key: "penalty_court", text: `Иймд ${w.me.n} шийтгэлийн шийдвэрийг шүүхээр хүчингүй болгуулахыг хүсэж байна.`, law: ["9.4.7"] }] : []),
  ],
  explain: () => ["Шийтгэл өгснөөс хойш нэг жил өнгөрвөл шийтгэлгүйд тооцогдоно. Түүнээс өмнө хүчингүй болгуулбал дараагийн маргаанд давтан зөрчил гэж үзэхгүй."],
  relies: ["HT-80.1.4", "HT-123.3", "HT-123.6", "HT-123.8", "L13025-48.2"],
};
