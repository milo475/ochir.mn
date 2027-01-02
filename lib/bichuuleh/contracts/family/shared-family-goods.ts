import { equalParts, penaltyQuestions, rows } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askCount, askDate, askMoney, askSome, when, type Ctx, type Part, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { CONTACT, type Extra } from "@/lib/bichuuleh/kit/parts";
import { capital, word, type Said, type Word } from "@/lib/bichuuleh/kit/words";
import { picked } from "@/lib/bichuuleh/multi";
import { BLANK_DATE, LINE, SHORT_LINE, byDayMn, dayMn, mnt, mntWords, percent } from "@/lib/bichuuleh/text";
import type { AttachmentSource, ClauseSource, Note } from "@/lib/bichuuleh/types";

/**
 * Хэд хэдэн хүн хөрөнгөө хуваах баримтын нийтлэг хэсгүүд: дундын өмч хуваах гэрээ, өв хуваах тохиролцоо.
 *  - Оролцогч 2–8 хүн. Эхний хоёр нь a, b; бусдын нэрийг гараар бөглөнө. Бүгдийг «талууд», хуваах зүйлийг «хөрөнгө» гэнэ.
 *  - Хэд хэдэн хүн нэг талд байвал гэрээнээс хамтран татгалзана (204.3).
 *  - Хүлээлгэн өгөхөөс өмнөх эрсдэл, зардлыг хэн төлөх, бүртгүүлэх хугацааг хууль тогтоогоогүй: талуудын тохиролцоо гэж иш татахгүй бичсэн.
 */
export type Get = (id: string) => string | undefined;

const ORDER = ["Нэгдүгээр", "Хоёрдугаар", "Гуравдугаар", "Дөрөвдүгээр", "Тавдугаар", "Зургаадугаар", "Долоодугаар", "Наймдугаар"] as const;
export const PEOPLE = ORDER.slice(1).map((_, i) => `${i + 2} хүн`);
export const count = (get: Get): number => Number.parseInt(get("people") ?? "", 10) || 2;
export const many = (get: Get): boolean => count(get) > 2;

// ───────── Юу хуваах ─────────
export const FLAT = "Байр, орон сууц";
export const HOUSE = "Хашаа байшин, өмчилсөн газар";
export const PLOT = "Эзэмших гэрчилгээтэй газар";
export const CAR = "Машин";
export const ANIMAL = "Мал";
export const GOODS = "Эд хогшил, тоног төхөөрөмж";
export const MONEY = "Мөнгө, хадгаламж";
export const THINGS = [FLAT, HOUSE, PLOT, CAR, ANIMAL, GOODS, MONEY];
const any = (get: Get, ...list: string[]) => picked(get("what")).some((x) => list.includes(x));
/** Улсын бүртгэлд өмчлөх эрх нь бүртгэгддэг зүйл бий эсэх */
export const estate = (get: Get): boolean => any(get, FLAT, HOUSE);
export const plotted = (get: Get): boolean => any(get, PLOT);
export const movable = (get: Get): boolean => any(get, CAR, ANIMAL, GOODS);
/** Барьцааны эшлэл: үл хөдлөх хөрөнгө, газар эзэмших эрхэд L118 (53.1), хөдлөх эд хөрөнгө, мөнгөнд L11220 (3.1) */
export const pledged = (get: Get, fixed: string[], loose: string[]): string[] => {
  const land = estate(get) || plotted(get);
  return [...(land ? fixed : []), ...(!land || movable(get) ? loose : [])];
};
/** Мөнгөнөөс өөр зүйл бий эсэх */
export const thingful = (get: Get): boolean => estate(get) || movable(get) || plotted(get);

// ───────── Яаж хуваах ─────────
export const EVEN = "Хүн бүр өөр өөр зүйл авна, мөнгө нэмж өгөхгүй";
export const DIFF = "Хүн бүр өөр өөр зүйл авна, илүү авсан нь мөнгө нэмж өгнө";
export const ONE = "Нэг нь бүгдийг аваад, бусдад нь мөнгө өгнө";
export const SALE = "Бүгдийг зараад, мөнгөө хуваана";
export const pays = (get: Get): boolean => [DIFF, ONE].includes(get("way") ?? "");
export const sells = (get: Get): boolean => get("way") === SALE;

export const AT_SIGN = "Гарын үсэг зурах өдрөө бүгдийг";
export const BY_DAY = "Тодорхой өдөр гэхэд бүгдийг";
export const MONTHLY = "Сар бүр хувааж";
export const AFTER_PAY = "Мөнгөө бүрэн өгсний дараа";
export const RIGHT_AWAY = "Мөнгө дуусахыг хүлээлгүй, шууд";
/** Мөнгө нь гарын үсэг зурснаас хойш төлөгдөнө */
const deferred = (get: Get) => pays(get) && [BY_DAY, MONTHLY].includes(get("settle") ?? "");
/** Мөнгө бүрэн төлөгдсөний дараа л шилжинэ */
const later = (get: Get) => deferred(get) && get("passes") === AFTER_PAY;

export const COST_SAME = "Бүгд тэнцүү хувааж";
export const COST_TAKER = "Хүн бүр өөрийн авсан зүйлийнхийг";
export const TOGETHER = "Бүгд хамт";

export const NO_MINOR = "Байхгүй";
export const MINOR = "Бий, төлөөлөх хүн нь өөрөө юу ч авахгүй";
export const CONFLICT = "Бий, төлөөлөх хүн нь өөрөө бас авч байгаа";
export const minors = (get: Get): boolean => get("minors") === MINOR;
/** Нэг хүн хоёр хүүхдийг зэрэг төлөөлөх нь төлөөлүүлэгчээ төлөөлүүлэгчтэй нь гэрээ хийлгэх тул хориотой (70.1) */
export const REPRESENTATIVE = "Төлөөлөх хүн гэдэг нь эцэг, эх, асран хамгаалагч, эсвэл Засаг даргын томилсон төлөөлөгч. Нэг хүн хоёр хүүхдийг зэрэг төлөөлж болохгүй, хүүхэд бүрд өөр төлөөлөгч хэрэгтэй.";

export interface SharingSpec {
  /** «өмчлөгч», «өвлөгч» */
  noun: string;
  /** Баримтын нэр: «гэрээ», «тохиролцоо» */
  doc: string;
  /** Ногдох хэсэг тэнцүү биш эсэх */
  unequal(get: Get): boolean;
  /** Хүн бүр өөр зүйл авах, нэг нь бүгдийг авах, зарж хуваах, мөнгөөр нөхөх эшлэл */
  law: Record<"split" | "one" | "sale" | "money" | "firstBuy" | "unsold", (c: Ctx) => string[]>;
  /** Баримтыг өөрийг нь нотариатаар гэрчлүүлэх эсэх; заагаагүй бол байр, газартай үед */
  certified?(get: Get): boolean;
  /** Нотариатаар гэрчлүүлэх хугацаа: «өвлөх эрхийн гэрчилгээ авснаас хойш ажлын 10 өдрийн дотор» */
  certifyBy?(c: Ctx): string;
  /** Бүртгүүлэх, зарах хугацаа юунаас эхлэх: «энэ гэрээг нотариатаар гэрчлүүлснээс хойш» */
  since(c: Ctx): string;
  saleSince(c: Ctx): string;
  /** Мөнгө төлж дууссаны дараа шилжүүлэх бол хугацаа юунаас эхлэх: «мөнгийг бүрэн төлснөөс хойш» */
  paidSince(c: Ctx): string;
  /** Зарж чадаагүй, тохиролцоогүй үед */
  unsold(c: Ctx): string;
  /** Зарсан мөнгөнөөс түрүүлж төлөх өр: «хөрөнгөөр барьцаалсан зээл, өрийн үлдэгдлийг» */
  saleDebt(c: Ctx): string;
  /** Машины бүртгэлийн заалт. Өвд машин өвлүүлэгчийн нэр дээр байдаг */
  car(get: Get): ClauseSource;
  carNote(get: Get): string;
  /** Мөнгө, хадгаламжийг өгч авах заалт */
  cash(c: Ctx, takers: "one" | "each" | "sale"): Pick<ClauseSource, "text" | "law">;
  /** Байранд нь насан туршдаа үлдэж амьдрах хүн бий эсэх */
  stays?(get: Get): boolean;
}

