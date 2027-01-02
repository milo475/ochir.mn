import { YES, equalParts, penaltyQuestions } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askCount, askDate, askYesNo, when, type Ctx, type Part, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { YOU, capital, otherWord, word, type Said } from "@/lib/bichuuleh/kit/words";
import { byDayMn, dayMn, mnt, mntWords, percent } from "@/lib/bichuuleh/text";
import type { Extra } from "@/lib/bichuuleh/kit/parts";
import type { ClauseSource, DraftQuestion, PrivateField } from "@/lib/bichuuleh/types";

/**
 * Өмнөх гэрээ, болсон явдалтай холбоотой дөрвөн бичгийн (amend, terminate, settlement, compensation) нийтлэг хэсэг.
 *  - Өмнөх гэрээний нэр, огноо, талуудын үүрэг нь хувийн талбар: сервер рүү очихгүй.
 *  - Хэн мөнгө төлөх нь хариултаас хамаардаг тул kit/parts.ts-ийн payment (төлөгч нь тогтмол, дүнг нь өөрөө асуудаг) тохирохгүй.
 *  - Гэрээний өөрчлөлт, дуусгаврын хэлбэрийг Иргэний хуульд тусад нь заагаагүй. Хуулиар бүртгүүлэх, гэрчлүүлэх хэлцэл бүртгүүлж,
 *    гэрчлүүлснээр хийгдсэнд тооцогдоно (43.2.3); бүртгэлтэй гэрээний өөрчлөлт, цуцлалтыг нотариат тусдаа үйлдлээр гэрчилнэ (L400-46.8),
 *    улсын бүртгэлд өөрчлөлт оруулна (L13589-15.5).
 */
export type Get = (id: string) => string | undefined;
export type Side = "a" | "b";
type Cond = NonNullable<DraftQuestion["showIf"]>;
export const flip = (k: Side): Side => (k === "a" ? "b" : "a");

// ───────────────────────── Талууд ─────────────────────────

/** Хоёр тал тэгш эрхтэй бичигт: аль нь ч байж болно, хөдөлмөрийн гэрээнд л дүр нь тогтмол */
export const FIRST = "Нэгдүгээр тал (хөдөлмөрийн гэрээ бол ажил олгогч)";
export const SECOND = "Хоёрдугаар тал (хөдөлмөрийн гэрээ бол ажилтан)";
export const PARTIES = { a: "Нэгдүгээр тал", b: "Хоёрдугаар тал" };
export const WHICH = { a: FIRST, b: SECOND, label: "Та энэ бичигт аль тал нь болох вэ?", help: "Аль нь ч байж болно, эрх нь ижил. Харин хөдөлмөрийн гэрээ бол ажил олгогч нь Нэгдүгээр тал, ажилтан нь Хоёрдугаар тал байна." };

/** Маргаан, хохирлын бичигт дүр нь тогтмол: шаардаж байгаа тал нь эхэнд, хохирсон нь хоёрдугаарт */
export const CLAIMING = "Би шаардаж, нэхэж байгаа";
export const CLAIMED = "Надаас шаардаж, нэхэж байгаа";
export const CAUSED = "Би хохирлыг төлнө";
export const HARMED = "Би хохирсон, надад төлнө";
const B_SIDES = [SECOND, CLAIMED, HARMED];

/** Гэрээний бичвэрт талын нэр */
export const role = (c: Ctx, k: Side): Said => (k === "a" ? c.A : c.B);
const THE_OTHER = otherWord("Нөгөө тал");
/** Тайлбарт: уншиж байгаа хүнд «та», нөгөөд нь «нөгөө тал» */
export const who = (t: Tell, k: Side): Said => (t.me(k) ? YOU : THE_OTHER);
/** «Та» гэсэн үгийг өгүүлбэрийн дунд */
export const mid = (x: Said) => (x === YOU ? "та" : x.n);

export const ME = "Би";
export const THEM = "Нөгөө тал";
export const EVEN = "Хоёулаа тэнцүү";
export const mySide = (get: Get): Side => (B_SIDES.includes(get("side") ?? "") ? "b" : "a");
/** «Би», «Нөгөө тал» → гэрээний тал; «Хоёулаа», хоосон бол null */
export const sideOf = (get: Get, id: string): Side | null => (get(id) === ME ? mySide(get) : get(id) === THEM ? flip(mySide(get)) : null);

// ───────────────────────── Өмнөх гэрээ ─────────────────────────

