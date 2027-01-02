import { percent } from "@/lib/bichuuleh/text";
import { END, LOCKED, PENALTY, STANDARD } from "@/lib/geree/check/topics/general";
import type { CheckCtx, Facts, Rule, Topic } from "@/lib/geree/check/types";

/** Байр, газрын багцуудад (apartment, property, landright, landlease, landstate) нийтлэг зүйлс */

/** Уншиж байгаа хүн эхний тал: худалдан авагч, эрх авагч, түрээслэгч, газар эзэмшигч */
export const first = (c: CheckCtx) => c.me === "a";
/** 1200000 → «1 200 000» */
export const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
/** 0.5 → «0,5» */
export const pct = (n: number) => percent(String(Math.round(n * 1000) / 1000));

const dailyRate = (f: Facts) => (f.is("form", "daily") ? f.num("rate") : null);
/** Энэ гэрээнд надад тооцох хоногийн алдангийн хамгийн их хувь; байхгүй бол null */
const myRate = (c: CheckCtx) => {
  const all = c
    .found("penalty")
    .filter((f) => f.mine())
    .map(dailyRate)
    .filter((n): n is number => n !== null && n > 0);
  return all.length ? Math.max(...all) : null;
};

/** Нөгөө талын алданги минийхээс бага (минийх хуулийн 0,5 хувиас их бол 0,5-тай жишнэ). Миний хувь бичигдээгүй бол хоногт 0,1 хувиас ихгүй үед */
const UNEVEN: Rule = {
  id: "uneven",
  level: "care",
  when: (f, c) => {
    const r = dailyRate(f);
    if (r === null || r <= 0 || !f.theirs() || f.mine()) return false;
    const own = myRate(c);
    return own === null ? r <= 0.1 : r < Math.min(own, 0.5);
  },
  title: (_, c) => (myRate(c) === null ? "Нөгөө талын төлөх алданги бага байна" : "Нөгөө талын төлөх алданги танайхаас бага байна"),
  explain: (f, c) => {
    const r = dailyRate(f)!;
    const own = myRate(c);
    const day = `Жишээ нь 100 000 000 төгрөгийн үүргээ хоцроовол хоногт ${money(r * 1_000_000)} төгрөг болно.`;
    return own === null ? `${c.You.N} хоцорвол хоногт ${pct(r)} хувийн алданги төлөхөөр бичжээ. ${day} Хуулийн дээд хэмжээ хоногт 0,5 хувь.` : `Та хоцорвол хоногт ${pct(own)} хувь, харин ${c.you.n} хоцорвол ${pct(r)} хувь гэж бичжээ. ${day} Хуулийн дээд хэмжээ хоногт 0,5 хувь.`;
  },
  advice: "Хоёр талын алдангийг ижил хувиар бичүүлээрэй.",
  text: "Үүргээ хугацаанд нь гүйцэтгээгүй тал хоцорсон хоног тутамд гүйцэтгээгүй үүргийнхээ үнийн дүнгийн ____ хувийн (0,5 хувиас хэтрэхгүй) алданги нөгөө талдаа төлнө. Энэ хувь хоёр талд ижил байна.",
  law: ["232.6"],
};
/** Ерөнхий алдангийн сэдэв + нөгөө талынх нь хэт бага үе */
export const FAIR_PENALTY: Topic = { ...PENALTY, rules: [...PENALTY.rules!, UNEVEN] };

/** Миний цуцлах тухай өөр сэдвийн заалтад (мөнгө буцаах, цуцлахыг хориглох) бичигдсэн: «таны эрхийг дурдаагүй» гэж хэлж болохгүй */
const endsElsewhere = (c: CheckCtx) => c.found("locked").length > 0 || c.found("refund").some((f) => !f.is("cause", ...(first(c) ? ["company", "seller", "refused"] : ["buyer", "refused"])));

