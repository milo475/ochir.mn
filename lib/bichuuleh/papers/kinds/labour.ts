import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMoney, askSome, askYesNo, when, type Ctx, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { capital } from "@/lib/bichuuleh/kit/words";
import { isYes, tooMuch, type Ask, type Get, type Ground, type Kind, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { LETTER_GIVEN } from "@/lib/bichuuleh/papers/kinds/form";
import { INSURANCE, PAPER } from "@/lib/bichuuleh/papers/kinds/labour-contract";
import { DEDUCTION, PENALTY, demoted } from "@/lib/bichuuleh/papers/kinds/labour-discipline";
import { INJURY, died } from "@/lib/bichuuleh/papers/kinds/labour-injury";
import { RESPECT } from "@/lib/bichuuleh/papers/kinds/labour-respect";
import { REINSTATE } from "@/lib/bichuuleh/papers/kinds/labour-return";
import { TIME } from "@/lib/bichuuleh/papers/kinds/labour-time";
import { BROKEN, DECIDED, HURT, IGNORED, LATE_NOW, LEAVE, LEFT, NOT_GONE, RETURN, SEVERANCE, WAITING, heard, wantsOf, works, type Topic } from "@/lib/bichuuleh/papers/kinds/labour-topic";
import { picked } from "@/lib/bichuuleh/multi";
import { fromDayMn, mntWords } from "@/lib/bichuuleh/text";
import type { Answers, Note } from "@/lib/bichuuleh/types";

/**
 * Ажилтан — ажил олгогчийн маргаан (Хөдөлмөрийн тухай хууль 154–158). Ихэнх маргааныг эхлээд сум, дүүргийн гурван талт хороо шийднэ;
 * халсан, шилжүүлсэн, ажил дээр гэмтсэн маргаанд (158.2), дарамт, ялгаварлал, хохирол төлүүлсэн шийдвэрийн маргаанд (158.1.5) шүүхэд шууд хандаж болно.
 * Цалин, нэмэгдэл, амралтын мөнгө, тэтгэмжээс бусад шаардлага бүр өөрийн файлтай (labour-*.ts), энд нийлнэ.
 */
const CONTRACT = "Компани, байгууллага, хувь хүнд ажилладаг";
const OFFICIAL = "Төрийн жинхэнэ албан хаагч";

const WAGE = "Аваагүй цалин";
const EXTRA = "Илүү цаг, шөнө, амралтын өдрийн нэмэгдэл";
const STRAIGHT = [HURT, RETURN];
/** Тусдаа файлтай шаардлагууд: асуултын дараалал ч энэ */
const TOPICS: Topic[] = [REINSTATE, INJURY, DEDUCTION, PENALTY, PAPER, INSURANCE, TIME, RESPECT];
const WANTS = [WAGE, EXTRA, LEAVE, SEVERANCE, ...TOPICS.map((x) => x.want)];
const topics = (get: Get): Topic[] => TOPICS.filter((x) => wantsOf(get).includes(x.want));
/** Шаардлагыг шүүхэд шууд гаргаж болохыг заасан хэсэг; хоосон бол заавал комисс, хорооноос эхэлнэ */
const straightLaw = (get: Get, want: string): string[] => TOPICS.find((x) => x.want === want)?.straight?.(get) ?? [];
const canSkip = (get: Get): boolean => wantsOf(get).every((x) => straightLaw(get, x).length > 0);
/** Шүүхээс өмнө комисс, гурван талт хороонд хандаагүй бөгөөд шаардлага нь заавал тэндээс эхэлдэг эсэх (HT-154.2, 154.8) */
const commissionFirst = (get: Get): boolean => get("jobStage") === NOT_GONE && !canSkip(get);

export { NOT_GONE };

const OVERTIME = "Илүү цагаар ажилласан";
const WEEKEND = "Амралтын өдөр ажилласан";
const NIGHT = "Шөнө ажилласан";
const HOLIDAY = "Баярын өдөр ажилласан";
const EXTRA_LAW: Record<string, [law: string, words: string]> = { [OVERTIME]: ["HT-109.1", "илүү цагаар"], [WEEKEND]: ["HT-109.2", "долоо хоногийн амралтын өдөр"], [NIGHT]: ["HT-109.3", "шөнийн цагаар"], [HOLIDAY]: ["HT-109.4", "нийтээр амрах баярын өдөр"] };

const BUSY = "Ажлаас болж амарч чадаагүй";

const CUT = "Ажлын байрыг хасаж, компанийг татан буулгасан";
const UNFIT = "Мэргэжил, ур чадвар тэнцэхгүй гэсэн";
const SICK = "Эрүүл мэндийн байдлаас болсон";
const RETIRED = "Өндөр насны тэтгэвэрт гарсан";
const OTHER_WHY = "Өөр шалтгаан";
/** Тэтгэмжийн доод хэмжээ: ажилласан хугацаа → сарын үндсэн цалин (HT-82.1.1–82.1.4) */
const MONTHS: Record<string, number> = { "6 сараас 2 жил": 1, "2 жилээс 5 жил": 2, "5 жилээс 10 жил": 3, "10 жил, түүнээс дээш": 4 };
const TOO_SHORT = "6 сар хүрээгүй";

/** Комисс, хороогүйгээр шууд шүүхэд гаргаж байгаагийн үндэслэл (HT-158.1.5, 158.2) */
const direct = (c: Ctx, { me }: Who): Ground[] => {
  const by = (list: string[]) => list.flatMap((x) => straightLaw(c.get, x));
  const [old, other] = [by(STRAIGHT.filter((x) => c.has("jobWants", x))), by(topics(c.get).map((x) => x.want).filter((x) => !STRAIGHT.includes(x)))];
  return [
    ...(old.length ? [{ key: "stage", text: `${me.N} маргааныг эдгээр байгууллагаар шийдвэрлүүлэх боломжгүй гэж үзэж, шүүхэд шууд хандаж байна.`, law: old }] : []),
    ...(other.length ? [{ key: "stageLaw", text: `Иймд ${me.n} ${old.length ? "энэ шаардлагаа ч" : "шаардлагаа"} шүүхэд шууд гаргаж байна.`, law: [...other, "HT-158.1.5"] }] : []),
  ];
};
const wants = (a: Answers) => picked(a.jobWants);
const severance = (c: Ctx) => c.num("jobBase") * (MONTHS[c.get("jobYears")] ?? 0);

/** Нэхэмжлэлд л хамаарах зөвлөгөөнд: шүүхэд гаргах хүсэлтийг бусад бичигт асуудаггүй */
const inCourt = (t: Tell): boolean => t.get("wishes") !== "";
/** Комисс, хороонд хандах хугацаа (HT-154.2): халсан, шилжүүлсэн шийдвэрт 30, бусдад 90 хоног. Нэг шаардлагад хоёр өөр хугацаа хэлэхгүй */
const terms = (t: Tell): Note[] => {
  const back = t.has("jobWants", RETURN);
  const rest = wantsOf(t.get).filter((x) => x !== RETURN && !(x === PENALTY.want && demoted(t.get)));
  return [
    ...(back ? [{ text: "Халсан, шилжүүлсэн шийдвэрийн талаар гомдлыг шийдвэр хүлээж авснаас хойш 30 хоногийн дотор гаргах ёстой. Шаардах бичгийн хариуг хүлээж энэ хугацааг өнгөрөөж болохгүй.", law: "HT-154.2.1" }] : []),
    ...(demoted(t.get) && !back ? [{ text: "Албан тушаал бууруулсныг өөр ажилд шилжүүлсэнтэй адил үзэж болзошгүй. Тиймээс гомдлоо шийдвэр хүлээж авснаас хойш 30 хоногийн дотор гаргаарай.", law: "HT-154.2.1" }] : []),
    ...(!rest.length
      ? []
      : rest.every((x) => straightLaw(t.get, x).length > 0)
        ? [{ text: `${rest.length < wantsOf(t.get).length ? "Бусад" : "Энэ"} шаардлагаа маргаан таслах комисс, гурван талт хороонд гаргах бол эрхээ зөрчигдсөнийг мэдсэнээс хойш 90 хоногийн дотор өгөөрэй. Шүүхэд шууд гаргаж ч болно.`, law: "HT-154.2.2" }]
        : [{ text: `${rest.length < wantsOf(t.get).length ? "Цалин, гэрээ, чөлөө зэрэг бусад" : "Ажлын"} маргаанаар эрхээ зөрчигдсөнийг мэдсэнээс хойш 90 хоногийн дотор маргаан таслах комисс, гурван талт хороонд хандах ёстой.`, law: "HT-154.2.2" }]),
    { text: "Хугацаа хоцорсон ч хүндэтгэх шалтгаантай бол шүүхээр сэргээлгэж болно.", law: "HT-157.1" },
  ];
};

export const LABOUR: Kind = {
  key: "job",
  option: "Ажил олгогчтойгоо маргаж байна",
  group: "Ажил, цалин",
  type: () => "employment",
  others: false,
  subject: (c) => {
    const wants = wantsOf(c.get);
    const pay = wants.every((x) => x === SEVERANCE) ? "ажлаас халагдсаны тэтгэмж гаргуулах" : "цалин хөлс гаргуулах";
    const mine = topics(c.get).map((x) => x.subject(c));
    const all = [...mine, ...([WAGE, EXTRA, LEAVE, SEVERANCE].some((x) => wants.includes(x)) ? [pay] : [])];
    return `${capital(all.slice(0, 2).join(", "))}${all.length > 2 ? " болон бусад шаардлагын" : ""} тухай`;
  },
  questions: [
    askChoice("jobWho", "Та хаана ажилладаг, ажилладаг байсан бэ?", "Ажлын төрөл", [CONTRACT, OFFICIAL], {
      help: "Сургууль, эмнэлэг, цэцэрлэг зэрэг төрийн газарт хөдөлмөрийн гэрээгээр ажилладаг багш, эмч, жолооч, үйлчлэгч эхнийхийг сонгоно.",
      stop: { is: OFFICIAL, message: "Төрийн жинхэнэ албан хаагчийн ажил, цалингийн маргааныг Төрийн албаны зөвлөл шийддэг. Тэнд 30 хоногийн дотор гомдол гаргана. «Гомдол» гэсэн бичгийг сонгоорой." },
    }),
    askSome("jobWants", "Юу шаардах вэ?", "Шаардлага", WANTS, { help: "Хэд хэдийг зэрэг сонгож болно. Жирэмсэн, хүүхэдтэй байхад тань халсан бол «Ажилдаа эргэж орох», чөлөө өгөхгүй байгаа бол «Амралт, чөлөө, богино цаг авах» гэж сонгоорой." }),
    askChoice("jobStage", "Сум, дүүргийн гурван талт хороонд хандсан уу?", "Гурван талт хороо", [DECIDED, IGNORED, BROKEN, LATE_NOW, WAITING, NOT_GONE], {
      help: "Бүтэн нэр нь «Хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо». Ажлаас халсан, ажил дээр гэмтсэн, дарамталсан, ялгаварласан, хохирол төлүүлсэн бол хандалгүй шууд шүүхэд гаргаж болно. Ажил дээрх комисс дээр тохирсон бол бас «Тийм: тохирсон…» гэж сонгоно.",
      stop: [
        { is: LATE_NOW, message: "Гурван талт хорооны шийдвэрийг аваад ажлын 10 өдрийн дотор шүүхэд хандаагүй бол хоёр тал шийдвэрийг заавал биелүүлнэ. Хүндэтгэх шалтгаантай хоцорсон бол хугацаа сэргээлгэх хүсэлтээ шүүхэд гаргаж болно." },
        { is: WAITING, message: "Комисс, гурван талт хороо гомдлыг хүлээж авснаас хойш ажлын 10 өдөрт хоёр талыг оролцуулж шийднэ. Шийдвэр, тэмдэглэлийг нь авмагцаа энд буцаж ирээд дээрх хариултаас сонговол нэхэмжлэл тань бэлэн гарна. Шүүхэд хандах хугацаа ердөө ажлын 10 өдөр шүү." },
      ],
    }),
    askMoney("jobWage", "Хэдэн төгрөгийн цалин аваагүй вэ?", "Аваагүй цалин", { example: "2 400 000", showIf: [when("jobWants", WAGE)], help: "Алдангийг энд оруулахгүй." }),
    askDate("jobWageDue", "Энэ цалинг хэзээ өгөх ёстой байсан бэ?", "Цалин өгөх ёстой байсан өдөр", { showIf: [when("jobWants", WAGE)], help: "Хэд хэдэн сарын цалин бол хамгийн түрүүнийх нь өдөр." }),
    askYesNo("jobFined", "Цалин хоцроосны алдангийг бас авах уу?", "Цалингийн алданги", { showIf: [when("jobWants", WAGE)], help: "Хоцорсон хоног бүрд 0,3 хувь. Гэрээнд бичээгүй ч хуулиар авна." }),
    askMoney("jobFine", "Алданги хэдэн төгрөг болсон бэ?", "Алдангийн дүн", { example: "144 000", showIf: [when("jobFined", YES)], help: "Аваагүй цалин × 0,3% × хоцорсон хоног. Жишээ нь 2 400 000 төгрөг 20 хоног хоцорвол 144 000 төгрөг. Хэд хэдэн сарын цалин бол сар бүрийг өөрийнх нь хоцорсон хоногоор бодож нэмнэ." }),
    askSome("jobExtraFor", "Ямар нэмэгдэл аваагүй вэ?", "Аваагүй нэмэгдэл", [OVERTIME, WEEKEND, NIGHT, HOLIDAY], { showIf: [when("jobWants", EXTRA)], help: "Оронд нь нөхөн амраасан цагт нэмэгдэл авахгүй. Ээлжээр ажилладаг хүний ээлж амралт, баярын өдөр таарсан бол хамтын гэрээнд заагаагүй л бол нэмэгдэл олгохгүй. Шөнийн ээлжид шөнийн нэмэгдэл авна." }),
    askMoney("jobExtra", "Нэмэгдэл нийт хэдэн төгрөг болох вэ?", "Нэмэгдлийн дүн", { example: "450 000", showIf: [when("jobWants", EXTRA)], help: "Дундаж цалингаар бодно: илүү цаг, амралтын өдөр 1,5 дахин, шөнө 1,2 дахин, баярын өдөр 2 дахин. Тэр үед шөнө ажилласан бол шөнийн нэмэгдлийг дээр нь нэмнэ. Өгчихсөн мөнгийг хасаж, дутууг нь бичнэ." }),
    askChoice("jobLeaveWhy", "Амралтын мөнгөө яагаад авах ёстой вэ?", "Амралтын мөнгөний үндэслэл", [LEFT, BUSY], {
      showIf: [when("jobWants", LEAVE)],
      ask: (get) => ({ label: "Амралтын мөнгөө яагаад авах ёстой вэ?", ...(picked(get("jobWants")).includes(RETURN) ? { help: "Ажилдаа эргэж орох бол ажлаас гарахад тооцдог мөнгийг авахгүй, бичигт оруулахгүй." } : {}) }),
    }),
    askMoney("jobLeave", "Амралтын мөнгө хэдэн төгрөг болох вэ?", "Амралтын мөнгө", { example: "900 000", showIf: [when("jobWants", LEAVE)], skip: (get) => !wantsOf(get).includes(LEAVE), help: "Амарч чадаагүй ажлын өдөр × өдрийн дундаж цалин. Ажлаас болж амарч чадаагүй бол 1,5 дахин." }),
    askChoice("jobOver", "Ямар шалтгаанаар ажлаас гарсан бэ?", "Ажлаас гарсан шалтгаан", [CUT, UNFIT, SICK, RETIRED, OTHER_WHY], {
      showIf: [when("jobWants", SEVERANCE)],
      skip: (get) => !wantsOf(get).includes(SEVERANCE),
      help: "Ажлын байр нь хадгалагдаж байгаа хүний оронд түр ажиллаж байсан бол ажил олгогч энэ тэтгэмжийг олгох үүрэггүй.",
      stop: { is: OTHER_WHY, message: "Хуулиар тэтгэмжийг ажлын байр хасагдсан, ажилдаа тэнцээгүй, эрүүл мэнд нь болохгүй болсон, тэтгэвэрт гарсан хүнд олгодог. Хууль бусаар халсан бол «Ажилдаа эргэж орох» гэж сонгоорой." },
    }),
    askChoice("jobYears", "Тэнд хэр удаан ажилласан бэ?", "Ажилласан хугацаа", [TOO_SHORT, ...Object.keys(MONTHS)], {
      showIf: [when("jobWants", SEVERANCE)],
      skip: (get) => !wantsOf(get).includes(SEVERANCE),
      help: "Бүтэн бус цагаар ажилласан бол цагаа бүтэн цагт шилжүүлж бодно. Өдөрт 4 цагаар 2 жил ажилласан бол 1 жил болно.",
      stop: { is: TOO_SHORT, message: "Зургаан сар хүрээгүй ажилласан хүнд энэ тэтгэмжийг олгодоггүй. Өмнөх асуултаас «Халагдсаны тэтгэмж»-ийг хасаарай." },
    }),
    askMoney("jobBase", "Сарын үндсэн цалин хэдэн төгрөг байсан бэ?", "Сарын үндсэн цалин", { example: "1 500 000", showIf: [when("jobWants", SEVERANCE)], skip: (get) => !wantsOf(get).includes(SEVERANCE), help: "Гэрээнд бичсэн үндсэн цалин. Нэмэгдэл, урамшууллыг оруулахгүй. Тэтгэмжийг программ тооцно." }),
    ...TOPICS.flatMap((x) => x.questions),
  ],
  claimOnly: ["jobStage"],
  stage: {
    id: "jobStage",
    none: NOT_GONE,
    must: (get) => (commissionFirst(get) ? "Цалин, шийтгэл, гэрээ, чөлөө зэрэг ихэнх маргааныг шүүхээс өмнө комисс, гурван талт хороо шийддэг. Эхлээд гомдлоо тийшээ өгнө. Шийдвэрийг нь зөвшөөрөхгүй бол дээрээс сонгоход нэхэмжлэл тань бэлэн гарна." : null),
    straight: "Комисс, хороонд хандалгүй шууд шүүхэд гаргана",
    then: [
      { value: DECIDED, label: "Гурван талт хорооны шийдвэрийг зөвшөөрөхгүй байна" },
      { value: IGNORED, label: "Ажил олгогч хорооны шийдвэрийг биелүүлэхгүй байна" },
      { value: BROKEN, label: "Тохиролцсон ч ажил олгогч биелүүлэхгүй байна" },
    ],
  },
  sample: { jobWage: "2400000", jobWageDue: "2026-11-10", jobFine: "144000", jobExtra: "450000", jobLeave: "900000", jobBase: "1500000", ...Object.assign({}, ...TOPICS.map((x) => x.sample)) },
  check: (a) =>
    commissionFirst((id) => a[id] ?? "")
      ? { id: "jobStage", message: "Цалин, шийтгэл, гэрээ, чөлөө зэрэг ихэнх маргааныг шүүхээс өмнө гурван талт хороо шийддэг, үгүй бол шүүх хүлээж авахгүй. Тийшээ өгөх гомдлоо манай «Гомдол бичих» хэсэгт хийнэ. Халсан, гэмтсэн, дарамталсан маргаанаа шууд гаргах бол бусдыг нь хасаарай." }
      : wants(a).includes(HURT) && died((id) => a[id] ?? "") && wants(a).length > 1
        ? { id: "jobLost", message: "Нас барсан ажилтны нөхөн төлбөрийг ар гэрийнхэн нь шаардана. Энэ бичигт зөвхөн «Ажил дээр гэмтсэний нөхөн төлбөр»-ийг үлдээгээрэй, бусдыг нь тусад нь гаргана." }
        : isYes(a, "jobFined") && tooMuch(a.jobFine, a.jobWage)
          ? { id: "jobFine", message: "Алданги аваагүй цалингийн тал хувиас хэтрэхгүй. Цалингийн 0,3 хувийг хоцорсон хоногоор үржүүлнэ. Үүнээс их гарвал цалингийн талыг бичээрэй." }
          : (topics((id) => a[id] ?? "").map((x) => x.check?.(a)).find((x) => !!x) ?? null),
  fields: (a) => [
    { key: "jobTitle", label: "Албан тушаал, ажилд орсон огноо", placeholder: "Нягтлан бодогч, 2022-03-01" },
    ...topics((id) => a[id] ?? "").flatMap((x) => x.fields?.(a) ?? []),
  ],
  asks: (c, w): Ask[] => [
    ...(c.has("jobWants", WAGE) ? [{ key: "wage", what: "олгоогүй цалин хөлс", sum: c.num("jobWage") }] : []),
    ...(c.yes("jobFined") ? [{ key: "fine", what: "цалин хөлсийг хугацаанд нь олгоогүйн алданги", sum: c.num("jobFine") }] : []),
    ...(c.has("jobWants", EXTRA) ? [{ key: "extra", what: "олгоогүй нэмэгдэл хөлс", sum: c.num("jobExtra") }] : []),
    ...(wantsOf(c.get).includes(LEAVE) ? [{ key: "leave", what: "ээлжийн амралтын цалин", sum: c.num("jobLeave") }] : []),
    ...(wantsOf(c.get).includes(SEVERANCE) ? [{ key: "severance", what: "ажлаас халагдсаны тэтгэмж", sum: severance(c) }] : []),
    ...topics(c.get).flatMap((x) => x.asks(c, w)),
  ],
  facts: (c, w) => {
    const { me, you, both } = w;
    const worked = picked(c.get("jobExtraFor")).map((x) => EXTRA_LAW[x]![1]);
    // Ажилдаа эргэж орох бол урьдын ажлаа бичдэг
    const now = works(c.get) && !c.has("jobWants", RETURN);
    return [
      { key: "job", text: died(c.get) ? `Нас барсан ажилтан: ${c.field("jobDead")}. Тэр хүн ${you.d} дараах ажил, албан тушаалд ажиллаж байсан: ${c.field("jobTitle")}.` : `${me.N} ${you.d} дараах ажил, албан тушаалд ${now ? "ажилладаг" : "ажилласан"}: ${c.field("jobTitle")}.` },
      ...(c.has("jobWants", WAGE) ? [{ key: "wage", text: `${you.N} ${fromDayMn(c.get("jobWageDue"))} эхлэн олгох ёстой байсан нийт ${mntWords(c.num("jobWage"))}ийн цалин хөлсийг одоог хүртэл олгоогүй байна.` }] : []),
      ...(c.has("jobWants", EXTRA) ? [{ key: "extra", text: `${me.N} ${worked.join(", ")} ажилласан боловч ${you.n} нөхөн амраагаагүй, нэмэгдэл хөлс олгоогүй.` }] : []),
      ...(wantsOf(c.get).includes(LEAVE) ? [{ key: "leave", text: c.is("jobLeaveWhy", LEFT) ? `Хөдөлмөр эрхлэлтийн харилцаа дуусгавар болоход ${you.n} ажилласан хугацаанд ногдох ээлжийн амралтын цалинг тооцож олгоогүй.` : `${me.N} ажлын зайлшгүй шаардлагаар ээлжийн амралтаа биеэр эдэлж чадаагүй бөгөөд ${you.n} амралтын цалинг олгоогүй.` }] : []),
      ...(wantsOf(c.get).includes(SEVERANCE)
        ? [{ key: "over", text: `${me.G} хөдөлмөр эрхлэлтийн харилцаа ${c.is("jobOver", CUT) ? "ажлын байр хасагдсан, эсхүл байгууллага татан буугдсан" : c.is("jobOver", UNFIT) ? "ажил үүрэгтээ тэнцэхгүй гэсэн" : c.is("jobOver", SICK) ? "эрүүл мэндийн хувьд ажил үүргээ гүйцэтгэх боломжгүй болсон" : "өндөр насны тэтгэвэр тогтоолгох болсон"} үндэслэлээр дууссан. ${me.N} тэнд ${workedFor(c.get("jobYears"))} ажилласан. Сарын үндсэн цалин ${mntWords(c.num("jobBase"))} байсан боловч ${you.n} тэтгэмж олгоогүй.` }]
        : []),
      ...topics(c.get).flatMap((x) => x.facts(c, w)),
      ...(c.is("jobStage", DECIDED) ? [{ key: "stage", text: `Маргааныг сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороогоор хэлэлцүүлсэн. ${me.N} шийдвэр, тэмдэглэлийг нь хүлээн авснаас хойш ажлын 10 өдөр өнгөрөөгүй байна.` }] : c.is("jobStage", IGNORED) ? [{ key: "stage", text: `Маргааныг сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо шийдвэрлэсэн боловч ${you.n} шийдвэрийг биелүүлээгүй байна.` }] : c.is("jobStage", BROKEN) ? [{ key: "stage", text: `${both} маргаанаа хөдөлмөрийн эрхийн маргаан таслах комисс, эсхүл сум, дүүргийн гурван талт хороогоор хэлэлцүүлэх явцад тохиролцож, тэмдэглэлд гарын үсэг зурсан. ${you.N} тохиролцсоноо биелүүлээгүй байна.` }] : []),
    ];
  },
  grounds: (c, w): Ground[] => {
    const { me, you } = w;
    return [
      ...(c.has("jobWants", WAGE) ? [{ key: "wage", text: `${you.N} цалин хөлсийг хугацаанд нь олгох энэ үүргээ зөрчсөн.`, law: ["HT-104.1"] }] : []),
      ...(c.yes("jobFined") ? [{ key: "fine", text: `Иймд ${me.n} хоцорсон хоногийн алдангийг шаардаж байна.`, law: ["HT-124.1"] }] : []),
      ...(c.has("jobWants", EXTRA) ? [{ key: "extra", text: `Иймд ${you.n} нэмэгдэл хөлсийг олгох үүрэгтэй.`, law: picked(c.get("jobExtraFor")).map((x) => EXTRA_LAW[x]![0]) }] : []),
      ...(wantsOf(c.get).includes(LEAVE) ? [{ key: "leave", text: `Иймд ${you.n} ээлжийн амралтын цалинг олгох үүрэгтэй.`, law: [c.is("jobLeaveWhy", LEFT) ? "HT-110.3" : "HT-110.2"] }] : []),
      ...(wantsOf(c.get).includes(SEVERANCE) ? [{ key: "severance", text: `Иймд ${me.n} ${["нэг", "хоёр", "гурван", "дөрвөн"][MONTHS[c.get("jobYears")]! - 1]} сарын үндсэн цалинтай тэнцэх ${mntWords(severance(c))}ийн тэтгэмж авах эрхтэй.`, law: [...(c.is("jobOver", RETIRED) ? ["HT-82.5"] : []), "HT-82.1"] }] : []),
      ...topics(c.get).flatMap((x) => x.grounds(c, w)),
      ...(c.is("jobStage", DECIDED)
        ? [{ key: "stage", text: `Иймд ${me.n} хуульд заасан хугацаанд шүүхэд хандаж байна.`, law: ["HT-154.8"] }]
        : c.is("jobStage", IGNORED)
          ? [{ key: "stage", text: "Иймд энэ маргааныг шүүх шууд хянан шийдвэрлэнэ.", law: ["HT-154.9", "HT-158.1.4"] }]
          : c.is("jobStage", BROKEN)
            ? [{ key: "stage", text: "Иймд тохиролцсоныг биелүүлээгүй тухай энэ маргааныг шүүх шууд хянан шийдвэрлэнэ.", law: ["HT-154.4", "HT-158.1.4"] }]
            : c.is("jobStage", NOT_GONE)
              ? direct(c, w)
              : []),
    ];
  },
  closing: (c, { me }) => `Энэ хугацаанд биелүүлэхгүй бол ${me.n} хуульд заасны дагуу хөдөлмөрийн эрхийн маргаан таслах комисс, сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо, шүүхэд хандана.`,
  docs: [
    { option: "Хөдөлмөрийн гэрээ", text: "Хөдөлмөрийн гэрээний хуулбар" },
    { option: "Ажилд авсан, халсан, шилжүүлсэн тушаал", text: "Ажилд авсан, халсан, шилжүүлсэн тушаалын хуулбар" },
    { option: "Гурван талт хорооны шийдвэр, тэмдэглэл", text: "Маргаан таслах комисс, гурван талт хорооны шийдвэр, тэмдэглэлийн хуулбар", must: heard },
    { option: "Цалингийн хуудас, дансны хуулга", text: "Цалингийн хуудас, дансны хуулга" },
    { option: "Нийгмийн даатгалын лавлагаа", text: "Нийгмийн даатгалын шимтгэл төлөлтийн лавлагаа" },
    { option: "Цагийн бүртгэл, ээлжийн хуваарь", text: "Цагийн бүртгэл, ээлжийн хуваарийн хуулбар" },
    { option: "Үйлдвэрлэлийн ослын акт", text: "Үйлдвэрлэлийн ослын актын хуулбар" },
    { option: "Эмнэлгийн бичиг, магадлалын комиссын шийдвэр", text: "Эмнэлгийн бичиг, эрүүл мэндийн магадлалын зөвлөлийн шийдвэрийн хуулбар" },
    { option: "Зурвас, чат", text: "Зурвас, чатын хэвлэмэл хуулбар" },
    { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт", must: (c) => c.yes(LETTER_GIVEN) },
    { option: "Суутгал, шийтгэлийн шийдвэр", text: "Суутгал, сахилгын шийтгэлийн шийдвэрийн хуулбар" },
    { option: "Амралт, чөлөөний хүсэлт", text: "Амралт, чөлөөний тухай хүсэлтийн хуулбар" },
    { option: "Хүүхдийн төрсний гэрчилгээ", text: "Хүүхдийн төрсний гэрчилгээний хуулбар" },
    { option: "Зураг, бичлэг", text: "Зураг, дуу, дүрс бичлэг" },
  ],
  venue: () => "defendant",
  at: { label: "Ажил олгогч аль дүүрэг, аймагт байдаг вэ?", help: "Компани, байгууллагын үйл ажиллагаа явуулдаг газар. Зөвхөн ажил дээр гэмтсэний нөхөн төлбөр шаардаж байгаа бол өөрийн амьдардаг газрыг ч сонгож болно." },
  quick: (c) => wantsOf(c.get).every((x) => [WAGE, EXTRA, LEAVE, DEDUCTION.want].includes(x)),
  explain: (t) => [
    ...(wantsOf(t.get).includes(SEVERANCE) ? [`Тэтгэмжийг хуулийн доод хэмжээгээр тооцлоо: ${MONTHS[t.get("jobYears")]} сарын үндсэн цалин. Гэрээ, хамтын гэрээнд түүнээс их бичсэн бол дүнгээ өсгөж болно.`] : []),
    ...(wantsOf(t.get).includes(SEVERANCE) && t.is("jobOver", CUT, UNFIT) ? ["Нийгмийн даатгалаас ажилгүйдлийн тэтгэмж авах эрхтэй бол өргөдлөө халсан шийдвэр гарснаас хойш 4 долоо хоногийн дотор тусад нь өгөөрэй. Тэр нь ажил олгогчоос авах тэтгэмжийг хасахгүй."] : []),
    ...(inCourt(t) && wantsOf(t.get).every((x) => x === HURT) ? ["Ажил дээр гэмтсэний нөхөн төлбөрийн нэхэмжлэлийг өөрийн амьдардаг газрын шүүхэд ч гаргаж болно."] : []),
    ...(t.has("jobWants", WAGE) ? ["Бичгээр гэрээ хийгээгүй ч ажилласан хугацааныхаа цалинг шаардаж болно. Дансны хуулга, зурвас, хамт ажиллагсдын мэдүүлгээр нотолно."] : []),
    ...(wantsOf(t.get).length < picked(t.get("jobWants")).length ? ["Ажилдаа эргэж орвол ажлын харилцаа тань бүхэлдээ сэргэдэг. Тиймээс ажлаас гарахад өгдөг мөнгийг шаардлагад оруулаагүй."] : []),
    ...(t.is("jobStage", DECIDED) ? ["Хорооны шийдвэр, тэмдэглэлийн хуулбарыг нэхэмжлэлд заавал хавсаргаарай. Үгүй бол шүүх нэхэмжлэлийг хүлээж авахгүй байж болно."] : []),
    ...(t.is("jobStage", BROKEN) ? ["Шаардлагаа тохиролцсон тэмдэглэлд бичсэн дүн, нөхцөлөөр бичээрэй. Тэмдэглэлийн хуулбарыг нэхэмжлэлд хавсаргана."] : []),
    ...(t.is("jobStage", IGNORED) ? ["Шаардлагаа хорооны шийдвэрт бичсэн дүн, нөхцөлөөр бичээрэй. Шийдвэрийн хуулбарыг нэхэмжлэлд хавсаргана."] : []),
    ...topics(t.get).flatMap((x) => x.explain?.(t) ?? []),
  ],
  warn: (t) => [
    ...(heard(t) ? [] : terms(t)),
    ...(t.is("jobStage", DECIDED) ? [{ text: "Хорооны шийдвэр, тэмдэглэлийг авснаас хойш ажлын 10 өдрийн дотор энэ нэхэмжлэлээ шүүхэд өгөх ёстой.", law: "HT-154.8" }] : []),
    ...(t.is("jobStage", IGNORED, BROKEN) ? [{ text: `${t.is("jobStage", IGNORED) ? "Хорооны шийдвэр" : "Тохиролцсон тэмдэглэл"} хүчин төгөлдөр болоод ажлын 5 өдөр өнгөрөөгүй бол нэхэмжлэл гаргахын оронд түүнийг баталгаажуулах хүсэлтээ шүүхэд өгч болно.`, law: "HT-154.11" }] : []),
    ...(inCourt(t) ? [{ text: "Тэтгэмжийн талаарх, мөн гомдлоор хэлэлцдэг хэргийн нэхэмжлэлийг улсын тэмдэгтийн хураамжаас чөлөөлдөг. Таны нэхэмжлэл үүнд хамаарах эсэхийг хураамжаа төлөхөөс өмнө шүүхийн тамгын газраас асуугаарай.", law: "L515-41.1" }] : []),
    ...topics(t.get).flatMap((x) => x.warn?.(t) ?? []),
  ],
  requests: (c, w) => topics(c.get).flatMap((x) => x.requests?.(c, w) ?? []),
  relies: ["232.4", "IHSH-15.1", "IHSH-62.1.6", "IHSH-65.1.3", "L515-41.1.1", "L515-41.1.5", "HT-80.1.4", "HT-80.1.5", "HT-80.1.6", "HT-82.4", "HT-82.6", "HT-101.1", "HT-109.5", "HT-109.8", "HT-109.9", "L16760148705641-14.1.3", "HT-61.2", "HT-125.3", "HT-154.2", "HT-156.1", "L13025-75.1", "L13025-75.2", "L16760148379551-24.3", "L13025-4.3", "L13025-14.1", ...TOPICS.flatMap((x) => x.relies)],
};

function workedFor(years: string): string {
  return years === "10 жил, түүнээс дээш" ? "10 жил, түүнээс дээш хугацаанд" : `${years} хүртэл хугацаанд`;
}