export const CIVIL = "Түрээс, зээл, худалдаа, үйлчилгээ зэрэг гэрээ";
export const LABOUR = "Ажил олгогч, ажилтны хөдөлмөрийн гэрээ";
export const FAMILY = "Гэрлэгчид, эцэг эхийн хоорондын гэрээ";
export const labour = (get: Get) => get("kind") === LABOUR;

/** Хоёроос олон талтай гэрээ: бүх тал зөвшөөрөх ёстой тул хоёр талын загвар тохирохгүй */
export const MANY = "Гэрээ хоёроос олон талтай";

export const PLAIN = "Бичгээр хийж, гарын үсэг зурсан";
export const NOTARY = "Нотариатаар гэрчлүүлсэн";
export const REGISTERED = "Улсын бүртгэлд бүртгүүлсэн";
export const ORAL = "Амаар, эсвэл мессежээр тохирсон";

const FIELDS: PrivateField[] = [
  { key: "mainName", label: "Хуучин гэрээний нэр", placeholder: "Ж: Орон сууц түрээслэх гэрээ" },
  { key: "mainDate", label: "Хуучин гэрээг хийсэн өдөр", placeholder: "Ж: 2026 оны 3 дугаар сарын 15" },
  { key: "mainNo", label: "Хуучин гэрээний дугаар", placeholder: "Дугааргүй бол «дугааргүй» гэж бичнэ" },
  { key: "mainThing", label: "Хуучин гэрээ юуны тухай вэ?", placeholder: "Ж: БЗД, 4 дүгээр хороо, 12-45 тоот 2 өрөө байр" },
  { key: "roleA", label: "Хуучин гэрээнд Нэгдүгээр тал хэн гэж бичигдсэн бэ?", placeholder: "Ж: түрээслүүлэгч" },
  { key: "roleB", label: "Хуучин гэрээнд Хоёрдугаар тал хэн гэж бичигдсэн бэ?", placeholder: "Ж: түрээслэгч" },
];
const LABOUR_FIELDS: PrivateField[] = [
  { key: "mainDate", label: "Хөдөлмөрийн гэрээг байгуулсан өдөр", placeholder: "Ж: 2025 оны 9 дүгээр сарын 1" },
  { key: "mainNo", label: "Хөдөлмөрийн гэрээний дугаар", placeholder: "Дугааргүй бол «дугааргүй» гэж бичнэ" },
  { key: "mainThing", label: "Ажилтны албан тушаал, ажлын байр", placeholder: "Ж: худалдааны зөвлөх" },
];
/** Өмнөх гэрээг таних мэдээлэл. `acc` — «дараах гэрээг», `d` — «дараах гэрээнд»; `does` — «харилцан тохиролцож дуусгавар болгоно» */
export const mainContract = (form: "acc" | "d", does: string): Part => ({
  fields: (a) => (a.kind === LABOUR ? LABOUR_FIELDS : FIELDS),
  clauses(c) {
    const x = word("гэрээ")[form];
    const known = `байгуулсан өдөр: ${c.field("mainDate")}, дугаар: ${c.field("mainNo")}`;
    if (labour(c.get))
      return [
        { key: "names", text: "Энэ тохиролцоонд Нэгдүгээр талыг Ажил олгогч, Хоёрдугаар талыг Ажилтан гэнэ." },
        { key: "main", text: `Талууд өөрсдийн хооронд байгуулсан дараах хөдөлмөрийн ${x} (цаашид «Үндсэн гэрээ» гэх) ${does}: ${known}, ажлын байр: ${c.field("mainThing")}.`, law: [form === "d" ? "HT-52.1" : "HT-78.1.1"] },
        WHOLE,
      ];
    return [
      { key: "main", text: `Талууд өөрсдийн хооронд байгуулсан дараах ${x} (цаашид «Үндсэн гэрээ» гэх) ${does}: ${c.field("mainName")}, ${known}, гэрээний зүйл: ${c.field("mainThing")}.`, law: ["189.1"] },
      { key: "mainRoles", text: `Үндсэн гэрээнд ${c.A.N} нь ${c.field("roleA")}, ${c.B.N} нь ${c.field("roleB")} байна.` },
      WHOLE,
    ];
  },
});
const WHOLE: ClauseSource = { key: "mainWhole", text: "Үндсэн гэрээ гэдэгт түүний хавсралт болон талуудын өмнө нь хийсэн нэмэлт, өөрчлөлт хамаарна." };

