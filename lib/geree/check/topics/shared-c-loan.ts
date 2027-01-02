import { DISPUTE, PRICE } from "@/lib/geree/check/topics/general";
import type { CheckCtx, Facts, Topic } from "@/lib/geree/check/types";

/** Зээл, ломбард, лизинг, дансны гэрээнд нийтлэг хэсгүүд */

/** 1234567 → «1 234 567» */
export const group = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
/** 0.6 → «0,6», 1825 → «1 825». Хамгийн ихдээ хоёр орон */
export const pct = (n: number) => {
  const [whole, part] = String(Math.round(n * 100) / 100).split(".");
  return group(Number(whole)) + (part ? `,${part}` : "");
};

/**
 * Заалт байх нь өөрөө анхааруулга болдог сэдвүүдийн `find`-д: «алданги тооцохгүй», «урьдчилж суутгахгүй» гэсэн сайн заалтыг
 * AI энэ сэдэвт оруулбал худал анхааруулга гарна
 */
export const NOT = " A clause that only says that this is not done or not allowed is not meant.";

export const isA = (c: CheckCtx) => c.me === "a";
/** Заалт `a` талд төлүүлэхээр байгаа эсэх («who» хоосон бол үгүй) */
export const onA = (f: Facts) => f.is("who", "a", "both");

/** Хяналтын байгууллага: банк — Монголбанк, ББСБ, хоршоо — СЗХ */
export const SUPERVISOR = "Тохирч чадахгүй бол банкны талаар Монголбанк, ББСБ, хоршооны талаар Санхүүгийн зохицуулах хороонд хандаж болно.";
/** Ломбард, мөнгөн зээлийн үйлчилгээнд: СЗХ гомдлоор хяналт шалгалт хийнэ */
export const SHOP_SUPERVISOR = "Тохирч чадахгүй бол Санхүүгийн зохицуулах хороонд гомдол гаргаж болно.";
export const SUPERVISOR_LAW = ["L16230554816671-28.1"];
export const SHOP_SUPERVISOR_LAW = ["L16532149634331-23.3"];

/** «Нэмэлт хоног бичигдээгүй, эсвэл n-ээс цөөн»: эргэлзээтэй уншилт дүрэмд орохгүй */
export const under = (f: Facts, field: string, n: number) => f.none(field) || (f.num(field) !== null && f.num(field)! < n);

/**
 * Ерөнхий «Маргаан шийдэх» сэдэвт хэрэглэгчийн маргааны арбитрын тусгай дүрэм (Арбитрын тухай хууль 8.11) алга.
 * Зээл, ломбард, лизинг, данс дөрөвт хэрэглэгч нь ихэвчлэн хувь хүн тул нэмж хэлнэ. Хэрэглэгч мөн эсэх нь маргаантай
 * байж болох учраас болзолтой үгээр.
 */
export const ARBITRATION: Topic = {
  ...DISPUTE,
  rules: DISPUTE.rules!.map((r) =>
    r.id === "arbitration"
      ? {
          ...r,
          explain:
            "Арбитраар шийдүүлэхээр тохирсон бол нэг тал хүсэхэд шүүх нэхэмжлэлийг хянахгүй болж болно. Арбитрын зардал шүүхийн хураамжаас өөр байдаг. Хэрэглэгчийн эрхтэй холбоотой маргаанд арбитрын тохиролцоог гагцхүү маргаан гарсны дараа тусад нь бичгээр хийнэ гэж хуульд заасан: байгууллагаас хувийн хэрэгцээндээ үйлчилгээ авсан хүнд энэ хамаарч болно.",
          law: [...r.law!, "L12456-8.11"],
        }
      : r,
  ),
};

export const PER: Record<string, string> = { day: "хоногт", month: "сард", year: "жилд" };
export const perOf = (f: Facts) => Object.keys(PER).find((k) => f.is("per", k)) ?? null;
/** Унших тал `a` бол эхнийх, `b` бол хоёр дахь нь */
export const ask = (c: CheckCtx, a: string, b: string) => (isA(c) ? a : b);

/** Үндсэн хүү дээр нэмэх хэсэг нь 20 хувиас их */
export const tooMuch = (f: Facts) => (f.is("of", "base") && (f.num("rate") ?? 0) > 20) || (f.is("of", "total") && (f.num("rate") ?? 0) > 120);
export const share = (f: Facts) =>
  f.is("of", "total")
    ? `Гэрээгээр хоцорсон үед нийтдээ үндсэн хүүгийн ${pct(f.num("rate")!)} хувь, өөрөөр хэлбэл ${pct(f.num("rate")! - 100)} хувийг нэмж төлнө.`
    : `Гэрээнд үндсэн хүүгийн ${pct(f.num("rate")!)} хувь гэж бичсэн.`;

const YEARLY: Record<string, number> = { day: 365, month: 12, year: 1 };
/**
 * Зээлээс тусад нь бодох нэмэгдүүлсэн хүү («сард 0,6 хувь») үндсэн хүүгийн 20 хувиас их эсэх. Үндсэн хүү нь тодорхойгүй, эсвэл
 * өөр хугацаагаар бичигдсэн тул зөрүү нь тооцооны аргаас хамаарахаар бага бол `over` нь null.
 */
