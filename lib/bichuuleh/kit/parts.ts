import { YES, equalParts, penaltyQuestions, rows } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askCount, askDate, askMany, askMoney, askYesNo, when, type Ctx, type Part, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { capital, word } from "@/lib/bichuuleh/kit/words";
import { BLANK_DATE, LINE, byDayNo, dayMn, fromDayMn, lastDay, mnt, mntWords, percent, untilDayMn } from "@/lib/bichuuleh/text";
import type { Answers, AttachmentSource, ClauseSource, DraftQuestion, Note, PrivateField } from "@/lib/bichuuleh/types";

/**
 * Бэлэн хэсгүүд: олон гэрээнд ижил утгаар давтагддаг сэдэв. Гэрээний файл зөвхөн өөрийн онцлогоо бичиж, бусдыг эндээс авна.
 * Заалт бүрийн `law` нь албан эх бичвэртэй тулгагдсан байх ёстой (lib/laws/cited.json).
 */
type Side = "a" | "b";
const flip = (k: Side): Side => (k === "a" ? "b" : "a");
type Get = (id: string) => string | undefined;
/** Хариултаас хамаарч өөрчлөгдөх үг: «барааны үнэ» / «малын үнэ». Асуултын бичвэрт хариу мэдэгдэхгүй тул анхдагч нь гарна */
export type Say = string | ((get: Get) => string);
const say = (x: Say, get: Get = () => undefined): string => (typeof x === "function" ? x(get) : x);
const role = (c: Ctx, k: Side) => (k === "a" ? c.A : c.B);
const teller = (t: Tell, k: Side) => (k === "a" ? t.a : t.b);

// ───────────────────────── Нэг удаагийн төлбөр ─────────────────────────

export type PayMode = "sign" | "on" | "after" | "advance" | "advanceAfter" | "parts" | "downParts";
export interface PaymentSpec {
  payer: Side;
  /** Дүнгийн асуултын id; нэг гэрээнд хоёр төлбөр байвал өөр нэр өгнө. Бусад асуулт нь `<id>Pay`, `<id>Advance` … болно (анхдагч «price»: pay, advance …) */
  id?: string;
  ask: { label: string; short: string; example: string; help?: string };
  /** Юуны төлбөр: «барааны үнэ» — жижиг үсгээр, сүүлийн үг нь words.ts-ийн хүснэгтэд байна */
  what: Say;
  /** Төлөх хэлбэр → маягт дээрх сонголтын бичвэр («Бараагаа авах өдрөө бүгдийг»). Ганц бол асуухгүй */
  modes: Partial<Record<PayMode, string>>;
  payAsk?: { label?: string; help?: string };
  /** on, advance: «барааг хүлээн авах өдөр» */
  on?: Say;
  /** after, advanceAfter: «барааг хүлээн авснаас хойш» */
  after?: Say;
  /** Төлбөр төлөх үүргийн эшлэл */
  law: string[];
  /** parts, downParts: нэмэлт эшлэл */
  partsLaw?: string[];
  /** Урьдчилгааг дэнчин болгох уу гэж асуух (худалдаа зэрэг нэг удаагийн гэрээнд) */
  forfeit?: { /** «худалдаа хийгдээгүй» */ failed: string; /** «Худалдаа болохгүй бол» */ plain: string };
  /** Хувааж төлөхөд хүү тооцохгүй гэсэн заалтыг гэрээний файл өөрөө бичих бол true */
  ownInterest?: boolean;
}
const payIds = (id: string) => {
  const p = (s: string) => (id === "price" ? s : `${id}${capital(s)}`);
  return { sum: id, pay: p("pay"), advance: p("advance"), days: p("payDays"), parts: p("parts"), first: p("firstPay"), forfeit: p("forfeit"), account: `${id}Account`, schedule: `${id}Schedule` };
};
const HAS_ADVANCE: PayMode[] = ["advance", "advanceAfter", "downParts"];
const HAS_DAYS: PayMode[] = ["after", "advanceAfter"];
const HAS_PARTS: PayMode[] = ["parts", "downParts"];