/** Нотариатаар гэрчлүүлсэн, улсын бүртгэлд бүртгүүлсэн гэрээ: ижил хэлбэр, зардал */
export const FORM_QUESTIONS = (regLabel: string): DraftQuestion[] => [
  askCount("regDays", regLabel, "Бүртгүүлэх хоног", { unit: "хоног", min: 1, max: 60, example: "10", showIf: [when("form", REGISTERED)] }),
  askChoice("costs", "Нотариат, бүртгэлийн зардлыг хэн төлөх вэ?", "Бүртгэлийн зардал", [ME, THEM, EVEN], { showIf: [when("form", NOTARY, REGISTERED)] }),
];
export const formCosts = (c: Ctx): ClauseSource => {
  const k = sideOf(c.get, "costs");
  const what = c.is("form", REGISTERED) ? "Нотариатын болон улсын бүртгэлийн" : "Нотариатын";
  return { key: "costs", text: k ? `${what} зардлыг ${role(c, k).N} төлнө.` : `${what} зардлыг талууд тэнцүү хуваан төлнө.` };
};
/** Гэрчлүүлэх, бүртгүүлэхэд бэлтгэх зүйлс */
export const FORM_BEFORE = {
  notary: "Нотариат дээр хоёулаа хамт, иргэний үнэмлэх, хуучин гэрээний эх хувьтайгаа очоорой. Нотариатад үлдэх хувийг нэмж хэвлээрэй.",
  registry: "Улсын бүртгэлд ямар баримт авчрахыг урьдчилж асуугаад, хуучин гэрээний эх хувь, иргэний үнэмлэхээ авч очоорой. Хуучин гэрээг нотариатаар гэрчлүүлж байсан бол эхлээд нотариатад хоёулаа хамт очно.",
  family: "Байр, газар гэр бүлийн дундын өмч бол гэр бүлийн насанд хүрсэн гишүүдийн нотариатаар гэрчлүүлсэн зөвшөөрөл хэрэгтэй эсэхийг нотариатаас тодруулаарай.",
};

/** Байгууллагыг төлөөлж гарын үсэг зурах хүн: захирал эсвэл итгэмжлэлтэй хүн */
export const SIGNER = "Нөгөө тал байгууллага бол гарын үсэг зурж байгаа хүн нь захирал нь мөн үү, эсвэл итгэмжлэлтэй юү гэдгийг шалгаарай.";

/** Хувь: хоёроос олон хүн гарын үсэг зурах, нотариат, бүртгэл, шүүхэд өгөх тохиолдолд ч үнэн байх нэг бичвэр */
export const copies = (doc: "тохиролцоо" | "гэрээ", where: string): ClauseSource => ({
  key: "copies",
  text: `Энэ ${word(doc).acc} гарын үсэг зурсан хүн бүрд нэг хувь үлдэхээр үйлдэнэ. ${where} өгөх шаардлагатай бол тэдгээрт зориулж хувь нэмнэ. Хувь бүрд бүгд гарын үсэг зурах бөгөөд бүх хувь адил хүчинтэй.`,
  law: ["42.7"],
});

/** Ерөнхий жагсаалтад «хоёр хувь» гэдэг: 18 хүрээгүй хүний хууль ёсны төлөөлөгч хамт зурах бичигт нөхнө */
export const GUARDIAN_COPY = "Хууль ёсны төлөөлөгчид үлдэх хувийг нэмж хэвлээрэй.";