export function ownRate(f: Facts, interest: readonly Facts[]): { over: boolean | null; say: string } | null {
  const rate = f.num("rate");
  if (!f.is("of", "own") || !rate) return null;
  const known = interest.filter((x) => (x.num("rate") ?? 0) > 0 && perOf(x));
  const [per, base] = [perOf(f), known[0]];
  if (!per || !base || known.length > 1) return { over: null, say: "Жишээ нь үндсэн хүү сард 3 хувь бол дээд хэмжээ нь сард 0,6 хувь." };
  const baseRate = base.num("rate")!;
  const basePer = perOf(base)!;
  if (basePer === per) return { over: rate > baseRate * 0.2 + 1e-9, say: `Энэ гэрээний үндсэн хүү ${PER[per]} ${pct(baseRate)} хувь тул дээд хэмжээ нь ${PER[per]} ${pct(baseRate * 0.2)} хувь. Гэрээнд ${pct(rate)} хувь гэж бичжээ.` };
  // Сар, жил хоёр яг 12 дахин; хоногоор бодоход жилийг 360, 365 гэж авахаас хамаарна
  const loose = per === "day" || basePer === "day" ? 0.05 : 0;
  const [mine, top] = [rate * YEARLY[per]!, baseRate * YEARLY[basePer]! * 0.2];
  return {
    over: mine > top * (1 + loose) + 1e-9 ? true : mine <= top * (1 - loose) + 1e-9 ? false : null,
    say: `Энэ гэрээний үндсэн хүү ${PER[basePer]} ${pct(baseRate)} хувь тул нэмэгдүүлсэн хүүгийн дээд хэмжээ нь жилд ойролцоогоор ${pct(top)} хувь. Гэрээнд ${PER[per]} ${pct(rate)} хувь гэж бичсэн нь жилд ойролцоогоор ${pct(mine)} хувь болно.`,
  };
}

/** Нэмэгдүүлсэн хүүгийн талбарууд: `tooMuch`, `share` эдгээрийг уншина */
export const RAISED_FIELDS: Topic["fields"] = [
  { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the percentage" },
  {
    id: "of",
    kind: "choice",
    label: "Яаж бичсэн",
    ask: "what the percentage is",
    options: [
      { id: "base", label: "Үндсэн хүүгийн хэдэн хувь", ask: "a share of the ordinary interest that is added to it (үндсэн хүүгийн 20 хувь)" },
      { id: "total", label: "Хоцорсон үеийн нийт хүү", ask: "the whole interest during the delay, with the ordinary interest inside it (үндсэн хүүгийн 120 хувиар тооцно)" },
      { id: "own", label: "Зээлээс бодох тусдаа хувь", ask: "a rate of its own that is counted from the unpaid loan (сарын 0,6 хувь)" },
    ],
  },
  {
    id: "per",
    kind: "choice",
    label: "Ямар хугацаанд",
    ask: "the period of a rate of its own; empty for a share of the ordinary interest",
    options: [
      { id: "day", label: "Хоногт", ask: "for each day" },
      { id: "month", label: "Сард", ask: "for each month" },
      { id: "year", label: "Жилд", ask: "for each year" },
    ],
  },
];

/** Зээлийн дүн, гарт өгөх дүн: зээл, ломбардад адил */
export const SUM: Topic = {
  ...PRICE,
  label: "Зээлийн дүн",
  find: "The sum of the loan, and the sum that is really handed over if the contract names a smaller one. One entry.",
  fields: [
    { id: "sum", kind: "money", label: "Зээлийн дүн", ask: "the sum of the loan in төгрөг" },
    { id: "got", kind: "money", label: "Гарт өгөх дүн", ask: "the sum in төгрөг that the borrower really receives, only if the contract states it separately from the loan sum" },
  ],
  also: "зээлийн хэмжээ мөнгө дүн",
  rules: [
    {
      id: "less",
      level: "care",
      when: (f) => f.num("sum") !== null && f.num("got") !== null && f.num("got")! < f.num("sum")!,
      title: "Гарт өгөх мөнгө гэрээнд бичсэн зээлээс бага байна",
      explain: (f, c) =>
        `Гэрээнд ${group(f.num("sum")!)} төгрөгийн зээл гэж бичсэн ч ${group(f.num("got")!)} төгрөг өгөхөөр байна. Зөрүү нь ${group(f.num("sum")! - f.num("got")!)} төгрөг. ` +
        ask(c, "Аваагүй мөнгөө буцааж төлж, түүнээс хүү ч төлөх болж болзошгүй.", "Зээлдэгч бүтэн дүнгээ аваагүй гэж дараа нь маргаж болзошгүй.") +
        " Мөнгийг шилжүүлж өгснөөр зээлийн гэрээг байгуулсанд тооцно гэж хуульд заасан.",
      advice: (_, c) => ask(c, "Зөрүү нь юуны төлбөр болохыг асууж, зээлийн дүнг бодитоор авах мөнгөөрөө бичүүлээрэй.", "Зээлийн дүнг бодитоор өгөх мөнгөөрөө бичээрэй."),
      text: (_, c) => `Зээлийн дүн ____________________ төгрөг. ${c.B.N} энэ дүнг бүтнээр нь ${c.A.G} ____________________ дансанд шилжүүлнэ. Хүүг зөвхөн бодитоор шилжүүлсэн дүнгээс тооцно.`,
      law: ["282.4"],
    },
  ],
  missing: {
    title: "Зээлийн дүн тодорхой бичигдээгүй",
    why: "Хэдэн төгрөг зээлсэн нь тоогоор, үсгээр бичигдээгүй бол өр хэд болохыг тогтооход маргаан гарна.",
    text: (c) => `${c.B.N} ${c.A.d} ____________________ (____________________) төгрөг зээлдүүлж, ${c.A.G} ____________________ банкны ____________________ дансанд шилжүүлнэ.`,
    words: ["төгрөг", "₮", "зээлийн дүн", "зээлийн хэмжээ"],
  },
};