/** Нийт дүн, төлөх хэлбэр, урьдчилгаа, хуваарь, данс */
export function payment(s: PaymentSpec): Part {
  const id = payIds(s.id ?? "price");
  const whatOf = (get?: Get) => word(say(s.what, get));
  const list = Object.entries(s.modes) as [PayMode, string][];
  const optionsOf = (m: PayMode[]) => list.filter(([k]) => m.includes(k)).map(([, o]) => o);
  const single = list.length === 1 ? list[0]![0] : null;
  const modeOf = (get: (id: string) => string | undefined): PayMode => single ?? list.find(([, o]) => o === get(id.pay))?.[0] ?? list[0]![0];
  /** Тухайн хэлбэрүүдэд л асуух; ганц хэлбэртэй бол үргэлж */
  const only = (m: PayMode[]) => (single ? {} : { showIf: [when(id.pay, ...optionsOf(m))] });
  const has = (m: PayMode[]) => list.some(([k]) => m.includes(k));
  const mode = (c: Ctx) => modeOf(c.get);
  const rest = (c: Ctx) => c.num(id.sum) - (HAS_ADVANCE.includes(mode(c)) ? c.num(id.advance) : 0);
  const plan = (c: Ctx) => equalParts(rest(c), Math.max(1, c.num(id.parts)), c.get(id.first));
  const forfeits = (c: Ctx) => !!s.forfeit && HAS_ADVANCE.includes(mode(c)) && c.yes(id.forfeit);

  return {
    questions: [
      askMoney(id.sum, s.ask.label, s.ask.short, { example: s.ask.example, ...(s.ask.help ? { help: s.ask.help } : {}) }),
      ...(single ? [] : [askChoice(id.pay, s.payAsk?.label ?? `${capital(whatOf().acc)} яаж төлөх вэ?`, "Төлөх хэлбэр", list.map(([, o]) => o), s.payAsk?.help ? { help: s.payAsk.help } : {})]),
      ...(has(HAS_ADVANCE) ? [askMoney(id.advance, "Урьдчилгаа хэдэн төгрөг вэ?", "Урьдчилгаа", { example: "500 000", help: "Гэрээнд гарын үсэг зурах өдөр өгнө.", ...only(HAS_ADVANCE) })] : []),
      ...(s.forfeit && has(HAS_ADVANCE)
        ? [askYesNo(id.forfeit, "Аль нэг тал буцвал урьдчилгаагаар хариуцах уу?", "Урьдчилгаагаар хариуцах", { help: "«Тийм» бол гэрээнд урьдчилгааг «дэнчин» гэж бичнэ: төлсөн тал буцвал мөнгөө алдаж болзошгүй, авсан тал буцвал бүтнээр нь буцааж, учирсан хохирлыг төлнө.", ...only(HAS_ADVANCE) })]
        : []),
      ...(has(HAS_DAYS) ? [askCount(id.days, "Хэд хоногийн дотор төлөх вэ?", "Төлөх хоног", { unit: "хоног", min: 1, max: 90, example: "5", ...only(HAS_DAYS) })] : []),
      ...(has(HAS_PARTS)
        ? [
            askCount(id.parts, "Хэдэн сар хувааж төлөх вэ?", "Хуваах тоо", { unit: "удаа", min: 2, max: 60, example: "6", help: "Сар бүр нэг удаа, тэнцүү хувааж төлнө.", ...only(HAS_PARTS) }),
            askDate(id.first, "Эхний хуваарьт төлбөрийг хэзээ төлөх вэ?", "Эхний төлөлтийн өдөр", only(HAS_PARTS)),
          ]
        : []),
    ],
    check(a) {
      const m = modeOf((k) => a[k]);
      const [sum, advance] = [Number(a[id.sum]), Number(a[id.advance] ?? 0)];
      if (HAS_ADVANCE.includes(m) && advance >= sum) return { id: id.advance, message: `Урьдчилгаа нийт ${whatOf((k) => a[k]).abl} бага байх хэрэгтэй.` };
      if (HAS_PARTS.includes(m) && sum - (HAS_ADVANCE.includes(m) ? advance : 0) < 1000 * Number(a[id.parts])) return { id: id.parts, message: "Хуваах тоо хэт олон байна. Нэг удаагийн төлбөр 1 000 төгрөгөөс багагүй байх хэрэгтэй." };
      return null;
    },
    fields: (a, w) => [{ key: id.account, label: `${w[s.payer === "a" ? "B" : "A"].g} данс (${whatOf((k) => a[k]).acc} авах)`, placeholder: "Банк, дансны дугаар" }],
    clauses(c) {
      const [P, R] = [role(c, s.payer), role(c, flip(s.payer))];
      const [sum, m, what] = [c.num(id.sum), mode(c), whatOf(c.get)];
      const [on, after] = [say(s.on ?? "", c.get), say(s.after ?? "", c.get)];
      const advance = mntWords(c.num(id.advance));
      const adv = forfeits(c) ? "дэнчинг" : "урьдчилгааг";
      const out: ClauseSource[] = [{ key: `${id.sum}Sum`, text: `${capital(what.n)} нийт ${mntWords(sum)} байна.`, law: s.law }];
      const full = (at: string) => out.push({ key: `${id.sum}Full`, text: `${P.N} ${what.acc} ${at} бүрэн төлнө.`, law: s.law });
      if (m === "sign") full("энэ гэрээнд гарын үсэг зурах өдөр");
      if (m === "on") full(on);
      if (m === "after") full(`${after} ${c.get(id.days)} хоногийн дотор`);
      if (HAS_ADVANCE.includes(m)) out.push({ key: `${id.sum}Advance`, text: `${P.N} ${advance}ийн ${adv} энэ гэрээнд гарын үсэг зурах өдөр ${R.d} төлнө. Энэ мөнгө ${what.d} орно.`, law: forfeits(c) ? ["233.1"] : s.law });
      if (m === "advance") out.push({ key: `${id.sum}Rest`, text: `${P.N} үлдсэн ${mntWords(rest(c))}ийг ${on} төлнө.`, law: s.law });
      if (m === "advanceAfter") out.push({ key: `${id.sum}Rest`, text: `${P.N} үлдсэн ${mntWords(rest(c))}ийг ${after} ${c.get(id.days)} хоногийн дотор төлнө.`, law: s.law });
      if (HAS_PARTS.includes(m)) {
        const [n, first] = [c.num(id.parts), c.get(id.first)];
        out.push({ key: `${id.sum}Parts`, text: `${P.N} ${m === "downParts" ? `үлдсэн ${mntWords(rest(c))}ийг` : what.acc} сар бүр, нийт ${n} удаа хувааж төлнө. Эхний төлөлтийг ${dayMn(first)} хийнэ. Төлөх өдөр, дүнг ${c.att(id.schedule, "d")} заасан хуваариар тогтооно.`, law: s.partsLaw ?? ["213.1"] });
        if (!s.ownInterest) out.push({ key: `${id.sum}NoInterest`, text: `Хувааж төлсний төлөө хүү, нэмэлт төлбөр тооцохгүй. ${P.N} үлдэгдлээ хугацаанаас нь өмнө төлж болно.`, law: ["208.5"] });
      }
      if (s.forfeit && HAS_ADVANCE.includes(m))
        out.push(
          forfeits(c)
            ? { key: `${id.sum}Forfeit`, text: `${P.G} буруугаас ${s.forfeit.failed} бол дэнчин ${R.d} үлдэнэ. ${R.D} учирсан хохирлыг ${P.n} төлөх бол төлөх дүнгээс дэнчингийн дүнг хасна. ${R.G} буруугаас ${s.forfeit.failed} бол ${R.N} дэнчинг бүтнээр нь буцааж, учруулсан хохирлыг арилгана. Аль ч талын буруугүйгээр ${s.forfeit.failed} бол ${R.N} дэнчинг бүтнээр нь буцааж өгнө.`, law: ["233.2", "233.3", "233.4"] }
            : { key: `${id.sum}Forfeit`, text: `${capital(s.forfeit.failed)} бол ${P.N} шаардсан өдрөөс хойш 3 хоногийн дотор ${R.N} урьдчилгааг бүтнээр нь буцааж өгнө. Буруутай тал нөгөө талдаа учруулсан хохирлыг арилгана.`, law: ["205.1", "227.1"] },
        );
      out.push({ key: `${id.sum}Account`, text: `Мөнгийг ${R.g} дараах дансанд шилжүүлнэ: ${c.field(id.account)}. Бэлнээр төлсөн бол ${R.N} мөнгө авснаа бичгээр баталж өгнө.`, law: ["236.3"] });
      return out;
    },
    attachments(c): AttachmentSource[] {
      if (!HAS_PARTS.includes(mode(c))) return [];
      const [down, what] = [mode(c) === "downParts", whatOf(c.get)];
      return [
        {
          key: id.schedule,
          title: "Төлбөрийн хуваарь",
          paragraphs: [`${capital(what.n)} нийт ${mnt(c.num(id.sum))}.${down ? ` Гэрээнд гарын үсэг зурах өдөр ${mnt(c.num(id.advance))} төлж, үлдсэн ${mnt(rest(c))}ийг дараах хуваариар төлнө.` : " Дараах хуваариар төлнө."}`],
          items: plan(c).map((r) => `${r.date ? dayMn(r.date) : BLANK_DATE}: ${mnt(r.amount)}`),
          sign: ["a", "b"],
        },
      ];
    },
    explain(t) {
      const [P, R] = [teller(t, s.payer), teller(t, flip(s.payer))];
      const [sum, m, what] = [t.num(id.sum), mode(t), whatOf(t.get)];
      const [on, after] = [say(s.on ?? "", t.get), say(s.after ?? "", t.get)];
      const due = `${what.n} болох ${mnt(sum)}ийг`;
      const out: string[] = [];
      if (m === "sign") out.push(`${P.N} ${due} гэрээнд гарын үсэг зурах өдөр бүтнээр нь төлнө.`);
      if (m === "on") out.push(`${P.N} ${due} ${on} бүтнээр нь төлнө.`);
      if (m === "after") out.push(`${P.N} ${due} ${after} ${t.get(id.days)} хоногийн дотор бүтнээр нь төлнө.`);
      if (HAS_ADVANCE.includes(m)) out.push(`${capital(what.n)} нийт ${mnt(sum)}. ${P.N} гэрээнд гарын үсэг зурах өдөр ${mnt(t.num(id.advance))} төлнө.`);
      if (m === "advance") out.push(`Үлдсэн ${mnt(rest(t))}ийг ${on} төлнө.`);
      if (m === "advanceAfter") out.push(`Үлдсэн ${mnt(rest(t))}ийг ${after} ${t.get(id.days)} хоногийн дотор төлнө.`);
      if (HAS_PARTS.includes(m)) {
        const items = plan(t);
        const [first, last] = [items[0]!, items.at(-1)!];
        out.push(`${m === "downParts" ? `Үлдсэн ${mnt(rest(t))}ийг` : `${P.N} ${due}`} сар бүр ${mnt(first.amount)}${last.amount === first.amount ? "" : `, хамгийн сүүлд ${mnt(last.amount)}`}, нийт ${items.length} удаа хувааж төлнө.${first.date ? ` Эхний төлөлт ${dayMn(first.date)}, сүүлийнх ${dayMn(last.date)} болно.` : " Эхний төлөх өдрийг гэрээнд гараар бичнэ."}`);
      }
      if (s.forfeit && HAS_ADVANCE.includes(m))
        out.push(
          forfeits(t)
            ? `${P.G} буруугаас гэрээ биелэхгүй бол урьдчилгаа ${R.d} үлдэнэ. ${R.G} буруугаас биелэхгүй бол ${R.N === "Та" ? "та" : R.n} урьдчилгааг бүтнээр нь буцааж, учирсан хохирлыг төлнө. Хэний ч буруугүй бол урьдчилгааг бүтнээр нь буцаана. Гэрээнд ийм урьдчилгааг «дэнчин» гэж бичсэн.`
            : `${s.forfeit.plain} ${R.N === "Та" ? "та" : R.n} урьдчилгааг бүтнээр нь буцааж өгнө. Гэхдээ буруутай тал нөгөө талдаа учирсан хохирлыг төлнө.`,
        );
      return out;
    },
    warnings(t) {
      const mine = t.me(s.payer);
      const out: Note[] = [];
      if (mine) out.push({ text: "Мөнгөө дансаар шилжүүлж, гүйлгээний утгад юуны төлбөр болохыг бичээрэй. Бэлнээр өгвөл хүлээн авсан баримтыг заавал аваарай.", law: "236.3" });
      if (mine && forfeits(t)) out.push({ text: "Та буцвал урьдчилгаагаа буцааж авахгүй байж болзошгүй. Сайн шийдсэнийхээ дараа урьдчилгаа өгөөрэй.", law: "233.3" });
      if (!mine && forfeits(t)) out.push({ text: "Таны буруугаас гэрээ биелэхгүй бол урьдчилгааг буцааж өгөөд зогсохгүй, учирсан хохирлыг төлөх эрсдэлтэй.", law: "233.4" });
      if (!mine) out.push({ text: "Мөнгө дансанд тань орсныг өөрөө шалгаарай. Гүйлгээний зураг мөнгө орсныг баталдаггүй." });
      return out;
    },
  };
}