/** Маргаж, салж байгаа талуудад: өвөрмөц бичвэртэй нэмэлт заалт */
export const NO_SLANDER: Extra = {
  option: "Бие биеийнхээ талаар худал мэдээ тараахгүй",
  key: "slander",
  clause: () => "Талууд бие биеийнхээ нэр төр, ажил хэргийн нэр хүндийг гутаасан худал мэдээ тараахгүй.",
  law: ["21.2"],
  explain: () => "Хоёулаа бие биеийнхээ талаар худал мэдээ тараахгүй.",
};
/** Мөнгө төлж, эвлэрсэн нь гэм буруугийн талаарх мэдүүлэг биш */
export const noAdmission = (doc: MoneySpec["doc"]): Extra => ({
  option: "Гарын үсэг зурсныг буруугаа хүлээсэн гэж үзэхгүй",
  key: "admission",
  clause: () => `Энэ ${word(doc).acc} байгуулсан нь аль нэг тал буруугаа хүлээн зөвшөөрсөн гэсэн үг биш.`,
  explain: () => "Гарын үсэг зурсан нь хэн нэг нь буруугаа хүлээсэн гэсэн үг биш гэж тохирно.",
});
export const silent = (doc: MoneySpec["doc"]): Extra => ({
  option: "Тохирсон нөхцөлөө бусдад хэлэхгүй",
  key: "silent",
  clause: () => `Талууд энэ ${word(doc).g} нөхцөлийг нөгөө талын бичгээр өгсөн зөвшөөрөлгүйгээр бусдад задруулахгүй. Шүүх, даатгагч, эрх бүхий байгууллага, мэргэжлийн зөвлөгөө өгөх этгээдэд өгөх мэдээлэл үүнд хамаарахгүй.`,
  law: ["189.1"],
  explain: () => "Юу тохирсноо бусдад зөвшөөрөлгүй хэлэхгүй. Шүүх, даатгал, төрийн байгууллагад хэлж болно.",
});

// ───────────────────────── Мөнгө төлөх ─────────────────────────

export const NOBODY = "Хэн ч мөнгө төлөхгүй";
export const I_PAY = "Би нөгөө талд төлнө";
export const THEY_PAY = "Нөгөө тал надад төлнө";
/** Мөнгө төлөх тал нь асуултын хариултаар тогтоогддог бичигт (`owe`) */
export const owes = (get: Get) => get("owe") === I_PAY || get("owe") === THEY_PAY;
export const payer = (get: Get): Side => (get("owe") === I_PAY ? mySide(get) : flip(mySide(get)));

export const PAY_SIGN = "Гарын үсэг зурах өдөр бүгдийг";
export const PAY_BY = "Тодорхой өдөр гэхэд бүгдийг";
export const PAY_PARTS = "Сар бүр хувааж";
export const PAY_DONE = "Аль хэдийн бүгдийг төлсөн";
/** `sum`, `pay` … асуултын жишээ хариу */
export const PAY_SAMPLE = { pay: PAY_PARTS, payBy: "2027-04-30", parts: "4", firstPay: "2027-02-25", faster: YES, penalty: YES, penaltyRate: "0.1" };

