import type { Ask, Get, Ground, Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { mntWords } from "@/lib/bichuuleh/text";
import type { Note, Stop } from "@/lib/bichuuleh/types";

/** Гэрээний зөрчлийн нийтлэг хэсэг (buy.ts, deal.ts): нэмэлт хугацаа, анз, хохирол */
export type X = { get: Get };

export const GAVE_TIME = "Тийм, нэмэлт хугацаа өгсөн ч үр дүн гараагүй";
export const WARNED = "Тийм, хугацаа заагаагүй ч сануулсан, үр дүн гараагүй";
export const HOPELESS = "Үгүй, шаардсан ч нэмэргүй нь илт байсан";
export const NOT_ASKED = "Үгүй, шаардаагүй";
/** Татгалзахаас өмнөх шаардлага: хугацаа (IH-225.1), сануулга (225.2), шаардлагагүй нь (226.1.1) */
export const TIMES = [GAVE_TIME, WARNED, HOPELESS, NOT_ASKED];
export const TIME_LABEL = "Гүйцэтгэхийг нь дахин шаардаж, нэмэлт хугацаа өгсөн үү?";
export const TIME_HELP = "Шаардсан ч гүйцэтгэхгүй нь тодорхой байсан тул шаардаагүй бол «Үгүй, шаардсан ч нэмэргүй нь илт байсан» гэж сонгоорой.";
export const NO_EXTRA = "Юу ч нэмэхгүй";
export const PENALTY = "Гэрээнд бичсэн алданги, торгууль";
export const LOSS = "Гарсан зардал, хохирол";

/** Нэмэлт хугацаа өгөөгүй бол гэрээнээс татгалзах нэхэмжлэл эрт (IH-225.1) */
export const TIME_FIRST: Stop = { is: NOT_ASKED, message: "Гэрээнээс татгалзахын өмнө үүргээ гүйцэтгэх нэмэлт хугацаа өгч шаардах ёстой. Эхлээд «Шаардах бичиг» өгөөд, хугацаа нь өнгөрсний дараа нэхэмжлэлээ гаргаарай." };
/** Анзын дээд хэмжээ (IH-232.4, 232.6) */
export const FINE_HELP = "Алданги хоногт 0,5 хувиас ихгүй байна. Алданги, торгууль нийлээд гүйцэтгээгүй үүргийн үнийн 50 хувиас ихгүй байна.";
export const FINE_CAP = "Алданги, торгуулийн нийт дүн гүйцэтгээгүй үүргийн үнийн 50 хувиас хэтэрч болохгүй. Дүнгээ багасгаарай.";
export const EXTRA_HELP = "Алданги, торгуулийг гэрээнд бичсэн бол л шаардана. Бичээгүй бол баримттай зардлаа шаардаж болно.";
/** Хоёр өдөр хоорондоо зөрсөн үед (`check`) */
export const DAYS_AGAIN = "Хоёр өдрөө дахин шалгаарай.";
/** Татгалзах журам (IH-204.1, 204.2, 204.3) */
export const QUIT_NOTICE = "Гэрээнээс татгалзаж байгаагаа нөгөө талд бичгээр мэдэгдэж, хүргүүлсэн баримтаа хадгалаарай. Нөгөө тал хариуд нь танд хугацаа тогтоовол гэрээнээс татгалзаж байгаагаа тэр хугацаанд дахин мэдэгдээрэй. Мэдэгдэхгүй бол татгалзах эрхээ алдана. Танай талаас хэд хэдэн хүн гэрээ хийсэн бол бүгд хамтран татгалзана.";

/** Нэхэмжлэлд «… даалгах», шаардах бичигт энгийн хэлбэрээр */
export const order = (w: Who, key: string, head: string, verb: string, acc: string, tail: string, worth?: number | "later"): Ask => ({ key, claim: `${head} ${acc} ${w.you.d} даалгах${tail}.`, letter: `${head} ${verb}${tail}.`, ...(worth === undefined ? {} : { worth }) });

export const timeFact = ({ me, you }: Who, asked: string, todo = "үүргээ гүйцэтгэхийг", wont = "үүргээ гүйцэтгэхгүй"): string | false =>
  asked === GAVE_TIME || asked === WARNED
    ? `${me.N} ${you.abl} ${todo} шаардаж, ${asked === WARNED ? "урьдчилан сануулсан" : "нэмэлт хугацаа өгсөн"} боловч үр дүн гараагүй.`
    : asked === HOPELESS && `${you.N} ${wont} нь илт байсан тул нэмэлт хугацаа өгөх нь үр дүнгүй байв.`;
/** «… тул гэрээнээс татгалзаж байна» гэсний шалтгаан, заалт нь */
export const quitWhy = ({ you }: Who, asked: string, wont = "үүргээ гүйцэтгэхгүй"): [string, ...string[]] =>
  asked === HOPELESS ? [`${you.N} ${wont} нь илт болсон`, "225.1", "226.1.1"] : asked === WARNED ? ["Урьдчилан сануулсан боловч үр дүн гараагүй", "225.1", "225.2"] : ["Нэмэлт хугацаанд үр дүн гараагүй", "225.1"];

export const fineAsk = (sum: number): Ask => ({ key: "fine", what: "гэрээнд заасан анз (алданги, торгууль)", sum });
export const fineFact = ({ you }: Who, sum: number): string => `Гэрээнд ${you.n} үүргээ зохих ёсоор гүйцэтгээгүй бол анз (алданги, торгууль) төлөхөөр бичгээр заасан. Анзын дүн ${mntWords(sum)} болсон.`;
export const fineGround = ({ both }: Who): Ground => ({ key: "fine", text: `${both} анзыг гэрээнд бичгээр тохиролцсон.`, law: ["232.1", "232.3"] });

export const lossAsk = (sum: number): Ask => ({ key: "loss", what: "учирсан хохирол", sum });
export const lossFact = ({ me, you }: Who, list: string, sum: number): string => `${you.N} үүргээ зөрчсөнөөс ${me.d} дараах хохирол учирсан: ${list}. Хохирлын нийт дүн ${mntWords(sum)}.`;
/** `law` — хохирол шаардах эрх нь; юуг хохиролд тооцохыг IH-227.3 заадаг */
export const lossGround = ({ you }: Who, why: string, law: string): Ground => ({ key: "loss", text: `${why} тул ${you.n} учирсан хохирлыг нөхөн төлөх үүрэгтэй.`, law: [law, "227.3"] });

/** Нөхцөл нь таарсан мөрүүд */
export const factsOf = (rows: [string, string | undefined | false][]): { key: string; text: string }[] => rows.flatMap(([key, text]) => (text ? [{ key, text }] : []));
export const textsOf = (rows: [boolean, string][]): string[] => rows.flatMap(([on, text]) => (on ? [text] : []));
export const notesOf = (rows: [boolean, string, string][]): Note[] => rows.flatMap(([on, text, law]) => (on ? [{ text, law }] : []));