// ───────────────────────── Сар бүрийн төлбөр ─────────────────────────

export interface MonthlySpec {
  payer: Side;
  /** Анхдагч «fee»; төлөх өдрийнх `<id>Day` */
  id?: string;
  ask: { label: string; short: string; example: string; help?: string };
  /** «түрээсийн төлбөр» */
  what: string;
  law: string[];
}
/** Сар бүр тогтмол төлөх дүн, төлөх өдөр, данс */
export function monthly(s: MonthlySpec): Part {
  const id = s.id ?? "fee";
  const what = word(s.what);
  return {
    questions: [
      askMoney(id, s.ask.label, s.ask.short, { example: s.ask.example, ...(s.ask.help ? { help: s.ask.help } : {}) }),
      askCount(`${id}Day`, "Сар бүрийн хэдний дотор төлөх вэ?", "Төлөх өдөр", { unit: "-ны дотор", min: 1, max: 28, example: "5" }),
    ],
    fields: (_a, w) => [{ key: `${id}Account`, label: `${w[s.payer === "a" ? "B" : "A"].g} данс (${what.acc} авах)`, placeholder: "Банк, дансны дугаар" }],
    clauses(c) {
      const [P, R] = [role(c, s.payer), role(c, flip(s.payer))];
      return [
        { key: `${id}Sum`, text: `Нэг сарын ${what.n} ${mntWords(c.num(id))} байна.`, law: s.law },
        { key: `${id}When`, text: `${P.N} тухайн сарын ${what.acc} сар бүрийн ${byDayNo(c.num(`${id}Day`))} төлнө. Бүтэн бус сарын ${what.acc} хоногоор тооцох бөгөөд нэг хоногийнх нь сарын ${what.g} гучны нэгтэй тэнцэнэ.`, law: s.law },
        { key: `${id}Account`, text: `Мөнгийг ${R.g} дараах дансанд шилжүүлнэ: ${c.field(`${id}Account`)}. Бэлнээр төлсөн бол ${R.N} мөнгө авснаа бичгээр баталж өгнө.`, law: ["236.3"] },
        { key: `${id}Change`, text: `${capital(what.acc)} зөвхөн талууд бичгээр тохиролцож өөрчилнө.` },
      ];
    },
    explain: (t) => [`${teller(t, s.payer).N} сар бүрийн ${byDayNo(t.num(`${id}Day`))} ${mnt(t.num(id))} төлнө. Бүтэн бус сарыг хоногоор тооцно.`],
    warnings: (t) => (t.me(s.payer) ? [{ text: "Мөнгөө дансаар шилжүүлж, гүйлгээний утгад аль сарын төлбөр болохыг бичээрэй. Бэлнээр өгвөл хүлээн авсан баримтыг заавал аваарай.", law: "236.3" }] : []),
  };
}