export interface MoneySpec {
  doc: "тохиролцоо" | "гэрээ";
  payer(get: Get): Side;
  /** Одоо төлөх нийт дүн */
  sum(get: Get): number;
  /** «тооцооны зөрүү» — жижиг үсгээр, сүүлийн үг нь words.ts-ийн хүснэгтэд байна */
  what(get: Get): string;
  /** Нийт дүнгийн заалт: үндэслэл нь төрөл бүрд өөр */
  total(c: Ctx, P: Said, R: Said, sum: string): ClauseSource;
  /** Дүнд багтсан хүү: үүнээс анз тооцохгүй (222.6), төлсөн мөнгө эхлээд үндсэн өрт орно (216.4) */
  interest?(get: Get): number;
  /** Төлөх мөнгө байгаа үед л асууж, заалт гаргах. `skip` — showIf-ээр илэрхийлэх боломжгүй нөхцөл */
  when?: { ask: Cond; on(get: Get): boolean; skip?(get: Get): boolean };
  /** Хувааж төлж болох эсэх */
  help?: string;
}
/** Хэзээ, яаж төлөх, хуваарь, данс, алданги. Төлөгч, дүн нь хариултаас хамаарна */
export function money(s: MoneySpec): Part {
  const doc = word(s.doc);
  const ask = s.when?.ask ?? [];
  const on = (get: Get) => s.when?.on(get) ?? true;
  const later = [...ask, when("pay", PAY_SIGN, PAY_BY, PAY_PARTS)];
  const split = [...ask, when("pay", PAY_PARTS)];
  const plan = (get: Get) => equalParts(s.sum(get), Math.max(1, Number(get("parts")) || 0), get("firstPay") ?? "");
  const [askPenalty, askRate] = penaltyQuestions("Мөнгөө хугацаанд нь төлөхгүй бол алданги тооцох уу?", "Хуулиар хоногт 0,5 хувиас ихгүй.") as [DraftQuestion, DraftQuestion];
  return {
    questions: [
      askChoice("pay", "Мөнгийг яаж төлөх вэ?", "Төлөх хэлбэр", [PAY_SIGN, PAY_BY, PAY_PARTS, PAY_DONE], { ...(ask.length ? { showIf: ask } : {}), ...(s.when?.skip ? { skip: s.when.skip } : {}), ...(s.help ? { help: s.help } : {}) }),
      askDate("payBy", "Ямар өдрийн дотор төлөх вэ?", "Төлөх өдөр", { showIf: [...ask, when("pay", PAY_BY)] }),
      askCount("parts", "Хэдэн сар хувааж төлөх вэ?", "Хуваах тоо", { unit: "удаа", min: 2, max: 60, example: "4", help: "Сар бүр нэг удаа, тэнцүү хувааж төлнө.", showIf: split }),
      askDate("firstPay", "Эхний хуваарьт төлбөрийг хэзээ төлөх вэ?", "Эхний төлөлтийн өдөр", { showIf: split }),
      askYesNo("faster", "Хоёр удаа дараалан төлөхгүй бол үлдсэн бүх мөнгийг шууд нэхэж болох уу?", "Үлдсэнийг шууд нэхэх", { help: "«Үгүй» бол зөвхөн хугацаа нь болсон төлбөрийг л нэхнэ.", showIf: split }),
      { ...askPenalty, showIf: later },
      { ...askRate, showIf: [...later, ...(askRate.showIf ?? [])] },
    ],
    check(a) {
      const get: Get = (k) => a[k];
      if (a.pay === PAY_PARTS && s.sum(get) < 1000 * Number(a.parts)) return { id: "parts", message: "Хуваах тоо хэт олон байна. Нэг удаагийн төлбөр 1 000 төгрөгөөс багагүй байх хэрэгтэй." };
      return null;
    },
    fields: (a, c) => (on((k) => a[k]) && a.pay !== PAY_DONE ? [{ key: "payAccount", label: `${role(c, flip(s.payer((k) => a[k]))).G} данс (мөнгө авах)`, placeholder: "Банк, дансны дугаар" }] : []),
    clauses(c) {
      if (!on(c.get)) return [];
      const [P, R, sum] = [role(c, s.payer(c.get)), role(c, flip(s.payer(c.get))), s.sum(c.get)];
      const interest = s.interest?.(c.get) ?? 0;
      const out: ClauseSource[] = [s.total(c, P, R, mntWords(sum))];
      if (c.is("pay", PAY_DONE)) return [...out, { key: "paid", text: `${P.N} энэ мөнгийг энэ ${doc.d} гарын үсэг зурахаас өмнө бүрэн төлсөн бөгөөд ${R.N} хүлээн авснаа баталж байна.`, law: ["236.1.1", "236.3"] }];
      if (c.is("pay", PAY_SIGN)) out.push({ key: "payFull", text: `${P.N} энэ мөнгийг энэ ${doc.d} гарын үсэг зурах өдөр бүрэн төлнө.`, law: ["208.1"] });
      if (c.is("pay", PAY_BY)) out.push({ key: "payFull", text: `${P.N} энэ мөнгийг ${byDayMn(c.get("payBy"))} бүрэн төлнө.`, law: ["208.1"] });
      if (c.is("pay", PAY_PARTS))
        out.push(
          { key: "payParts", text: `${P.N} энэ мөнгийг сар бүр, нийт ${c.get("parts")} удаа хувааж төлнө. Эхний төлөлтийг ${dayMn(c.get("firstPay"))} хийнэ. Төлөх өдөр, дүнг энэ ${doc.g} ${c.att("schedule", "d")} заасан хуваариар тогтооно.`, law: ["213.1"] },
          { key: "payEarly", text: `Хувааж төлсний төлөө хүү, нэмэлт төлбөр тооцохгүй. ${P.N} үлдэгдлээ хугацаанаас нь өмнө төлж болно.`, law: ["208.5"] },
          c.yes("faster")
            ? { key: "faster", text: `${P.N} хуваарьт төлбөрийг хоёр удаа дараалан төлөөгүй бол ${R.N} үлдсэн төлбөрийг бүхэлд нь нэг дор төлөхийг бичгээр шаардах эрхтэй. ${P.N} шаардлага хүлээн авснаас хойш 10 хоногийн дотор төлнө.`, law: ["189.1"] }
            : { key: "faster", text: `Хуваарьт төлбөр хоцорсон ч ${R.N} хугацаа нь болоогүй төлбөрийг урьдчилан шаардахгүй. Хуульд заасан тохиолдол үүнд хамаарахгүй.`, law: ["208.4", "208.6"] },
        );
      out.push({ key: "payAccount", text: `Мөнгийг ${R.g} дараах дансанд шилжүүлнэ: ${c.field("payAccount")}. Бэлнээр төлсөн бол ${R.N} мөнгө авснаа бичгээр баталж өгнө.`, law: ["236.3"] });
      if (!c.yes("penalty")) out.push({ key: "noPenalty", text: `Талууд энэ ${doc.ins} анз (торгууль, алданги) тохироогүй.`, law: ["232.7"] });
      else
        out.push(
          { key: "penalty", text: `${P.N} мөнгөө хугацаанд нь төлөөгүй бол хоцорсон хоног тутамд хугацаа хэтэрсэн дүнгийн ${percent(c.get("penaltyRate"))} хувиар тооцсон алданги төлнө.`, law: ["232.3", "232.6"] },
          ...(interest ? [{ key: "noDouble", text: `Нийт дүнд багтсан ${mntWords(interest)}ийн хүүгээс алданги тооцохгүй. Төлсөн мөнгөөр эхлээд үндсэн өрийг, дараа нь хүүг төлснөөр тооцно.`, law: ["222.6", "216.4"] }] : []),
          { key: "cap", text: "Алдангийн нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй.", law: ["232.4"] },
        );
      return out;
    },
    attachments: (c) =>
      on(c.get) && c.is("pay", PAY_PARTS)
        ? [{ key: "schedule", title: "Төлбөрийн хуваарь", paragraphs: [`${capital(word(s.what(c.get)).n)} нийт ${mnt(s.sum(c.get))}. ${role(c, s.payer(c.get)).N} дараах хуваариар төлнө.`], items: plan(c.get).map((r) => `${dayMn(r.date)}: ${mnt(r.amount)}`), sign: ["a", "b"] }]
        : [],
    explain(t) {
      if (!on(t.get)) return [];
      const [P, R] = [who(t, s.payer(t.get)), who(t, flip(s.payer(t.get)))];
      const due = `${P.N} ${R.d} ${mnt(s.sum(t.get))}ийг`;
      if (t.is("pay", PAY_DONE)) return [`${P.N} ${R.d} ${mnt(s.sum(t.get))} төлсөн. Энэ бичиг мөнгө бүрэн төлөгдсөнийг баталж өгнө.`];
      const out: string[] = [];
      if (t.is("pay", PAY_SIGN)) out.push(`${due} гарын үсэг зурах өдрөө бүтнээр нь төлнө.`);
      if (t.is("pay", PAY_BY)) out.push(t.get("payBy") ? `${due} ${byDayMn(t.get("payBy"))} бүтнээр нь төлнө.` : `${due} бичгийн хоосон зайд заасан өдөр гэхэд бүтнээр нь төлнө.`);
      if (t.is("pay", PAY_PARTS)) {
        const items = plan(t.get);
        const [first, last] = [items[0]!, items.at(-1)!];
        out.push(`${due} сар бүр ${mnt(first.amount)}${last.amount === first.amount ? "" : `, хамгийн сүүлд ${mnt(last.amount)}`}, нийт ${items.length} удаа хувааж төлнө.${first.date ? ` Эхний төлөлт ${dayMn(first.date)}, сүүлийнх ${dayMn(last.date)} болно.` : " Эхний төлөх өдрийг бичиг дээр бөглөнө."}`);
        out.push(t.yes("faster") ? `Хоёр удаа дараалан төлөхгүй бол ${mid(R)} үлдсэн бүх мөнгийг нэг дор нэхэж болно.` : "Төлбөр хоцорсон ч зөвхөн хугацаа нь болсон хэсгийг нэхнэ, үлдсэнийг урьдчилж нэхэхгүй.");
      }
      out.push(t.yes("penalty") ? `Хоцорвол хоног бүрд ${percent(t.get("penaltyRate"))} хувийн алданги төлнө. Хоцорсон ${mnt(1_000_000)} тутамд энэ нь хоногт ${mnt(Math.round(t.num("penaltyRate") * 10_000))}. Нийт алданги хоцорсон дүнгийн талаас хэтрэхгүй.${s.interest?.(t.get) ? " Хүүн дээр алданги бодохгүй." : ""}` : "Мөнгө хоцорсон ч алданги тооцохгүй. Харин хоцорсноос учирсан хохирлыг нэхэж болно.");
      return out;
    },
    warnings(t) {
      if (!on(t.get)) return [];
      const mine = t.me(s.payer(t.get));
      if (t.is("pay", PAY_DONE)) return mine ? [] : [{ text: "Мөнгө бүрэн орсныг дансаа шалгаж баталсны дараа л гарын үсэг зураарай. Энэ бичиг мөнгө авсны баримт болно.", law: "236.3" }];
      return mine
        ? [
            { text: "Мөнгөө дансаар шилжүүлж, гүйлгээний утгад юуны төлбөр болохыг бичээрэй. Бэлнээр өгвөл хүлээн авсан баримтыг заавал аваарай.", law: "236.3" },
            ...(t.yes("penalty") ? [{ text: "Алданги таны нөхцөлд хэт өндөр болсон бол шүүхээс багасгахыг хүсэж болно.", law: "232.8" }] : []),
          ]
        : [
            { text: "Мөнгө дансанд тань орсныг өөрөө шалгаарай. Гүйлгээний зураг мөнгө орсныг баталдаггүй." },
            ...(t.is("pay", PAY_PARTS) ? [{ text: "Сүүлийн төлбөрөө авсан баримтад өмнө нь дутуу төлснийг бичээгүй бол бүгдийг төлсөн гэж үзнэ. Дутуу байвал баримтад заавал тэмдэглээрэй.", law: "236.5" }] : []),
            ...(t.yes("penalty") ? [] : [{ text: "Алданги тохироогүй тул нөгөө тал хоцорсон ч та алданги шаардах эрхгүй. Харин учирсан хохирлоо нотолж нэхэмжилж болно.", law: "232.7" }]),
          ];
    },
  };
}

