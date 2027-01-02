import { NO, YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askSome, askYesNo, when, type Ctx } from "@/lib/bichuuleh/kit/assemble";
import { picked } from "@/lib/bichuuleh/multi";
import type { Ask, Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { RETURN, TIME_OFF as WANT, gone, leaves, type Topic } from "@/lib/bichuuleh/papers/kinds/labour-topic";
import { dayMn, fromDayMn } from "@/lib/bichuuleh/text";

/** Амралт, чөлөө, богино цаг (HT-85, 88, 91, 98, 99, 136–141): ажлаа үргэлжлүүлж байгаа хүн авах ёстой зүйлээ авна */

const REST = "Ээлжийн амралт";
const BIRTH = "Жирэмсний, амаржсаны амралт";
const CHILD = "3 нас хүрээгүй хүүхдээ асрах чөлөө";
const BACK = "Хүүхэд асрах чөлөөний дараа ажилдаа орох";
const FATHER = "Хүүхэд төрөхөд эцэгт өгөх чөлөө";
const ADOPT = "Үрчилсэн нярай хүүхдээ асрах чөлөө";
const NURSE = "Хүүхдээ хөхүүлэх, асрах завсарлага";
const SHORT = "Эмнэлгийн бичгээр цагаа богиносгуулах";
const NEVER = "Шөнө, илүү цагаар, амралтын өдөр ажиллахгүй байх";
/** Хүүхдийнх нь нэр, төрсөн өдөр бичигт орно */
const WITH_CHILD = [CHILD, BACK, FATHER, ADOPT, NURSE];

/** Хөхүүлэх, асрах завсарлага: хүүхдийн нас → хэдэн цаг (HT-136.1) */
const BABY: Record<string, { hours: string; words: string }> = {
  "6 сар хүрээгүй": { hours: "хоёр", words: "зургаан сар хүрээгүй хүүхэдтэй" },
  "Ихэр, 1 нас хүрээгүй": { hours: "хоёр", words: "нэг нас хүрээгүй ихэр хүүхэдтэй" },
  "6 сараас 1 нас": { hours: "нэг", words: "зургаан сараас нэг хүртэлх насны хүүхэдтэй" },
  "1 нас хүрсэн, эмнэлгийн дүгнэлттэй": { hours: "нэг", words: "нэг нас хүрсэн, эмнэлгийн дүгнэлтээр зайлшгүй асаргаа шаардлагатай хүүхэдтэй" },
};

const PREGNANT = "Жирэмсэн, хөхүүл, эмнэлгийн магадалгаатай";
const COUNCIL = "Эрүүл мэндийн магадлалын зөвлөлийн шийдвэртэй";

const EXPECTING = "Жирэмсэн";
const PARENT = "3 нас хүрээгүй хүүхэдтэй";
const CARER = "16 нас хүрээгүй, байнгын асаргаатай хөгжлийн бэрхшээлтэй хүүхэдтэй";
const WHO: Record<string, string> = { [EXPECTING]: "жирэмсэн", [PARENT]: "гурав хүртэлх насны хүүхэдтэй", [CARER]: "16 хүртэлх насны байнгын асаргаа шаардлагатай хөгжлийн бэрхшээлтэй хүүхэдтэй" };
const DAYS_OFF = "Амралтын болон баярын өдөр";
/** Зөвшөөрөлгүй ажиллуулахыг хориглосон цаг: бичвэрт, хуульд */
const HOURS: Record<string, [law: string, words: string]> = {
  "Шөнийн цагаар": ["HT-88.5", "шөнийн цагаар"],
  "Илүү цагаар": ["HT-91.4", "илүү цагаар"],
  [DAYS_OFF]: ["HT-98.2", "долоо хоногийн амралтын болон нийтээр амрах баярын өдөр"],
  "Албан томилолтоор": ["HT-141.1", "албан томилолтоор"],
};
/** Хөгжлийн бэрхшээлтэй хүүхэдтэй хүнийг зөвхөн амралт, баярын өдрийн ажлаас хамгаалдаг (HT-98.2) */
const hours = (c: Pick<Ctx, "get" | "is">): [law: string, words: string][] => (c.is("jobNeverWho", CARER) ? [HOURS[DAYS_OFF]!] : picked(c.get("jobNever")).map((x) => HOURS[x]!));
const hourWords = (c: Ctx): string => hours(c).map((x) => x[1]).join(", ");

interface Item {
  subject: string;
  /** Хэн нь ийм эрхтэй болохыг харуулсан баримт */
  fact(c: Ctx, w: Who): string;
  /** «… олгохыг»: «хүссэн», «даалгах» гэж залгагдана. Хэнд, хэнийг, хэний гэдгийг `whose` хэлнэ */
  wish(c: Ctx): string;
  /** Шаардлагын эхний үг: «Надад», «Намайг», «Миний». Заагаагүй бол «Надад» */
  whose?: "Acc" | "G";
  /** Чөлөөний хугацаанд авах мөнгө: тусдаа шаардлага */
  pay?: string;
  law(c: Ctx): string[];
  ground(c: Ctx, w: Who): string;
}
const from = (c: Ctx): string => `${fromDayMn(c.get("jobTimeFrom"))} эхлэн`;
const child = (c: Ctx): string => c.field("jobChild");

const ITEMS: Record<string, Item> = {
  [REST]: {
    subject: "ээлжийн амралт олгуулах",
    fact: (_, { me }) => `${me.N} хөдөлмөрийн гэрээ байгуулснаас хойш зургаан сараас дээш хугацаанд ажилласан.`,
    wish: (c) => `ээлжийн амралтыг ${from(c)} хуулиар ногдох хугацаагаар нь олгохыг`,
    law: () => ["HT-99.1", "HT-99.2", "HT-99.3"],
    ground: (_, { me }) => `Иймд ${me.n} ээлжийн амралтаа биеэр эдлэх эрхтэй.`,
  },
  [BIRTH]: {
    subject: "жирэмсний болон амаржсаны амралт олгуулах",
    fact: (c, { me }) => (c.yes("jobTwins") ? `${me.N} ихэр хүүхэд төрүүлсэн.` : `${me.N} жирэмсэн, эсхүл саяхан хүүхэд төрүүлсэн.`),
    wish: (c) => `жирэмсний болон амаржсаны амралтыг ${from(c)} ${c.yes("jobTwins") ? 140 : 120} хоногоор тооцож олгохыг`,
    law: (c) => [c.yes("jobTwins") ? "HT-137.2" : "HT-137.1"],
    ground: (_, { you }) => `Иймд ${you.n} энэ амралтыг заавал олгох үүрэгтэй.`,
  },
  [CHILD]: {
    subject: "хүүхэд асрах чөлөө олгуулах",
    fact: (c, { me }) => `${me.N} гурав хүртэлх насны хүүхэдтэй: ${child(c)}.`,
    wish: (c) => `хүүхэд асрах чөлөөг ${from(c)} олгохыг`,
    law: () => ["HT-139.1"],
    ground: (_, { me, you }) => `Иймд ${you.n} ${me.g} хүсэлтээр энэ чөлөөг олгох үүрэгтэй.`,
  },
  [BACK]: {
    subject: "хүүхэд асрах чөлөөний дараа ажлын байранд үргэлжлүүлэн ажиллах",
    fact: (c, { me }) => `${me.N} дараах хүүхдээ асрах чөлөө авсан: ${child(c)}.${c.yes("jobPostGone") ? ` ${me.G} ажлын байрны орон тоог хассан, эсхүл ажилтны тоог цөөрүүлсэн.` : ""}`,
    whose: "Acc",
    wish: (c) => `${c.yes("jobPostGone") ? "адил чанарын өөр ажлын байранд" : "урьд нь эрхэлж байсан ажлын байранд"} ${from(c)} үргэлжлүүлэн ажиллуулахыг`,
    law: () => ["HT-60.1.3", "HT-139.2"],
    ground: (_, { me, you }) => `Иймд ${you.n} ${me.acc} үргэлжлүүлэн ажиллуулах үүрэгтэй.`,
  },
  [FATHER]: {
    subject: "хүүхэд төрөхөд эцэгт олгох чөлөө авах",
    fact: (c, { me }) => `${me.N} шинээр хүүхэдтэй болсон: ${child(c)}.`,
    wish: (c) => `шинээр төрсөн хүүхдээ асрах ажлын 10-аас доошгүй өдрийн чөлөөг ${from(c)} олгохыг`,
    pay: "Энэ чөлөөний хугацааны дундаж цалин хөлстэй тэнцэх олговрыг",
    law: () => ["HT-137.5"],
    ground: (_, { you }) => `Иймд ${you.n} чөлөө, олговрыг хоёуланг нь олгох үүрэгтэй.`,
  },
  [ADOPT]: {
    subject: "нярай хүүхэд үрчлэн авсны чөлөө олгуулах",
    fact: (c, { me }) => `${me.N} дараах нярай хүүхдийг үрчлэн авсан: ${child(c)}.`,
    wish: (c) => `үрчлэн авсан нярай хүүхдээ 60 хоногтой болтол нь асрах чөлөөг ${from(c)} олгохыг`,
    pay: "Энэ чөлөөний хугацааны дундаж цалин хөлстэй тэнцэх тэтгэмжийг",
    law: () => ["HT-138.1"],
    ground: (_, { me, you }) => `Иймд ${you.n} ${me.g} хүсэлтээр тэтгэмжтэй чөлөө олгох үүрэгтэй.`,
  },
  [NURSE]: {
    subject: "хүүхэд хөхүүлэх, асрах завсарлага олгуулах",
    fact: (c, { me }) => `${me.N} ${BABY[c.get("jobBaby")]!.words}: ${child(c)}.`,
    wish: (c) => `хүүхдээ хөхүүлэх, асрах ${BABY[c.get("jobBaby")]!.hours} цагийн нэмэлт завсарлагыг ${from(c)} олгож, ажилласан цагт тооцож олговрыг нь өгөхийг`,
    law: () => ["HT-136.1", "HT-136.2"],
    ground: (_, { you }) => `Иймд ${you.n} энэ завсарлагыг олгож, олговрыг нь өгөх үүрэгтэй.`,
  },
  [SHORT]: {
    subject: "ажлын цагийг богиносгуулах",
    fact: (c, { me }) => (c.is("jobShortBy", COUNCIL) ? `${me.G} ажлын цагийг богиносгох тухай эрүүл мэндийн магадлалын зөвлөлийн шийдвэр гарсан.` : `${me.N} жирэмсэн, эсхүл хөхүүл хүүхэдтэй бөгөөд ажлын цагийг богиносгох эмнэлгийн магадалгаа гарсан.`),
    whose: "G",
    wish: (c) => `ажлын цагийг ${c.is("jobShortBy", COUNCIL) ? "эрүүл мэндийн магадлалын зөвлөлийн шийдвэрийн" : "эмнэлгийн магадалгааны"} дагуу ${from(c)} богиносгож, богиносгосон цагийн олговрыг өгөхийг`,
    law: (c) => [c.is("jobShortBy", COUNCIL) ? "HT-85.1.1" : "HT-85.1.2", "HT-85.3", "HT-115.1"],
    ground: (_, { you }) => `Иймд ${you.n} ажлын цагийг богиносгож, олговрыг нэмж олгох үүрэгтэй.`,
  },
  [NEVER]: {
    subject: "зөвшөөрөлгүй ажиллуулахыг зогсоолгох",
    fact: (c, { me, you }) => `${me.N} ${WHO[c.get("jobNeverWho")]}. ${you.N} ${me.acc} зөвшөөрөлгүйгээр ${hourWords(c)} ажиллуулж ${gone(c.get) ? "байсан" : "байна"}.`,
    whose: "G",
    wish: (c) => `зөвшөөрөлгүйгээр ${hourWords(c)} ажиллуулахгүй байхыг`,
    law: (c) => hours(c).map((x) => x[0]),
    ground: (_, { me, you }) => `${me.N} зөвшөөрөөгүй тул ${you.n} энэ хоригийг сахих үүрэгтэй.`,
  },
};
const item = (c: Pick<Ctx, "get">): Item => ITEMS[c.get("jobTime")]!;
/** «… олгохыг» → «… олгох» */
const deed = (wish: string): string => wish.replace(/(ыг|ийг)$/, "");

export const TIME: Topic = {
  want: WANT,
  subject: (c) => item(c).subject,
  questions: [
    askChoice("jobTime", "Ямар амралт, чөлөө авах вэ?", "Амралт, чөлөө", Object.keys(ITEMS), { showIf: [when("jobWants", WANT)], help: "Хэд хэдийг авах бол тус тусад нь бичиг хийнэ. Ажлаас халсан бол дээр «Ажилдаа эргэж орох» гэж сонгоорой." }),
    askYesNo("jobHalfYear", "Гэрээ хийснээс хойш зургаан сар ажилласан уу?", "Зургаан сар ажилласан", {
      showIf: [when("jobWants", WANT), when("jobTime", REST)],
      stop: { is: NO, message: "Ээлжийн амралт авах эрх гэрээ хийснээс хойш зургаан сар ажиллахад үүсдэг. Тэр болтол хувийн чөлөө авахаар ажил олгогчтойгоо ярилцаарай." },
    }),
    askYesNo("jobTwins", "Ихэр хүүхэд төрүүлсэн үү?", "Ихэр хүүхэд", { showIf: [when("jobWants", WANT), when("jobTime", BIRTH)], help: "Ихэр хүүхэд төрүүлсэн эхийн амралт 120 биш, 140 хоног. Төрөөгүй байгаа бол «Үгүй» гэж сонгоорой." }),
    askYesNo("jobPostGone", "Ажлын байрыг тань хассан, эсвэл орон тоог цөөрүүлсэн үү?", "Ажлын байр хасагдсан", { showIf: [when("jobWants", WANT), when("jobTime", BACK)] }),
    askChoice("jobBaby", "Хүүхэд хэдэн настай вэ?", "Хүүхдийн нас", Object.keys(BABY), { showIf: [when("jobWants", WANT), when("jobTime", NURSE)], help: "Энэ завсарлагыг хүүхдийн эхэд олгодог." }),
    askChoice("jobShortBy", "Ямар бичигтэй вэ?", "Цаг богиносгох бичиг", [PREGNANT, COUNCIL], { showIf: [when("jobWants", WANT), when("jobTime", SHORT)] }),
    askChoice("jobNeverWho", "Аль нь танд тохирох вэ?", "Хамгаалагдах шалтгаан", Object.keys(WHO), { showIf: [when("jobWants", WANT), when("jobTime", NEVER)], help: "Хөгжлийн бэрхшээлтэй хүүхэдтэй хүний хувьд амралтын болон баярын өдөр зөвшөөрөлгүй ажиллуулж байгаа нь л хамаарна." }),
    askSome("jobNever", "Зөвшөөрөлгүй юу хийлгээд байна вэ?", "Зөвшөөрөлгүй ажил", Object.keys(HOURS), { showIf: [when("jobWants", WANT), when("jobTime", NEVER), when("jobNeverWho", EXPECTING, PARENT)] }),
    askDate("jobTimeFrom", "Хэзээнээс эхлэх вэ?", "Эхлэх өдөр", { showIf: [when("jobWants", WANT), when("jobTime", ...Object.keys(ITEMS).filter((x) => x !== NEVER))] }),
    askYesNo("jobAsked", "Энэ хүсэлтээ ажил олгогчдоо өгсөн үү?", "Хүсэлт өгсөн", { showIf: [when("jobWants", WANT)] }),
    askDate("jobAskedOn", "Хүсэлтээ хэзээ өгсөн бэ?", "Хүсэлт өгсөн өдөр", { showIf: [when("jobWants", WANT), when("jobAsked", YES)] }),
  ],
  sample: { jobTimeFrom: "2027-01-15", jobAskedOn: "2026-12-15" },
  check: (a) => {
    const wants = picked(a.jobWants);
    return leaves((id) => a[id] ?? "")
      ? { id: "jobTime", message: "Ажлаас гарсан хүн чөлөө авахгүй. Чөлөө, эсвэл ажлаас гарсны мөнгөний аль нэгийг нь шаардлагаасаа хасаарай." }
      : wants.includes(RETURN) && a.jobTime === BACK
        ? { id: "jobTime", message: "Халсан, шилжүүлсэн шийдвэр гарсан бол «Ажилдаа эргэж орох» гэсэн шаардлага л хангалттай. Энэ хоёрын нэгийг нь үлдээгээрэй." }
        : null;
  },
  fields: (a) => (WITH_CHILD.includes(a.jobTime ?? "") ? [{ key: "jobChild", label: "Хүүхдийн нэр, төрсөн огноо", placeholder: "Болдын Тэмүүлэн, 2026-06-10" }] : []),
  facts: (c, w) => {
    const [x, { me, you }] = [item(c), w];
    const wish = x.wish(c);
    const asked = c.yes("jobAsked") ? `${me.N} ${dayMn(c.get("jobAskedOn"))} ${wish} хүссэн боловч ${you.n} хүсэлтийг биелүүлээгүй байна.` : `${me.N} ${w.letter ? "энэ бичгээр " : ""}${wish} хүсэж байна.`;
    return [{ key: "time", text: `${x.fact(c, w)} ${asked}` }];
  },
  asks: (c, w): Ask[] => {
    const [x, { me, you }] = [item(c), w];
    const to = `${me[x.whose ?? "D"]} ${x.wish(c)}`;
    return [
      { key: "time", claim: `${to} ${you.d} даалгах.`, letter: `${deed(to)}.` },
      ...(x.pay ? [{ key: "timePay", claim: `${x.pay} ${you.abl} гаргуулах.`, letter: `${x.pay} ${me.d} олгох.`, worth: "later" as const, pay: true }] : []),
    ];
  },
  grounds: (c, w) => [{ key: "time", text: item(c).ground(c, w), law: item(c).law(c) }],
  explain: (t) => [
    ...(t.yes("jobAsked") ? [] : ["Хүсэлтээ ажил олгогчдоо бичгээр өгсөн баримттай байх нь чухал. Нэг хувь дээр нь хүлээн авсан хүнээр огноотой гарын үсэг зуруулж аваарай."]),
    ...(t.is("jobTime", REST) ? ["Ээлжийн үндсэн амралт ажлын 15 өдөр, хөгжлийн бэрхшээлтэй болон 18 нас хүрээгүй хүнд 20 өдөр байдаг. Ажилласан зургаа дахь жилээс дээр нь нэмэгдэл амралт авна."] : []),
    ...(t.is("jobTime", BIRTH) ? ["Жирэмсний болон амаржсаны тэтгэмжийг нийгмийн даатгалын байгууллагаас авна. Эмнэлгийн хуудас авснаас хойш 4 долоо хоногийн дотор өргөдлөө өгөөрэй.", "Энэ амралтын хугацаанд ажлын байрыг тань хэвээр хадгална."] : []),
    ...(t.is("jobTime", CHILD) ? ["Энэ чөлөөг эх, эцгийн аль нь ч авч болно. 3 нас хүрээгүй хүүхдээ асарч байгаа хүн төрөөс сар бүр тэтгэмж авна."] : []),
    ...(t.is("jobTime", BIRTH) || t.is("jobTime", CHILD) ? ["Энэ хугацаанд ч ажил олгогч нийгмийн даатгалын шимтгэлийг тань төлөх үүрэгтэй."] : []),
    ...(t.is("jobTime", BACK) ? ["Чөлөө дуусаагүй байсан ч хүсэлт гаргаад ажилдаа эргэж орж болно."] : []),
    ...(t.is("jobTime", NURSE) ? ["Энэ завсарлагын оронд ажлын цагаа богиносгуулах хүсэлт гаргаж болно."] : []),
  ],
  warn: (t) => (t.is("jobTime", BACK) ? [{ text: "Чөлөө дууссанаас хойш ажлын 15 өдрийн дотор ажилдаа ороогүй, сунгах хүсэлт ч өгөөгүй бол ажил олгогч ажлын байрыг хадгалах үүрэггүй болно.", law: "HT-60.2" }] : []),
  relies: ["HT-60.1.1", "HT-60.1.3", "HT-99.4", "HT-99.5", "HT-99.6", "HT-100.1", "HT-136.1", "HT-139.1", "HT-139.3", "L16760148705641-6.1", "L16760148705641-14.1.1", "L12756-3.1.3", "L12756-6.2", "L16760148379551-21.6", "L16760148379551-21.14"],
};