// ───────────────────────── Хугацаа ─────────────────────────

export const FIXED_TERM = "Тодорхой хугацаатай";
export const OPEN_TERM = "Хугацаа заахгүй";
export interface TermSpec {
  /** «Гэрээ хэзээнээс эхлэх вэ?» */
  startAsk?: string;
  /** Гэрээний бичвэрт юуны хугацаа: «Үйлчилгээ үзүүлэх» → «Үйлчилгээ үзүүлэх хугацаа …». Анхдагч «Гэрээний» */
  of?: string;
  min?: number;
  max?: number;
  example?: string;
  /** Зөвхөн хугацаатай (сонгуулахгүй) */
  fixedOnly?: boolean;
  law?: string[];
  /** Хугацаагүй гэрээг болих, хугацаатайг эрт болихыг урьдчилан хэлэх хоногийг асууж, заалт гаргах. Өгөхгүй бол гэрээний файл өөрөө бичнэ */
  notice?: { law: string[]; /** Хугацаатай гэрээг аль нэг тал урьдчилан хэлээд болих боломжийг асуух */ early?: boolean };
}
/** Эхлэх өдөр, хэдэн сар, сунгах, урьдчилан хэлээд дуусгах */
export function term(s: TermSpec = {}): Part {
  const of = s.of ?? "Гэрээний";
  const fixed = (get: (id: string) => string | undefined) => !!s.fixedOnly || get("term") === FIXED_TERM;
  const showMonths = s.fixedOnly ? {} : { showIf: [when("term", FIXED_TERM)] };
  const notice = s.notice;
  const days = (c: Ctx) => c.get(fixed(c.get) ? "noticeDays" : "openDays");
  return {
    questions: [
      askDate("start", s.startAsk ?? "Гэрээ хэзээнээс эхлэх вэ?", "Эхлэх өдөр"),
      ...(s.fixedOnly ? [] : [askChoice("term", "Гэрээ хугацаатай юу?", "Хугацаа", [FIXED_TERM, OPEN_TERM])]),
      askCount("months", "Хэдэн сар үргэлжлэх вэ?", "Үргэлжлэх сар", { min: s.min ?? 1, max: s.max ?? 120, example: s.example ?? "12", ...showMonths }),
      ...(notice?.early ? [askYesNo("early", "Хугацаа дуусахаас өмнө аль нэг тал урьдчилж хэлээд гэрээг болиулж болох уу?", "Хугацаанаас өмнө болих", { ...showMonths, help: "«Үгүй» бол зөвхөн нөгөө тал үүргээ зөрчсөн, эсвэл хүндэтгэх шалтгаантай үед л болино." })] : []),
      ...(notice ? noticeQuestions(notice.early, s.fixedOnly) : []),
    ],
    clauses(c) {
      const [start, months] = [c.get("start"), c.num("months")];
      const law = s.law ?? ["189.1"];
      const out: ClauseSource[] = fixed(c.get)
        ? [
            { key: "period", text: `${of} хугацаа ${months} сар байна. Хугацаа ${fromDayMn(start)} эхэлж, ${start ? untilDayMn(lastDay(start, months)) : `${BLANK_DATE.replace(/өдөр$/, "өдрийг дуустал")}`} үргэлжилнэ.`, law },
            { key: "extend", text: "Хугацааг талууд дуусахаас нь өмнө бичгээр тохиролцож сунгана.", law },
          ]
        : [{ key: "period", text: `${of} хугацаа ${fromDayMn(start)} эхэлнэ. Дуусах хугацааг тогтоогоогүй.`, law }];
      if (notice && canLeave(c, fixed(c.get), notice.early)) out.push({ key: "leave", text: `Аль ч тал ${fixed(c.get) ? "хугацаа дуусахаас өмнө " : ""}гэрээг цуцалж болно. Ингэхдээ ${days(c)} хоногийн өмнө нөгөө талдаа бичгээр эсвэл мессежээр мэдэгдэнэ. Мэдэгдэх хугацаанд талууд үүргээ хэвээр биелүүлнэ.`, law: notice.law });
      return out;
    },
    explain(t) {
      const [start, months] = [t.get("start"), t.num("months")];
      const out = [
        fixed(t.get)
          ? `Гэрээ ${months} сар үргэлжилнэ.${start ? ` ${capital(dayMn(start))} эхэлж, ${dayMn(lastDay(start, months))} дуусна.` : " Эхлэх, дуусах өдрийг гэрээнд гараар бичнэ."} Өөрөө сунгагдахгүй, сунгах бол бичгээр тохиролцоно.`
          : `Гэрээ ${start ? dayMn(start) : "гэрээнд гараар бичсэн өдрөөс"} эхэлнэ. Дуусах хугацаагүй.`,
      ];
      if (notice) out.push(canLeave(t, fixed(t.get), notice.early) ? `Та ч, нөгөө тал ч ${days(t)} хоногийн өмнө хэлээд гэрээг болиулж болно.` : "Хугацаа дуусахаас өмнө зүгээр болиулж болохгүй. Нөгөө тал үүргээ зөрчсөн, эсвэл хүндэтгэх шалтгаан гарсан үед л цуцална.");
      return out;
    },
  };
}
const noticeQuestions = (early: boolean | undefined, fixedOnly: boolean | undefined): DraftQuestion[] => {
  const q = (id: string, more: Partial<DraftQuestion>) => askCount(id, "Болих бол хэд хоногийн өмнө хэлэх вэ?", "Урьдчилан хэлэх хоног", { unit: "хоног", min: 1, max: 90, example: "30", ...more });
  if (fixedOnly) return early ? [q("noticeDays", { showIf: [when("early", YES)] })] : [];
  // Хугацаагүй гэрээнд үргэлж, хугацаатайд зөвхөн «эрт болж болно» гэсэн үед
  return early ? [q("noticeDays", { showIf: [when("early", YES)] }), q("openDays", { showIf: [when("term", OPEN_TERM)] })] : [q("openDays", { showIf: [when("term", OPEN_TERM)] })];
};
const canLeave = (c: Ctx, fixed: boolean, early?: boolean) => (fixed ? !!early && c.yes("early") : true);

