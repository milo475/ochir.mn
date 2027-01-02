import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMoney, askYesNo, when, type Ctx } from "@/lib/bichuuleh/kit/assemble";
import { capital } from "@/lib/bichuuleh/kit/words";
import { LATE as EXPIRED, contractLimit, joined, tooMuch, type Ask, type Get, type Ground, type Kind, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { BUILDING_LAW, CONSUMER_LAW, buildingOffice, consumerOffice } from "@/lib/bichuuleh/papers/kinds/offices";
import {
  DAYS_AGAIN, EXTRA_HELP, FINE_CAP, FINE_HELP, GAVE_TIME, HOPELESS, LOSS, NOT_ASKED, NO_EXTRA, PENALTY, QUIT_NOTICE, TIMES, TIME_FIRST, TIME_HELP, TIME_LABEL,
  factsOf, fineAsk, fineFact, fineGround, lossAsk, lossFact, lossGround, notesOf, order, quitWhy, textsOf, timeFact, type X,
} from "@/lib/bichuuleh/papers/kinds/shared-k-buy";
import { dayMn, mntWords } from "@/lib/bichuuleh/text";
import type { ClauseSource } from "@/lib/bichuuleh/types";

/**
 * Авсан байр, машин, газрын маргаан. Хоёр өөр үндэслэлийг хольж болохгүй:
 *  - Баригдаж дуусаагүй байхад нь захиалсан байр: ажил гүйцэтгэх гэрээ (IH-343–355).
 *  - Бэлэн байр, машин, газар: худалдах-худалдан авах гэрээ (IH-243–261); газар эзэмших эрх бол эрх худалдах (IH-260).
 */
const ORDERED = "Баригдаж байхад нь захиалсан байр";
const FLAT = "Бэлэн орон сууц, байшин";
const CAR = "Машин";
const LAND = "Газар";
const OWN = "Өмчлөх эрх";
const HOLD = "Эзэмших эрх";

const LATE = "Хугацаандаа хүлээлгэж өгөөгүй";
const TARDY = "Хүлээлгэж өгсөн ч хугацаа хоцроосон";
const FROZEN = "Хугацаа нь болоогүй ч баригдахгүй нь илт болсон";
const NOTHING = "Хүлээлгэж өгөөгүй";
const UNNAMED = "Хүлээж авсан ч нэр дээр минь шилжүүлж өгөхгүй байна";
const UNNAMED_CAR = "Машин надад байгаа ч нэр шилжүүлэх бичгийг нь өгөхгүй байна";
const NOT_OUT = "Нэр дээр минь шилжүүлсэн ч чөлөөлж өгөхгүй байна";
const BAD = "Доголдолтой байна";
const SMALL = "Талбай нь гэрээнд бичсэнээс бага байна";
const RIGHTS = "Барьцаанд, битүүмжлэлтэй, эсвэл өөр хүнийх байсан";

const HIDDEN = "Хүлээж авахад мэдэх боломжгүй байсан, 3 жилийн дотор гомдол гаргаж байна";
const EARLY = "Хүлээж авахдаа анзаараагүй, 6 сарын дотор гомдол гаргаж байна";
const SAID = "Хүлээж авахдаа мэдээд, гомдлоо тэр үед нь гаргасан";
const WARRANTY = "Гэрээнд бичсэн баталгаат хугацаанд мэдсэн";
const KNEW = "Хүлээж авахдаа мэдсэн ч гомдол гаргаагүй";
const OVER = "Эдгээр хугацаа өнгөрсөн";
const IN_SIX = "Эрх нь надад шилжсэнээс хойш 6 сарын дотор, эсвэл өмнө нь";
const AFTER = "Эрх нь надад шилжсэнээс хойш 6 сар өнгөрсний дараа";
const KNOWN = "Авахаасаа өмнө мэдэж байсан";

const PERFORM = "Гэрээгээ биелүүлж, шилжүүлж өгөхийг";
const BACK = "Гэрээнээс татгалзаж, төлсөн мөнгөө буцааж авахыг";
const FIX = "Үнэгүй засуулахыг";
const COST = "Өөрөө засуулсан зардлаа авахыг";
const CHEAP = "Үнийг нь буулгахыг";
const CLEAR = "Тэр эрх, барьцааг арилгуулахыг";
const PAID = "Өөрөө төлж арилгасан мөнгөө авахыг";

const SIGNED = "Тийм";
const REFUSES = "Үгүй, үнийн ихэнхийг төлсөн ч гэрчлүүлэхээс татгалзаж байна";
const NOT_SIGNED = "Үгүй";
const FULL = "Бүрэн төлсөн";
const PART = "Үлдэгдэлтэй, эсвэл төлөөгүй";
const MORE = "Тийм, гэрээнд үнэ нэмэх тухай заалт байхгүй";
const MORE_AGREED = "Тийм, гэрээнд үнэ нэмэх тухай заалт бий";
const NO_MORE = "Үгүй";

type Case = "late" | "tardy" | "frozen" | "nothing" | "unnamed" | "notOut" | "bad" | "small" | "rights";
type Want = "do" | "extra" | "back" | "out" | "fix" | "cost" | "cheap" | "small" | "clear" | "paid";
const CASES: Record<string, Case> = { [LATE]: "late", [TARDY]: "tardy", [FROZEN]: "frozen", [NOTHING]: "nothing", [UNNAMED]: "unnamed", [UNNAMED_CAR]: "unnamed", [NOT_OUT]: "notOut", [BAD]: "bad", [SMALL]: "small", [RIGHTS]: "rights" };
const WANTS: Record<string, Want> = { [PERFORM]: "do", [BACK]: "back", [FIX]: "fix", [COST]: "cost", [CHEAP]: "cheap", [CLEAR]: "clear", [PAID]: "paid" };
/** Нэр, ялгал нь; тодорхойлох талбар; доголдол, зардлын жишээ */
const THING: Record<string, { n: string; g: string; d: string; acc: string; label: string; example: string; flaw: string; cost: string }> = {
  [ORDERED]: { n: "байр", g: "байрны", d: "байранд", acc: "байрыг", label: "Байрны хаяг, байршил, давхар, тоот, талбай", example: "Хан-Уул дүүрэг, 15-р хороо, … хотхон, 3-р блок, 8 давхар, 45 тоот, 56 м²", flaw: "Угаалгын өрөөний таазнаас ус нэвтэрдэг", cost: "Түр түрээсэлсэн байрны хөлс, 4 сар, 3 200 000 төгрөг" },
  [FLAT]: { n: "байр", g: "байрны", d: "байранд", acc: "байрыг", label: "Хаяг, улсын бүртгэлийн дугаар, талбай", example: "Баянгол дүүрэг, 3-р хороо, 15-р байр, 24 тоот, Ү-…, 48 м²", flaw: "Унтлагын өрөөний хана өвөл хөлдөж, чийг татдаг", cost: "Түр түрээсэлсэн байрны хөлс, 2 сар, 1 600 000 төгрөг" },
  [CAR]: { n: "автомашин", g: "автомашины", d: "автомашинд", acc: "автомашиныг", label: "Марк, загвар, улсын дугаар, арлын дугаар", example: "Тоёота Приус 30, 1234 УБА, арлын дугаар …", flaw: "Хөдөлгүүр нь тос алддаг", cost: "Машин ачуулсан зардал, 250 000 төгрөг" },
  [LAND]: { n: "газар", g: "газрын", d: "газарт", acc: "газрыг", label: "Газрын хаяг, нэгж талбарын дугаар, хэмжээ", example: "Сонгинохайрхан дүүрэг, 21-р хороо, …-р гудамж, 7 тоот, нэгж талбарын дугаар …, 700 м²", flaw: "Доогуур нь дулааны шугам өнгөрдөг тул барилга барих боломжгүй", cost: "Хашаа буулгаж нүүлгэсэн зардал, 1 800 000 төгрөг" },
};

const it = (x: X) => THING[x.get("buyWhat")] ?? THING[FLAT]!;
const ordered = (x: X) => x.get("buyWhat") === ORDERED;
const car = (x: X) => x.get("buyWhat") === CAR;
const hold = (x: X) => x.get("buyLand") === HOLD;
const title = (x: X) => (hold(x) ? "эзэмших эрх" : "өмчлөх эрх");
const caseOf = (x: X): Case | undefined => CASES[x.get("buyWrongNew") || x.get("buyWrong") || x.get("buyWrongCar")];
/** Зургаан сараас хойш мэдсэн доголдол, эрхийн зөрчил: зөвхөн үнийг бууруулна (IH-254.2, 254.6) */
const after = (x: X) => x.get("buyFound") === AFTER || x.get("buyFoundRight") === AFTER;
const wantOf = (x: X): Want | undefined => {
  const k = caseOf(x);
  if (!k) return undefined;
  if (k === "frozen") return "back";
  if (k === "tardy") return "extra";
  if (k === "notOut") return "out";
  if (k === "small") return "small";
  if (after(x)) return "cheap";
  return WANTS[x.get(k === "bad" ? "buyFix" : k === "rights" ? "buyClean" : "buyDo")];
};
const among = <T extends string>(v: T | undefined, ...of: T[]) => !!v && of.includes(v);
/** Хүлээлгэж өгөөгүй, эсвэл нэр дээр нь шилжүүлээгүй */
const undone = (x: X) => among(caseOf(x), "late", "nothing", "unnamed");
/** Татгалзахаас өмнө гүйцэтгэх нэмэлт хугацаа өгөөгүй: бичиг нь эхлээд гүйцэтгэхийг шаардана (IH-225.1) */
const fresh = (x: X) => x.get("buyAsked") === NOT_ASKED;
/** Энэ бичгээр шаардах зүйл */
const act = (x: X): Want | undefined => (fresh(x) ? (caseOf(x) === "bad" ? "fix" : "do") : wantOf(x));
/** Үнээ бүрэн төлөөгүй бол зөрүүг буцааж авахгүй, үнийг бууруулна */
const cut = (x: X) => among(wantOf(x), "cheap", "small") && x.get("buyFull") === PART;
const moneyOnly = (x: X) => among(act(x), "extra", "back", "cost", "cheap", "small", "paid") && !cut(x);
const fine = (x: X) => x.get("buyExtra") === PENALTY || x.get("buyOnly") === PENALTY;
const wantsLoss = (x: X) => x.get("buyExtra") === LOSS || x.get("buyOnly") === LOSS || x.get("buyLoss") === YES;

const NOTARY = "Байр, газар шилжүүлэх гэрээг нотариатаар гэрчлүүлэх ёстой.";
const TO_VOID = "«Гэрээг хүчингүйд тооцуулмаар байна» гэж сонгоорой";
const since = (get: Get) => (car({ get }) ? "Машиныг хүлээж авсан өдрөөс тоолно." : "Улсын бүртгэлд нэр дээр тань бичигдсэн өдрөөс тоолно.");

function doAsks(c: Ctx, w: Who): Ask[] {
  const { me } = w;
  const [k, n, which] = [caseOf(c), it(c), `: ${joined(c, "buyThing")}`];
  const worth = c.num(ordered(c) ? "buyPrice" : "buyWorth");
  const request = (head: string, tail: string, price: number) => order(w, "title", `${head} газрыг эзэмших эрхийг ${me.d} шилжүүлэх хүсэлтийг эрх бүхий байгууллагад ${me.com} хамт`, "гаргах", "гаргахыг", tail, price);
  if (k === "late")
    return [order(w, "hand", `Дараах байрыг барьж дуусган, ${me.d} хүлээлгэн`, "өгөх", "өгөхийг", which, worth), order(w, "title", `Дээрх байрны өмчлөх эрхийг ${me.d} шилжүүлж, улсын бүртгэлд`, "бүртгүүлэх", "бүртгүүлэхийг", "", 0)];
  if (car(c))
    return k === "unnamed"
      ? [order(w, "papers", `Дараах автомашиныг ${me.g} нэр дээр бүртгүүлэхэд шаардагдах баримт бичгийг ${me.d}`, "өгөх", "өгөхийг", which)]
      : [order(w, "hand", `Дараах автомашиныг баримт бичгийн хамт ${me.d} хүлээлгэн`, "өгөх", "өгөхийг", which, worth)];
  const deal = `${w.both === "Бид" ? "Бидний" : "Талуудын"} ${dayMn(c.get("buyOn"))} хийсэн ${hold(c) ? "газар эзэмших эрх" : n.n} худалдах, худалдан авах гэрээг`;
  return [
    ...(c.is("buyNotary", REFUSES) ? [{ key: "made", claim: `${deal} хийсэнд тооцуулах.`, letter: `${deal} нотариатаар гэрчлүүлэх.`, worth: 0 }] : []),
    ...(hold(c)
      ? k === "unnamed"
        ? [request("Дараах", which, worth)]
        : [order(w, "hand", `Дараах газрыг ${me.d} хүлээлгэн`, "өгөх", "өгөхийг", which, worth), request("Дээрх", "", 0)]
      : k === "unnamed"
        ? [order(w, "title", `Дараах ${n.g} өмчлөх эрхийг ${me.d} шилжүүлж, улсын бүртгэлд`, "бүртгүүлэх", "бүртгүүлэхийг", which, worth)]
        : [order(w, "hand", `Дараах ${n.acc} ${me.d} хүлээлгэн өгч, өмчлөх эрхийг нь`, "шилжүүлэх", "шилжүүлэхийг", which, worth)]),
  ];
}

/** Зөрчсөн үүрэг нь: гүйцэтгэхийг шаардах, засуулах, гэрээнээс татгалзах бүгд үүнээс эхэлнэ */
function duty(c: Ctx, { me, you }: Who): Ground[] {
  const [k, n] = [caseOf(c), it(c)];
  const broke = (what: string, ...law: string[]): Ground => ({ key: "duty", text: `${you.N} ${what} үүргээ гүйцэтгээгүй байна.`, law });
  if (k === "bad") return [{ key: "duty", text: `${you.N} доголдолтой ${n.n} ${ordered(c) ? "хүлээлгэн өгснөөр" : "шилжүүлснээр"} энэ үүргээ зөрчсөн.`, law: [ordered(c) ? "350.1.6" : hold(c) ? "260.3" : "243.1"] }];
  if (k === "late") return [broke(`байрыг гэрээнд заасан хугацаанд барьж, ${me.g} өмчлөлд шилжүүлэх`, "343.3", "350.1.1")];
  if (ordered(c)) return [broke(`баригдсан байрны өмчлөх эрхийг ${me.d} шилжүүлэх`, "343.3"), { key: "register", text: "Байрны өмчлөх эрх улсын бүртгэлд бүртгүүлснээр үүснэ.", law: ["L13589-5.1"] }];
  if (hold(c)) return [broke(`газар эзэмших эрхийг ${me.d} шилжүүлэх`, "260.1", "260.3")];
  if (car(c)) return [broke(k === "unnamed" ? `автомашинтай холбоотой баримт бичгийг ${me.d} өгөх` : `автомашиныг ${me.d} шилжүүлэх`, "243.1")];
  return [
    broke(k === "unnamed" ? `${n.g} өмчлөх эрхийг ${me.d} шилжүүлэх` : `${n.acc} ${me.d} хүлээлгэн өгч, өмчлөх эрхийг нь шилжүүлэх`, "243.1"),
    ...(k === "unnamed" || act(c) === "do" ? [{ key: "register", text: `Өмчлөх эрх улсын бүртгэлд бүртгүүлснээр ${me.d} шилжинэ.`, law: ["110.1"] }] : []),
  ];
}

function doGrounds(c: Ctx, w: Who): Ground[] {
  const { me, you } = w;
  const papers = car(c) && caseOf(c) === "unnamed";
  return [
    ...(c.is("buyNotary", REFUSES) ? [{ key: "made", text: w.court ? `Иймд ${me.n} гэрээг хийсэнд тооцуулахыг хүсэж байна.` : `${you.N} гэрчлүүлэхээс татгалзсаар байвал ${me.n} шүүхэд хандаж, гэрээг хийсэнд тооцуулахыг хүсэх эрхтэй.`, law: ["42.5"] }] : []),
    ...duty(c, w),
    ...(hold(c) ? [{ key: "request", text: `Энэ хүсэлтийг талууд гаргадаг тул ${you.n} ${me.com} хамт гаргах ёстой.`, law: ["L216-38.2"] }] : []),
    ...(papers ? [{ key: "register", text: `${me.N} автомашиныг өөрийн нэр дээр бүртгүүлэхийн тулд эдгээр баримт бичиг шаардлагатай.`, law: ["L29-17¹.1"] }] : []),
    ordered(c) || papers
      ? { key: "right", text: `Иймд ${me.n} ${you.abl} үүргээ гүйцэтгэхийг шаардах эрхтэй.`, law: ["186.1"] }
      : { key: "right", text: `Иймд ${me.n} ${hold(c) ? "газар эзэмших эрхийг" : it(c).acc} өөртөө шилжүүлэхийг шаардах эрхтэй.`, law: ["227.4"] },
    ...(c.is("buyMore", MORE) ? [{ key: "price", text: `Гэрээнд үнэ нэмэх тухай заагаагүй тул ${me.n} зөвхөн тохирсон үнийг төлөх үүрэгтэй.`, law: [ordered(c) ? "344.1" : "243.1"] }] : []),
  ];
}

/** Доголдлын шаардлагын хугацааг хангасан нь (захиалсан байранд IH-349, худалдсан хөрөнгөд 254.6) */
function inTime(c: Ctx, { me }: Who): Ground {
  if (!ordered(c)) return { key: "time", text: `Иймд ${me.n} энэ шаардлагыг гаргах эрхтэй.`, law: ["254.6"] };
  if (c.is("buyFoundNew", WARRANTY)) return { key: "time", text: "Дутагдлыг баталгаат хугацаанд мэдсэн тул гомдлын шаардлага гаргах хугацааг мэдсэн өдрөөс тоолно.", law: ["349.2"] };
  return { key: "time", text: c.is("buyFoundNew", HIDDEN) ? "Ийм дутагдлыг хүлээн авах үед илрүүлэх боломжгүй байсан тул барилгад зориулсан гурван жилийн хугацаа үйлчилнэ." : `${me.N} гомдлын шаардлагаа энэ зургаан сарын хугацаанд гаргав.`, law: ["349.1"] };
}

/** Хувийн хэрэгцээнд авсан бол хэрэглэгчийн эрхээр нэмж */
function consumer(c: Ctx, { me }: Who): Ground[] {
  const a = act(c) as string;
  if (!c.yes("buyUse")) return [];
  if (ordered(c)) {
    if (a === "fix") return [{ key: "consumer", text: `${me.N} байрыг өөрийн хэрэгцээнд захиалсан хэрэглэгч тул гэрээнд заасан чанартай ажлаар хангуулах эрхтэй.`, law: ["HEHT-5.1"] }];
    return a === "cheap" || a === "small" ? [{ key: "consumer", text: `${me.N} байрыг өөрийн хэрэгцээнд захиалсан хэрэглэгч тул үнийг бууруулахыг шаардах эрхтэй.`, law: ["HEHT-6.4.1"] }] : [];
  }
  const law = caseOf(c) === "bad" ? { fix: "HEHT-6.3.1", cost: "HEHT-6.3.1", cheap: "HEHT-6.3.2", back: "HEHT-6.3.5" }[a] : a === "clear" || a === "paid" ? "HEHT-6.2" : "";
  return law ? [{ key: "consumer", text: `${me.N} автомашиныг өөрийн хэрэгцээнд авсан хэрэглэгч тул энэ шаардлагыг гаргах эрхтэй.`, law: [law] }] : [];
}

function extraGrounds(c: Ctx, w: Who): Ground[] {
  if (fine(c)) return [fineGround(w)];
  if (!wantsLoss(c)) return [];
  const [a, sale] = [act(c), !ordered(c)];
  const [why, law] =
    a === "do" || a === "extra" ? ["Үүргээ гүйцэтгэх хугацаа хэтэрсэн", "222.7"]
    : a === "out" ? ["Чөлөөлж өгөх үүргээ зөрчсөн", "219.1"]
    : a === "back" && sale && !undone(c) ? ["Гэрээг доголдлын улмаас цуцалсан", "256.1"]
    : a === "back" ? [`${capital(w.you.g)} зөрчлөөс болж ${sale ? "гэрээнээс татгалзсан" : "гэрээг цуцалсан"}`, sale ? "227.1" : "355.1"]
    : [sale ? "Доголдолтой зүйл худалдсан" : "Ажлыг доголдолтой гүйцэтгэсэн", sale ? "261.1" : "219.1"];
  return [lossGround(w, why!, law!)];
}

function grounds(c: Ctx, w: Who): Ground[] {
  const { me, you } = w;
  const [a, k, n] = [act(c), caseOf(c), it(c)];
  const want = (what: string, ...law: string[]): Ground => ({ key: "defect", text: `Иймд ${me.n} ${what} шаардаж байна.`, law: hold(c) ? ["260.1", ...law] : law });
  const legal: Ground[] = k === "rights" ? [{ key: "legal", text: `${capital(n.d)} гуравдагч этгээдийн эрх ${a === "paid" ? "байсан" : "байгаа"} нь эрхийн доголдол мөн.`, law: hold(c) ? ["260.1", "252.1"] : ["252.1"] }] : [];
  const back = (why: string): Ground => ({ key: "return", text: `${why} ${you.n} авсан мөнгөө буцааж өгөх үүрэгтэй.`, law: ["205.1"] });
  const quit = (why: string, ...law: string[]): Ground => ({ key: "quit", text: `${why} тул ${me.n} ${ordered(c) && k !== "frozen" ? "гэрээг цуцалж" : "гэрээнээс татгалзаж"} байна.`, law });
  const base = ordered(c) ? ["355.1", "225.1"] : ["225.1"];
  const [why, ...law] = quitWhy(w, c.get("buyAsked"), k === "bad" ? "доголдлыг арилгахгүй" : undefined);
  const flawed = k === "bad" ? duty(c, w) : [];
  if (fresh(c))
    return [
      ...(k === "bad" ? [...flawed, want(`доголдлыг ${you.g} зардлаар арилгуулахыг`, "352.2.1"), inTime(c, w)] : doGrounds(c, w)),
      { key: "quit", text: `${w.letter ? "Энэ бичигт заасан" : "Нэмэлт"} хугацаанд үр дүн гарахгүй бол ${me.n} гэрээнээс татгалзах эрхтэй болно.`, law: base },
      back("Энэ тохиолдолд"),
    ];
  if (a === "do") return doGrounds(c, w);
  if (a === "extra") return [{ key: "duty", text: `${you.N} байрыг гэрээнд заасан хугацаанд хүлээлгэн өгөх үүргээ зөрчсөн.`, law: ["350.1.1"] }];
  if (a === "out")
    return [
      { key: "duty", text: `${you.N} ${n.acc} чөлөөлж өгөөгүй тул ${me.n} үүнийг чөлөөлүүлж, хүлээн авахаар шаардах эрхтэй.`, law: ["227.4"] },
      ...(hold(c) ? [] : [{ key: "mine", text: `${capital(n.g)} өмчлөх эрх ${me.d} шилжиж, чөлөөлж өгөх хугацаа өнгөрсөн тул ${you.n} түүнийг цаашид эзэмших эрхгүй.`, law: ["106.1"] }]),
    ];
  if (k === "frozen") return [quit("Байр гэрээнд заасан хугацаанд баригдаж дуусахгүй нь илт болсон", "225.5"), back("Иймд")];
  if (a === "back" && (undone(c) || ordered(c)))
    return [
      ...duty(c, w),
      ...(k === "bad" ? [inTime(c, w)] : []),
      quit(why, ...(ordered(c) ? ["355.1"] : []), ...law),
      back("Иймд"),
    ];
  if (a === "back") return [...legal, ...flawed, want("гэрээг цуцалж, төлсөн мөнгөө буцааж авахыг", "254.1"), inTime(c, w), back("Гэрээг цуцалсан тул")];
  if (a === "clear") return [...legal, want(`${n.acc} энэ эрхээс чөлөөлөхийг`, "253.1", "254.1"), inTime(c, w)];
  if (a === "paid") return [...legal, want("гуравдагч этгээдийн эрхийг арилгахад гаргасан зардлаа", "254.1"), inTime(c, w)];
  if (a === "fix") return [...flawed, want(`доголдлыг ${you.g} зардлаар арилгуулахыг`, ...(ordered(c) ? ["352.2.1"] : ["254.1", "253.2"])), inTime(c, w)];
  if (a === "cost") return [...flawed, want("доголдлыг арилгахад гаргасан зардлаа", ...(!ordered(c) ? ["254.1"] : c.is("buyCostAsked", HOPELESS) ? ["219.1", "219.3"] : ["352.2.2"])), inTime(c, w)];
  if (a === "small") {
    const missing = cut(c) ? "гэрээний үнийг дутуу талбайн үнээр бууруулахыг" : "дутуу талбайн үнийг буцааж авахыг";
    return ordered(c) ? [want(missing, "353.2", "352.2.3"), inTime(c, w)] : [want(missing, "254.3", "254.4")];
  }
  const down = cut(c) ? "бууруулахыг" : "бууруулж, зөрүүг буцааж авахыг";
  return [...legal, ...flawed, ...(ordered(c) ? [want(`гэрээний үнийг доголдлын хэмжээгээр ${down}`, "352.2.3"), inTime(c, w)] : [want(`доголдлыг арилгахад шаардлагатай мөнгөний хэмжээгээр гэрээний үнийг ${down}`, "254.2")])];
}

function facts(c: Ctx, w: Who): ClauseSource[] {
  const { me, you, both } = w;
  const [k, a, n, right] = [caseOf(c), wantOf(c), it(c), title(c)];
  const [due, sum] = [dayMn(c.get("buyDue")), mntWords(c.num("buySum"))];
  const [flaw, got, is] = [k === "small" ? "талбай дутуу болохыг" : "доголдлыг", ordered(c) ? "Хүлээн авсан" : "Худалдан авсан", a === "cost" || a === "paid" ? "байсан" : "байна"];
  const until = `хугацаа ${due} болсон боловч ${you.n} одоог хүртэл`;
  const state: Record<Case, string> = {
    late: `Гэрээгээр ${you.n} байрыг ${due} хүлээлгэн өгөх ёстой байсан боловч одоог хүртэл өгөөгүй байна.`,
    tardy: `Гэрээгээр ${you.n} байрыг ${due} хүлээлгэн өгөх ёстой байсан боловч ${dayMn(c.get("buyGot"))} хүлээлгэн өгсөн.`,
    frozen: `Гэрээгээр ${you.n} байрыг ${due} хүлээлгэн өгөх ёстой. Байр энэ хугацаанд баригдаж дуусахгүй нь илт болсон.`,
    nothing: car(c) ? `Автомашиныг хүлээлгэн өгөх ${until} өгөөгүй байна.` : `${capital(n.acc)} хүлээлгэн өгч, ${right}ийг шилжүүлэх ${until} гүйцэтгээгүй байна.`,
    unnamed: car(c) ? `${me.N} автомашиныг хүлээн авсан. Нэр шилжүүлэхэд шаардлагатай баримт бичгийг өгөх ${until} өгөөгүй байна.` : `${me.N} ${n.acc} хүлээн авсан. ${capital(right)}ийг ${me.d} шилжүүлэх ${until} шилжүүлээгүй байна.`,
    notOut: `${capital(right)} ${me.d} шилжиж, улсын бүртгэлд бүртгэгдсэн. ${capital(n.acc)} чөлөөлж өгөх ${until} чөлөөлөөгүй байна.`,
    bad: `${got} ${n.n} дараах доголдолтой ${is}: ${joined(c, "buyDefects")}.`,
    small: `${got} ${n.g} талбай гэрээнд зааснаас бага байна: ${joined(c, "buyArea")}.`,
    rights: `Худалдан авсан ${n.d} гуравдагч этгээдийн дараах эрх ${is}: ${joined(c, "buyWhose")}.`,
  };
  const known: Record<string, string> = {
    [HIDDEN]: `${capital(flaw)} байр хүлээн авах үед хэвийн байдлаар илрүүлэх боломжгүй байсан. ${me.N} гомдлын шаардлагыг байр хүлээн авснаас хойш гурван жилийн дотор гаргав.`,
    [EARLY]: `${me.N} ${flaw} байр хүлээн авах үедээ анзаараагүй бөгөөд байрыг хүлээн авснаас хойш зургаан сарын дотор гомдлын шаардлага гаргав.`,
    [SAID]: `${me.N} ${flaw} байр хүлээн авах үедээ мэдэж, гомдлоо тэр үед нь гаргасан.`,
    [WARRANTY]: `${me.N} ${flaw} гэрээнд заасан баталгаат хугацаанд мэдсэн.`,
    [IN_SIX]: `${me.N} үүнийг ${right} шилжсэнээс хойш зургаан сар өнгөрөхөөс өмнө мэдсэн.`,
    [AFTER]: `${me.N} үүнийг ${right} шилжсэнээс хойш зургаан сар өнгөрсний дараа мэдсэн тул тэр хугацаанд доголдлыг арилгуулах, гэрээг цуцлах шаардлага гаргаагүй.`,
  };
  const asked = c.get("buyAsked") || c.get("buyCostAsked");
  const [todo, wont] = k === "bad" ? ["доголдлыг арилгахыг", "доголдлыг арилгахгүй"] : ["үүргээ гүйцэтгэхийг", "үүргээ гүйцэтгэхгүй"];
  const paid =
    c.is("buyFull", FULL) ? `${me.N} гэрээний үнийг бүрэн төлсөн.`
    : cut(c) ? `${me.N} гэрээний үнийг бүрэн төлөөгүй бөгөөд үлдэгдлийг бууруулсан үнээр тооцож төлөхөд бэлэн байна.`
    : c.is("buyFull", PART) ? `${c.is("buyNotary", REFUSES) ? `${me.N} гэрээний үнийн ихэнхийг төлсөн. ` : ""}${me.N} үнийн төлөөгүй хэсгийг гэрээний дагуу төлөхөд бэлэн байна.`
    : a === "back" && `${me.N} гэрээний дагуу ${you.d} ${sum} төлсөн.`;
  const value: Partial<Record<Want, string>> = {
    cost: `${me.N} доголдлыг арилгахад ${sum} зарцуулсан.`,
    paid: `${me.N} энэ эрхийг арилгахад ${sum} төлсөн.`,
    cheap: ordered(c) ? `Доголдлын улмаас байрны үнэ ${sum}өөр буурсан.` : `${k === "rights" ? "Энэ эрхийг" : "Доголдлыг"} арилгахад ${sum} шаардлагатай.`,
    small: `Дутуу талбайн үнэ гэрээний үнээр тооцоход ${sum} болно.`,
  };
  return factsOf([
    ["made", `${both} ${dayMn(c.get("buyOn"))} дараах ${ordered(c) ? "байрыг захиалан бариулах" : `${hold(c) ? "газрыг эзэмших эрхийг" : n.acc} худалдах, худалдан авах`} гэрээ байгуулсан: ${joined(c, "buyThing")}.${c.get("buyPrice") ? ` Гэрээний үнэ ${mntWords(c.num("buyPrice"))}.` : ""}`],
    ["state", state[k!]],
    ["found", known[c.get("buyFoundNew") || c.get("buyFound") || c.get("buyFoundRight")]],
    ["paid", paid],
    ["refuses", c.is("buyNotary", REFUSES) && `${you.N} төлбөрийг хүлээн авсан боловч гэрээг нотариатаар гэрчлүүлэхээс татгалзаж байна.`],
    ["more", c.is("buyMore", MORE) && `${you.N} гэрээгээр тохирсон үнээс илүү мөнгө шаардаж байна.`],
    ["asked", timeFact(w, asked, todo, wont)],
    ["value", a && value[a]],
    ["ready", a === "back" && !fresh(c) && among(k, "unnamed", "bad", "rights") && `${me.N} гэрээгээр авсан зүйлээ ${you.d} буцааж өгөхөд бэлэн байна.`],
    ["fine", fine(c) && fineFact(w, c.num("buyExtraSum"))],
    ["loss", wantsLoss(c) && lossFact(w, joined(c, "buyCosts"), c.num("buyExtraSum"))],
  ]);
}

export const BUY: Kind = {
  key: "buy",
  option: "Авсан байр, машин, газартай холбоотой маргаантай байна",
  group: "Байр, газар, хөрш",
  type: () => "purchase",
  deal: true,
  hold: true,
  subject: (c) => {
    const [a, k, n] = [act(c), caseOf(c), it(c)];
    if (a === "do" && car(c)) return k === "unnamed" ? "Автомашины баримт бичиг гаргуулах тухай" : "Автомашин гаргуулах тухай";
    if (a === "do") return `${capital(k === "unnamed" ? (hold(c) ? n.n : n.g) : `${n.n} хүлээлгэн өгөх,`)} ${title(c)} шилжүүлэх тухай`;
    if (a === "out") return `${capital(n.acc)} чөлөөлүүлэх тухай`;
    if (a === "fix") return `${capital(n.g)} доголдлыг арилгуулах тухай`;
    if (a === "clear") return `${capital(n.acc)} гуравдагч этгээдийн эрхээс чөлөөлүүлэх тухай`;
    if (a === "extra") return fine(c) ? "Анз (алданги, торгууль) гаргуулах тухай" : "Хохирол гаргуулах тухай";
    if (cut(c)) return "Гэрээний үнийг бууруулах тухай";
    return a === "back" ? "Төлсөн мөнгийг буцаан гаргуулах тухай" : a === "cost" || a === "paid" ? "Доголдол арилгасан зардал гаргуулах тухай" : "Үнийн зөрүү гаргуулах тухай";
  },
  questions: [
    askChoice("buyWhat", "Юу авсан бэ?", "Авсан зүйл", [ORDERED, FLAT, CAR, LAND], { help: "Байраа баригдаж дуусахаас өмнө захиалсан бол одоо бэлэн болсон ч эхнийхийг нь сонгоорой." }),
    askChoice("buyLand", "Газрын ямар эрхийг авсан бэ?", "Газрын эрх", [OWN, HOLD], { showIf: [when("buyWhat", LAND)], help: "Гэрээ, гэрчилгээн дээрээ бичсэнээс хараарай." }),
    askChoice("buyWrongNew", "Юу болсон бэ?", "Асуудал", [LATE, TARDY, FROZEN, UNNAMED, BAD, SMALL], { showIf: [when("buyWhat", ORDERED)] }),
    askChoice("buyWrong", "Юу болсон бэ?", "Асуудал", [NOTHING, UNNAMED, NOT_OUT, BAD, SMALL, RIGHTS], {
      showIf: [when("buyWhat", FLAT, LAND)],
      ask: (get) => ({ label: "Юу болсон бэ?", ...(get("buyWhat") === LAND ? { help: "Тохирсон зориулалтаар ашиглаж болохгүй газрыг ч доголдолтой гэж үзнэ." } : {}) }),
    }),
    askChoice("buyWrongCar", "Юу болсон бэ?", "Асуудал", [NOTHING, UNNAMED_CAR, BAD, RIGHTS], { showIf: [when("buyWhat", CAR)], help: "Ослын түүх, гүйлтийг нь нуусан бол доголдолтой гэж сонгоорой." }),
    askChoice("buyFoundNew", "Доголдлыг хэзээ мэдэж, гомдол гаргасан бэ?", "Мэдсэн, гомдол гаргасан үе", [HIDDEN, EARLY, SAID, WARRANTY, KNEW, OVER], {
      skip: (get) => !ordered({ get }) || !among(caseOf({ get }), "bad", "small"),
      ask: (get) => ({ label: caseOf({ get }) === "small" ? "Талбай дутууг хэзээ мэдэж, гомдол гаргасан бэ?" : "Доголдлыг хэзээ мэдэж, гомдол гаргасан бэ?", help: "Байраа хүлээж авсан өдрөөс тоолно. Энэ бичиг ч гомдолд тооцогдоно. Өмнө нь гомдол гаргасан бол тэр өдрөөр нь сонгоорой." }),
      stop: [
        { is: KNEW, message: "Байрыг хүлээж авахдаа доголдлыг нь мэдсэн ч гомдол гаргаагүй бол түүгээр шаардах эрхээ алддаг. Дараа нь илэрсэн өөр доголдол байвал түүгээр энэ бичгийг хийгээрэй." },
        { is: OVER, message: "Байрыг хүлээж авахад мэдэх боломжтой байсан доголдлоор зургаан сарын дотор, боломжгүй байсан доголдлоор гурван жилийн дотор гомдол гаргах ёстой байсан. Барилга ашиглалтад ороод дөрвөн жил болоогүй бол доголдлыг гаргасан буруутай талаар нь арилгуулж болно. Тэгэх бол жагсаалтаас «Өөр асуудал» гэж сонгоорой." },
      ],
    }),
    askChoice("buyFound", "Доголдлыг хэзээ мэдсэн бэ?", "Мэдсэн үе", [WARRANTY, IN_SIX, AFTER, KNOWN], {
      skip: (get) => ordered({ get }) || caseOf({ get }) !== "bad",
      ask: (get) => ({ label: "Доголдлыг хэзээ мэдсэн бэ?", help: since(get) }),
      stop: { is: KNOWN, message: "Доголдлыг нь мэдсээр байж авсан бол түүгээр шаардах эрхгүй болдог. Авсны дараа мэдсэн өөр доголдол байвал түүгээр энэ бичгийг хийгээрэй." },
    }),
    askChoice("buyFoundRight", "Тэр эрх, барьцааг хэзээ мэдсэн бэ?", "Мэдсэн үе", [IN_SIX, AFTER, KNOWN], {
      skip: (get) => caseOf({ get }) !== "rights",
      ask: (get) => ({ label: "Тэр эрх, барьцааг хэзээ мэдсэн бэ?", help: since(get) }),
      stop: { is: KNOWN, message: "Тэр эрх, барьцааг мэдсээр байж авсан бол үүнийг доголдол гэж шаардах эрхгүй болдог. Худалдагч арилгаж өгөхөөр гэрээнд бичсэн бол «Нөгөө тал гэрээгээ биелүүлэхгүй байна» гэж сонгоорой." },
    }),
    askChoice("buyDo", "Юу шаардах вэ?", "Шаардлага", [PERFORM, BACK], { skip: (get) => !undone({ get }), help: "Гэрээнээс татгалзвал дараа нь шилжүүлж өгөхийг шаардах боломжгүй." }),
    askChoice("buyOnly", "Юу шаардах вэ?", "Шаардлага", [PENALTY, LOSS], { skip: (get) => caseOf({ get }) !== "tardy", help: EXTRA_HELP }),
    askChoice("buyFix", "Юу шаардах вэ?", "Шаардлага", [FIX, COST, CHEAP, BACK], { skip: (get) => caseOf({ get }) !== "bad" || after({ get }) }),
    askChoice("buyClean", "Юу шаардах вэ?", "Шаардлага", [CLEAR, PAID, BACK], { skip: (get) => caseOf({ get }) !== "rights" || after({ get }) }),
    askChoice("buyCostAsked", "Засуулахаасаа өмнө засахыг нь шаардаж, хугацаа өгсөн үү?", "Засах хугацаа", [GAVE_TIME, HOPELESS, NOT_ASKED], {
      help: TIME_HELP,
      skip: (get) => !ordered({ get }) || wantOf({ get }) !== "cost",
      stop: { is: NOT_ASKED, message: `Эхлээд засах хугацаа өгөөгүй бол засварын зардлаа шаардах үндэслэлгүй. Оронд нь «${CHEAP}» гэж сонгоорой.` },
    }),
    askChoice("buyAsked", TIME_LABEL, "Нэмэлт хугацаа", TIMES, {
      skip: (get) => wantOf({ get }) !== "back" || !(undone({ get }) || (ordered({ get }) && caseOf({ get }) === "bad")),
      ask: (get) => ({ label: caseOf({ get }) === "bad" ? "Доголдлыг засахыг нь шаардаж, хугацаа өгсөн үү?" : TIME_LABEL, help: TIME_HELP }),
    }),
    askChoice("buyNotary", "Гэрээгээ нотариатаар гэрчлүүлсэн үү?", "Нотариат", [SIGNED, REFUSES, NOT_SIGNED], {
      skip: (get) => ordered({ get }) || car({ get }) || wantOf({ get }) !== "do",
      stop: { is: NOT_SIGNED, message: `${NOTARY} Нөгөө талтайгаа хамт гэрчлүүлсний дараа энэ бичгийг хийгээрэй. Гэрчлүүлэх боломжгүй бол өгсөн мөнгөө буцааж авахаар ${TO_VOID}.` },
    }),
    askChoice("buyNotaryDone", "Гэрээгээ нотариатаар гэрчлүүлсэн үү?", "Нотариат", [SIGNED, NOT_SIGNED], {
      skip: (get) => ordered({ get }) || car({ get }) || !among(wantOf({ get }), "back", "fix", "cost", "cheap", "small", "clear", "paid"),
      stop: { is: NOT_SIGNED, message: `${NOTARY} Гэрчлүүлээгүй бол өгсөн мөнгөө буцааж авахаар ${TO_VOID}.` },
    }),
    askDate("buyOn", "Гэрээгээ хэзээ хийсэн бэ?", "Гэрээ хийсэн өдөр"),
    askDate("buyDue", "Хэзээ өгөх ёстой байсан бэ?", "Өгөх ёстой өдөр", {
      skip: (get) => !(undone({ get }) || among(caseOf({ get }), "tardy", "frozen", "notOut")),
      ask: (get) => {
        const k = caseOf({ get });
        const label = k === "frozen" ? "Байраа хэзээ хүлээж авах ёстой вэ?" : k === "unnamed" ? "Хэзээ нэр дээр тань шилжүүлэх ёстой байсан бэ?" : k === "notOut" ? "Хэзээ чөлөөлж өгөх ёстой байсан бэ?" : "Хэзээ хүлээлгэж өгөх ёстой байсан бэ?";
        return { label, ...(among(k, "late", "tardy", "frozen") ? {} : { help: "Гэрээнд өдөр бичээгүй бол шаардсан өдрөөсөө 10 хоногийн дараах өдрийг бичээрэй." }) };
      },
    }),
    askDate("buyGot", "Байраа хэзээ хүлээж авсан бэ?", "Хүлээж авсан өдөр", { skip: (get) => caseOf({ get }) !== "tardy" }),
    askChoice("buyFull", "Гэрээний үнийг бүрэн төлсөн үү?", "Төлсөн байдал", [FULL, PART], { skip: (get) => !among(wantOf({ get }), "do", "cheap", "small") }),
    askChoice("buyMore", "Нөгөө тал тохирсноос илүү мөнгө нэхэж байна уу?", "Илүү мөнгө нэхсэн", [NO_MORE, MORE, MORE_AGREED], { skip: (get) => wantOf({ get }) !== "do" }),
    askChoice("buyExtra", "Үүнээс гадна юу шаардах вэ?", "Нэмэлт шаардлага", [NO_EXTRA, PENALTY, LOSS], { skip: (get) => !undone({ get }) || !wantOf({ get }), help: EXTRA_HELP }),
    askYesNo("buyLoss", "Гарсан зардал, хохирлоо бас шаардах уу?", "Зардал, хохирол", {
      skip: (get) => !(caseOf({ get }) === "notOut" || (caseOf({ get }) === "rights" && !after({ get })) || (caseOf({ get }) === "bad" && among(wantOf({ get }), "fix", "cost", "back"))),
      help: "Гэмтсэн эд зүйл, түр амьдарсан байрны хөлс, мэргэжлийн дүгнэлтийн төлбөр гэх мэт. Баримтаар нотлох ёстой.",
    }),
    askMoney("buyExtraSum", "Нийт хэдэн төгрөг болсон бэ?", "Нэмэлт дүн", {
      example: "5 000 000",
      skip: (get) => !fine({ get }) && !wantsLoss({ get }),
      ask: (get) => (fine({ get }) ? { label: "Алданги, торгууль нийт хэдэн төгрөг болсон бэ?", help: FINE_HELP } : { label: "Зардал, хохирол нийт хэдэн төгрөг болсон бэ?" }),
    }),
    askMoney("buyPrice", "Гэрээний нийт үнэ хэдэн төгрөг вэ?", "Гэрээний үнэ", { example: "150 000 000", skip: (get) => !(ordered({ get }) && wantOf({ get }) === "do") && !fine({ get }) }),
    askMoney("buySum", "Нөгөө талд нийт хэдэн төгрөг төлсөн бэ?", "Буцааж авах, бууруулах мөнгө", {
      example: "60 000 000",
      skip: (get) => !among(wantOf({ get }), "back", "cost", "cheap", "small", "paid"),
      ask: (get) => {
        const a = wantOf({ get });
        if (a === "cost") return { label: "Засварт хэдэн төгрөг зарцуулсан бэ?" };
        if (a === "paid") return { label: "Тэр эрхийг арилгахад хэдэн төгрөг төлсөн бэ?" };
        if (a === "small") return { label: "Дутуу талбайн үнэ хэдэн төгрөг вэ?", help: "Дутуу метр квадратыг гэрээний нэг метр квадратын үнээр үржүүлнэ." };
        if (a === "cheap" && caseOf({ get }) === "rights") return { label: "Тэр эрхийг арилгахад хэдэн төгрөг хэрэгтэй вэ?", help: "Үлдсэн өрийн тодорхойлолт зэрэг баримтаар нотлох ёстой." };
        if (a === "cheap") return ordered({ get }) ? { label: "Доголдлоос болж байрны үнэ хэдэн төгрөгөөр буурсан бэ?", help: "Мэргэжлийн үнэлгээ байвал түүгээр нь." } : { label: "Доголдлыг засахад хэдэн төгрөг хэрэгтэй вэ?", help: "Засварын үнийн саналаас, гэрээ хийсэн үеийн үнээр." };
        return { label: "Нөгөө талд нийт хэдэн төгрөг төлсөн бэ?" };
      },
    }),
    askYesNo("buyUse", "Компани, бизнес эрхэлдэг хүнээс, өөрийн хэрэгцээнд авсан уу?", "Хувийн хэрэгцээнд авсан эсэх", { showIf: [when("buyWhat", ORDERED, CAR)], help: "Тийм бол хэрэглэгчийн эрхийг хамгаалах хууль бас үйлчилнэ. Хувь хүнээс авсан, эсвэл бизнестээ хэрэглэх гэж авсан бол «Үгүй»." }),
    askMoney("buyWorth", "Одоо хэдэн төгрөгийн үнэтэй вэ?", "Хөрөнгийн үнэ", {
      example: "120 000 000",
      skip: (get) => !(wantOf({ get }) === "out" || (wantOf({ get }) === "do" && !ordered({ get }) && !(car({ get }) && caseOf({ get }) === "unnamed"))),
      ask: (get) => (car({ get }) ? { label: "Ижил машин одоо хэдэн төгрөгийн үнэтэй вэ?", help: "Шүүхийн хураамж үүнээс тооцогдоно." } : { label: "Улсын бүртгэлд хэдэн төгрөгөөр бүртгэгдсэн бэ?", help: "Бүртгэлийн лавлагаанаас харна. Мэдэхгүй бол гэрээний үнийг бичээрэй. Шүүхийн хураамж үүнээс тооцогдоно." }),
    }),
  ],
  sample: { buyOn: "2025-04-10", buyDue: "2026-09-30", buyGot: "2026-12-20", buyExtraSum: "5000000", buyPrice: "150000000", buySum: "60000000", buyWorth: "120000000" },
  claimOnly: ["buyWorth"],
  early: { buyAsked: TIME_FIRST },
  later: { buyAsked: { from: NOT_ASKED, to: GAVE_TIME } },
  check: (a) =>
    a.buyOn && a.buyDue && a.buyDue < a.buyOn
      ? { id: "buyDue", message: `Энэ өдөр гэрээ хийсэн өдрөөс өмнө байна. ${DAYS_AGAIN}` }
      : a.buyGot && a.buyDue && a.buyGot <= a.buyDue
        ? { id: "buyGot", message: `Энэ өдөр хүлээлгэж өгөх ёстой байсан өдрөөс хойш байх ёстой. ${DAYS_AGAIN}` }
        : fine({ get: (id) => a[id] ?? "" }) && tooMuch(a.buyExtraSum, a.buyPrice)
          ? { id: "buyExtraSum", message: FINE_CAP }
          : null,
  fields: (a) => {
    const x: X = { get: (id) => a[id] ?? "" };
    const [k, n] = [caseOf(x), it(x)];
    return [
      { key: "buyThing", label: n.label, placeholder: n.example },
      ...(k === "bad" ? [{ key: "buyDefects", label: "Ямар доголдол байна вэ? Мөр бүрд нэг", placeholder: n.flaw, multiline: true }] : []),
      ...(k === "small" ? [{ key: "buyArea", label: "Гэрээнд бичсэн талбай, бодит талбай", placeholder: "гэрээнд 56 м², бодит хэмжилтээр 52 м²" }] : []),
      ...(k === "rights" ? [{ key: "buyWhose", label: "Хэний, ямар эрх, барьцаа, битүүмжлэл вэ? Мөр бүрд нэг", placeholder: "Тухайн банкны барьцаа, 2025 оны 3 дугаар сарын 10-ны гэрээ", multiline: true }] : []),
      ...(wantsLoss(x) ? [{ key: "buyCosts", label: "Ямар зардал, хохирол гарсан бэ? Мөр бүрд нэг", placeholder: n.cost, multiline: true }] : []),
    ];
  },
  asks: (c, w): Ask[] => {
    const { me, you } = w;
    const [a, n, sum, which] = [act(c), it(c), c.num("buySum"), `: ${joined(c, "buyThing")}`];
    const what: Partial<Record<Want, string>> = { back: "гэрээний дагуу төлсөн мөнгө", cost: "доголдлыг арилгахад гарсан зардал", paid: "гуравдагч этгээдийн эрхийг арилгахад төлсөн мөнгө", small: "дутуу талбайн үнэ", cheap: "үнийн зөрүү" };
    const main: Ask[] =
      a === "do" ? doAsks(c, w)
      : a === "out" ? [{ key: "out", claim: `Дараах ${n.acc} ${you.g} эзэмшлээс чөлөөлүүлж, ${me.d} хүлээлгэн өгүүлэх${which}.`, letter: `Дараах ${n.acc} чөлөөлж, ${me.d} хүлээлгэн өгөх${which}.`, worth: c.num("buyWorth") }]
      : a === "extra" ? []
      : a === "fix" ? [order(w, "fix", `Дараах ${n.g} доголдлыг өөрийн зардлаар`, "арилгах", "арилгахыг", `${which}. Арилгах доголдол: ${joined(c, "buyDefects")}`, "later")]
      : a === "clear" ? [order(w, "clear", `Дараах ${n.acc} гуравдагч этгээдийн эрх, барьцаа, битүүмжлэлээс`, "чөлөөлөх", "чөлөөлөхийг", which, "later")]
      : cut(c) ? [order(w, "cut", `Гэрээний үнийг ${mntWords(sum)}өөр`, "бууруулах", "бууруулахыг", "", sum)]
      : [{ key: "money", what: what[a!] ?? "төлсөн мөнгө", sum }];
    return [...main, ...(fine(c) ? [fineAsk(c.num("buyExtraSum"))] : wantsLoss(c) ? [lossAsk(c.num("buyExtraSum"))] : [])];
  },
  closing: (c, { me }) => (fresh(c) ? `Энэ хугацаанд үүргээ гүйцэтгэхгүй бол ${me.n} гэрээнээс татгалзаж, төлсөн ${mntWords(c.num("buySum"))}өө буцааж авна.` : ""),
  facts,
  grounds: (c, w) => [...grounds(c, w), ...consumer(c, w), ...extraGrounds(c, w)],
  docs: [
    { option: "Гэрээ, хүлээлгэн өгсөн акт", text: "Гэрээ, хүлээлгэн өгсөн актын хуулбар" },
    { option: "Төлбөрийн баримт, дансны хуулга", text: "Төлбөрийн баримт, дансны хуулга" },
    { option: "Гэрчилгээ, бүртгэлийн лавлагаа", text: "Гэрчилгээ, улсын бүртгэлийн лавлагааны хуулбар" },
    { option: "Доголдлыг харуулсан зураг, бичлэг", text: "Доголдлыг харуулсан зураг, бичлэг" },
    { option: "Мэргэжлийн дүгнэлт, засварын баримт", text: "Мэргэжлийн дүгнэлт, засварын үнийн санал, зардлын баримт" },
    { option: "Зар, танилцуулга", text: "Зар, танилцуулгын хэвлэмэл хуулбар" },
    { option: "Зурвас, чат", text: "Зурвас, чатын хэвлэмэл хуулбар" },
    { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: (get) => (!car({ get }) && among(act({ get }), "do", "out", "fix", "clear") ? "estate" : "defendant"),
  quick: moneyOnly,
  office: (c) => (ordered(c) && caseOf(c) === "bad" && wantOf(c) !== "cost" ? buildingOffice() : c.yes("buyUse") ? consumerOffice() : null),
  explain: (t) => {
    const [k, a] = [caseOf(t), wantOf(t)];
    return textsOf([
      [t.is("buyNotary", SIGNED) && !hold(t), "Нотариатаар гэрчилсэн гэрээтэй бол өмчлөх эрхээ бүртгүүлэх хүсэлтийг та өөрөө ч гаргаж болно. Юу хэрэгтэйг эхлээд улсын бүртгэлийн байгууллагаас лавлаарай."],
      [a === "do" && !car(t) && !hold(t), "Шүүх шаардлагыг хангасан шийдвэр гаргавал түүнийг хавсаргаж, эрхээ улсын бүртгэлд бүртгүүлэх мэдүүлгээ өөрөө өгнө."],
      [a === "do" && hold(t), "Газар эзэмших эрхийн гэрчилгээг шилжүүлэх эсэхийг газрын алба, эсвэл Засаг дарга хүсэлт авснаас хойш ажлын 15 өдрийн дотор шийднэ."],
      [a === "do" && !car(t) && !hold(t) && !ordered(t), "Одоо хэний нэр дээр байгааг эхлээд улсын бүртгэлээс лавлаарай. Өөр хүний нэр дээр шилжсэн бол шилжүүлж өгөхийг шаардсан ч биелэхгүй байж болзошгүй тул мөнгөө буцааж авахыг сонгоорой."],
      [a === "do" && k === "late", "Захиалсан байрандаа тэмдэглэл хийлгэх хүсэлтийг улсын бүртгэлийн байгууллагад гаргаж болно. Тэгвэл өөр хүнд давхар зарахаас сэргийлнэ."],
      [ordered(t) && among(k, "late", "unnamed"), "Барилгыг ашиглалтад оруулах хүсэлтийг бариулж байгаа компани нь гаргадаг. Ашиглалтад оруулаагүй барилгыг ашиглахыг хуулиар хориглодог."],
      [among(k, "late", "frozen"), "Газрын зөвшөөрөл, техникийн нөхцөлгүй, зураг төсөл нь дуусаагүй орон сууцны барилгад иргэдээс мөнгө цуглуулахыг хуулиар хориглодог. Зөвшөөрлийг нь компаниас бичгээр асуугаарай."],
      [k === "bad" && (ordered(t) || t.is("buyWhat", FLAT)), "Барилга ашиглалтад орсны дараах эхний нэг жил нь зүгшрүүлэх, тохируулах хугацаа байдаг. Түүний дараа засал, материал, үндсэн хийц, инженерийн шугам сүлжээний хэвийн ашиглалтын хугацаа эхэлж, гурваас доошгүй жил үргэлжилнэ. Хэвийн ашиглалтын хугацаанд гарсан зөрчлийг буруутай тал нь арилгаж, хохирлыг барагдуулна."],
      [ordered(t) && among(k, "bad", "small"), "Барилгын зар сурталчилгаа бодит байдалд нийцсэн байх ёстой бөгөөд бариулж байгаа компани нь мэдээллийнхээ үнэн зөвийг хариуцдаг. Зар, танилцуулгаа хавсаргаарай."],
      [!ordered(t) && among(k, "bad", "rights"), `Худалдагч ${k === "bad" ? "доголдлыг" : "тэр эрхийг"} мэдсээр байж нуусан бол гэрээг хүчингүйд тооцуулах өөр зам бий. Мэдсэнээсээ хойш нэг жилийн дотор ${TO_VOID}.`],
      [!ordered(t) && k === "bad", "Гэрээнд доголдлыг хариуцахгүй гэж бичсэн ч худалдагч доголдлыг зориуд нуусан бол тэр заалт хүчин төгөлдөр бус."],
      [a === "clear" && !car(t), "Барьцаалсан өр төлөгдсөний дараа барьцааг улсын бүртгэлээс хасуулна. Хасагдсан эсэхийг бүртгэлийн лавлагаагаар шалгаарай."],
      [k === "rights" && car(t), "Машин хулгайлагдсан байж болзошгүй гэж үзвэл цагдаагийн байгууллагад мэдэгдээрэй."],
      [k === "notOut", "Байгаа хүнийг өөрөө хүчээр гаргаж, цоожийг нь сольж болохгүй. Шүүхийн шийдвэрийг шийдвэр гүйцэтгэгч биелүүлнэ."],
      [a === "fix" && t.yes("buyUse"), "Доголдлыг арилгах хугацаа хүндэтгэх шалтгаангүй хэтэрвэл хэрэглэгч хоног тутам үнийн дүнгийн 0,1 хувьтай тэнцэх алданги шаардаж болно."],
      [a === "back" && !fresh(t), QUIT_NOTICE],
    ]);
  },
  warn: (t) => {
    const [k, a, sale] = [caseOf(t), wantOf(t), !ordered(t)];
    const notes = notesOf([
      [!car(t), `Байр, газартай холбоотой гэрээний шаардлагыг зургаан жилийн дотор гаргах ёстой. ${EXPIRED}`, "75.2.2"],
      [!car(t) && among(a, "extra", "back", "cost", "cheap", "small", "paid"), "Үл хөдлөх хөрөнгөтэй холбоотой нэхэмжлэлийг тэр хөрөнгө байгаа газрын шүүхэд өгдөг. Нөгөө тал өөр дүүрэг, аймагт байдаг бол мөнгөө нэхэх нэхэмжлэлээ аль шүүхэд өгөхөө шүүхийн лавлахаас тодруулаарай.", "IHSH-16.1"],
      [sale && k === "bad", "Авахдаа мэдэх боломжтой байсан доголдлоор, эсвэл буруу хадгалж, ашигласнаас гарсан гэмтлээр шаардах эрхгүй. Худалдагч доголдлыг мэдсээр байж нуусан бол энэ журам хамаарахгүй.", "255.1"],
      [k === "rights", "Авахдаа бүртгэл, лавлагаанаас мэдэх боломжтой байсан эрх, барьцаагаар шаардах эрхгүй. Худалдагч мэдсээр байж нуусан бол энэ журам хамаарахгүй.", "255.1"],
      [sale && k === "bad" && a === "cheap" && !after(t), "Засуулах, зардлаа авах, гэрээг цуцлах шаардлага гаргаагүй бол үнийг бууруулахыг шаардаж болно. Аль нэгийг нь л сонгоорой.", "254.2"],
      [after(t), "Зургаан сараас хойш мэдсэн доголдлоор зөвхөн үнийг бууруулахыг шаардаж байна. Засуулах, гэрээг цуцлах шаардлагыг энэ хугацааны дотор гаргадаг.", "254.2"],
      [t.is("buyFoundNew", WARRANTY), "Баталгаат хугацаанд мэдсэн доголдлын гомдлыг мэдсэнээс хойш зургаан сарын дотор гаргаарай. Хүлээж авахад мэдэх боломжгүй байсан доголдолд энэ хугацаа гурван жил.", "349.2"],
      [a === "cost" && !sale, "Доголдлыг засахад харьцангуй их зардал гардгаас болж компани гэрээнээс татгалзсан бол доголдлыг өөрөө засуулаад зардлаа шаардах эрх дуусгавар болдог.", "352.3"],
      [sale && k === "small", "Ашиглахад ноцтой нөлөөлөхгүй бага зэргийн зөрүүг доголдолд тооцохгүй. Талбайг мэргэжлийн хүнээр хэмжүүлээрэй.", "251.3"],
      [a === "back" && (undone(t) || (!sale && k === "bad")), "Ялимгүй зөрчлийн төлөө гэрээнээс татгалзаж болохгүй. Зөрчил нь хэр ноцтойг баримтаар харуулаарай.", "225.4.1"],
      [a === "back" && among(k, "unnamed", "bad", "rights"), "Мөнгөө буцааж авахдаа авсан зүйлээ буцааж өгнө. Өөрчилсөн, эсвэл ердийн элэгдлээс илүү муутгасан бол мөнгөөр нөхөн төлөх ёстой.", "205.2"],
      [k === "frozen", "Баригдахгүй нь илт болсныг та нотлох ёстой. Барилгын байдлыг зургаар баримтжуулж, компанийн бичгийн хариуг аваарай.", "225.5"],
      [a === "back" && among(k, "late", "frozen"), "Компанийн зөрчил нотлогдохгүй бол гэрээг өөрийн хүслээр цуцалсан гэж үзэж болзошгүй. Тэр үед компанид учирсан хохирлыг нөхөх үүрэг хүлээнэ.", "355.6"],
      [a === "do" && t.is("buyFull", PART), "Төлөх хугацаа нь болсон төлбөрөө төлөөгүй бол нөгөө тал үүргээ гүйцэтгэхээс татгалзаж болно.", "209.1"],
      [t.is("buyMore", MORE), "Гэрээ байгуулах үеийн нөхцөл байдал илт өөрчлөгдсөн бол нөгөө тал гэрээг шинэ нөхцөлд нийцүүлэхийг шаардаж болно. Үндэслэлтэй эсэхийг нь шүүх шийднэ.", "220.1"],
      [t.is("buyMore", MORE_AGREED), "Гэрээнд үнэ нэмэх заалт байгаа бол нөгөө тал түүнийг үндэслэж нэмэлт төлбөр шаардаж болзошгүй. Ямар нөхцөлд нэмэхээр заасныг анхааралтай уншаарай.", "189.1"],
      [among(k, "late", "tardy") && (fine(t) || wantsLoss(t)), "Хугацаа хэтэрсэн нь нөгөө талын буруугаас болоогүй нь нотлогдвол түүнийг хугацаа хэтрүүлсэн гэж үзэхгүй.", "222.2"],
      [fine(t), "Анз буюу алданги, торгуулийн хэмжээ илт их байвал шүүх түүнийг багасгаж болно.", "232.8"],
      [t.is("buyNotary", REFUSES), "Гэрчлүүлээгүй гэрээг хийсэнд тооцох эсэхийг шүүх шийднэ. Төлбөр төлсөн, нөгөө тал хүлээн авсан баримтаа заавал хавсаргаарай.", "42.5"],
    ]);
    return [...(car(t) ? [contractLimit()] : []), ...notes];
  },
  relies: ["56.1.8", "56.5", "59.2", "59.4", "82.1", "109.1", "109.2", "168.2", "204.1", "204.2", "204.3", "208.3", "225.2", "232.4", "232.6", "251.2", "255.1.1", "255.2", "257.1", "349.1", "352.4", "HEHT-15.2", "L11705-14.3", "L11705-14.6", "L11705-14.7", "L11705-37.1.17", "L11705-37.5", "L11705-37.6", "L11705-48.5", "L13589-11.3", "L13589-31.2", "ZG406-1", "183.1", "L216-38.2.1", "L216-38.4", ...CONSUMER_LAW, ...BUILDING_LAW],
};