export function sharing(s: SharingSpec) {
  const doc = word(s.doc);
  const certified = (get: Get) => (s.certified ?? estate)(get);
  /** «гэрээн дээр бөглөсөн өдөр» */
  const [onDoc, ours] = s.doc === "гэрээ" ? ["гэрээн дээр", "Гэрээгээ"] : ["тохиролцоон дээр", "Тохиролцоогоо"];
  const names = (get: Get) => ORDER.slice(0, count(get)).map((o) => `${o} ${s.noun}`);
  const [first, second] = [`${ORDER[0]} ${s.noun}`, `${ORDER[1]} ${s.noun}`];
  const by = (get: Get, id: string): "a" | "b" => (get(id) === second ? "b" : "a");
  const payer = (c: Ctx): Said => (by(c.get, "payer") === "a" ? c.A : c.B);
  const taker = (c: Ctx): Said => (by(c.get, "payer") === "a" ? c.B : c.A);
  /** «нөгөө тал» / «бусад тал» */
  const rest = (get: Get): Word => word(many(get) ? "бусад тал" : "нөгөө тал");
  const teller = (t: Tell, id = "payer") => (by(t.get, id) === "a" ? t.a : t.b);
  const other = (t: Tell) => (by(t.get, "payer") === "a" ? t.b : t.a);
  /** «тэнцүү» / «ногдох хэсгээрээ» */
  const part = (get: Get) => (s.unequal(get) ? "ногдох хэсгээрээ" : "тэнцүү");
  const signers = (c: Ctx) => ["a", "b", ...names(c.get).slice(2)];
  const parts = (c: Ctx) => equalParts(c.num("sum"), Math.max(1, c.num("parts")), c.get("firstPay"));
  const hasTable = (get: Get) => many(get) && (pays(get) || s.unequal(get));

  // ───────── Хэдэн хүн ─────────
  const people = (help: string): Part => ({
    questions: [askChoice("people", "Нийт хэдэн хүн хуваах вэ?", "Хуваалцах хүний тоо", PEOPLE, { help })],
    before: (c) => (many(c.get) ? [`Энд ${count(c.get)} хүн оролцож байгаа тул хоёр биш, ${count(c.get)} хувь хэвлэж, хувь бүрд нь бүгд гарын үсэг зураарай. Гуравдугаар хүнээс эхлэн нэр, регистр, хаягийг нь гараар бөглөнө.`] : []),
  });

  // ───────── Насанд хүрээгүй, чадамжгүй хүн ─────────
  const children = (message: string, ask?: (get: Get) => string): Part => {
    const label = "Тэдний дунд 18 нас хүрээгүй, эсвэл шүүх чадамжгүй гэж тогтоосон, чадамжийг нь хязгаарласан хүн бий юу?";
    return {
      questions: [askChoice("minors", label, "Хүүхэд, чадамжгүй хүн", [NO_MINOR, MINOR, CONFLICT], { stop: { is: CONFLICT, message }, ...(ask ? { ask: (get) => ({ label, help: ask(get) }) } : { help: REPRESENTATIVE }) })],
      clauses: (c) =>
        minors(c.get)
          ? [
              { key: "minorSign", text: `14 нас хүрээгүй, эсхүл чадамжгүй ${s.noun}ийн нэрийн өмнөөс түүний хууль ёсны төлөөлөгч энэ ${doc.acc} байгуулж, гарын үсэг зурна. 14-өөс 18 хүртэлх насны, эсхүл шүүх чадамжийг нь хязгаарласан ${s.noun} өөрөө гарын үсэг зурах бөгөөд хууль ёсны төлөөлөгч нь бичгээр зөвшөөрөл өгнө. Төлөөлөгчийн мэдээлэл, зөвшөөрлийг ${c.att("reps", "d")} бичнэ.`, law: ["16.2", "17.2", "18.3", "19.3", "L17438692438732-28.2"] },
              { key: "minorFree", text: `Төлөөлөгч нь энэ ${doc.g} өөр тал биш, өөр талыг давхар төлөөлөөгүй бөгөөд энэ ${doc.abl} өөртөө хөрөнгө, мөнгө авахгүй гэдгээ мэдэгдэж байна.`, law: ["70.1"] },
              { key: "minorShare", text: `Насанд хүрээгүй, эсхүл чадамжгүй ${s.noun}ид ногдох хэсгийг багасгахгүй. Түүнд ногдсон хөрөнгийг өөрийнх нь нэр дээр бүртгүүлж, мөнгийг өөрийнх нь нэр дээрх дансанд шилжүүлнэ. Энэ хөрөнгө, мөнгийг зөвхөн түүний ашиг сонирхолд нийцүүлэн зарцуулна.`, law: ["L17438692438732-34.2", "L17438692438732-34.3", "L17438692438732-59.2.4"] },
              { key: "minorGuard", text: `Асран хамгаалалт, харгалзан дэмжлэгт байгаа ${s.noun}ийг төлөөлөхөд асран хамгаалагч, харгалзан дэмжигч нь сум, дүүргийн Засаг даргын зөвшөөрлийг урьдчилан авч, энэ ${doc.d} хавсаргана.`, law: ["L17438692438732-59.1.3"] },
            ]
          : [],
      attachments: (c) =>
        minors(c.get)
          ? [
              {
                key: "reps",
                title: "Хууль ёсны төлөөлөгч, түүний зөвшөөрөл",
                paragraphs: [`Насанд хүрээгүй, эсхүл чадамжгүй ${s.noun} бүрд тусад нь бөглөнө. 14-өөс 18 хүртэлх насны, эсхүл шүүх чадамжийг нь хязгаарласан ${s.noun}ийн төлөөлөгч доор гарын үсэг зурснаар энэ ${doc.acc} байгуулахыг зөвшөөрнө.`],
                items: [`${capital(s.noun)}ийн нэр, төрсөн өдөр: ${LINE}`, `Төлөөлөгчийн нэр, регистрийн дугаар: ${LINE}`, `Төлөөлөх үндэслэл (эцэг, эх, асран хамгаалагч, харгалзан дэмжигч, томилогдсон төлөөлөгч): ${LINE}`, `Үндэслэлийг нотлох баримт, түүний огноо, дугаар: ${LINE}`],
                sign: ["Хууль ёсны төлөөлөгч"],
              },
            ]
          : [],
      explain: (t) => (minors(t.get) ? ["Хүүхэд, чадамжгүй хүнд ногдсон зүйл өөрийнх нь нэр дээр, мөнгө нь өөрийнх нь дансанд орно. Бусад хүн түүнийг өөртөө зарцуулж болохгүй."] : []),
      warnings: (t) => (minors(t.get) ? [{ text: "Хүүхдэд ногдох хэсгийг багасгаж, эсвэл өөртөө авч болохгүй. Ингэж хохироовол хүүхэд 14 нас хүрснээсээ хойш хохирлоо шүүхээр нэхэх эрхтэй.", law: "L17438692438732-34.5" }] : []),
      before: (c) => (minors(c.get) ? [`${c.att("reps", "acc")} хүүхэд, чадамжгүй хүн бүрд тусад нь бөглөж, төрсний гэрчилгээ, томилсон шийдвэр зэрэг төлөөлөгч гэдгийг нь нотлох баримтыг хавсаргаарай.`] : []),
      relies: ["28.5", "59.2.1", "59.2.2"].map((x) => `L17438692438732-${x}`),
    };
  };

  // ───────── Яаж хуваах ─────────
  const way = (help: string, missing: string): Part => ({
    questions: [
      askSome("what", "Юу юу хуваах вэ?", "Хуваах зүйл", THINGS, { help: `Хэдийг ч тэмдэглэж болно. Нэр, хаяг, дугаарыг нь дараа өөрийн төхөөрөмж дээр бичнэ. ${missing}` }),
      askChoice("way", "Яаж хуваах вэ?", "Хуваах арга", [EVEN, DIFF, ONE, SALE], { help }),
    ],
    check(a) {
      const get: Get = (k) => a[k];
      return any(get, MONEY) && !thingful(get) && a.way !== EVEN ? { id: "way", message: "Зөвхөн мөнгө, хадгаламж хуваах бол эхний хариултыг сонгоод, хэн хэдэн төгрөг авахыг жагсаалтад бичээрэй." } : null;
    },
    clauses(c) {
      const [P, r] = [payer(c), rest(c.get)];
      if (c.is("way", EVEN, DIFF))
        return [
          { key: "split", text: `Тал бүр ${c.att("list", "d")} өөрийнх нь нэрийг бичсэн хөрөнгийг дангаараа авна. ${capital(r.n)} тэр хөрөнгө дэх өөрт ногдох хэсгээ түүнд шилжүүлнэ.`, law: s.law.split(c) },
          c.is("way", EVEN)
            ? { key: "value", text: `Талууд хөрөнгийн үнийг харилцан тохиролцож тогтоосон. Тал бүр авах хөрөнгөө өөрт ногдох хэсэгт тохирсон гэж хүлээн зөвшөөрч байгаа тул талууд бие биеэсээ үнийн зөрүү шаардахгүй.`, law: s.law.split(c) }
            : { key: "value", text: `Талууд хөрөнгийн үнийг харилцан тохиролцож тогтоосон. ${P.G} авах хөрөнгө түүнд ногдох хэсгээс илүү үнэтэй тул ${P.n} үнийн зөрүүг мөнгөөр нөхөж төлнө.`, law: s.law.money(c) },
        ];
      if (c.is("way", ONE)) return [{ key: "one", text: `${P.N} хөрөнгийг бүхэлд нь дангаараа авна. ${many(c.get) ? "Бусад тал" : taker(c).N} өөрт ногдох хэсгээ түүнд шилжүүлж, оронд нь мөнгө авна.`, law: s.law.one(c) }];
      return [];
    },
    explain(t) {
      const x = teller(t);
      if (t.is("way", EVEN)) return [`Хүн бүр ${t.att("list", "d")} нэрийнх нь ард бичсэн зүйлийг авна. Мөнгө нэмж өгч, авахгүй.`];
      if (t.is("way", DIFF)) return [`Хүн бүр ${t.att("list", "d")} нэрийнх нь ард бичсэн зүйлийг авна. ${x.N} илүү үнэтэй зүйл авах тул зөрүүг нь мөнгөөр өгнө.`];
      if (t.is("way", ONE)) return [`${x.N} бүх зүйлийг авна. Оронд нь ${many(t.get) ? "бусдад нь" : other(t).d} мөнгө өгнө.`];
      return [];
    },
    before: (c) => (c.is("way", EVEN, DIFF) ? [`${c.att("list", "acc")} бүрэн бөглөсөн эсэхээ шалгаарай. Зүйл бүрийн ард хэн авахыг заавал бичнэ.`] : [`${c.att("list", "acc")} бүрэн бөглөсөн эсэхээ шалгаарай. Бичээгүй зүйл хуваагдалгүй үлдэнэ.`]),
  });

  /** Хуваах зүйлийн жагсаалт. Талууд өөр өөр зүйл авах бол хэн авахыг мөр бүрд */
  const list = (title: string, intro: (c: Ctx) => string): Part => ({
    fields: (a) => [{ key: "list", label: "Хуваах зүйлсийн жагсаалт", placeholder: [EVEN, DIFF].includes(a.way ?? "") ? `Мөр бүрд нэгийг бичнэ. Ж: 2 өрөө байр, 5-р байрны 23 тоот, үнэ 120 000 000 төгрөг, ${first} авна` : "Мөр бүрд нэгийг бичнэ. Ж: 2 өрөө байр, 5-р байрны 23 тоот, гэрчилгээний дугаар, үнэ 120 000 000 төгрөг", multiline: true }],
    attachments: (c): AttachmentSource[] => {
      const each = c.is("way", EVEN, DIFF);
      return [
        {
          key: "list",
          title,
          paragraphs: [`${intro(c)} Байр, газар бол хаяг, талбай, улсын бүртгэлийн дугаарыг, машин бол марк, улсын дугаарыг, мал бол төрөл, тоо, им, тамгыг бичнэ.${each ? " Мөр бүрд хэн авахыг заавал бичнэ." : ""}`],
          items: rows(c, "list", Array.from({ length: 6 }, () => (each ? `${LINE}${LINE}, үнэ ${SHORT_LINE} төгрөг, авах тал: ${LINE}` : `${LINE}${LINE}, үнэ ${SHORT_LINE} төгрөг`))),
          sign: signers(c),
        },
      ];
    },
  });

  // ───────── Мөнгө ─────────
  const settlement: Part = {
    questions: [
      askChoice("payer", "Хэн мөнгө өгөх вэ?", "Мөнгө өгөх хүн", [first, second], {
        showIf: [when("way", DIFF, ONE)],
        ask: (get) => ({ label: get("way") === ONE ? "Хэн бүгдийг аваад, мөнгө өгөх вэ?" : "Хэн илүү үнэтэйг нь аваад, мөнгө нэмж өгөх вэ?", help: `${first}, ${second} гэдэг нь зөвхөн ${doc.d} бичигдэх нэр. Мөнгө өгөх хүнийг энэ хоёрын нэгээр бичээрэй.${many(get) ? " Мөнгө өгөх хүн нэг л байна." : ""}` }),
      }),
      askMoney("sum", "Нийт хэдэн төгрөг өгөх вэ?", "Өгөх мөнгө", { example: "40 000 000", showIf: [when("way", DIFF, ONE)], help: "Хэд хэдэн хүнд өгөх бол бүгдийнх нь нийлбэрийг бичээрэй. Ж: 120 сая төгрөгийн байр гурван хүнд адил ногддог бол байрыг авсан нь бусад хоёрт нийт 80 сая төгрөг өгнө." }),
      askChoice("settle", "Мөнгийг яаж өгөх вэ?", "Мөнгө өгөх хэлбэр", [AT_SIGN, BY_DAY, MONTHLY], { showIf: [when("way", DIFF, ONE)] }),
      askDate("settleDate", "Аль өдөр гэхэд бүгдийг өгөх вэ?", "Мөнгө өгөх эцсийн өдөр", { showIf: [when("settle", BY_DAY)] }),
      askCount("parts", "Хэдэн сар хувааж өгөх вэ?", "Хуваах тоо", { unit: "удаа", min: 2, max: 60, example: "6", help: "Сар бүр нэг удаа, тэнцүү хувааж өгнө.", showIf: [when("settle", MONTHLY)] }),
      askDate("firstPay", "Эхнийхийг нь хэзээ өгөх вэ?", "Эхний төлөлтийн өдөр", { showIf: [when("settle", MONTHLY)] }),
      askChoice("passes", "Авсан зүйл нь хэзээ мөнгө өгсөн хүний нэр дээр шилжих вэ?", "Нэр шилжих үе", [AFTER_PAY, RIGHT_AWAY], { showIf: [when("settle", BY_DAY, MONTHLY)], help: "Мөнгө бүрэн орсны дараа шилжүүлбэл мөнгө авах хүнд найдвартай. Шууд шилжүүлбэл мөнгөө бүтэн авч чадахгүй үлдэх эрсдэлтэй." }),
    ],
    check: (a) => (a.settle === MONTHLY && pays((k) => a[k]) && Number(a.sum) < 1000 * Number(a.parts) ? { id: "parts", message: "Хуваах тоо хэт олон байна. Нэг удаад өгөх мөнгө 1 000 төгрөгөөс багагүй байх хэрэгтэй." } : null),
    fields: (a, w) => {
      const get: Get = (k) => a[k];
      return pays(get) && !many(get) ? [{ key: "account", label: `${(by(get, "payer") === "a" ? w.B : w.A).G} данс (мөнгө авах)`, placeholder: "Банк, дансны дугаар" }] : [];
    },
    clauses(c) {
      if (!pays(c.get)) return [];
      const [P, R, crowd, one] = [payer(c), taker(c), many(c.get), c.is("way", ONE)];
      const [to, whose] = crowd ? ["бусад талд", "тэдэнд"] : [R.d, "түүнд"];
      // Гэрчлүүлэх хүртэл байр, газрын хэлцэл хийгдээгүйд тооцогдоно: түүнээс өмнө мөнгө төлөх хугацаа эхлэхгүй
      const held = `энэ ${doc.acc} нотариатаар гэрчлүүлээгүй байвал`;
      const cert = certified(c.get);
      const out: ClauseSource[] = [
        { key: "sum", text: `${P.N} ${to} ${one ? `${whose} ногдох хэсгийн үнэ болгож` : "үнийн зөрүү болгож"} нийт ${mntWords(c.num("sum"))} төлнө.${crowd ? ` Хэнд хэдэн төгрөг төлөхийг ${c.att("table", "d")} заасан.` : ""}`, law: s.law.money(c) },
        c.is("settle", MONTHLY)
          ? { key: "when", text: `${P.N} энэ мөнгийг сар бүр, нийт ${c.num("parts")} удаа хувааж төлнө. Эхний төлөлтийг ${dayMn(c.get("firstPay"))} хийнэ.${cert ? ` Тэр үед ${held} бүх төлөлт гэрчлүүлэх хүртэлх хугацаагаар хойшилно.` : ""} Төлөх өдөр, дүнг ${c.att("schedule", "d")} заасан хуваариар тогтооно.${crowd ? ` Төлөлт бүрийг мөнгө авах талуудад ${c.att("table", "d")} заасан дүнд нь хувь тэнцүүлэн хуваарилна.` : ""}`, law: ["213.1", ...(cert ? ["43.2.3"] : [])] }
          : { key: "when", text: `${P.N} энэ мөнгийг ${c.is("settle", AT_SIGN) ? (cert ? `энэ ${doc.acc} нотариатаар гэрчлүүлсэн өдөр` : `энэ ${doc.d} гарын үсэг зурах өдөр`) : byDayMn(c.get("settleDate"))} бүрэн төлнө.${cert && c.is("settle", BY_DAY) ? ` Тэр үед ${held} гэрчлүүлсэн өдрөө төлнө.` : ""}`, law: ["208.1", ...(cert ? ["43.2.3"] : [])] },
      ];
      if (c.is("settle", MONTHLY)) out.push({ key: "noInterest", text: `Хувааж төлсний төлөө хүү, нэмэлт төлбөр тооцохгүй. ${P.N} үлдэгдлээ хугацаанаас нь өмнө төлж болно.`, law: ["208.5"] });
      out.push({ key: "account", text: `Мөнгийг ${crowd ? c.att("table", "d") + " заасан" : `${R.g} ${c.field("account")}`} дансанд шилжүүлнэ. Бэлнээр төлсөн бол ${crowd ? "мөнгө авсан тал" : R.N} мөнгө авснаа бичгээр баталж өгнө.`, law: ["236.3"] });
      return out;
    },
    explain(t) {
      if (!pays(t.get)) return [];
      const [p, total] = [teller(t), mnt(t.num("sum"))];
      const out = [`${p.N} ${many(t.get) ? "бусдад" : other(t).d} нийт ${total} өгнө.${many(t.get) ? ` Хэн хэдийг авахыг ${t.att("table", "d")} бичнэ.` : ""}`];
      if (t.is("settle", AT_SIGN)) out.push(`Мөнгийг ${certified(t.get) ? "нотариатаар гэрчлүүлсэн" : "гарын үсэг зурах"} өдрөө бүтнээр нь өгч, авна.`);
      if (t.is("settle", BY_DAY)) out.push(`Мөнгийг ${t.get("settleDate") ? byDayMn(t.get("settleDate")) : `${onDoc} бөглөсөн өдөр гэхэд`} бүтнээр нь өгсөн байх ёстой.${certified(t.get) ? " Тэр үед нотариатаар гэрчлүүлээгүй байвал гэрчлүүлсэн өдрөө өгнө." : ""}`);
      if (t.is("settle", MONTHLY)) {
        const items = parts(t);
        const [x, last] = [items[0]!, items.at(-1)!];
        out.push(`Сар бүр ${mnt(x.amount)}${last.amount === x.amount ? "" : `, хамгийн сүүлд ${mnt(last.amount)}`}, нийт ${items.length} удаа өгнө. Хүү нэмэхгүй.${x.date ? ` Эхнийх нь ${dayMn(x.date)}, сүүлийнх нь ${dayMn(last.date)} болно.` : ` Эхний өдрийг ${onDoc} бөглөнө.`}${certified(t.get) ? " Нотариатаар гэрчлүүлэх нь хоцорвол бүх төлөлт мөн төдий хугацаагаар хойшилно." : ""}`);
      }
      return out;
    },
    warnings(t) {
      if (!pays(t.get)) return [];
      const mine = t.me(by(t.get, "payer"));
      const out: Note[] = [mine ? { text: "Мөнгөө дансаар шилжүүлж, гүйлгээний утгад юуны төлбөр болохыг бичээрэй. Бэлнээр өгвөл хүлээн авсан баримтыг заавал аваарай.", law: "236.3" } : { text: "Мөнгө дансанд тань орсныг өөрөө шалгаарай. Гүйлгээний зураг мөнгө орсныг баталдаггүй." }];
      if (mine && certified(t.get)) out.push({ text: "Байр, газрын тухай тохирсон нь нотариатаар гэрчлүүлснээр л хүчинтэй болно. Тэр хүртэл мөнгө битгий шилжүүлээрэй, төлөх хугацаа нь ч эхлэхгүй.", law: "43.2.3" });
      if (deferred(t.get) && !later(t.get) && !mine) out.push({ text: "Мөнгөө бүрэн авахаасаа өмнө хөрөнгөө шилжүүлж байна. Төлөхгүй бол буцааж авахад их хугацаа, зардал орж болно. Боломжтой бол эхлээд мөнгөө аваад, дараа нь шилжүүлээрэй. Эсвэл барьцааны гэрээ нэмж хийгээрэй.", law: "205.1" });
      if (later(t.get) && mine && estate(t.get)) out.push({ text: "Мөнгөө бүрэн төлж дуустал байр, газар таны нэр дээр шилжихгүй. Тэр хүртэл эрхээ хамгаалуулахын тулд улсын бүртгэлд урьдчилсан тэмдэглэл хийлгээрэй.", law: "185.1" });
      return out;
    },
  };

  /** Гурав ба түүнээс олон хүнтэй үед: хэнд хэдэн хувь, хэдэн төгрөг, аль данс */
  const table: Part = {
    fields: (a) => {
      const get: Get = (k) => a[k];
      if (!hasTable(get)) return [];
      const [money, share] = [pays(get), s.unequal(get)];
      return [{ key: "table", label: money && share ? "Хүн бүрд ногдох хувь, авах мөнгө, данс" : money ? "Хүн бүрийн авах мөнгө, данс" : "Хүн бүрд ногдох хувь", placeholder: `Мөр бүрд нэг хүнийг бичнэ. Ж: ${names(get)[2]}${share ? ", 25 хувь" : ""}${money ? ", 10 000 000 төгрөг, банк, дансны дугаар" : ""}`, multiline: true }];
    },
    attachments(c): AttachmentSource[] {
      if (!hasTable(c.get)) return [];
      const [money, share, all] = [pays(c.get), s.unequal(c.get), names(c.get)];
      const mine = by(c.get, "payer") === "a" ? first : second;
      // Тэнцүү хувьтай, нэг нь бүгдийг авах бол бусдад нь адил дүн ногдоно
      const equal = money && !share && c.is("way", ONE) ? equalParts(c.num("sum"), all.length - 1, "") : null;
      const paid = all.filter((x) => x !== mine);
      return [
        {
          key: "table",
          title: money && share ? "Ногдох хувь, мөнгөний хуваарилалт" : money ? "Мөнгөний хуваарилалт" : "Тал бүрд ногдох хувь",
          paragraphs: [...(share ? ["Тал бүрд ногдох хэсгийг хувиар бичнэ. Нийлбэр нь 100 хувь байна."] : []), ...(money ? [`${payer(c).G} төлөх мөнгийг талуудад хуваарилна. Нийлбэр нь ${mnt(c.num("sum"))} байна.`] : [])],
          items: rows(
            c,
            "table",
            (share ? all : paid).map((x) => {
              const sum = equal ? mnt(equal[paid.indexOf(x)]!.amount) : `${SHORT_LINE} төгрөг`;
              return `${x}: ${[...(share ? [`ногдох хэсэг ${SHORT_LINE} хувь`] : []), ...(money && x !== mine ? [`авах мөнгө ${sum}, данс ${LINE}`] : [])].join(", ")}`;
            }),
          ),
          sign: signers(c),
        },
      ];
    },
    before: (c) => (hasTable(c.get) ? [`${c.att("table", "d")} бичсэн ${pays(c.get) ? "дүнгийн" : "хувийн"} нийлбэр таарч байгаа эсэхийг бүгдээрээ шалгаарай.`] : []),
  };

  const schedule: Part = {
    attachments: (c): AttachmentSource[] =>
      pays(c.get) && c.is("settle", MONTHLY)
        ? [{ key: "schedule", title: "Мөнгө төлөх хуваарь", paragraphs: [`${payer(c).N} нийт ${mnt(c.num("sum"))}ийг дараах хуваариар төлнө.`], items: parts(c).map((x) => `${x.date ? dayMn(x.date) : BLANK_DATE}: ${mnt(x.amount)}`), sign: signers(c) }]
        : [],
  };

  // ───────── Өмчлөх эрх шилжих, бүртгэл ─────────
  interface TransferSpec {
    /** Эзэмших эрхтэй газрыг шилжүүлэх заалтууд. when: хүсэлт гаргах хугацаа, except: мөнгө төлөх талын газарт өөр хугацаа («Харин …») */
    plot(when: string, except: string): ClauseSource[];
    /** Эзэмших эрхийг шилжүүлэхэд нотариатаар гэрчлүүлсэн гэрээ шаардах эшлэл; хуулиар шаарддаггүй бол байхгүй */
    plotNotary?: string[];
    plotNote: string;
    plotBefore: string;
    /** Нэг газар, байшинг хэсэглэн хуваах */
    split?(get: Get): boolean;
  }
  const transfer = (x: TransferSpec): Part => ({
    clauses(c) {
      if (sells(c.get)) return [];
      const [P, r, wait, one] = [payer(c), rest(c.get), later(c.get), c.is("way", ONE)];
      const [land, plot] = [estate(c.get), plotted(c.get)];
      const [five, paid] = [s.since(c), s.paidSince(c)].map((x) => `${x} ажлын 5 өдрийн дотор`) as [string, string];
      const out: ClauseSource[] = [];
      const certify = land ? ["109.2", "L400-46.1.1"] : plot ? x.plotNotary : undefined;
      if (certify) out.push({ key: "notary", text: `Талууд энэ ${doc.acc} ${s.certifyBy?.(c) ?? ""}нотариатаар гэрчлүүлнэ.`, law: certify });
      if (land) {
        const file = "үл хөдлөх эд хөрөнгийн шилжилтийг бүртгүүлэх мэдүүлгийг улсын бүртгэлийн байгууллагад гаргана.";
        const passes = "Үл хөдлөх эд хөрөнгө өмчлөх эрх улсын бүртгэлд бүртгүүлснээр түүнийг авсан талд шилжинэ.";
        out.push({
          key: "register",
          text: `Талууд ${wait && one ? paid : five} ${file} ${wait && !one ? `Харин ${P.g} авах үл хөдлөх эд хөрөнгийнхийг ${paid} гаргана. ` : ""}${passes}`,
          law: ["109.1", "110.1", "L13589-7.1"],
        });
        if (wait) out.push({ key: "note", text: `${P.N} хүсвэл талууд мөнгийг бүрэн төлөх хүртэл түүний шаардах эрхийг хамгаалах урьдчилсан тэмдэглэл хийлгэх мэдүүлгийг улсын бүртгэлийн байгууллагад хамтран гаргана. Зардлыг нь ${P.N} төлнө.`, law: ["185.1", "185.2", "L13589-31.1", "L13589-31.3"] });
      }
      if (any(c.get, HOUSE)) out.push({ key: "land", text: "Өмчилсөн газрыг зөвхөн Монгол Улсын иргэн өмчлөлдөө авна. Газар авах тал Монгол Улсын иргэн гэдгээ мэдэгдэж байна.", law: ["L346-27.1.3", "L346-28.1.1"] });
      if (x.split?.(c.get))
        out.push(
          { key: "draw", text: "Нэг газар, байшинг хэсэглэн хувааж байгаа тул талууд хуваасан хэсгүүдийн кадастрын зураг, барилгын зургийг хийлгэж, гарын үсгээрээ баталгаажуулан бүртгүүлэх мэдүүлэгт хавсаргана.", law: ["L13589-11.7"] },
          { key: "access", text: "Аль нэг хэсэгт зөвхөн өөр хэсгээр дамжин хүрэх гарц, шугам үлдвэл дамжин өнгөрч байгаа хэсгийн өмчлөгч түүнийг үнэ төлбөргүй ашиглуулна. Талууд энэ эрхийг улсын бүртгэлд бүртгүүлнэ.", law: ["151.1.1", "151.11"] },
        );
      if (plot) out.push(...x.plot(wait && one ? paid : five, wait && !one ? ` Харин ${P.g} авах газрынхыг ${paid} гаргана.` : ""));
      if (movable(c.get)) {
        const now = "Хөдлөх эд хөрөнгө өмчлөх эрх түүнийг хүлээн авснаар авсан талд шилжинэ. Тэр тал өмнө нь эзэмшиж байсан бол";
        out.push(
          !wait
            ? { key: "movable", text: `${now} энэ ${doc.acc} байгуулснаар шилжинэ.`, law: ["111.1", "111.2.2"] }
            : one
              ? { key: "movable", text: `Хөдлөх эд хөрөнгө өмчлөх эрх мөнгийг бүрэн төлснөөр ${P.d} шилжинэ.`, law: ["112.1"] }
              : { key: "movable", text: `${P.G} авах хөдлөх эд хөрөнгө өмчлөх эрх мөнгийг бүрэн төлснөөр түүнд шилжинэ. ${capital(r.g)} авах хөдлөх эд хөрөнгө өмчлөх эрх хүлээн авснаар, өмнө нь эзэмшиж байсан бол энэ ${doc.acc} байгуулснаар шилжинэ.`, law: ["111.1", "111.2.2", "112.1"] },
        );
      }
      if (any(c.get, CAR)) out.push(s.car(c.get));
      if (any(c.get, ANIMAL)) out.push({ key: "herd", text: "Малыг өөр сум, дүүрэгт шилжүүлэх тал очих сум, дүүргийн мал эмнэлгийн тасагт урьдчилан мэдэгдэж, очсон даруй үзлэг хийлгэж, хөдөө аж ахуйн тасагт бүртгүүлнэ.", law: ["L13026-7.4.3"] });
      if (any(c.get, MONEY)) out.push({ key: "cash", ...s.cash(c, one ? "one" : "each") });
      out.push({ key: "keep", text: deferred(c.get) && !wait ? `${P.N} мөнгийг бүрэн төлөх хүртэл авсан хөрөнгөө ${r.g} бичгээр өгсөн зөвшөөрөлгүйгээр бусдад худалдахгүй, бэлэглэхгүй, барьцаалахгүй.` : "Энэ хуваарилалт бүрэн дуусах хүртэл аль ч тал хөрөнгийг болон түүн дэх өөрт ногдох хэсгээ бусдад худалдахгүй, бэлэглэхгүй, барьцаалахгүй.", law: ["189.1"] });
      return out;
    },
    explain(t) {
      if (sells(t.get)) return [];
      const [p, out] = [teller(t), [] as string[]];
      const mine = t.me(by(t.get, "payer"));
      if (estate(t.get)) out.push(`Байр, газрын эзэн нь гарын үсэг зурсан өдөр биш, улсын бүртгэлд бүртгүүлсэн өдөр солигдоно.${later(t.get) ? "" : ` ${ours} нотариатаар гэрчлүүлснээс хойш ажлын 5 өдрийн дотор бүртгүүлэх өргөдөл өгнө.`}`);
      if (later(t.get)) out.push(`${mine ? "Та мөнгөө" : `${p.N} мөнгийг`} бүрэн төлсний дараа л авах зүйл нь ${mine ? "таны" : "түүний"} нэр дээр шилжинэ.`);
      else if (deferred(t.get)) out.push(`Мөнгө бүрэн төлөгдөөгүй байсан ч авсан зүйл нь ${mine ? "таны" : `${p.g}`} нэр дээр шилжинэ. Мөнгө дуустал ${mine ? "та" : p.n} түүнийгээ зөвшөөрөлгүй зарж, барьцаалж болохгүй.`);
      if (plotted(t.get)) out.push(x.plotNote);
      if (any(t.get, CAR)) out.push(s.carNote(t.get));
      return out;
    },
    warnings(t) {
      if (sells(t.get)) return [];
      const out: Note[] = [];
      if (estate(t.get)) out.push({ text: `Байр, газрын ${doc.acc} нотариатаар заавал гэрчлүүлнэ. Гэрчлүүлээгүй бол хүчингүй, харин бүртгүүлээгүй бол эзэн нь солигдохгүй.`, law: "56.1.8" });
      if (any(t.get, HOUSE)) out.push({ text: "Гадаадын иргэн газар өмчилж болохгүй. Монгол хүнтэй гэрлэсэн ч мөн адил.", law: "L346-5.2" });
      return out;
    },
    before(c) {
      if (sells(c.get)) return [];
      return [
        ...(estate(c.get) ? [`Байр, газрын гэрчилгээ, бүх хүний иргэний үнэмлэхийг авч нотариатч дээр хамт очоорой. Нотариатч, улсын бүртгэлд өгөх хувийг нэмж хэвлээрэй.`, "Нотариатч руу явахаасаа өмнө улсын бүртгэлээс лавлагаа авч, байр, газар хэний нэр дээр, барьцаа, битүүмжлэлтэй эсэхийг шалгаарай.", `Байр, газрын үнийг ${doc.d} үнэнээр нь бичээрэй. Улсын бүртгэлд сүүлд бүртгүүлсэн үнээс доош бүртгэдэггүй.`] : []),
        ...(any(c.get, FLAT) ? ["Байрны төлөөгүй хураамж, цахилгаан, дулаан, усны үлдэгдэл байгаа эсэхийг шалгаж, байр шилжих тухай сууц өмчлөгчдийн холбоонд мэдэгдээрэй."] : []),
        ...(plotted(c.get) ? [x.plotBefore] : []),
        ...(estate(c.get) || pays(c.get) ? ["Хөрөнгө шилжүүлэх, мөнгө авахад татвар төлөх эсэхээ татварын албанаас урьдчилж асуугаарай."] : []),
      ];
    },
    relies: ["L13589-9.2", "L13589-9.3", "L13589-11.2", "L13589-11.9", "L400-46.10", "L463-13.2.8", "L463-13.3", "L14410-10.1.1"],
  });

  // ───────── Хүлээлцэх, зардал ─────────
  const handover: Part = {
    questions: [
      askDate("handover", "Авах, өгөх зүйлсээ хэзээ хүлээлцэх вэ?", "Хүлээлцэх өдөр", { showIf: [when("way", EVEN, DIFF, ONE)], help: "Байр, байшингаас нүүж гарах, түлхүүр өгөх өдөр нь ч энэ. Аль хэдийн авчихсан бол гарын үсэг зурах өдрөө сонгоорой." }),
      askChoice("costs", "Нотариат, бүртгэл, тээврийн зардлыг хэн төлөх вэ?", "Зардал", [COST_SAME, COST_TAKER], { showIf: [when("way", EVEN, DIFF, ONE)] }),
    ],
    clauses(c) {
      if (sells(c.get)) return [];
      const out: ClauseSource[] = [];
      if (thingful(c.get)) {
        out.push({ key: "handover", text: `Хөрөнгийг эзэмшиж байгаа тал түүнийг авах талд ${dayMn(c.get("handover"))} ${estate(c.get) ? "түлхүүр, " : ""}бичиг баримт, дагалдах зүйлийн хамт хүлээлгэн өгнө. Талууд хөрөнгийг хамт шалгаж, ${c.att("act", "acc")} бөглөж, гарын үсэг зурна.`, law: ["192.1"] });
        if (estate(c.get)) out.push({ key: "vacate", text: `Байр, байшинд амьдарч байгаа боловч түүнийг авахгүй тал энэ өдрийг дуустал нүүж гарч, тэнд бүртгэлтэй хаягаа шилжүүлнэ.${s.stays?.(c.get) ? " Энэ нь насан туршдаа амьдрах эрхтэй хүнд хамаарахгүй." : ""}` });
        // Хуваахад гэнэтийн хохирлыг хэн хүлээхийг хууль тусгайлан заагаагүй. Хүлээлгэн өгснөөр эрсдэл шилжих нь худалдааны журамтай (247.1) адил
        out.push(
          { key: "risk", text: `Хүлээлгэн өгөхөөс өмнө хөрөнгө аль ч талын буруугүйгээр устаж, гэмтвэл талууд хохирлыг ${part(c.get)} хувааж хариуцах бөгөөд хуваарилалтаа бичгээр дахин тохиролцоно. Хүлээн авснаас хойших ийм хохирлыг хөрөнгийг авсан тал дангаараа хүлээнэ.` },
          { key: "bills", text: `Хүлээлгэн өгөх хүртэлх ашиглалтын зардлыг хөрөнгийг ашиглаж байсан тал, татвар, хураамжийг талууд ${part(c.get)} хувааж төлнө. Тэр хүртэл хөрөнгөөс олсон түрээс зэрэг орлогыг мөн ийнхүү хуваана. Хүлээн авснаас хойших орлогыг хөрөнгийг авсан тал авч, бүх зардлыг төлнө.`, law: ["108.5"] },
        );
      }
      out.push({ key: "costs", text: `Нотариат, улсын бүртгэл, хэмжилт, тээвэр зэрэг хуваарилалттай холбоотой зардлыг ${c.is("costs", COST_SAME) ? "талууд тэнцүү хувааж" : "тухайн хөрөнгийг авсан тал"} төлнө.` });
      return out;
    },
    attachments: (c): AttachmentSource[] =>
      !sells(c.get) && thingful(c.get)
        ? [
            {
              key: "act",
              title: "Хөрөнгө хүлээлцсэн акт",
              paragraphs: ["Энэ хуудсыг хөрөнгө хүлээлцэх өдөр бөглөнө."],
              items: [`Хүлээлцсэн өдөр: ${LINE}`, `Хүлээлгэн өгсөн, хүлээн авсан тал: ${LINE}`, `Жагсаалтын дагуу бүрэн эсэх: ${LINE}`, ...(estate(c.get) ? [`Цахилгаан, ус, дулааны тоолуурын заалт: ${LINE}`] : []), `Илэрсэн гэмтэл, дутуу зүйл: ${LINE}`, `Өгсөн түлхүүр, бичиг баримт: ${LINE}`],
              sign: signers(c),
            },
          ]
        : [],
    explain: (t) => (sells(t.get) ? [] : [`Авах, өгөх зүйлсээ ${t.get("handover") ? dayMn(t.get("handover")) : `${onDoc} бөглөсөн өдөр`} хүлээлцэнэ. Түүнээс хойших зардлыг авсан хүн нь өөрөө төлнө.`]),
    before: (c) => (!sells(c.get) && thingful(c.get) ? [`${c.att("act", "acc")} одоо бөглөхгүй. Хадгалаад, хүлээлцэх өдрөө бөглөж, гарын үсэг зураарай.`] : []),
  };

  // ───────── Зарж хуваах ─────────
  const sale: Part = {
    questions: [
      askMoney("minPrice", "Хамгийн багадаа хэдэн төгрөгөөр зарах вэ?", "Зарах доод үнэ", { example: "150 000 000", showIf: [when("way", SALE)], help: "Бүх зүйлийн нийт үнэ. Үүнээс доош зарах бол бүгд дахин зөвшөөрнө." }),
      askCount("saleMonths", "Хэдэн сарын дотор зарах вэ?", "Зарах хугацаа", { min: 1, max: 36, example: "6", showIf: [when("way", SALE)] }),
      askChoice("seller", "Зарах ажлыг хэн хөөцөлдөх вэ?", "Зарах ажлыг хариуцах хүн", [first, second, TOGETHER], { showIf: [when("way", SALE)], help: "Зар тавих, үзүүлэх, үнэ ярилцах ажил. Худалдах гэрээнд бүгд гарын үсэг зурна." }),
    ],
    clauses(c) {
      if (!sells(c.get)) return [];
      const [r, land] = [rest(c.get), estate(c.get)];
      const who = c.is("seller", TOGETHER) ? "Талууд" : by(c.get, "seller") === "a" ? c.A.N : c.B.N;
      return [
        { key: "sell", text: `Талууд хөрөнгийг хамтран худалдаж, орлогыг хуваана. Худалдах нийт үнэ ${mntWords(c.num("minPrice"))}өөс доошгүй байна. Үүнээс доош үнээр зөвхөн бүх талын бичгээр өгсөн зөвшөөрлөөр худалдана.`, law: s.law.sale(c) },
        { key: "saleTerm", text: `Талууд хөрөнгийг ${s.saleSince(c)} ${c.num("saleMonths")} сарын дотор худалдана.`, law: ["208.1"] },
        { key: "agent", text: `${who} хөрөнгийг зарлах, үзүүлэх, худалдан авагчтай үнэ тохиролцох ажлыг ${c.is("seller", TOGETHER) ? "хамтран хийнэ" : `хариуцаж, явцыг ${r.d} тухай бүр мэдэгдэнэ`}. Худалдах гэрээнд бүх тал өөрөө, эсхүл итгэмжлэл олгосон төлөөлөгчөөрөө дамжуулан гарын үсэг зурна.`, law: ["62.1", "62.3"] },
        { key: "firstBuy", text: `Худалдан авах санал ирвэл түүнийг хүлээн авсан тал үнэ, нөхцөлийг нь ${r.d} нэн даруй мэдэгдэнэ. Аль нэг тал мэдэгдсэнээс хойш 7 хоногийн дотор мөн тэр үнэ, нөхцөлөөр өөрөө авахаа бичгээр мэдэгдвэл хөрөнгийг түүнд худалдана.`, law: s.law.firstBuy(c) },
        ...(land ? [{ key: "saleNotary", text: "Үл хөдлөх эд хөрөнгө худалдах гэрээг нотариатаар гэрчлүүлж, өмчлөх эрхийн шилжилтийг улсын бүртгэлд бүртгүүлнэ.", law: ["109.2", "110.1"] }] : []),
        ...(any(c.get, HOUSE) ? [{ key: "saleLand", text: "Өмчилсөн газрыг зөвхөн Монгол Улсын иргэнд худалдана.", law: ["L346-27.1.3", "L346-28.1.1"] }] : []),
        ...(plotted(c.get) ? [{ key: "salePlot", text: "Газар эзэмших эрхийн гэрчилгээг зөвхөн Монгол Улсын иргэн, аж ахуйн нэгж, байгууллагад, эрх бүхий байгууллагын шийдвэрээр шилжүүлнэ.", law: ["L216-38.1", "L216-38.4"] }] : []),
        { key: "saleMoney", text: `Худалдсан үнээс эхлээд ${c.yes("saleDebt") ? `${s.saleDebt(c)}, дараа нь ` : ""}бүх талын зөвшөөрсөн худалдах зардлыг төлнө. Үлдсэн мөнгийг талууд ${part(c.get)} хуваана.`, law: s.law.sale(c) },
        { key: "salePay", text: `Талууд худалдах гэрээнд худалдан авагч ${c.yes("saleDebt") ? "өрийн төлбөрийг зээлдүүлэгчид, " : ""}тал бүрд ногдох мөнгийг тухайн талын дансанд шууд шилжүүлнэ гэж бичнэ. Үнэ нэг талын дансанд орвол тэр тал 3 хоногийн дотор ${r.d} ногдох мөнгийг шилжүүлнэ.` },
        ...(any(c.get, MONEY) ? [{ key: "saleCash", ...s.cash(c, "sale") }] : []),
        { key: "saleUse", text: `Худалдах хүртэл хөрөнгийг одоо ашиглаж байгаа тал үргэлжлүүлэн ашиглаж, арчилж, ашиглалтын зардлыг төлнө. Тэр тал худалдан авах хүнд үзүүлэхэд саад болохгүй. Татвар, зайлшгүй засварын зардлыг талууд ${part(c.get)} хувааж төлж, хөрөнгөөс олсон түрээс зэрэг орлогыг мөн ийнхүү хуваана.`, law: ["108.5"] },
        { key: "saleKeep", text: "Худалдах хүртэл аль ч тал хөрөнгийг болон түүн дэх өөрт ногдох хэсгээ бусад байдлаар шилжүүлэхгүй, барьцаалахгүй.", law: ["189.1"] },
        { key: "unsold", text: `Энэ хугацаанд худалдаж чадаагүй бол талууд үнэ, хугацааг бичгээр дахин тохиролцоно. ${s.unsold(c)}`, law: s.law.unsold(c) },
      ];
    },
    explain(t) {
      if (!sells(t.get)) return [];
      const r = t.is("seller", TOGETHER) ? "Бүгд хамт" : (by(t.get, "seller") === "a" ? t.a : t.b).N;
      return [`Бүгдийг ${t.num("saleMonths")} сарын дотор, нийт ${mnt(t.num("minPrice"))}өөс доошгүй үнээр зарна. Зарах ажлыг ${r === "Та" ? "та" : r.toLocaleLowerCase("mn")} хөөцөлдөнө.`, `Зарсан мөнгөнөөс ${t.yes("saleDebt") ? "өр, зардлаа" : "зардлаа"} хасаад, үлдсэнийг ${s.unequal(t.get) ? "хүн бүрд ногдох хувиар" : "тэнцүү"} хуваана.`, "Өөр хүн худалдаж авах санал тавибал хүн бүр 7 хоногийн дотор тэр үнээр нь өөрөө авах эрхтэй."];
    },
    warnings: (t) => (sells(t.get) ? [{ text: "Өөрөө очиж чадахгүй бол итгэмжлэлд хэдэн төгрөгөөс доош зарахгүй, мөнгийг аль дансанд авахыг тодорхой бичүүлээрэй. Төлөөлөгчийн хийсэн гэрээ танд шууд үүрэг болно.", law: "63.2" }] : []),
    before: (c) => (sells(c.get) && estate(c.get) ? [`Энэ ${doc.n} зарж хуваахаа тохирсон бичиг. Худалдан авах хүн олдвол тусад нь «Байр, газар худалдах гэрээ» хийж, нотариатаар заавал гэрчлүүлнэ.`] : []),
  };

  // ───────── Зөрчил ─────────
  // Гарын үсэг зурах өдрөө бүгдийг төлөх бол алданги тохирох шаардлагагүй
  const late: Part = {
    questions: penaltyQuestions("Мөнгө өгөх нь хоцорвол алданги тооцох уу?", "Хуулиар хоногт 0,5 хувиас ихгүй.").map((q) => (q.id === "penalty" ? { ...q, showIf: [when("settle", BY_DAY, MONTHLY)] } : q)),
    clauses(c) {
      if (!deferred(c.get)) return [];
      if (!c.yes("penalty")) return [{ key: "noPenalty", text: `Талууд энэ ${doc.ins} анз (торгууль, алданги) тохироогүй.`, law: ["232.7"] }];
      return [
        { key: "penalty", text: `${payer(c).N} мөнгийг хугацаанд нь төлөөгүй бол хоцорсон хоног тутамд хугацаа хэтэрсэн дүнгийн ${percent(c.get("penaltyRate"))} хувиар тооцсон алданги төлнө.`, law: ["232.3", "232.6"] },
        { key: "cap", text: "Алдангийн нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй.", law: ["232.4"] },
      ];
    },
    explain(t) {
      if (!deferred(t.get)) return [];
      if (!t.yes("penalty")) return ["Мөнгө хоцорсон ч алданги тооцохгүй. Харин учирсан хохирлыг нэхэж болно."];
      return [`${teller(t).N} мөнгөө хоцроовол хоног бүрд ${percent(t.get("penaltyRate"))} хувийн алданги төлнө. Хоцорсон ${mnt(1_000_000)} тутамд энэ нь хоногт ${mnt(Math.round(t.num("penaltyRate") * 10_000))}. Нийт алданги хоцорсон дүнгийн талаас хэтрэхгүй.`];
    },
    warnings(t) {
      if (!deferred(t.get)) return [];
      const mine = t.me(by(t.get, "payer"));
      if (t.yes("penalty")) return mine ? [{ text: "Алданги таны нөхцөлд хэт өндөр болсон бол шүүхээс багасгахыг хүсэж болно.", law: "232.8" }] : [];
      return mine ? [] : [{ text: "Алданги тохироогүй тул мөнгө хоцорсон ч алданги шаардах эрхгүй. Харин учирсан хохирлоо нотолж нэхэмжилж болно.", law: "232.7" }];
    },
  };

  const fault: Part = {
    clauses(c) {
      const [crowd, r] = [many(c.get), rest(c.get)];
      const leave = `${doc.abl} татгалзаж`;
      return [
        { key: "breach", text: `Аль нэг тал үүргээ зөрчвөл ${r.n} бичгээр нэмэлт хугацаа тогтоож өгнө. Энэ хугацаанд ч биелүүлээгүй бол ${crowd ? "бусад тал хамтран" : "нэмэлт хугацаа өгсөн тал"} ${leave}, учирсан хохирлоо шаардах эрхтэй. Ялимгүй зөрчилд энэ эрх үүсэхгүй. Хуульд заасан тохиолдолд нэмэлт хугацаа өгөхгүй байж болно.`, law: [...(crowd ? ["204.3"] : []), "225.1", "225.4.1", "226.1", "227.1"] },
        { key: "undo", text: `${capital(doc.abl)} татгалзах бол энэ тухай ${crowd ? "үүргээ зөрчсөн талд" : "нөгөө талдаа"} бичгээр мэдэгдэнэ. ${capital(doc.abl)} татгалзвал талууд бие биеэсээ авсан зүйлээ буцааж өгнө.${estate(c.get) && !sells(c.get) ? " Улсын бүртгэлд орсон өөрчлөлтийг талууд хамтран буцааж бүртгүүлнэ." : ""}`, law: ["204.1", "205.1"] },
        ...(deferred(c.get) || sells(c.get) ? [{ key: "death", text: `Аль нэг тал нас барвал энэ ${doc.ins} олж авсан эрх нь түүний өвлөгчид шилжих бөгөөд өвлөгч нь өвлөн авсан өвийн хэмжээгээр үүргийг нь хүлээнэ.`, law: ["515.1", "515.2"] }] : []),
        { key: "damage", text: `Үүргээ зөрчсөн тал ${r.d} учруулсан хохирлыг, тухайлбал бодит хохирол, олох ёстой байсан орлогыг нөхөн төлнө.`, law: ["219.1", "227.3", "229.1"] },
        { key: "force", text: `Үүргээ биелүүлэх хугацаа хэтрэхэд хүргэсэн нөхцөл байдал нь тухайн талын гэм буруугаас болоогүй бол түүнийг хугацаа хэтрүүлсэн гэж үзэхгүй. Ийм нөхцөл үүссэн тал ${r.d} нэн даруй мэдэгдэнэ.`, law: ["222.2"] },
      ];
    },
    explain: (t) => [`Аль нэг хүн үүргээ зөрчвөл эхлээд бичгээр нэмэлт хугацаа өгнө. Тэр хугацаанд ч биелүүлэхгүй бол ${many(t.get) ? "бусад нь хамтдаа" : "нөгөө тал"} ${doc.abl} татгалзаж, хохирлоо нэхэж болно.`],
  };

  /** Гурав ба түүнээс олон хүнтэй бол «бусад талд» */
  const contact: Extra = { ...CONTACT, clause: (c) => `Аль нэг тал хаяг, утас, дансны дугаараа өөрчилбөл ${rest(c.get).d} нэн даруй бичгээр эсхүл мессежээр мэдэгдэнэ.` };

  const firstOffer: Extra = {
    option: "Байр, газраа хожим зарвал эхлээд бие биедээ санал болгоно",
    key: "firstOffer",
    clause: (c) => `Энэ ${doc.ins} авсан үл хөдлөх эд хөрөнгөө худалдах тал эхлээд ${rest(c.get).d} үнэ, нөхцөлөө бичгээр санал болгоно. 30 хоногийн дотор зөвшөөрсөн хариу ирээгүй бол санал болгосноос багагүй үнээр бусдад худалдаж болно. Энэ заалт ${doc.acc} байгуулснаас хойш таван жил үйлчилнэ.`,
    law: ["270.1", "270.2"],
    explain: (t) => `Авсан байр, газраа 5 жилийн дотор зарах хүн эхлээд ${many(t.get) ? "бусаддаа" : "нөгөө хүндээ"} санал болгож, 30 хоног хүлээнэ.`,
  };

  /** Хоёроос олон тал, нотариат, улсын бүртгэлд өгөх хувь аль ч тохиолдолд багтана */
  const copies = `Энэ ${doc.acc} тал бүрд нэг хувь ноогдохоор үйлдэж, хувь бүрд нь бүх тал гарын үсэг зурна. Нотариатч, улсын бүртгэлийн байгууллагад өгөх шаардлагатай бол нэмэлт хувь үйлдэнэ. Бүх хувь адил хүчинтэй.`;

  return { names, copies, first, second, rest, part, signers, contact, firstOffer, people, children, way, list, settlement, table, schedule, transfer, handover, sale, late, fault, more: (c: { get: Get }) => names(c.get).slice(2) };
}