// ───────────────────────── Хугацаа хэтрүүлэх, зөрчих ─────────────────────────

export interface PenaltySpec {
  /** Мөнгө төлөх тал, юуг: «барааны үнэ» */
  money: { who: Side; what: Say };
  /** Мөнгөн бус үүргээ хоцроох тал. `late`: «барааг хугацаанд нь хүлээлгэн өгөөгүй»; `base`: «хүлээлгэн өгөөгүй барааны үнийн» */
  deed?: { who: Side; late: Say; base: Say; /** Асуултад: «бараа хүлээлгэж өгөх» */ ask: string };
  help?: string;
}
/** Алданги тооцох эсэх, хэмжээ, дээд хязгаар */
export function penalty(s: PenaltySpec): Part {
  return {
    questions: penaltyQuestions(s.deed ? `Төлбөр эсвэл ${s.deed.ask} нь хоцорвол алданги тооцох уу?` : "Төлбөр хоцорвол алданги тооцох уу?", s.help ?? `Хуулиар хоногт 0,5 хувиас ихгүй.${s.deed ? " Хоёр талд адил үйлчилнэ." : ""}`),
    clauses(c) {
      if (!c.yes("penalty")) return [{ key: "noPenalty", text: "Талууд энэ гэрээгээр анз (торгууль, алданги) тохироогүй.", law: ["232.7"] }];
      const [P, rate, what] = [role(c, s.money.who), percent(c.get("penaltyRate")), word(say(s.money.what, c.get))];
      return [
        { key: "penalty", text: `${P.N} ${what.acc} хугацаанд нь төлөөгүй бол хоцорсон хоног тутамд хугацаа хэтэрсэн дүнгийн ${rate} хувиар тооцсон алданги төлнө.${s.deed ? ` ${role(c, s.deed.who).N} ${say(s.deed.late, c.get)} бол хоцорсон хоног тутамд ${say(s.deed.base, c.get)} ${rate} хувиар тооцсон алданги төлнө.` : ""}`, law: ["232.3", "232.6"] },
        { key: "cap", text: s.deed ? "Алдангийн нийт дүн хугацаанд нь гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтрэхгүй." : "Алдангийн нийт дүн хугацаа хэтэрсэн төлбөрийн 50 хувиас хэтрэхгүй.", law: ["232.4"] },
      ];
    },
    explain(t) {
      if (!t.yes("penalty")) return ["Хоцорсон ч алданги тооцохгүй. Харин учирсан хохирлыг нэхэж болно."];
      const rate = t.num("penaltyRate");
      return [`${s.deed ? "Хоцорсон тал" : `${teller(t, s.money.who).N} хоцорвол`} хоног бүрд ${percent(t.get("penaltyRate"))} хувийн алданги төлнө. Хоцорсон ${mnt(1_000_000)} тутамд энэ нь хоногт ${mnt(Math.round(rate * 10_000))}. Нийт алданги ${s.deed ? "биелүүлээгүй үүргийн үнийн дүнгийн" : "хоцорсон дүнгийн"} талаас хэтрэхгүй.`];
    },
    warnings(t) {
      const owes = t.me(s.money.who) || (!!s.deed && t.me(s.deed.who));
      const claims = t.me(flip(s.money.who)) || (!!s.deed && t.me(flip(s.deed.who)));
      if (t.yes("penalty")) return owes ? [{ text: "Алданги таны нөхцөлд хэт өндөр болсон бол шүүхээс багасгахыг хүсэж болно.", law: "232.8" }] : [];
      return claims ? [{ text: "Алданги тохироогүй тул нөгөө тал хоцорсон ч та алданги шаардах эрхгүй. Харин учирсан хохирлоо нотолж нэхэмжилж болно.", law: "232.7" }] : [];
    },
  };
}