/** Нотариатаар гэрчлүүлж, үл маргах журмаар төлөхийг зөвшөөрөх (L400-45.1, IHSH-184). Зөвхөн хожим төлөх мөнгөнд асууна */
export function undisputed(s: { doc: MoneySpec["doc"]; payer(get: Get): Side; ask?: Cond }): Part {
  const doc = word(s.doc);
  return {
    questions: [
      askYesNo("notary", "Нотариатаар гэрчлүүлж, маргахгүйгээр төлөхөөр тохирох уу?", "Маргахгүйгээр төлөх нөхцөл", {
        showIf: [...(s.ask ?? []), when("pay", PAY_BY, PAY_PARTS)],
        help: "Хугацаандаа төлөхгүй бол шинээр нэхэмжлэл гаргахгүйгээр төлүүлэх зам нээгдэнэ. Нотариатын зардал гарна.",
      }),
    ],
    clauses(c) {
      if (!c.yes("notary")) return [];
      const [P, R] = [role(c, s.payer(c.get)), role(c, flip(s.payer(c.get)))];
      return [
        { key: "notary", text: `Талууд энэ ${doc.acc} нотариатаар гэрчлүүлнэ. ${P.N} энэ ${doc.d} дүн, хугацааг нь заасан мөнгийг үл маргах журмаар, өөрөөр хэлбэл шүүхэд нэхэмжлэл гаргуулахгүйгээр төлөхийг зөвшөөрнө.`, law: ["L400-45.1", "IHSH-184.1"] },
        { key: "sheet", text: `${P.N} мөнгөө хугацаанд нь төлөөгүй бол ${R.N} нотариатын мэдэгдэх хуудас үйлдүүлж, шүүхээр баталгаажуулан гүйцэтгүүлэх эрхтэй.`, law: ["L400-45.1", "IHSH-184.2"] },
        { key: "notaryCost", text: `${capital(doc.acc)} гэрчлүүлэх зардлыг талууд тэнцүү хуваан төлнө.` },
      ];
    },
    explain: (t) => (t.yes("notary") ? [`${capital(doc.acc)} нотариатаар гэрчлүүлнэ. Үл маргах журмаар төлнө гэдэг нь мөнгө хугацаандаа төлөгдөхгүй бол шүүхэд нэхэмжлэл гаргахгүйгээр, нотариатын мэдэгдэх хуудсыг шүүхээр баталгаажуулж, албадан гаргуулж болно гэсэн үг.`] : []),
    before: (c) => (c.yes("notary") ? ["Гарын үсгээ нотариатчийн дэргэд зурна. Хоёулаа иргэний үнэмлэхтэйгээ хамт очоорой."] : []),
    relies: ["IHSH-3.1", "L400-45.2", "L400-45.5"],
  };
}
