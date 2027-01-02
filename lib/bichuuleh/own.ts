import { roleWord, word, type Word } from "@/lib/bichuuleh/kit/words";
import type { FreeForm, Note } from "@/lib/bichuuleh/types";

/**
 * Хүний өөрийн үгээр бичсэн нөхцөл. AI найруулахгүй: мөр бүр өөрийнх нь үгээр гэрээнд орно. Гэрээнд «би», «чи» хэн болох нь
 * ойлгомжгүй тул зөвхөн төлөөний үгийг талын нэрээр (зөв тийн ялгалаар) солино; хүн төлөхөөсөө өмнө үр дүнг нь хардаг.
 * Өргөдөл, нэхэмжлэл зэрэг өөрийнх нь нэрээр бичдэг бичигт огт солихгүй.
 */
const TALUUD: Word = { n: "талууд", g: "талуудын", d: "талуудад", acc: "талуудыг", abl: "талуудаас", ins: "талуудаар", com: "талуудтай" };
const CASES: (keyof Word)[] = ["n", "g", "d", "acc", "abl", "ins", "com"];
/** Тийн ялгалын дарааллаар: би, миний, надад, намайг, надаас, надаар, надтай */
const ME = [["би"], ["миний", "манай"], ["надад"], ["намайг"], ["надаас"], ["надаар"], ["надтай"]];
const YOU = [["та", "чи"], ["таны", "чиний", "танай"], ["танд", "чамд"], ["таныг", "чамайг"], ["танаас", "чамаас"], ["танаар", "чамаар"], ["тантай", "чамтай"]];
const WE = [["бид нар", "бид хоёр", "бид"], ["бидний"], ["бидэнд"], ["биднийг"], ["биднээс"], ["биднээр"], ["бидэнтэй"]];

const capital = (s: string) => s.charAt(0).toLocaleUpperCase("mn") + s.slice(1);
const swap = (s: string, from: string[][], to: Word): string =>
  from.reduce((t, words, i) => t.replace(new RegExp(`(?<![\\p{L}\\p{N}-])(?:${words.join("|")})(?![\\p{L}\\p{N}-])`, "giu"), to[CASES[i]!]), s);

/** Мөрийн эхний тэмдэглэгээ: «1.», «-», «•» */
const BULLET = /^\s*(?:[-–—•*·]+|\d{1,2}[.)])\s*/u;

const linesOf = (s: string) => s.split("\n").map((x) => x.replace(BULLET, "").replace(/\s+/g, " ").trim()).filter(Boolean);
const sentence = (s: string) => (/[.!?…:;»)]$/u.test(s) ? s.replace(/[:;]$/u, ".") : `${s}.`);

/** Гэрээнд орох мөрүүд. `side` — бичиж байгаа хүн аль тал вэ */
export function ownTerms(situation: string, form: FreeForm, roles: { a: string; b: string }, side: "a" | "b"): string[] {
  const lines = linesOf(situation).map((s) => sentence(capital(s)));
  if (form !== "contract" || !roles.b) return lines;
  const [me, you] = [roleWord(roles[side]), roleWord(roles[side === "a" ? "b" : "a"])];
  return lines.map((s) => capital(swap(swap(swap(s, WE, TALUUD), ME, me), YOU, you)));
}

/** Гэрээний талын нэр нь тийн ялгал нь мэдэгдэж байгаа эсэх (шалгалтад) */
export const roleKnown = (name: string): boolean => {
  try {
    return !!word(name);
  } catch {
    return false;
  }
};

// ───────────────────────── Хуулиар болохгүй зүйлийг таних ─────────────────────────

const PERCENT = /(\d{1,3}(?:[.,]\d{1,3})?)\s*(?:%|хув)/giu;
const percents = (s: string) => [...s.matchAll(PERCENT)].map((m) => Number(m[1]!.replace(",", ".")));
const PENALTY = /алданг|анз|торгуул/iu;
const DAILY = /хоног|өдөр|өдрийн/iu;

/** Тогтсон дүрэм: хүний бичсэн мөрд хууль зөрчиж болзошгүй үг байвал хэлнэ. Дүгнэлт биш, анхааруулга */
const RULES: { test(s: string): boolean; note: Note }[] = [
  {
    test: (s) => PENALTY.test(s) && DAILY.test(s) && percents(s).some((n) => n > 0.5),
    note: { text: "Та хоногийн алдангийг 0,5 хувиас өндөр бичсэн байна. Хуулиар алданги хоногт 0,5 хувиас хэтэрч болохгүй. Энэ мөрөө засаарай.", law: "232.6" },
  },
  {
    test: (s) => PENALTY.test(s) && percents(s).some((n) => n > 50),
    note: { text: "Та анзыг 50 хувиас өндөр бичсэн байна. Хуулиар анзын нийт дүн гүйцэтгээгүй үүргийн дүнгийн 50 хувиас хэтэрч болохгүй. Энэ мөрөө засаарай.", law: "232.4" },
  },
  {
    test: (s) => /(?:иргэний\s+)?үнэмлэх|паспорт/iu.test(s) && /барьца/iu.test(s),
    note: { text: "Иргэний үнэмлэх, паспортыг барьцаалахыг хуулиар хориглосон. Барьцаалсан, барьцаалуулсан хүнийг торгоно. Энэ мөрөө хасаарай.", law: "L12695-15.24#2" },
  },
  {
    test: (s) => /шүүх(?:эд|ээр)?[^.]{0,40}(?:өгөхгүй|хандахгүй|гаргахгүй|явахгүй|шийдвэрлүүлэхгүй)/iu.test(s),
    note: { text: "Шүүхэд хандахгүй гэсэн нөхцөл хүний үндсэн эрхийг хязгаарладаг тул хүчингүй байж болзошгүй. Энэ мөрөө хасах нь зөв." },
  },
  {
    test: (s) => /доллар|\$|(?<!\p{L})(?:usd|cny|eur|krw|jpy|rub)(?!\p{L})|юань|(?<!\p{L})евро|рубль|(?<!\p{L})иен/iu.test(s),
    note: { text: "Та гадаад валютаар дүн бичсэн байна. Монгол Улсад бараа, ажил, үйлчилгээний үнийг төгрөгөөр тогтоож, төгрөгөөр төлнө. Банк, банк бус санхүүгийн байгууллагад тусдаа журамтай.", law: "L484-4.1" },
  },
  {
    test: (s) => /(?:ямар\s+ч|бүх|аливаа)[^.]{0,30}хариуцлага[^.]{0,20}(?:хүлээхгүй|хариуцахгүй)|хохирл?ыг?[^.]{0,20}хариуцахгүй/iu.test(s),
    note: { text: "Хариуцлага хүлээхгүй гэж бичсэн ч санаатай учруулсан хохирлыг төлөх үүргээс урьдчилан чөлөөлж болохгүй.", law: "219.4" },
  },
];

export const ownNotes = (lines: string[]): Note[] => RULES.filter((r) => lines.some(r.test)).map((r) => r.note);