export interface LiabilitySpec {
  /** Нэг удаагийн гэрээнд «татгалзах», үргэлжилдэг гэрээнд «цуцлах» */
  end: "татгалзах" | "цуцлах";
  /** Тухайн төрлийн гэрээнд цуцлах, хохирлын тусгай эшлэл */
  breachLaw?: string[];
  damageLaw?: string[];
  /** Цуцлах заалтыг гэрээний файл өөрөө бичих бол true */
  ownBreach?: boolean;
}
/** Үүргээ зөрчсөн үед: нэмэлт хугацаа, татгалзах, хохирол, давагдашгүй хүчин */
export function liability(s: LiabilitySpec): Part {
  const leave = s.end === "татгалзах" ? "гэрээнээс татгалзаж" : "гэрээг цуцалж";
  const leaving = s.end === "татгалзах" ? "гэрээнээс татгалзах" : "гэрээг цуцлах";
  return {
    clauses: () => [
      ...(s.ownBreach
        ? []
        : [
            { key: "breach", text: `Аль нэг тал үүргээ зөрчсөн бол нөгөө тал ${leaving}ын өмнө бичгээр нэмэлт хугацаа тогтоож өгнө. Энэ хугацаанд ч биелүүлээгүй бол нэмэлт хугацаа өгсөн тал ${leave}, учирсан хохирлоо шаардах эрхтэй. ${capital(leaving)} эрх ялимгүй зөрчилд үүсэхгүй. Хуульд заасан тохиолдолд нэмэлт хугацаа өгөхгүй байж болно.`, law: s.breachLaw ?? [...(s.end === "цуцлах" ? ["221.3"] : []), "225.1", "225.4.1", "226.1", "227.1"] },
            { key: "undo", text: s.end === "татгалзах" ? "Гэрээнээс татгалзах бол энэ тухай нөгөө талдаа бичгээр мэдэгдэнэ. Гэрээнээс татгалзвал талууд бие биеэсээ авсан зүйлээ буцааж өгнө." : "Зөрчлийн улмаас гэрээг цуцлах бол энэ тухай нөгөө талдаа бичгээр мэдэгдэнэ. Талууд цуцлах хүртэл биелүүлсэн үүргийн тооцоог дуусгана.", law: s.end === "татгалзах" ? ["204.1", "205.1"] : ["204.1"] },
          ]),
      { key: "damage", text: "Үүргээ зөрчсөн тал нөгөө талдаа учруулсан хохирлыг, тухайлбал бодит хохирол, олох ёстой байсан орлогыг нөхөн төлнө.", law: s.damageLaw ?? ["219.1", "227.3", "229.1"] },
      { key: "force", text: "Аль нэг тал өөрийн гэм буруугаас болоогүй нөхцөл байдлын улмаас үүргээ хугацаанд нь биелүүлж чадаагүй бол түүнийг хугацаа хэтрүүлсэн гэж үзэхгүй. Ийм нөхцөл үүссэн тал нөгөө талдаа нэн даруй мэдэгдэнэ.", law: ["222.2"] },
    ],
    explain: () => [`Аль нэг тал үүргээ зөрчвөл эхлээд бичгээр нэмэлт хугацаа өгнө. Тэр хугацаанд ч биелүүлэхгүй бол нөгөө тал ${leave}, хохирлоо нэхэж болно.`],
  };
}