/** Ерөнхий цуцлах сэдэв. Их мөнгөний гэрээнд хэдхэн хоногийн хугацаа ч бараг хугацаагүйтэй адил */
export const FAIR_END: Topic = {
  ...END,
  find: `${END.find} A clause that only says what happens to the money when a party cancels belongs to refund.`,
  fields: END.fields!.map((f) =>
    f.id === "notice"
      ? { ...f, ask: "days of advance notice, days given to put the breach right, or days of delay after which it may be ended (a month is 30); 0 if it says at once or without notice" }
      : f,
  ),
  missing: {
    ...END.missing!,
    text: "Нэг тал үүргээ зөрчиж, бичгээр өгсөн 30 хоногийн хугацаанд арилгаагүй бол нөгөө тал гэрээнээс татгалзаж болно. Татгалзах тухайгаа бичгээр мэдэгдэнэ.",
  },
  whole: END.whole!.map((r) => (r.id === "oneSided" ? { ...r, when: (all: readonly Facts[], c: CheckCtx) => (endsElsewhere(c) ? [] : r.when(all, c)) } : r)),
  rules: [
    ...END.rules!.map((r) => (r.id === "now" ? { ...r, when: (f: Facts) => f.theirs() && f.is("ground", "other") && f.num("notice") === 0 } : r)),
    {
      id: "short",
      level: "care",
      when: (f) => f.theirs() && f.is("ground", "breach") && (f.num("notice") ?? 99) < 10,
      title: (f) => (f.num("notice") ? "Зөрчлөө засах хугацаа маш богино байна" : "Зөрчлөө засах хугацаа өгөхгүйгээр цуцлахаар байна"),
      explain: (f) =>
        `${f.num("notice") ? `Гэрээнд ${f.num("notice")} хоног гэж бичсэн. ` : ""}Цалин, банкны гүйлгээ, бичиг баримт хоцрох зэрэг энгийн шалтгаанаас болж гэрээ цуцлагдаж болзошгүй. Хуульд эхлээд нэмэлт хугацаа өгөх, эсвэл сануулахаар заасан. ${STANDARD}`,
      advice: "Зөрчлөө засахад хүрэлцэх хугацаа бичүүлээрэй.",
      text: "Нэг тал үүргээ зөрчвөл нөгөө тал зөрчлийг арилгах 30 хоногийн хугацааг бичгээр өгнө. Энэ хугацаанд арилгаагүй бол гэрээнээс татгалзаж болно.",
      law: ["225.1", "225.2", "202.2.9"],
    },
    {
      id: "noTime",
      level: "care",
      when: (f) => f.theirs() && f.is("ground", "breach") && f.none("notice"),
      title: "Зөрчлөө засах хугацаа өгөх эсэх бичигдээгүй",
      explain:
        "Нэг удаа хоцроход л цуцална гэж тайлбарлаж, маргаан гарч болзошгүй. Хуулиар онцгой тохиолдлоос бусад үед эхлээд нэмэлт хугацаа өгөх, эсвэл сануулж байж гэрээнээс татгалзана.",
      advice: "Зөрчлөө засах хугацааг тоогоор бичүүлээрэй.",
      text: "Нэг тал үүргээ зөрчвөл нөгөө тал зөрчлийг арилгах 30 хоногийн хугацааг бичгээр өгнө. Энэ хугацаанд арилгаагүй бол гэрээнээс татгалзаж болно.",
      law: ["225.1", "225.2", "226.1"],
    },
    {
      id: "anytime",
      level: "care",
      when: (f, c) => first(c) && f.theirs() && f.is("ground", "free") && (f.num("notice") ?? 0) > 0,
      title: "Нөгөө тал шалтгаангүйгээр цуцалж болохоор байна",
      explain: (f) =>
        `${f.num("notice")} хоногийн өмнө мэдэгдэхэд л хангалттай гэж бичжээ. Илүү өндөр үнэ хэлсэн хүн гарсан үед ч гэрээг тань цуцалж болохоор ойлгогдоно. ${STANDARD}`,
      advice: "Та үүргээ зөрчөөд, засах хугацаанд нь засаагүй үед л цуцлахаар засуулаарай.",
      text: (_, c) => `${c.You.N} зөвхөн ${c.Me.n} үүргээ зөрчиж, бичгээр өгсөн 30 хоногийн хугацаанд арилгаагүй тохиолдолд гэрээнээс татгалзаж болно.`,
      law: ["202.2.3"],
    },
  ],
};

