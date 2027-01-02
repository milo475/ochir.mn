import { NO, YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMoney, askYesNo, when, type Ctx } from "@/lib/bichuuleh/kit/assemble";
import { capital } from "@/lib/bichuuleh/kit/words";
import { contractLimit, joined, tooMuch, type Ask, type Ground, type Kind, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import {
  DAYS_AGAIN, EXTRA_HELP, FINE_CAP, FINE_HELP, GAVE_TIME, LOSS, NOT_ASKED, NO_EXTRA, PENALTY, QUIT_NOTICE, TIMES, TIME_FIRST, TIME_HELP, TIME_LABEL,
  factsOf, fineAsk, fineFact, fineGround, lossAsk, lossFact, lossGround, notesOf, order, quitWhy, textsOf, timeFact, type X,
} from "@/lib/bichuuleh/papers/kinds/shared-k-buy";
import { dayMn, mntWords } from "@/lib/bichuuleh/text";
import type { ClauseSource } from "@/lib/bichuuleh/types";

/**
 * Өөрийн гэсэн төрөлгүй бүх гэрээний зөрчил: нийлүүлэлт, франчайз, борлуулалтын эрх гэх мэт. Гурван өөр шаардлагыг хольж болохгүй:
 *  - биелүүлэхийг шаардах (IH-186.1, 227.4);
 *  - гэрээнээс татгалзаж, өгснөө буцааж авах (IH-225, 205; дэнчинг 233-аар). Бичгээр хийгээгүй франчайз анхнаасаа хүчин төгөлдөр бус (335.1, 42.10);
 *  - гэрээг хэвээр үлдээж, зөвхөн анз, хохирол шаардах (IH-232, 219, 222).
 */
const DO = "Гэрээгээ биелүүлэхийг";
const BACK = "Гэрээг цуцалж, өгснөө буцааж авахыг";
const ONLY = "Зөвхөн алданги, эсвэл хохирлоо төлүүлэхийг";

const SUPPLY = "Надад бараа нийлүүлэх гэрээ";
const FRANCHISE = "Франчайз: брэнд, арга барил ашиглах гэрээ";
const PARTNER = "Хамтран ажиллах, хамтарсан бизнес";
const ANOTHER = "Борлуулалтын эрх, эсвэл өөр гэрээ";

const ACT = "Ямар нэг зүйл хийх, эрх олгох";
const GIVE = "Эд зүйл өгөх";
const PAY = "Мөнгө төлөх";
const REFRAIN = "Ямар нэг зүйл хийхгүй байх";

const UNDONE = "Огт биелүүлээгүй";
const PARTLY = "Дутуу, эсвэл буруу биелүүлсэн";
const LATE = "Биелүүлсэн ч хугацаа хоцроосон";
const BROKE = "Хийхгүй байх ёстой зүйлээ хийсэн";
const SURE = "Хугацаа нь болоогүй ч биелүүлэхгүй нь илт болсон";
const NOT_DUE = "Хугацаа нь болоогүй байна";
const WISH = "Зөрчөөгүй, би өөрөө болимоор байна";

const MINE_DONE = "Тийм, биелүүлсэн";
const MINE_LATER = "Миний биелүүлэх хугацаа болоогүй";
const MINE_NOT = "Үгүй, биелүүлээгүй";

const MONEY = "Мөнгө, урьдчилгаа";
const DEPOSIT = "Дэнчин";
const THINGS = "Эд зүйл, бараа";
const BOTH = "Мөнгө, эд зүйл хоёуланг нь";
const NOTHING = "Юу ч өгөөгүй";
const ALL = "Бүгдийг нь. Авсан зүйл байвал буцааж өгнө";
const REST = "Биелүүлсэн хэсгийн үнийг хасаад, үлдсэнийг нь";
const THERE = "Бүрэн бүтэн, ашиглаагүй байгаа";
/** Биетээр нь буцаах үүргийг мөнгөөр солих тохиолдол (IH-205.2.2, 205.2.3): юу болсон, заалт нь */
const FATE: Record<string, [string, string]> = {
  "Ашигласан, эсвэл ашиглаж байгаа": ["ашигласан", "205.2.2"],
  "Зарсан, өөр хүнд өмчлүүлсэн": ["бусдын өмчлөлд шилжүүлсэн", "205.2.2"],
  "Ердийн элэгдлээс илүү гэмтээсэн": ["ердийн элэгдлээс илүү гэмтээсэн", "205.2.3"],
  "Үрэгдүүлсэн, устгасан": ["устгасан, дутаасан", "205.2.3"],
};

type State = "none" | "part" | "late" | "broke" | "soon";
/** Нөгөө талын үүрэг: бараа нийлүүлэх, эд зүйл өгөх, мөнгө төлөх, хийх, хийхгүй байх */
type Duty = "goods" | "things" | "money" | "act" | "stop";
const STATES: Record<string, State> = { [UNDONE]: "none", [PARTLY]: "part", [LATE]: "late", [BROKE]: "broke", [SURE]: "soon" };
/** Франчайзийн талуудын хуульд шууд заасан үүрэг (IH-334): гэрээнд бичээгүй ч хамаарна */
const LEGAL: Record<string, { law: string; duty: Duty }> = {
  "Шаардлагатай мэдээллээр хангах": { law: "334.1.3", duty: "act" },
  "Техникийн туслалцаа үзүүлэх": { law: "334.1.4", duty: "act" },
  "Ажилтнуудыг сургах": { law: "334.1.5", duty: "act" },
  "Хураамж, орлогын хувь төлөх": { law: "334.2.2", duty: "money" },
  "Авсан эрх, хөрөнгийг зориулалтаар нь ашиглах": { law: "334.2.1", duty: "act" },
  "Зөвшөөрөлгүй өөр хүнд шилжүүлэхгүй байх": { law: "334.2.4", duty: "stop" },
};
const BY_DEAL = "Гэрээнд бичсэн өөр үүрэг";
/** Үүргийн үйл үгийн хэлбэрүүд */
const VERB = {
  goods: { it: "бараа", acc: "барааг", inf: "нийлүүлэх", not: "нийлүүлээгүй", did: "нийлүүлсэн", wont: "нийлүүлэхгүй" },
  things: { it: "эд зүйл", acc: "эд зүйлийг", inf: "шилжүүлэх", not: "шилжүүлээгүй", did: "шилжүүлсэн", wont: "шилжүүлэхгүй" },
  act: { it: "", acc: "үүргээ", inf: "гүйцэтгэх", not: "гүйцэтгээгүй", did: "гүйцэтгэсэн", wont: "гүйцэтгэхгүй" },
};

const back = (x: X) => x.get("dealWant") === BACK;
const only = (x: X) => x.get("dealWant") === ONLY;
const wantsDo = (x: X) => x.get("dealWant") === DO;
const supply = (x: X) => x.get("dealFor") === SUPPLY;
const franchise = (x: X) => x.get("dealFor") === FRANCHISE;
const written = (x: X) => x.get("dealForm") === YES || x.get("dealPaper") === YES;
/** Бичгээр хийгээгүй франчайз: хүчин төгөлдөр бус (IH-335.1, 42.10) */
const empty = (x: X) => franchise(x) && x.get("dealPaper") === NO;
const legal = (x: X) => LEGAL[x.get("dealLegal")];
/** Нөгөө тал эрх хүлээн авагчийн үүргээ (IH-334.2) зөрчсөн: бичиг гаргаж байгаа хүн өөрөө эрх шилжүүлэгч */
const giver = (x: X) => !!legal(x)?.law.startsWith("334.2");
const refrains = (x: X) => x.get("dealOwes") === REFRAIN || legal(x)?.duty === "stop";
/** Хуулиар хийх ёстой үүрэг: «хийхгүй байх ёстойгоо хийсэн» гэдэг хариу үүнд таарахгүй */
const mustAct = (x: X) => !!legal(x) && !refrains(x);
const state = (x: X): State | undefined => (refrains(x) ? "broke" : STATES[["dealState", "dealWhy", "dealWhyAct", "dealBreach", "dealBreachAct"].map(x.get).find(Boolean) ?? ""]);
const duty = (x: X): Duty => {
  if (state(x) === "broke") return "stop";
  if (supply(x)) return "goods";
  if (!wantsDo(x)) return "act";
  return legal(x)?.duty ?? (x.get("dealOwes") === GIVE ? "things" : x.get("dealOwes") === PAY ? "money" : "act");
};
/** Биетээр нь гаргуулах зүйл: үнэ нь нэхэмжлэлийн үнэ болно (IHSH-63.1.2) */
const priced = (x: X) => wantsDo(x) && (duty(x) === "goods" || duty(x) === "things");
/** Татгалзахаас өмнө гүйцэтгэх нэмэлт хугацаа өгөөгүй: бичиг нь эхлээд гүйцэтгэхийг шаардана (IH-225.1) */
const fresh = (x: X) => x.get("dealAsked") === NOT_ASKED;
const gaveMoney = (x: X) => [MONEY, DEPOSIT, BOTH].includes(x.get("dealGave"));
const gaveThings = (x: X) => [THINGS, BOTH].includes(x.get("dealGave"));
/** Эд зүйлийн оронд үнийг нь: татгалзсан бол 205.2, хүчин төгөлдөр бус бол буцаах боломжгүй үед л (56.5) */
const gone = (x: X) => !!FATE[x.get("dealThingNow")] || x.get("dealThingBack") === NO;
const deposit = (x: X) => x.get("dealGave") === DEPOSIT;
const rest = (x: X) => x.get("dealHow") === REST;
const fine = (x: X) => x.get("dealExtra") === PENALTY || x.get("dealOnly") === PENALTY;
const loss = (x: X) => x.get("dealExtra") === LOSS || x.get("dealOnly") === LOSS || x.get("dealLoss") === YES || (only(x) && x.get("dealPaper") === NO);
/** Анз, хохирлыг зөрчил болсон, хүчинтэй гэрээнд л шаардана */
const extras = (x: X) => !only(x) && !empty(x) && !!state(x) && state(x) !== "soon";
/** Тусгайлсан журам зөвхөн гэрээний мөнгөн шаардлагад (IHSH-75¹.1.1) */
const moneyOnly = (x: X) => !empty(x) && (only(x) || (back(x) ? !fresh(x) && (!gaveThings(x) || gone(x)) : duty(x) === "money"));

const JUST_WISH = {
  is: WISH,
  message: "Энэ бичиг нөгөө тал гэрээгээ зөрчсөн үед тохирно. Өөрөө болих бол гэрээндээ цуцлах тухай юу бичсэнийг эхлээд хараарай. Захиалсан ажлыг дуусахаас нь өмнө хэдийд ч цуцалж болох ч гүйцэтгэгчид учирсан хохирлыг нөхөн төлдөг. Франчайзийн гэрээнд хугацаа заагаагүй бол цуцлах тухайгаа нөгөө талдаа мэдэгдсэнээс хойш нэг жилийн дотор цуцалж болно. Дэнчин нөгөө талд үлдэж болзошгүй. Цуцлахаа «Гэрээ цуцлах мэдэгдэл» гэсэн баримтаар мэдэгдээрэй.",
};
const TO = (option: string) => `«Юу шаардах вэ?» гэсэн асуултад «${option}» гэж сонгоорой`;
const ELSE = "Танайх тийм бол энэ бичиг тохирохгүй, маргааны жагсаалтаас «Өөр асуудал» гэж сонгоорой.";
const SIGNED = "Хоёр тал гарын үсэг зурсан, эсвэл саналыг гарын үсэгтэй албан бичгээр зөвшөөрсөн бол «Тийм». Цахим гарын үсэгтэй гэрээ бас болно. Зөвхөн зурвас, шилжүүлгийн баримттай бол «Үгүй».";
const MARKET = "Зах зээлийн үнээр. Шүүхийн хураамж үүнээс тооцогдоно.";

/** Гэрээг биелүүлэхийг шаардах */
function doAsk(c: Ctx, w: Who): Ask {
  const [d, list, worth] = [duty(c), `: ${joined(c, "dealDuty")}`, fresh(c) ? "later" : c.num("dealValue")] as const;
  if (d === "money") return { key: "due", what: "гэрээгээр төлөх ёстой мөнгө", sum: c.num("dealOwed") };
  if (d === "goods") return order(w, "goods", `Гэрээгээр тохирсон дараах барааг ${w.me.d}`, "нийлүүлж өгөх", "нийлүүлж өгөхийг", list, worth);
  if (d === "things") return order(w, "things", `Гэрээгээр тохирсон дараах эд зүйлийг ${w.me.d}`, "шилжүүлж өгөх", "шилжүүлж өгөхийг", list, worth);
  if (d === "stop") return order(w, "stop", "Гэрээгээр хүлээсэн дараах үүргээ биелүүлж, зөрчлөө", "зогсоох", "зогсоохыг", list);
  return order(w, "act", "Гэрээгээр хүлээсэн дараах үүргээ зохих ёсоор", "гүйцэтгэх", "гүйцэтгэхийг", list, "later");
}

/** Өгснөө буцааж авах: мөнгө, дэнчин, эд зүйл, эсвэл түүний үнэ */
function backAsks(c: Ctx, w: Who): Ask[] {
  const what = deposit(c) ? `гэрээгээр өгсөн ${rest(c) ? "дэнчингийн үлдэгдэл" : "дэнчин"}` : `гэрээгээр ${rest(c) ? "илүү төлсөн" : "төлсөн"} мөнгө`;
  return [
    ...(gaveMoney(c) ? [{ key: "paid", what, sum: c.num("dealPaid") }] : []),
    ...(!gaveThings(c) ? [] : gone(c) ? [{ key: "worth", what: "гэрээгээр өгсөн эд зүйлийн үнэ", sum: c.num("dealThingSum") }] : [order(w, "thing", `Гэрээгээр өгсөн дараах эд зүйлийг ${w.me.d}`, "буцааж өгөх", "буцааж өгөхийг", `: ${joined(c, "dealThing")}`, c.num("dealThingWorth"))]),
  ];
}

/** Зөрчсөн үүрэг нь: гурван шаардлага бүгд үүнээс эхэлнэ. Хугацаа нь болоогүй бол зөрчил хараахан байхгүй */
function broken(c: Ctx, { me, you, both }: Who): Ground[] {
  const [s, by] = [state(c), legal(c)];
  const kind: Ground[] = franchise(c) ? [{ key: "kind", text: `${both} энэ төрлийн гэрээ байгуулсан.`, law: ["333.1"] }] : [];
  if (s === "soon") return kind;
  const fully = s === "part" ? "бүрэн, зохих ёсоор " : s === "late" ? "хугацаанд нь " : "";
  const end = s === "late" ? "" : " байна";
  if (duty(c) === "goods") return [{ key: "duty", text: `${you.N} барааг ${me.d} ${fully}нийлүүлэх үүргээ гүйцэтгээгүй${end}.`, law: ["243.1", "206.1"] }];
  return [
    ...kind,
    { key: "duty", text: `${you.N} ${by ? "энэ" : "гэрээгээр хүлээсэн"} үүргээ ${s === "broke" ? "зөрчсөн" : `${fully}гүйцэтгээгүй${end}`}.`, law: by ? [by.law, "206.1"] : ["206.1"] },
    ...(franchise(c) && !back(c) ? [{ key: "answer", text: `Иймд ${you.n} үүргийнхээ гүйцэтгэлийг хариуцна.`, law: ["338.1"] }] : []),
  ];
}

const right = (c: Ctx, { me, you }: Who): Ground =>
  duty(c) === "things"
    ? { key: "right", text: `Иймд ${me.n} ${you.abl} энэ эд зүйлийг өөртөө шилжүүлэхийг шаардах эрхтэй.`, law: ["227.4"] }
    : { key: "right", text: `Иймд ${me.n} ${you.abl} ${duty(c) === "stop" ? "зөрчлөө зогсоохыг" : "үүргээ гүйцэтгэхийг"} шаардах эрхтэй.`, law: ["186.1"] };

/** Буцааж өгөх үүрэг: авснаа биетээр нь (205.1), гүйцэтгэсэн хэсгийг нь тооцоод (205.3), дэнчинг тусгай заалтаар нь (233.2, 233.4), биетээр нь буцаахгүйг мөнгөөр (205.2) */
function returned(c: Ctx, { you }: Who, lead: string): Ground[] {
  const things = gaveThings(c) && !gone(c);
  const own = deposit(c) ? "дэнчингээ" : things ? (gaveMoney(c) ? "мөнгө, эд зүйлээ" : "эд зүйлээ") : "мөнгөө";
  const what = rest(c) ? `гүйцэтгэсэн хэсгийнхээ үнийг хасаад, үлдсэн мөнгийг${things ? ", мөн авсан эд зүйлээ" : ""}` : `авсан ${own}`;
  const base = empty(c) ? "42.10" : deposit(c) ? (state(c) === "soon" ? "233.2" : "233.4") : "205.1";
  const same = gaveMoney(c) || things;
  const why = empty(c) ? "биетээр нь буцаах боломжгүй эд зүйлийн үнийг төлөх" : "авсан эд зүйлийн үнийг мөнгөөр төлөх";
  return [
    ...(same ? [{ key: "return", text: `${lead} ${you.n} ${what} буцааж өгөх үүрэгтэй.`, law: [base, ...(rest(c) ? [empty(c) ? "56.5" : "205.3"] : [])] }] : []),
    ...(gone(c) ? [{ key: "price", text: `${same ? "Мөн" : lead} ${you.n} ${why} үүрэгтэй.`, law: [...(same ? [] : [base]), empty(c) ? "56.5" : FATE[c.get("dealThingNow")]![1]] }] : []),
  ];
}

function backGrounds(c: Ctx, w: Who): Ground[] {
  const { me, you, both } = w;
  if (empty(c)) return [{ key: "form", text: `${both} франчайзийн гэрээг бичгээр хийгээгүй.`, law: ["335.1"] }, ...returned(c, w, "Иймд гэрээ хүчин төгөлдөр бус бөгөөд")];
  if (fresh(c)) return [...broken(c, w), right(c, w), { key: "quit", text: `${w.letter ? "Энэ бичигт заасан" : "Нэмэлт"} хугацаанд үр дүн гарахгүй бол ${me.n} гэрээнээс татгалзах эрхтэй болно.`, law: ["225.1"] }, ...returned(c, w, "Энэ тохиолдолд")];
  const [why, ...law] = state(c) === "soon" ? [`${you.N} үүргээ хугацаанд нь гүйцэтгэхгүй нь илт болсон`, "225.5"] : quitWhy(w, c.get("dealAsked"), duty(c) === "stop" ? "зөрчлөө зогсоохгүй" : undefined);
  return [...broken(c, w), { key: "quit", text: `${why} тул ${me.n} гэрээнээс татгалзаж байна.`, law }, ...returned(c, w, "Иймд")];
}

function extraGrounds(c: Ctx, w: Who): Ground[] {
  if (fine(c)) return [fineGround(w)];
  if (!loss(c)) return [];
  if (back(c) && !fresh(c)) return [lossGround(w, `${capital(w.you.g)} зөрчлөөс болж гэрээнээс татгалзсан`, "227.1")];
  // Хугацаа хэтэрснээс гарсан хохирол (222.7), бусад зөрчлийнх (219.1); эрх шилжүүлэгчид учруулсныг тусгайлан заасан (338.2)
  const delay = state(c) === "late" || (state(c) === "none" && !only(c));
  return [lossGround(w, delay ? "Үүргээ гүйцэтгэх хугацаа хэтэрсэн" : "Гэрээгээр хүлээсэн үүргээ зөрчсөн", giver(c) ? "338.2" : delay ? "222.7" : "219.1")];
}

/** Нөгөө талын үүрэг, түүнийг хэрхэн зөрчсөн */
function breach(c: Ctx, { me, you }: Who): [string, string] {
  const [s, d, list, due] = [state(c)!, duty(c), joined(c, "dealDuty"), dayMn(c.get("dealDue"))];
  if (d === "money") return [`Гэрээгээр ${you.n} ${me.d} дараах төлбөрийг төлөх үүрэг хүлээсэн: ${list}.`, `Энэ төлбөрийг төлөх хугацаа ${due} болсон боловч ${you.n} ${mntWords(c.num("dealOwed"))}ийг одоог хүртэл төлөөгүй байна.`];
  const v = VERB[d === "stop" ? "act" : d];
  const owed = !v.it
    ? `Гэрээгээр ${you.n} дараах үүргийг хүлээсэн: ${list}.`
    : s === "part"
      ? `Гэрээгээр ${you.n} ${me.d} ${v.it} ${v.inf} үүрэг хүлээсэн. Үүнээс дараахыг нь зохих ёсоор ${v.not} байна: ${list}.`
      : `Гэрээгээр ${you.n} дараах ${v.acc} ${me.d} ${v.inf} үүрэг хүлээсэн: ${list}.`;
  const states: Record<State, string> = {
    none: `Энэ ${v.acc} ${v.inf} хугацаа ${due} болсон боловч ${you.n} одоог хүртэл ${v.not} байна.`,
    part: `Энэ ${v.acc} ${v.inf} хугацаа ${due} болсон${v.it ? "" : ` боловч ${you.n} бүрэн, зохих ёсоор ${v.not} байна`}.`,
    late: `Энэ ${v.acc} ${you.n} ${due} ${v.inf} ёстой байсан боловч ${dayMn(c.get("dealDone"))} ${v.did}.`,
    soon: `Энэ ${v.acc} ${you.n} ${due} ${v.inf} ёстой. Энэ хугацаанд ${v.wont} нь илт болсон.`,
    broke: `${you.N} энэ үүргээ ${due} зөрчсөн.`,
  };
  return [owed, states[s]];
}

function facts(c: Ctx, w: Who): ClauseSource[] {
  const { me, you, both } = w;
  const [s, d, sum, name] = [state(c), duty(c), mntWords(c.num("dealPaid")), joined(c, "dealName")];
  const [owed, how] = empty(c) ? [] : breach(c, w);
  const value = priced(c) ? (d === "goods" ? "Энэ барааны одоогийн" : "Энэ эд зүйлийн одоогийн") : s === "broke" ? "Гэрээний нийт" : s === "late" ? "Хугацаа хоцроосон үүргийн" : "Гүйцэтгээгүй үүргийн";
  const paid = rest(c)
    ? `${me.N} гэрээний дагуу ${you.d} ${deposit(c) ? "дэнчин өгсөн" : "мөнгө төлсөн"}. Үүнээс ${you.g} гүйцэтгэсэн хэсгийн үнийг хасахад ${sum} үлдэж байна.`
    : `${me.N} гэрээний дагуу ${you.d} ${deposit(c) ? `${sum}ийн дэнчин өгсөн` : `${sum} төлсөн`}.`;
  const fate = FATE[c.get("dealThingNow")];
  const now = gone(c) ? ` ${fate ? `${you.N} энэ эд зүйлийг ${fate[0]}` : "Энэ эд зүйлийг биетээр нь буцаах боломжгүй болсон"}. Үнэ нь ${mntWords(c.num("dealThingSum"))}.` : "";
  return factsOf([
    ["made", empty(c) ? `${both} дараах гэрээг харилцан тохиролцсон боловч бичгээр хийгээгүй: ${name}.` : `${both} дараах гэрээг ${written(c) ? "бичгээр хийсэн" : "харилцан тохиролцсон"}: ${name}.`],
    ["duty", owed],
    ["state", how],
    ["value", !!c.get("dealValue") && `${value} үнэ ${mntWords(c.num("dealValue"))}.`],
    ["mine", c.is("dealMine", MINE_DONE) ? `${me.N} гэрээгээр хүлээсэн үүргээ гүйцэтгэсэн.` : c.is("dealMine", MINE_LATER) && `${me.G} үүрэг гүйцэтгэх хугацаа болоогүй байна.`],
    ["paid", gaveMoney(c) && paid],
    ["thing", gaveThings(c) && `${me.N} гэрээний дагуу ${you.d} дараах эд зүйлийг өгсөн: ${joined(c, "dealThing")}.${now}`],
    ["asked", d === "stop" ? timeFact(w, c.get("dealAsked"), "зөрчлөө зогсоохыг", "зөрчлөө зогсоохгүй") : timeFact(w, c.get("dealAsked"))],
    ["ready", c.is("dealHow", ALL) && !fresh(c) && `${me.N} гэрээгээр ${you.abl} авсан зүйл байвал буцааж өгөхөд бэлэн байна.`],
    ["fine", fine(c) && fineFact(w, c.num("dealExtraSum"))],
    ["loss", loss(c) && lossFact(w, joined(c, "dealCosts"), c.num("dealExtraSum"))],
  ]);
}

const PER_LINE = "Мөр бүрд нэг";
const dutyField = (x: X): { label: string; placeholder: string } => {
  const [part, d] = [state(x) === "part", duty(x)];
  if (d === "goods") return { label: `${part ? "Аль барааг нь өгөөгүй вэ?" : "Ямар бараа, хэдий хэмжээтэй вэ?"} ${PER_LINE}`, placeholder: "Арматур, 12 мм, 8 тонн" };
  if (d === "things") return { label: `${part ? "Аль эд зүйлийг нь өгөөгүй вэ?" : "Ямар эд зүйл вэ?"} ${PER_LINE}`, placeholder: "Кофены машин, сериал дугаар …" };
  if (d === "money") return { label: `Юуны төлбөр вэ? ${PER_LINE}`, placeholder: "Борлуулалтын эрхийн хураамж, 2026 оны 6, 7, 8 дугаар сар" };
  if (d === "stop") return { label: `Юу хийхгүй байх ёстой вэ? «… хийхгүй байх» гэж төгсгөөрэй. ${PER_LINE}`, placeholder: "Дархан-Уул аймагт өөр борлуулагчид энэ барааг нийлүүлэхгүй байх" };
  return { label: `Юу хийх ёстой вэ? «… хийх», «… өгөх» гэж төгсгөөрэй. ${PER_LINE}`, placeholder: "Манай ажилтнуудыг сургах" };
};
const nameField = (x: X): { label: string; placeholder: string } =>
  written(x)
    ? { label: "Гэрээний нэр, дугаар, хийсэн өдөр", placeholder: `${supply(x) ? "Бараа нийлүүлэх" : franchise(x) ? "Франчайзийн" : "Борлуулалтын эрх олгох"} гэрээ, № 12, 2026 оны 3 дугаар сарын 12` }
    : { label: "Юуны тухай, хэзээ тохирсон бэ?", placeholder: `${supply(x) ? "Арматур нийлүүлэх" : franchise(x) ? "Кофе шопын франчайзийн" : "Хөргүүр солилцох"} гэрээ, 2026 оны 3 дугаар сарын 12` };

export const DEAL: Kind = {
  key: "deal",
  option: "Нөгөө тал гэрээгээ биелүүлэхгүй байна",
  group: "Гэрээ, бизнес",
  deal: true,
  hold: true,
  subject: (c) => {
    if (only(c)) return fine(c) ? "Анз гаргуулах тухай" : "Хохирол гаргуулах тухай";
    if (back(c) && !fresh(c)) {
      if (gone(c)) return `Гэрээгээр ${gaveMoney(c) ? "төлсөн мөнгө, " : ""}өгсөн эд зүйлийн үнийг гаргуулах тухай`;
      return deposit(c) ? "Дэнчинг буцаан гаргуулах тухай" : `Гэрээгээр ${gaveThings(c) ? (gaveMoney(c) ? "өгсөн мөнгө, эд зүйлийг" : "өгсөн эд зүйлийг") : "төлсөн мөнгийг"} буцаан гаргуулах тухай`;
    }
    return { goods: "Гэрээгээр тохирсон барааг гаргуулах тухай", things: "Гэрээгээр тохирсон эд зүйлийг гаргуулах тухай", money: "Гэрээгээр төлөх мөнгийг гаргуулах тухай", act: "Гэрээний үүргийг гүйцэтгүүлэх тухай", stop: "Гэрээний зөрчлийг зогсоолгох тухай" }[duty(c)];
  },
  questions: [
    askChoice("dealWant", "Юу шаардах вэ?", "Шаардлага", [DO, BACK, ONLY], { help: "Гэрээг цуцалбал дараа нь биелүүлэхийг нь шаардах боломжгүй." }),
    askChoice("dealFor", "Ямар гэрээ вэ?", "Гэрээний төрөл", [SUPPLY, FRANCHISE, PARTNER, ANOTHER], {
      help: "Байр, машин, газар, түрээс, тээвэр, даатгал, зээл, цалингийн маргаан жагсаалтад өөрийн нэртэй байгаа. Гэмтэлтэй бараа, эсвэл дэлгүүр, компаниас өөртөө авсан бараа, үйлчилгээ бол тэндээс «Төлсөн мөнгөө буцааж авмаар байна» гэж сонгоорой.",
      stop: { is: PARTNER, message: "Хамтран ажиллах гэрээ нь ашиг хуваах, гэрээнээс гарах, дундын хөрөнгөө хуваах өөрийн журамтай. Маргааны жагсаалтаас «Хамтрагчтайгаа маргаантай байна» гэж сонгоорой." },
    }),
    askYesNo("dealForm", "Гэрээгээ бичгээр хийсэн үү?", "Бичгээр хийсэн эсэх", {
      showIf: [when("dealFor", FRANCHISE), when("dealWant", DO, ONLY)],
      help: SIGNED,
      stop: { is: NO, message: `Франчайзийн гэрээг заавал бичгээр хийдэг. Бичгээр хийгээгүй бол хүчин төгөлдөр бус тул биелүүлэхийг, алданги төлөхийг шаардах боломжгүй. Нөгөө тал зөвшөөрвөл одоо бичгээр хийж, хүчинтэй болгож болно. Өгснөө буцааж авах бол ${TO(BACK)}.` },
    }),
    askYesNo("dealPaper", "Гэрээгээ бичгээр хийсэн үү?", "Бичгээр хийсэн эсэх", { skip: (get) => franchise({ get }) && !back({ get }), help: SIGNED }),
    askChoice("dealLegal", "Нөгөө тал аль үүргээ зөрчсөн бэ?", "Зөрчсөн үүрэг", [...Object.keys(LEGAL), BY_DEAL], { skip: (get) => !franchise({ get }) || !written({ get }), help: "Сүүлийнхээс бусад нь хуульд шууд заасан үүрэг тул гэрээнд бичээгүй байсан ч хамаарна." }),
    askChoice("dealOwes", "Нөгөө тал юу хийх ёстой вэ?", "Нөгөө талын үүрэг", [ACT, GIVE, PAY, REFRAIN], {
      skip: (get) => !wantsDo({ get }) || supply({ get }) || (franchise({ get }) && get("dealLegal") !== BY_DEAL),
      help: "Бараа, ажил, түрээсийн мөнгө нэхэх бол маргааны жагсаалтаас «Бараа, ажил, түрээсийн мөнгөө өгөхгүй байна» гэж сонгоорой.",
    }),
    askChoice("dealState", "Юу болсон бэ?", "Зөрчил", [UNDONE, PARTLY, NOT_DUE], {
      skip: (get) => !wantsDo({ get }) || refrains({ get }),
      stop: { is: NOT_DUE, message: `Биелүүлэх хугацаа нь болоогүй бол одоо шаардах эрхгүй. Хугацаа нь өнгөрсний дараа энэ бичгийг хийгээрэй. Биелүүлэхгүй нь илт болсон бол ${TO(BACK)}. Нөгөө тал төлбөрийн чадваргүй болсон бол хугацаанаас нь өмнө ч шаардаж болдог. Тэгэх бол жагсаалтаас «Өөр асуудал» гэж сонгоорой.` },
    }),
    askChoice("dealWhy", "Юу болсон бэ?", "Зөрчил", [UNDONE, PARTLY, BROKE, SURE, WISH], { skip: (get) => !back({ get }) || empty({ get }) || !!legal({ get }), stop: JUST_WISH }),
    askChoice("dealWhyAct", "Юу болсон бэ?", "Зөрчил", [UNDONE, PARTLY, SURE, WISH], { skip: (get) => !back({ get }) || !mustAct({ get }), stop: JUST_WISH }),
    askChoice("dealBreach", "Юу болсон бэ?", "Зөрчил", [UNDONE, PARTLY, LATE, BROKE], { skip: (get) => !only({ get }) || !!legal({ get }) }),
    askChoice("dealBreachAct", "Юу болсон бэ?", "Зөрчил", [UNDONE, PARTLY, LATE], { skip: (get) => !only({ get }) || !mustAct({ get }) }),
    askDate("dealDue", "Хэзээ биелүүлэх ёстой байсан бэ?", "Биелүүлэх ёстой өдөр", {
      skip: (get) => !state({ get }),
      ask: (get) => {
        const s = state({ get });
        if (s === "broke") return { label: "Хэзээ зөрчсөн бэ?", help: "Хэд хэдэн удаа зөрчсөн бол хамгийн эхнийхийг нь бичээрэй." };
        if (s === "soon") return { label: "Хэзээ биелүүлэх ёстой вэ?" };
        return { label: `Хэзээ ${{ goods: "нийлүүлэх", things: "өгөх", money: "төлөх", act: "биелүүлэх", stop: "" }[duty({ get })]} ёстой байсан бэ?`, help: "Хэд хэдэн хугацаатай бол хамгийн эхнийх нь. Гэрээнд өдөр бичээгүй бол шаардсан өдрөөсөө 10 хоногийн дараах өдрийг бичээрэй." };
      },
    }),
    askDate("dealDone", "Хэзээ биелүүлсэн бэ?", "Биелүүлсэн өдөр", { skip: (get) => state({ get }) !== "late" }),
    askChoice("dealMine", "Та гэрээгээр хийх ёстойгоо биелүүлсэн үү?", "Өөрийн үүрэг", [MINE_DONE, MINE_LATER, MINE_NOT], { showIf: [when("dealWant", DO)], help: "Төлөх ёстой мөнгөө төлсөн, өгөх ёстой зүйлээ өгсөн эсэх." }),
    askChoice("dealAsked", TIME_LABEL, "Нэмэлт хугацаа", TIMES, {
      skip: (get) => !back({ get }) || !["none", "part", "broke"].includes(state({ get }) ?? ""),
      ask: (get) => ({ label: state({ get }) === "broke" ? "Зөрчлөө зогсоохыг нь шаардаж, хугацаа өгсөн үү?" : TIME_LABEL, help: TIME_HELP }),
    }),
    askChoice("dealGave", "Гэрээгээр нөгөө талд юу өгсөн бэ?", "Өгсөн зүйл", [MONEY, DEPOSIT, THINGS, BOTH, NOTHING], {
      showIf: [when("dealWant", BACK)],
      help: "Гэрээ хийснийг батлах гэж өгсөн, төлбөрт нь оруулж тооцох мөнгийг дэнчин гэдэг. Түүнээс гадна мөнгө төлсөн бол «Мөнгө, урьдчилгаа» гэж сонгоорой.",
      stop: { is: NOTHING, message: `Юу ч өгөөгүй бол буцааж авах зүйл алга. Нэмэлт хугацаа өгсөн ч үр дүн гараагүй бол гэрээнээс татгалзаж байгаагаа «Гэрээ цуцлах мэдэгдэл» гэсэн баримтаар мэдэгдээрэй. Алданги, хохирлоо төлүүлэх бол ${TO(ONLY)}.` },
    }),
    askChoice("dealHow", "Төлсөн мөнгөнөөсөө хэдийг нь буцааж авах вэ?", "Буцааж авах хэсэг", [ALL, REST], {
      skip: (get) => !gaveMoney({ get }) || state({ get }) === "none",
      help: "Гэрээг цуцалбал хоёр тал авснаа буцааж өгдөг. Буцаах боломжгүй зүйлийн үнийг мөнгөөр төлдөг.",
    }),
    askMoney("dealPaid", "Нөгөө талд нийт хэдэн төгрөг төлсөн бэ?", "Буцааж авах мөнгө", {
      example: "10 000 000",
      skip: (get) => !gaveMoney({ get }),
      ask: (get) => ({ label: rest({ get }) ? "Биелүүлсэн хэсгийн үнийг хасаад хэдэн төгрөг үлдэх вэ?" : deposit({ get }) ? "Хэдэн төгрөгийн дэнчин өгсөн бэ?" : "Нөгөө талд нийт хэдэн төгрөг төлсөн бэ?" }),
    }),
    askChoice("dealThingNow", "Нөгөө тал тэр эд зүйлийг яасан бэ?", "Эд зүйлийн байдал", [THERE, ...Object.keys(FATE)], { skip: (get) => !gaveThings({ get }) || empty({ get }), help: "Ашигласан, зарсан, гэмтээсэн бол хуулиар үнийг нь мөнгөөр төлдөг. Мэдэхгүй бол эхнийхийг нь сонгоорой." }),
    askYesNo("dealThingBack", "Өгсөн эд зүйлээ биетээр нь буцааж авах боломжтой юу?", "Эд зүйлийг буцаах боломж", { skip: (get) => !gaveThings({ get }) || !empty({ get }), help: "Боломжгүй бол үнийг нь шаардана." }),
    askMoney("dealThingSum", "Тэр эд зүйл хэдэн төгрөгийн үнэтэй вэ?", "Эд зүйлийн үнэ", { example: "6 000 000", skip: (get) => !gone({ get }) }),
    askMoney("dealOwed", "Хэдэн төгрөг төлөөгүй байна вэ?", "Төлөөгүй мөнгө", { example: "8 000 000", skip: (get) => duty({ get }) !== "money", help: "Алданги, торгуулийг энд оруулахгүй." }),
    askChoice("dealExtra", "Үүнээс гадна юу шаардах вэ?", "Нэмэлт шаардлага", [NO_EXTRA, PENALTY, LOSS], { skip: (get) => !extras({ get }) || !written({ get }), help: EXTRA_HELP }),
    askYesNo("dealLoss", "Гарсан зардал, хохирлоо бас шаардах уу?", "Зардал, хохирол", { skip: (get) => !extras({ get }) || written({ get }), help: "Баримтаар нотлох ёстой. Бичгээр тохироогүй алданги, торгуулийг шаардах эрхгүй." }),
    askChoice("dealOnly", "Алийг нь шаардах вэ?", "Алданги, эсвэл хохирол", [PENALTY, LOSS], { skip: (get) => !only({ get }) || !written({ get }), help: EXTRA_HELP }),
    askMoney("dealValue", "Биелүүлээгүй хэсгийнх нь үнэ хэдэн төгрөг вэ?", "Үүргийн үнэ", {
      example: "12 000 000",
      skip: (get) => !priced({ get }) && (!fine({ get }) || duty({ get }) === "money"),
      ask: (get) => {
        const s = state({ get });
        if (priced({ get })) return { label: `Өгөөгүй ${duty({ get }) === "goods" ? "бараа" : "эд зүйл"} одоо хэдэн төгрөгийн үнэтэй вэ?`, help: MARKET };
        if (s === "broke") return { label: "Гэрээний нийт үнэ хэдэн төгрөг вэ?" };
        return s === "late" ? { label: "Хоцроосон хэсгийнх нь үнэ хэдэн төгрөг вэ?", help: "Бүгдийг нь хоцроосон бол гэрээний нийт үнэ." } : { label: "Биелүүлээгүй хэсгийнх нь үнэ хэдэн төгрөг вэ?", help: "Юу ч биелүүлээгүй бол гэрээний нийт үнэ." };
      },
    }),
    askMoney("dealExtraSum", "Нийт хэдэн төгрөг болсон бэ?", "Алданги, хохирлын дүн", {
      example: "2 000 000",
      skip: (get) => !fine({ get }) && !loss({ get }),
      ask: (get) => (fine({ get }) ? { label: "Алданги, торгууль нийт хэдэн төгрөг болсон бэ?", help: FINE_HELP } : { label: "Зардал, хохирол нийт хэдэн төгрөг болсон бэ?", help: "Гаргасан зардал, эд хөрөнгийн алдагдал, зайлшгүй орох байсан орлого орно." }),
    }),
    askMoney("dealThingWorth", "Өгсөн эд зүйл тань одоо хэдэн төгрөгийн үнэтэй вэ?", "Өгсөн эд зүйлийн үнэ", { example: "6 000 000", skip: (get) => !gaveThings({ get }) || gone({ get }), help: MARKET }),
  ],
  sample: { dealDue: "2026-09-30", dealDone: "2026-10-25", dealPaid: "10000000", dealThingSum: "6000000", dealOwed: "8000000", dealValue: "12000000", dealExtraSum: "2000000", dealThingWorth: "6000000" },
  claimOnly: ["dealThingWorth"],
  early: { dealAsked: TIME_FIRST },
  later: { dealAsked: { from: NOT_ASKED, to: GAVE_TIME } },
  check: (a) => {
    const x: X = { get: (id) => a[id] ?? "" };
    if (state(x) === "late" && a.dealDue && a.dealDone && a.dealDone <= a.dealDue) return { id: "dealDone", message: `Биелүүлсэн өдөр нь биелүүлэх ёстой байсан өдрөөс хойш байх ёстой. ${DAYS_AGAIN}` };
    return fine(x) && tooMuch(a.dealExtraSum, duty(x) === "money" ? a.dealOwed : a.dealValue) ? { id: "dealExtraSum", message: FINE_CAP } : null;
  },
  fields: (a) => {
    const x: X = { get: (id) => a[id] ?? "" };
    return [
      { key: "dealName", ...nameField(x) },
      ...(state(x) ? [{ key: "dealDuty", ...dutyField(x), multiline: true }] : []),
      ...(gaveThings(x) ? [{ key: "dealThing", label: `Ямар эд зүйл өгсөн бэ? ${PER_LINE}`, placeholder: "Дэлгүүрийн лангуу, 3 ширхэг", multiline: true }] : []),
      ...(loss(x) ? [{ key: "dealCosts", label: `Ямар зардал, хохирол гарсан бэ? ${PER_LINE}`, placeholder: supply(x) && !wantsDo(x) && !fresh(x) && state(x) !== "late" ? "Барааг өөр газраас үнэтэй авсан зөрүү, 1 200 000 төгрөг" : "Ажил зогссон хугацааны түрээсийн төлбөр, 1 200 000 төгрөг", multiline: true }] : []),
    ];
  },
  asks: (c, w): Ask[] => [
    ...(only(c) ? [] : back(c) && !fresh(c) ? backAsks(c, w) : [doAsk(c, w)]),
    ...(fine(c) ? [fineAsk(c.num("dealExtraSum"))] : loss(c) ? [lossAsk(c.num("dealExtraSum"))] : []),
  ],
  closing: (c, { me }) => {
    if (!fresh(c)) return "";
    const sum = mntWords(c.num("dealPaid"));
    const paid = deposit(c) ? (rest(c) ? `дэнчингийнхээ үлдсэн ${sum}ийг` : `өгсөн ${sum}ийн дэнчингээ`) : `${rest(c) ? "илүү төлсөн" : "төлсөн"} ${sum}өө`;
    const things = gone(c) ? "өгсөн эд зүйлийнхээ үнийг шаардана" : "өгсөн эд зүйлээ буцааж авна";
    const own = !gaveMoney(c) ? things : !gaveThings(c) ? `${paid} буцааж авна` : gone(c) ? `${paid} буцааж авч, ${things}` : `${paid}, мөн ${things}`;
    return `Энэ хугацаанд ${duty(c) === "stop" ? "зөрчлөө зогсоохгүй" : "үүргээ гүйцэтгэхгүй"} бол ${me.n} гэрээнээс татгалзаж, ${own}.`;
  },
  facts,
  grounds: (c, w) => [...(back(c) ? backGrounds(c, w) : [...broken(c, w), ...(only(c) ? [] : [right(c, w)])]), ...extraGrounds(c, w)],
  docs: [
    { option: "Гэрээ, хавсралт", text: "Гэрээ, түүний хавсралтын хуулбар" },
    { option: "Төлбөрийн баримт, дансны хуулга", text: "Төлбөрийн баримт, дансны хуулга" },
    { option: "Захиалга, нэхэмжлэх", text: "Захиалга, төлбөрийн нэхэмжлэхийн хуулбар" },
    { option: "Хүлээлцсэн акт, падаан", text: "Хүлээлцсэн акт, падаан" },
    { option: "Албан бичиг, имэйл, чат", text: "Албан бичиг, имэйл, чатын хэвлэмэл хуулбар" },
    { option: "Зөрчлийг харуулсан зураг, бичлэг", text: "Зөрчлийг харуулсан зураг, бичлэг" },
    { option: "Зардал, хохирлын баримт", text: "Зардал, хохирлын баримт, тооцоо" },
    { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: () => "defendant",
  quick: moneyOnly,
  explain: (t) => {
    const quits = back(t) && !empty(t);
    return textsOf([
      [empty(t), "Бичгээр хийгээгүй франчайзийн гэрээ хүчин төгөлдөр бус. Хоёр тал авсан бүх зүйлээ харилцан буцааж өгнө. Буцаах боломжгүй бол үнийг нь төлнө."],
      [quits, `Гэрээнд цуцлах журам, хугацаа бичсэн бол эхлээд түүнийг дагаарай.${supply(t) ? "" : " Урт хугацаатай гэрээг цуцлах үндэслэл байгааг мэдсэнээсээ хойш ердийн боломжит хугацаанд цуцалдаг тул бүү удаарай."}`],
      [quits && !fresh(t), QUIT_NOTICE],
      [only(t) && state(t) !== "late", `Гэрээгээ биелүүлэхийг нь ч бас шаардах бол ${TO(DO)}. Алданги, хохирлоо тэнд хамт шаардаж болно.`],
      [wantsDo(t) && duty(t) === "act" && !giver(t), `Ажил, туслалцааны үүргийг нь өөрөө, эсвэл өөр хүнээр гүйцэтгүүлж, зардлаа нэхэх бас нэг зам бий. Тэгэх бол ${TO(ONLY)}.`],
      [wantsDo(t) && duty(t) === "goods", "Гэрээнд өөрөөр заагаагүй бол барааг худалдагчийн байгаа газраас өөр газар хүргүүлэх, тээвэрлүүлэх зардлыг худалдан авагч буюу та хариуцна."],
      [back(t) && supply(t) && gaveMoney(t), "Дэлгүүр, компаниас өөрийн хэрэгцээнд авсан бараа бол жагсаалтаас «Төлсөн мөнгөө буцааж авмаар байна» гэж сонгоорой. Тэгвэл хэрэглэгчийн эрхийг хамгаалах байгууллагад өгөх гомдол хамт гарна."],
      [t.is("dealFor", ANOTHER) && duty(t) !== "things", "Нөгөө талын барааг түүний нэрээр, түүний зардлаар борлуулахад зуучилж байсан бол гэрээ дууссаны дараа нөхөн олговор авах эрхтэй байж болно. Гэрээ дууссанаас хойш нэг жилийн дотор жагсаалтаас «Өөр асуудал» гэж сонгож шаардаарай."],
      [!written(t) && !empty(t), "Амаар, зурвасаар тохирсон гэрээ ихэнхдээ хүчинтэй. Харин ийм гэрээ байсныг, юу тохирсноо та нотлох ёстой. Зурвас, шилжүүлгийн баримтаа хавсаргаж, гэрчээ бэлдээрэй."],
    ]);
  },
  warn: (t) => {
    const [quits, s] = [back(t) && !empty(t), state(t)];
    return [
      ...(empty(t) ? [] : [contractLimit()]),
      ...notesOf([
        [empty(t), "Бичгээр хийх ёстой байсан гэрээг гэрчээр нотлох эрхгүй. Мөнгө, эд зүйл өгснөө шилжүүлгийн баримт, зурвас, хүлээлцсэн акт зэрэг бусад баримтаар нотлоорой.", "42.11"],
        [quits && s !== "soon", "Ялимгүй зөрчлийн төлөө, эсвэл зөрчилд өөрөө голлон буруутай бол гэрээнээс татгалзаж болохгүй. Зөрчил нь хэр ноцтойг, өөрийнхөө үүргийг биелүүлснээ баримтаар харуулаарай.", "225.4"],
        [quits && s === "part" && supply(t), "Барааг хэсэг хэсгээр нийлүүлэхээр тохирсон бол нэг удаа биелүүлээгүйгээс дараагийн нийлүүлэлт нь биелэхгүй байх бодит нөхцөл бий болсныг харуулаарай.", "249.3"],
        [quits && s === "part" && !supply(t), "Заримыг нь биелүүлсэн бол үлдсэнийг нь биелүүлэх нь танд яагаад ашиггүй болсныг тайлбарлаарай.", "225.3"],
        [s === "soon", "Биелүүлэхгүй нь гарцаагүй, илт болсныг та нотлох ёстой. Нөгөө талын бичгийн хариу, зурвасыг хавсаргаарай.", "225.5"],
        [quits && !gaveMoney(t) && s !== "none", "Авсан зүйлээ буцааж өгөх боломжгүй, эсвэл ашигласан, муутгасан бол үнийг нь мөнгөөр нөхөн төлөх ёстой.", "205.2"],
        [deposit(t) && !empty(t), "Гэрээ биелээгүйн хариуцлагыг дэнчин өгсөн тал өөрөө хүлээх бол дэнчин нөгөө талд үлдэнэ.", "233.3"],
        [t.is("dealMine", MINE_NOT), "Нөгөө тал түрүүлж гүйцэтгэхээр тохироогүй бол таныг үүргээ биелүүлэх хүртэл тэр гүйцэтгэхээс татгалзаж болно.", "209.1"],
        [fine(t), "Анз буюу алданги, торгуулийн хэмжээ илт их байвал шүүх түүнийг багасгаж болно.", "232.8"],
        [loss(t) && (!quits || fresh(t)), "Хохирлыг баримтаар нотолно. Зөрчлөөс болж олж чадаагүй орлогыг зайлшгүй орох байсан нь тодорхой бол л хохиролд тооцно.", "227.3"],
        [loss(t) && quits && !fresh(t), "Гэрээнээс татгалзахад хүрсэн нь нөгөө талын буруу биш бол нөгөө тал татгалзсантай холбоотой хохирлыг төлөхгүй.", "227.2"],
        [loss(t) && (!quits || fresh(t)) && (s === "none" || s === "late"), "Хугацаа хэтэрсэн нь нөгөө талын буруугаас болоогүй бол хугацаа хэтрүүлсэнд тооцохгүй.", "222.2"],
        [franchise(t) && !giver(t) && (quits || loss(t)), "Эрх шилжүүлэгч (франчайз олгосон тал) франчайзаас олох орлогод баталгаа гаргадаггүй тул орлого бага байсан нь дангаараа зөрчил биш. Харин худал мэдээллээр хуурсан бол мэдсэнээсээ хойш нэг жилийн дотор маргааны жагсаалтаас «Гэрээг хүчингүйд тооцуулмаар байна» гэж сонгоорой.", "338.3"],
        [franchise(t) && quits, "Франчайзийн гэрээ дууссаны дараа эрх шилжүүлэгч (франчайз олгосон тал) франчайз авсан талд тодорхой нутаг дэвсгэрт өөртэйгөө өрсөлдөхийг нэг жил хүртэл хугацаагаар хориглож болно.", "337.1"],
        [t.is("dealFor", ANOTHER) && !written(t), `Бизнест зориулсан түрээс, санхүүгийн түрээс, онцгой эрхтэй зуучлал, нэр, дүр төрх ашиглуулах гэрээг бичгээр хийгээгүй бол хүчин төгөлдөр бус. ${ELSE}`, "42.10"],
        [t.is("dealFor", ANOTHER) && written(t), `Оффис, дэлгүүр, агуулах түрээслэх гэрээг улсын бүртгэлд бүртгүүлээгүй бол хүчин төгөлдөр бус. ${ELSE}`, "318.4"],
        [duty(t) === "things", "Үл хөдлөх хөрөнгөтэй холбоотой нэхэмжлэлийг тэр хөрөнгө байгаа газрын шүүхэд өгдөг.", "IHSH-16.1"],
        [wantsDo(t) || supply(t), "Гэрээнд үүргийг хаана гүйцэтгэхийг тусгайлан заасан бол нэхэмжлэлээ тэр газрын шүүхэд ч гаргаж болно.", "IHSH-15.2"],
      ]),
    ];
  },
  relies: ["42.1", "56.3", "56.5", "59.1", "59.4", "204.1", "204.2", "204.3", "204.4", "208.3", "208.4", "208.6", "221.4", "225.2", "227.5", "232.4", "232.6", "232.7", "233.1", "245.1", "313.3", "318.3", "336.2", "338¹.2", "355.2", "355.6", "411.4", "415.1", "418.1", "418.7", "HEHT-20.1", "IHSH-38.1", "IHSH-63.1.2"],
};