// ───────────────────────── Жагсаалт, акт ─────────────────────────

export interface ListSpec {
  key: string;
  /** Хавсралтын гарчиг: «Барааны жагсаалт» */
  title: Say;
  /** Хавсралтын эхний өгүүлбэрүүд */
  intro: Say[];
  field: { label: Say; placeholder: Say };
  /** Хоосон үед гарах мөрийн тоо */
  lines?: number;
  sign?: string[];
  when?(c: Ctx): boolean;
  /** Маягтын хувийн талбарт: хариултаас хамаарч гарах бол */
  fieldWhen?(a: Answers): boolean;
}
/** Хүний төхөөрөмж дээр мөр мөрөөр бичдэг жагсаалт (бараа, хийх ажил) → хавсралт */
export const listing = (s: ListSpec): Part => ({
  fields: (a): PrivateField[] => (s.fieldWhen && !s.fieldWhen(a) ? [] : [{ key: s.key, label: say(s.field.label, (k) => a[k]), placeholder: say(s.field.placeholder, (k) => a[k]), multiline: true }]),
  attachments: (c) => (s.when && !s.when(c) ? [] : [{ key: s.key, title: say(s.title, c.get), paragraphs: s.intro.map((x) => say(x, c.get)), items: rows(c, s.key, Array.from({ length: s.lines ?? 6 }, () => `${LINE}${LINE}`)), sign: s.sign ?? ["a", "b"] }]),
  before: (c) => (s.when && !s.when(c) ? [] : [`${c.att(s.key, "acc")} бүрэн бөглөсөн эсэхээ шалгаарай. Бичээгүй зүйлийг дараа нь шаардахад хэцүү болж болзошгүй.`]),
});

export interface ActSpec {
  key: string;
  title: Say;
  /** «Энэ хуудсыг бараа хүлээлцэх өдөр бөглөнө.» гэх мэт */
  intro(c: Ctx): string[];
  items(c: Ctx): string[];
  sign?: string[];
  when?(c: Ctx): boolean;
  /** «бараагаа хүлээлцэх өдөр» — гарын үсэг зурахаас өмнөх жагсаалтад */
  day: Say;
}
/** Дараа бөглөх хуудас: хүлээлгэн өгсөн акт, буцааж өгсөн акт */
export const act = (s: ActSpec): Part => ({
  attachments: (c) => (s.when && !s.when(c) ? [] : [{ key: s.key, title: say(s.title, c.get), paragraphs: s.intro(c), items: s.items(c), sign: s.sign ?? ["a", "b"] }]),
  before: (c) => (s.when && !s.when(c) ? [] : [`${c.att(s.key, "acc")} одоо бөглөхгүй. Хадгалаад, ${say(s.day, c.get)} бөглөж, гарын үсэг зураарай.`]),
});