/** Үнийн зарим хэсгийг эд зүйлээр төлөх */
export const BARTER: Topic = {
  id: "barter",
  label: "Бартераар төлөх",
  find: "A part of the price is paid with a thing instead of money: a car, another flat, land, building materials or work (бартер). One entry for each thing.",
  fields: [
    {
      id: "value",
      kind: "choice",
      label: "Үнэ нь",
      ask: "whether the clause says at what sum the thing is counted",
      options: [
        { id: "set", label: "Тоогоор бичсэн", ask: "a sum in төгрөг is written" },
        { id: "later", label: "Дараа тогтооно", ask: "the sum is set later, by the company or by a valuer" },
      ],
    },
  ],
  note: "Эд зүйлээр солилцоход тал бүр өгсөн зүйлийнхээ худалдагч, авсан зүйлийнхээ худалдан авагч болно гэж хуульд заасан. Өөрөөр хэлбэл өгсөн зүйлийнхээ доголдлыг өгсөн тал нь хариуцна.",
  law: ["274.2", "274.3", "253.1"],
  also: "бартер машин солих",
  rules: [
    {
      id: "value",
      level: "care",
      when: (f) => f.is("value", "later") || f.none("value"),
      title: (f) => (f.is("value", "later") ? "Бартераар өгөх зүйлийн үнийг дараа тогтоохоор байна" : "Бартераар өгөх зүйлийг хэдээр тооцох нь бичигдээгүй"),
      explain: "Дараа нь нэг тал нь өндөр, нөгөө нь доогуур үнэлж, үлдэгдэл төлбөр хэд болох дээр маргалддаг. Үнийн зөрүүг мөнгөөр тооцож болно гэж хуульд заасан тул хэдээр тооцохоо урьдчилж тохирох нь чухал.",
      advice: "Зүйлийн нэр, дугаар, тооцох үнэ, шилжүүлэх өдрийг гэрээнд бичээрэй.",
      text: (_, c) =>
        `${c.A.N} ____________________ (улсын дугаар, гэрчилгээний дугаар ____________________)-ийг ____________________ төгрөгөөр тооцож, 20___ оны ___ сарын ___-ны өдрийн дотор ${c.B.d} шилжүүлнэ. Энэ дүнг нийт үнээс хасаж тооцно.`,
      law: ["275.1"],
    },
  ],
};

/** Худалдах, эрх шилжүүлэх гэрээг огт цуцалж болохгүй гэсэн заалт. Мөнгө алдах тухай нь refund сэдэвт */
export const NO_EXIT: Topic = {
  ...LOCKED,
  label: "Гэрээг цуцлахыг хориглох",
  find: "A clause that says that a party may not cancel or leave the contract at all. How much money is lost, kept or given back after cancelling belongs to refund.",
  fields: [{ id: "who", kind: "who", label: "Хэн цуцалж болохгүй", ask: "the party that may not cancel" }],
  note: "Нэг тал үүргээ зөрчөөд, нэмэлт хугацаанд ч засаагүй бол нөгөө тал гэрээнээс татгалзаж болно гэж хуульд заасан.",
  law: ["225.1"],
  also: "болих цуцлах татгалзах",
  rules: [
    {
      id: "banned",
      level: "care",
      when: (f) => f.mine(),
      title: "Та гэрээг цуцлах эрхгүй гэжээ",
      explain: `Нөгөө тал үүргээ биелүүлээгүй үед ч болих боломжгүй мэт бичигджээ. Хуулиар нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол та гэрээнээс татгалзаж болно. ${STANDARD}`,
      advice: "Энэ заалтыг хасуулж, аль ч тал ямар үед цуцалж болохыг бичүүлээрэй.",
      text: "Нэг тал үүргээ зөрчиж, бичгээр өгсөн 14 хоногийн хугацаанд арилгаагүй бол нөгөө тал гэрээнээс татгалзаж болно.",
      law: ["225.1", "202.2.8"],
    },
  ],
};