// ───────────────────────── Нэмж сонгох бэлэн заалт ─────────────────────────

export interface Extra {
  /** Маягт дээр тэмдэглэх үг: «Бизнесийн нууцыг задруулахгүй» */
  option: string;
  key: string;
  clause(c: Ctx): string;
  law?: string[];
  explain?(t: Tell): string;
  warn?(t: Tell): Note[];
}
/** Хүн хэрэгтэйгээ тэмдэглэдэг бэлэн заалтууд (multi асуулт) */
export const extras = (list: Extra[], ask: { id?: string; label?: string; short?: string; help?: string; when?: DraftQuestion["showIf"] } = {}): Part => {
  const id = ask.id ?? "extras";
  const on = (c: Ctx) => list.filter((x) => c.has(id, x.option));
  return {
    questions: [askMany(id, ask.label ?? "Нэмж оруулах нөхцөл байна уу?", ask.short ?? "Нэмэлт нөхцөл", list.map((x) => x.option), { help: ask.help ?? "Хэрэгтэйгээ хэдийг ч тэмдэглээрэй. Заалт нь бэлэн, шууд гэрээнд орно.", ...(ask.when ? { showIf: ask.when } : {}) })],
    clauses: (c) => on(c).map((x) => ({ key: x.key, text: x.clause(c), ...(x.law ? { law: x.law } : {}) })),
    explain: (t) => on(t).flatMap((x) => (x.explain ? [x.explain(t)] : [])),
    warnings: (t) => on(t).flatMap((x) => x.warn?.(t) ?? []),
  };
};

/** Аль ч гэрээнд нэмж болох нийтлэг сонголтууд */
export const SECRET: Extra = {
  option: "Мэдсэн нууц, мэдээллийг бусдад хэлэхгүй",
  key: "secret",
  clause: () => "Талууд энэ гэрээг байгуулах, биелүүлэх явцад мэдсэн нөгөө талын хувийн болон бизнесийн мэдээллийг түүний зөвшөөрөлгүйгээр бусдад задруулахгүй. Хуульд заасны дагуу эрх бүхий байгууллагад өгөх мэдээлэл үүнд хамаарахгүй.",
  law: ["189.1"],
  explain: () => "Хоёулаа ажлын явцад мэдсэн нөгөө талын мэдээллийг зөвшөөрөлгүй бусдад хэлэхгүй.",
};
export const NO_TRANSFER: Extra = {
  option: "Эрх, үүргээ бусдад шилжүүлэхгүй",
  key: "noTransfer",
  clause: () => "Аль ч тал энэ гэрээгээр олж авсан эрх, хүлээсэн үүргээ нөгөө талын бичгээр өгсөн зөвшөөрөлгүйгээр бусдад шилжүүлэхгүй.",
  law: ["123.3", "124.1"],
  explain: () => "Гэрээний эрх, үүргээ зөвшөөрөлгүй өөр хүнд шилжүүлэхгүй.",
};
export const CONTACT: Extra = {
  option: "Хаяг, утас, данс өөрчлөгдвөл мэдэгдэнэ",
  key: "contact",
  clause: () => "Аль нэг тал хаяг, утас, дансны дугаараа өөрчилбөл нөгөө талдаа нэн даруй бичгээр эсвэл мессежээр мэдэгдэнэ.",
  law: ["207.3"],
};

// ───────────────────────── Нэг заалттай жижиг хэсгүүд ─────────────────────────

/** Хөдөлмөрийн харилцааны маргаан: эхлээд ярилцаж, дараа нь маргаан таслах комисс, гурван талт хороо, эцэст нь шүүх */
export const LABOUR_DISPUTE: ClauseSource = {
  key: "dispute",
  text: "Талууд маргаанаа эхлээд харилцан ярилцаж шийдвэрлэнэ. Тохиролцож чадахгүй бол хөдөлмөрийн эрхийн маргаан таслах комисст, комиссгүй бол сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороонд хандана. Тэнд шийдэгдээгүй бол хуульд заасан хугацаанд шүүхэд хандана.",
  law: ["HT-154.1", "HT-154.2", "HT-154.8"],
};

/** Асуултгүй, тогтмол заалтууд */
export const fixed = (...clauses: ClauseSource[]): Part => ({ clauses: () => clauses });
/** Хувийн талбарууд */
export const fields = (...list: PrivateField[]): Part => ({ fields: () => list });
/** Гэрээ эхлэхийн өмнө асууж, тохирохгүй бол зогсоох асуулт */
export const gate = (id: string, label: string, short: string, options: readonly string[], stop: { is: string; message: string }, help?: string): Part => ({ questions: [askChoice(id, label, short, options, { stop, ...(help ? { help } : {}) })] });
