import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMoney, askSome, askYesNo, when, type Ctx, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { picked } from "@/lib/bichuuleh/multi";
import { IMMATERIAL } from "@/lib/bichuuleh/papers/kinds/harm";
import { joined, type Ask, type DeedAsk, type Get, type Ground, type Kind, type Office, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { IP_LAW, ipOffice } from "@/lib/bichuuleh/papers/kinds/offices";
import { CHILD_LAW, GAVE_LETTER, childFact, childField } from "@/lib/bichuuleh/papers/kinds/shared-k-self";
import { dayMn } from "@/lib/bichuuleh/text";
import type { ClauseSource, Note, PrivateField } from "@/lib/bichuuleh/types";

/**
 * Оюуны өмч: зохиогчийн эрх (L16230812154721), тоглогч уран бүтээлчийн эрх (мөн хуулийн 28), барааны тэмдэг (L111), патент (L16231112526381).
 * Зөрчлийн маргааныг шүүхээс өмнө заавал шийддэг байгууллага байхгүй: Маргаан шийдвэрлэх зөвлөл зөвхөн бүртгэл, патентын маргааныг шийднэ (L15356-25.1).
 * Оюуны өмчийн улсын байцаагчид гомдол гаргах нь нэхэмжлэлтэй зэрэгцэх сонголт (L15356-14.5, L12696-1.8#6.14).
 * Хохирлын тусгай хэмжээг эдгээр хууль тогтоогоогүй: бодит хохирол, олох ёстой байсан орлогыг Иргэний хуулиар (57.2, IH-229.1).
 * Зөрчигчийн олсон орлогыг шаардуулахгүй: IH-495 нь «эд хөрөнгө» ашигласанд, IH-84.5-аар оюуны үнэт зүйл «эдийн бус хөрөнгө».
 */
const MARKS = "L111";
const PATENTS = "L16231112526381";
/** Зохиогчийн эрхийн тухай хуулийн хэсэг */
const art = (x: string) => `L16230812154721-${x}`;

const WORK = "Бүтээлийг минь зөвшөөрөлгүй ашигласан";
const HOST = "Бусдын тавьсан бүтээлийг минь сайт нь хаахгүй байна";
const PLAY = "Дуулсан, тоглосон бичлэгийг минь зөвшөөрөлгүй ашигласан";
const MARK = "Барааны тэмдгийг минь зөвшөөрөлгүй ашигласан";
const PATENT = "Патенттай бүтээл, загварыг минь зөвшөөрөлгүй ашигласан";

const DRAW = "Уран зураг, дизайн, лого";
const TEXT = "Ном, шүлэг, нийтлэл, бусад бичвэр";
const VIDEO = "Видео, кино, клип";
const SOFT = "Программ, апп, вэбсайтын код";
const CRAFT = "Гар урлал, хувцас, эдлэлийн загвар";
/** Бүтээлийн төрөл → хуульд нэрлэсэн нь */
const WORKS: Record<string, { noun: string; law: string }> = {
  "Гэрэл зураг": { noun: "гэрэл зураг", law: "6.1.7" },
  [DRAW]: { noun: "дүрслэх, график урлагийн бүтээл", law: "6.1.3" },
  [TEXT]: { noun: "бичмэл бүтээл", law: "6.1.1" },
  "Дуу, хөгжим": { noun: "хөгжмийн бүтээл", law: "6.1.2" },
  [VIDEO]: { noun: "дүрст бүтээл", law: "6.1.8" },
  [SOFT]: { noun: "компьютерын программ", law: "6.1.10" },
  "Барилга, интерьерийн зураг төсөл": { noun: "зураг төсөл", law: "6.1.9" },
  [CRAFT]: { noun: "чимэглэх, хавсарга урлагийн бүтээл", law: "6.1.5" },
  "Өөр бүтээл: орчуулга, жүжиг, бүжиг": { noun: "бүтээл", law: "5.1" },
};

const MINE = "Би өөрөө";
const KID = "18 нас хүрээгүй хүүхэд маань";
const DUTY = "Би ажлынхаа үүргээр";
const ORDER = "Би захиалгаар";
const HEIR = "Талийгаач: би өв залгамжлагч нь";
const STAFF = "Манай ажилтан: би ажил олгогч нь";
const BOUGHT = "Өөр хүн: эрхийг нь би гэрээгээр авсан";

const SOLO = "Бие даан тоглосон";
const HIRED = "Ажлынхаа үүргээр тоглосон";
const FILM = "Кино, клип, нэвтрүүлэгт оролцсон";

const TO_ME = "Надад үлдсэн";
const TO_THEM = "Ажил олгогч, захиалагч, продюсерт өгсөн";
const SILENT = "Энэ тухай тохироогүй";

const NEVER = "Үгүй";
const BEYOND = "Тийм: зөвшөөрсөн хэмжээ, хугацаанаас хэтрүүлсэн";
const NAMELESS = "Тийм: гэхдээ нэргүй, эсвэл өөрчилж ашигласан";
const UNPAID = "Тийм: гэхдээ хөлсөө төлөөгүй";

const NAMED = "Тийм";
const UNNAMED = "Үгүй";
const OTHER_NAME = "Өөр хүний нэр бичсэн";

const VALID = "Тийм: гэрчилгээ хүчинтэй";
const EXPIRED = "Гэрчилгээний хугацаа дууссан";
const PENDING = "Мэдүүлэг өгсөн, гэрчилгээ гараагүй";
const UNLISTED = "Бүртгүүлээгүй";
const SAME = "Яг адилхан";
const LIKE = "Төсөөтэй: хэрэглэгч андуурдаг";
const RIVAL = "Нөгөө тал өөр дээрээ бүртгүүлсэн тэмдэг";

const INVENTION = "Шинэ бүтээлийн патент";
const MODEL = "Ашигтай загварын патент";
const DESIGN = "Бүтээгдэхүүний загварын патент";
const EMPLOYER = "Патент нь ажил олгогчийн нэр дээр";
const NO_PATENT = "Патентгүй, эсвэл хугацаа нь дууссан";
const PRODUCT = "Бүтээгдэхүүнийг нь хийсэн, зарсан, хэрэглэсэн";
const METHOD = "Аргыг нь хэрэглэсэн";

const STOP = "Ашиглахыг нь зогсоож, арилгуулах";
const NAME = "Зохиогч, тоглогчийн нэрийг бичүүлэх";
const PAY = "Гарсан хохирлоо мөнгөөр авах";
const MORAL = "Сэтгэл санаа, нэр хүндийн хохирлоо авах";

/** «… хийж», «… хийсэн» */
type Did = [string, string];
/** «хуулбарлаж, өөрчилж, цахим орчинд байршуулсан»: сүүлийнхээс бусад нь эхний хэлбэрээрээ. `more` — араас нь үргэлжилнэ, бүгд эхний хэлбэрээрээ */
const chain = (list: Did[], more = false): string => list.map((x, i) => x[more || i < list.length - 1 ? 0 : 1]).join(", ");
interface Use {
  law: string;
  did: Did;
  /** Бүтээлийн хувь, тоглолтын бичлэгтэй хийсэн үйлдэл */
  tape?: boolean;
  /** Хувилсан хувь, бичлэг үлдсэн: устгуулна (57.3) */
  copies?: boolean;
  online?: boolean;
  changed?: boolean;
}
const WORK_USES: Record<string, Use> = {
  "Хуулбарласан, хэвлэсэн, загвараар нь бараа хийсэн": { law: "13.2.1", did: ["хуулбарлаж", "хуулбарласан"], copies: true },
  "Өөрчилж ашигласан": { law: "13.2.7", did: ["өөрчилж", "өөрчилсөн"], changed: true },
  "Цахимд тавьсан": { law: "13.2.3", did: ["цахим орчинд байршуулж", "цахим орчинд байршуулсан"], online: true },
  "Олны өмнө тоглосон, тоглуулсан": { law: "13.2.4", did: ["нийтэд тоглож", "нийтэд тоглосон"] },
  "Телевиз, үзэсгэлэн, дэлгэцээр үзүүлсэн": { law: "13.2.5", did: ["нийтэд дэлгэж үзүүлж", "нийтэд дэлгэж үзүүлсэн"] },
  "Хувийг нь зарсан, тараасан": { law: "13.2.2", did: ["нийтэд түгээж", "нийтэд түгээсэн"], tape: true, copies: true },
};
const PLAY_USES: Record<string, Use> = {
  "Тоглолтын бичлэг хийсэн": { law: "28.2.1", did: ["бичлэгт буулгаж", "бичлэгт буулгасан"], copies: true },
  "Тоглолтыг өөрчилсөн": { law: "28.1.3", did: ["өөрчилж", "өөрчилсөн"], changed: true },
  "Тоглолтыг шууд дамжуулсан": { law: "28.2.2", did: ["шууд дамжуулж", "шууд дамжуулсан"] },
  "Бичлэгийг хуулбарласан": { law: "28.2.3", did: ["хуулбарлаж", "хуулбарласан"], tape: true, copies: true },
  "Бичлэгийг цахимд тавьсан": { law: "28.2.6", did: ["цахим орчинд байршуулж", "цахим орчинд байршуулсан"], tape: true, online: true },
  "Бичлэгийг зарсан, тараасан": { law: "28.2.4", did: ["нийтэд түгээж", "нийтэд түгээсэн"], tape: true, copies: true },
};
/** Барааны тэмдгийг хэрэглэсэн газар (`place`), тэмдэгтэй бараатай хийсэн үйлдэл (`did`), түүнийг зогсоох нь (`end`) */
const MARK_USES: Record<string, { law: string; place?: [string, string, string]; did?: Did; end?: [string, string] }> = {
  "Бараа, савлагаа, үйлчилгээндээ хэрэглэсэн": { law: "13.1.1", place: ["бараа, савлагаа, үйлчилгээ", "ндээ", "нээсээ"] },
  "Цахим хуудас, сурталчилгаандаа ашигласан": { law: "13.1.4", place: ["цахим хуудас, сурталчилгаа", "ндаа", "наасаа"] },
  "Тэмдэгтэй барааг зарсан, нийлүүлсэн": { law: "13.1.2", did: ["худалдаж, нийлүүлж", "худалдаж, нийлүүлсэн"], end: ["худалдах, нийлүүлэх", "худалдах, нийлүүлэхээ"] },
  "Тэмдэгтэй барааг хилээр оруулсан": { law: "13.1.3", did: ["хилээр нэвтрүүлж", "хилээр нэвтрүүлсэн"], end: ["хилээр нэвтрүүлэх", "хилээр нэвтрүүлэхээ"] },
};

const isPlay = (get: Get) => get("artWhat") === PLAY;
/** Бүтээл нь зохиогчийн эрхээр хамгаалагдсан тохиолдлууд: зохиогч нь хэн болохыг асууна */
const isWork = (get: Get) => [WORK, HOST].includes(get("artWhat"));
/** Ашиглах онцгой эрх нь хуулиараа ажил олгогч, захиалагч, продюсерт очиж болох (19.2, 20.3, 22.3, 28.5, 28.6): гэрээг нь асууна */
const needsDeal = (get: Get) => (isWork(get) ? [DUTY, ORDER].includes(get("artRole")) : isPlay(get) && [HIRED, FILM].includes(get("artPlayRole")));
/** Захиалгаар туурвисан бүтээлийн эрх нь тохироогүй бол зохиогчид (20.3), программынх захиалагчид (22.3) */
const hasRight = (get: Get) => !needsDeal(get) || get("artDeal") === TO_ME || (isWork(get) && get("artRole") === ORDER && get("artDeal") === SILENT && get("artKind") !== SOFT);
/** Зөвхөн нэрээ дурдуулах, өөрчлүүлэхгүй байх амины эрх зөрчигдсөн: ашиглах эрх өөр хүнд байгаа, эсвэл ашиглахыг нь зөвшөөрсөн */
const soulOnly = (get: Get) => [WORK, PLAY].includes(get("artWhat")) && (!hasRight(get) || get("artAllowed") === NAMELESS);
/** Амины эрхгүй эзэмшигч: ажил олгогч, гэрээгээр эрх авсан хүн, барааны тэмдэг, патент */
const isHeld = (get: Get) => [MARK, PATENT].includes(get("artWhat")) || (get("artWhat") === WORK && [STAFF, BOUGHT].includes(get("artRole")));
const wants = (get: Get, option: string) => get("artWhat") !== HOST && !soulOnly(get) && picked(get(isHeld(get) ? "artWantsHeld" : "artWants")).includes(option);
const paid = (get: Get) => wants(get, MORAL) || (soulOnly(get) && get("artSoul") === YES);
const isBeyond = (get: Get) => get(isHeld(get) ? "artLicence" : "artAllowed") === BEYOND;
const unnamed = (get: Get) => [UNNAMED, OTHER_NAME].includes(get("artName"));
const usesOf = (get: Get): Use[] => (isPlay(get) ? picked(get("artPlayHow")).flatMap((x) => PLAY_USES[x] ?? []) : picked(get("artHow")).flatMap((x) => WORK_USES[x] ?? []));
const isChanged = (get: Get) => (soulOnly(get) ? get("artAlter") === YES : usesOf(get).some((x) => x.changed));
const isKid = (get: Get) => isWork(get) && get("artRole") === KID;
const isHeir = (get: Get) => isWork(get) && get("artRole") === HEIR;

/** Зөрчигдсөн эрхийн нэр: «зохиогчийн» эрх */
const rightOf = (get: Get): string => ({ [PLAY]: "тоглогч уран бүтээлчийн", [MARK]: "барааны тэмдгийн", [PATENT]: "патентын" })[get("artWhat")] ?? "зохиогчийн";
/** Бүтээл, тоглолтыг нэрлэх үг, амины эрхийн хэсгүүд */
const thing = (get: Get) =>
  isPlay(get)
    ? { acc: "тоглолтыг", g: "тоглолтын", d: "тоглолтод", tape: "бичлэгийг", by: "тоглогч уран бүтээлчийн", named: art("28.1.1"), whole: art("28.1.3"), ban: art("28.4") }
    : { acc: "бүтээлийг", g: "бүтээлийн", d: "бүтээлд", tape: "хувийг", by: "зохиогчийн", named: art("12.1.3"), whole: art("12.1.4"), ban: art("13.3") };
/** «уг бүтээлийг хуулбарлаж, өөрчилж, хувийг нь нийтэд түгээсэн», «уг тоглолтын бичлэгийг цахим орчинд байршуулсан» */
const usage = (get: Get): string => {
  const x = thing(get);
  const own = usesOf(get).filter((u) => !u.tape).map((u) => u.did);
  const tape = usesOf(get).filter((u) => u.tape).map((u) => u.did);
  if (!own.length) return `уг ${x.g} ${x.tape} ${chain(tape)}`;
  return `уг ${x.acc} ${chain(own, tape.length > 0)}${tape.length ? `, ${x.tape} нь ${chain(tape)}` : ""}`;
};
const how = (get: Get) => (isBeyond(get) ? "зөвшөөрснөөс хэтрүүлж" : "зөвшөөрөлгүй");

/** `what` нь «…х» гэж төгсөнө: нэхэмжлэлд «доор», бусад бичигт «дээр» дурдсан */
const deed = (key: string, what: string, { you }: Who): DeedAsk => ({ key, claim: `Доор дурдсан ${what}ыг ${you.d} даалгах.`, letter: `Дээрх ${what}.` });
const payAsk = (c: Ctx): Ask[] => (wants(c.get, PAY) ? [{ key: "pay", what: `${rightOf(c.get)} эрх зөрчигдсөнөөс учирсан хохирол`, sum: c.num("artSum") }] : []);
const allowed = (c: Ctx, { me, you }: Who): ClauseSource => ({ key: "ok", text: isBeyond(c.get) ? `${me.N} үүнийг өмнө нь зөвшөөрсөн боловч ${you.n} зөвшөөрснөөс хэтрүүлсэн: ${joined(c, "artTerms")}.` : `${me.N} үүнийг зөвшөөрөөгүй.` });
/** Хэзээ мэдсэн, хохирол нь хэрхэн бүрдсэн */
const known = (c: Ctx, { me }: Who): ClauseSource[] => [
  { key: "known", text: `${me.N} үүнийг ${dayMn(c.get("artWhen"))} мэдсэн.` },
  ...(wants(c.get, PAY) ? [{ key: "sum", text: `Хохирлын тооцоо: ${joined(c, "artCount")}.` }] : []),
];
const where = (c: Ctx) => joined(c, "artWhere");
/** Хэтрүүлж ашигласан нь гэрээний нөхцөл зөрчсөн зөрчил (56.1.1) */
const beyondLaw = (c: Ctx) => (isBeyond(c.get) ? [art("56.1.1")] : []);
const damage = (you: Who["you"], law: string[]): Ground => ({ key: "pay", text: `Иймд ${you.n} учирсан хохирол, олох ёстой байсан орлогыг нөхөн төлөх үүрэгтэй.`, law: [...law, "229.1"] });

interface Case {
  title: Omit<PrivateField, "key">;
  where: Omit<PrivateField, "key">;
  asks(c: Ctx, w: Who): Ask[];
  facts(c: Ctx, w: Who): ClauseSource[];
  grounds(c: Ctx, w: Who): Ground[];
  office(c: Ctx, w: Who): Office;
  /** Шүүх шийдэх хүртэл түр зогсоолгох зүйл */
  halt(c: Ctx): string;
  explain(t: Tell): string[];
  warn(t: Tell): Note[];
}

const SCREEN = "Ашигласныг харуулах дэлгэцийн зургийг арилгахаас нь өмнө огноо, холбоостой нь хадгалаарай. Маргаантай бол нотариатаар гэрчлүүлж болно.";
const COUNTED = "Хохирлоо бүтээлээ ашиглуулахдаа авдаг хөлс, өмнөх гэрээ, үнийн саналаараа харуулаарай. Баримтгүй дүнг шүүх багасгаж болно.";
const JUDGED = "Сэтгэл санаа, нэр хүндийн хохирлын хэмжээг шүүх тогтооно. Таны бичсэн дүнгээс бага гарч болно.";
/** Торгох зөрчлийг байцаагч шалгах хугацаа (8.3, 8.4, 8.5-ын торгууль хүнд таван зуун нэгжээс ихгүй) */
const FINED: Note = { text: "Оюуны өмчийн улсын байцаагч ийм зөрчлийг үйлдсэнээс нь хойш зургаан сарын дотор л шалгаж, торгодог. Байцаагчид гомдол гаргах бол хойшлуулж болохгүй.", law: "L12695-1.5#1.1" };
const SAFE = "Зохиогчийн эрх бүртгэлгүй ч хамгаалагдана. Харин бүтээлийг хэн туурвисныг та нотлох тул эх файл, ноорог, анх нийтэлсэн огноотой хуудсыг нь хадгалаарай.";

// ───────────────────────── Бүтээлийн эзэн ─────────────────────────

const noun = (c: Ctx) => WORKS[c.get("artKind")]?.noun ?? "бүтээл";
const kindLaw = (c: Ctx) => art(WORKS[c.get("artKind")]?.law ?? "5.1");
/** Бүтээлийг хэн, ямар журмаар туурвисан, ашиглах эрх нь хэнд байгаа */
const madeBy = (c: Ctx, { me }: Who): ClauseSource[] => {
  const title = joined(c, "artTitle");
  const mine = c.is("artDeal", TO_ME) ? [{ key: "deal", text: `Байгуулсан гэрээнд бүтээл ашиглах онцгой эрхийг ${me.n} эдлэхээр заасан.` }] : [];
  switch (c.get("artRole")) {
    case KID:
      return [childFact(c, "artKid", me, "Бүтээлийн зохиогч"), { key: "made", text: `Хүүхэд дараах бүтээлийг туурвисан: ${title}.` }];
    case HEIR:
      return [{ key: "dead", text: `Талийгаачийн овог, нэр: ${c.field("artDead")}. ${me.N} түүний өв залгамжлагч мөн.` }, { key: "made", text: `Талийгаач дараах бүтээлийг туурвисан: ${title}.` }];
    case STAFF:
      return [{ key: "made", text: `${me.G} ажилтан дараах бүтээлийг ажил үүргийнхээ дагуу туурвисан: ${title}.` }];
    case BOUGHT:
      return [{ key: "made", text: `${me.N} дараах бүтээлийг ашиглах онцгой эрхийг гэрээгээр шилжүүлэн авсан: ${title}.` }];
    case DUTY:
      return [{ key: "made", text: `${me.N} дараах бүтээлийг ажил үүргийнхээ дагуу туурвисан: ${title}.` }, ...mine];
    case ORDER:
      return [{ key: "made", text: `${me.N} дараах бүтээлийг захиалгаар туурвисан: ${title}.` }, ...mine, ...(c.is("artDeal", SILENT) && hasRight(c.get) ? [{ key: "deal", text: "Бүтээл ашиглах онцгой эрхийг захиалагч эдлэхээр гэрээнд заагаагүй." }] : [])];
    default:
      return [{ key: "made", text: `${me.N} дараах бүтээлийг туурвисан: ${title}.` }];
  }
};
/** Ашиглах онцгой эрх хэнд байгаагийн үндэслэл */
const holderLaw = (get: Get): string[] => {
  const role = get("artRole");
  if (role === BOUGHT) return [art("16.1")];
  if (role === HEIR) return [art("15.1"), art(get("artKind") === CRAFT ? "14.4" : "14.3")];
  if ([DUTY, STAFF, ORDER].includes(role)) return [art(get("artKind") === SOFT ? "22.3" : role === ORDER ? "20.3" : "19.2")];
  return [art("13.1")];
};
const holder = (c: Ctx, { me }: Who): Ground => ({ key: "work", text: `Иймд дээрх ${noun(c)} зохиогчийн эрхээр хамгаалагдах бөгөөд түүнийг ашиглах онцгой эрхийг ${isKid(c.get) ? "хүүхэд" : me.n} эдэлнэ.`, law: [kindLaw(c), ...holderLaw(c.get)] });
/** Ашиглах эрх нь өөр хүнд байсан ч зохиогчийн амины эрх хэвээр (19.1, 20.1) */
const author = (c: Ctx, { me }: Who): Ground =>
  isHeir(c.get)
    ? { key: "work", text: `Иймд дээрх ${noun(c)} зохиогчийн эрхээр хамгаалагдах бөгөөд өв залгамжлагчийн хувьд ${me.n} зөрчигдсөн эрхийг сэргээлгэхээр шаардах эрхтэй.`, law: [kindLaw(c), art("55.1")] }
    : { key: "work", text: `Иймд дээрх ${noun(c)} зохиогчийн эрхээр хамгаалагдах бөгөөд зохиогчийн амины эрхийг ${isKid(c.get) ? "хүүхэд" : me.n} эдэлнэ.`, law: [kindLaw(c), art(c.is("artRole", DUTY) ? "19.1" : c.is("artRole", ORDER) ? "20.1" : "11.1")] };

const toInspector = (what: string, asks: ClauseSource[], law: string[]): Office => ipOffice({ text: `Иймд би ${what} эрхийн зөрчлийг шалгуулахаар гомдлоо танай байгууллагад гаргаж байна.`, law }, asks, []);
const COPYRIGHT_OFFICE = ["L15356-14.5", "L12695-8.3#1"];
const collect = (c: Ctx, { you }: Who, law: string): ClauseSource[] => (wants(c.get, PAY) ? [{ key: "pay", text: `Зөрчил тогтоогдвол учирсан хохирлыг ${you.abl} гаргуулж өгнө үү.`, law: [law] }] : []);

// ───────────────────────── Бүтээл, тоглолт ─────────────────────────

const maker: Omit<Case, "title" | "where"> = {
  asks: (c, w) => {
    const x = thing(c.get);
    const uses = usesOf(c.get);
    const from = isBeyond(c.get) ? "зөвшөөрөөгүй газраас нь" : "байршуулсан бүх газраас нь";
    const undo: Did[] = [
      [`${how(c.get)} ашиглахаа зогсоож`, `${how(c.get)} ашиглахаа зогсоох`],
      ...(uses.some((u) => u.online) ? [[`${from} арилгаж`, `${from} арилгах`] satisfies Did] : []),
      ...(uses.some((u) => u.copies) ? [[`зөрчилтэй ${x.tape} устгаж`, `зөрчилтэй ${x.tape} устгах`] satisfies Did] : []),
    ];
    const soul = soulOnly(c.get);
    return [
      ...(wants(c.get, STOP) ? [deed("stop", `${x.acc} ${chain(undo)}`, w)] : []),
      // Ашиглахыг нь зогсоолговол цаашид нэр дурдах газаргүй: зөрчсөн газарт нь зохиогчийг зарлуулна
      ...(wants(c.get, NAME) && wants(c.get, STOP) ? [deed("name", `${x.g} ${x.by} нэрийг уг ${x.acc} ашигласан газартаа нийтэд зарлах`, w)] : []),
      ...((wants(c.get, NAME) && !wants(c.get, STOP)) || (soul && unnamed(c.get)) ? [deed("name", `${x.acc} ашиглах бүрдээ ${x.by} нэрийг дурдах`, w)] : []),
      ...(soul && isChanged(c.get) ? [deed("whole", `${x.d} зөвшөөрөлгүй хийсэн өөрчлөлтийг арилгах`, w)] : []),
      ...payAsk(c),
      ...(paid(c.get) ? [{ key: "moral", what: "эдийн бус гэм хорын нөхөн төлбөр", sum: c.num("artMoral") }] : []),
    ];
  },
  facts: (c, w) => {
    const { me, you } = w;
    const x = thing(c.get);
    const soul = soulOnly(c.get);
    return [
      ...(isPlay(c.get)
        ? [{ key: "made", text: `${me.N} дараах тоглолтыг гүйцэтгэсэн: ${joined(c, "artTitle")}.` }, ...(c.is("artDeal", TO_ME) ? [{ key: "deal", text: `Байгуулсан гэрээнд тоглолтыг ашиглах онцгой эрхийг ${me.n} эдлэхээр заасан.` }] : [])]
        : madeBy(c, w)),
      ...(c.is("artAllowed", NAMELESS) ? [{ key: "ok", text: `${me.N} уг ${x.acc} ашиглахыг ${you.d} зөвшөөрсөн.` }] : []),
      { key: "used", text: soul ? `${you.N} уг ${x.acc} дараах газарт ашигласан: ${where(c)}.` : `${you.N} ${usage(c.get)}: ${where(c)}.` },
      ...(soul ? [] : [allowed(c, w)]),
      ...(c.is("artName", UNNAMED) ? [{ key: "name", text: `${you.N} ${x.acc} ашиглахдаа ${x.by} нэрийг дурдаагүй.` }] : []),
      ...(c.is("artName", OTHER_NAME) ? [{ key: "name", text: `${you.N} ${x.acc} ашиглахдаа өөр хүний нэрийг ${x.by} нэр гэж бичсэн.` }] : []),
      ...(soul && isChanged(c.get) ? [{ key: "changed", text: `${you.N} ${x.acc} ${x.by} зөвшөөрөлгүйгээр өөрчилсөн: ${joined(c, "artChange")}.` }] : []),
      ...known(c, w),
      ...(paid(c.get) ? [{ key: "moral", text: `Үүнээс болж эдийн бус гэм хор учирсан гэж ${me.n} үзэж байна.` }] : []),
    ];
  },
  grounds: (c, w) => {
    const { you } = w;
    const x = thing(c.get);
    const uses = usesOf(c.get);
    const changed = isChanged(c.get);
    /** Тоглолтыг өөрчлөх нь ашиглах онцгой эрхэд биш, амины эрхэд хамаарна (28.1.3) */
    const used = uses.filter((u) => !(isPlay(c.get) && u.changed));
    const acts = [...(uses.some((u) => !u.changed) ? ["ашиглах"] : []), ...(changed ? ["өөрчлөх"] : [])].join(", ");
    const changeLaw = !changed || isHeld(c.get) ? [] : [isHeir(c.get) ? art("15.5") : x.whole];
    const copies = uses.some((u) => u.copies);
    /** Амины эрх зөрчигдсөн бол 55.1; зөвхөн ашиглах эрх зөрчигдсөн бол бүтээлд 57.2 */
    const soulLaw = unnamed(c.get) || changed ? art("55.1") : art("57.2");
    const nameLaw = (law: string[]): Ground => ({ key: "name", text: `Иймд ${you.n} ${x.acc} ашиглахдаа ${x.by} нэрийг дурдах ёстой байсан.`, law });
    if (soulOnly(c.get))
      return [
        ...(isPlay(c.get) ? [] : [author(c, w)]),
        ...(unnamed(c.get) ? [nameLaw([x.named])] : []),
        ...(changed ? [{ key: "whole", text: `Иймд ${you.n} ${x.acc} зөвшөөрөлгүйгээр өөрчлөх эрхгүй байсан.`, law: [x.whole] }] : []),
        { key: "restore", text: `Иймд ${you.n} зөрчигдсөн эрхийг сэргээх үүрэгтэй.`, law: [art("55.1"), "228.1"] },
        ...(paid(c.get) ? [{ key: "moral", text: `Иймд ${you.n} эдийн бус гэм хорыг мөнгөөр арилгах үүрэгтэй.`, law: [art("55.1"), "230.2"] }] : []),
      ];
    return [
      ...(isPlay(c.get) ? [] : [holder(c, w)]),
      {
        key: "ban",
        text: `Иймд ${you.n} ${x.acc} ${isBeyond(c.get) ? "зөвшөөрснөөс хэтрүүлж" : "зөвшөөрөлгүйгээр"} ${acts} эрхгүй байсан.`,
        law: [...used.map((u) => art(u.law)), ...(used.length ? [x.ban] : []), ...changeLaw, ...beyondLaw(c)],
      },
      ...(unnamed(c.get) && (wants(c.get, NAME) || paid(c.get)) ? [nameLaw([x.named, ...(wants(c.get, NAME) ? [art("55.1")] : [])])] : []),
      ...(wants(c.get, STOP) ? [{ key: "stop", text: `Иймд ${you.n} ${x.acc} ингэж ашиглахаа зогсоож, ${copies ? `зөрчилтэй ${x.tape} устгах` : "зөрчигдсөн эрхийг сэргээх"} үүрэгтэй.`, law: ["9.4.2", ...(copies ? [art("57.3")] : ["228.1"])] }] : []),
      ...(wants(c.get, PAY) ? [damage(you, isPlay(c.get) ? ["497.1"] : [art("57.2"), "497.1"])] : []),
      ...(paid(c.get) ? [{ key: "moral", text: `Иймд ${you.n} эдийн бус гэм хорыг мөнгөөр арилгах үүрэгтэй.`, law: [soulLaw, "230.2"] }] : []),
    ];
  },
  office: (c, w) =>
    toInspector(
      thing(c.get).by,
      [
        { key: "check", text: `${w.you.N} ${thing(c.get).by} эрхийг зөрчсөн эсэхийг шалгаж, шийдвэрлэж өгнө үү.`, law: ["L12696-1.8#6.14"] },
        ...(wants(c.get, STOP) ? [{ key: "stop", text: `Дээрх ${thing(c.get).acc} зөрчилтэй ашиглаж байгааг яаралтай зогсоож өгнө үү.`, law: [art("52.4")] }] : []),
        ...collect(c, w, "L12695-8.3#1"),
      ],
      COPYRIGHT_OFFICE,
    ),
  halt: (c) => `дээрх ${thing(c.get).acc} ашиглахгүй байхыг`,
  explain: (t) => [
    isPlay(t.get) ? "Дуулсан, тоглосон нь та гэдгийг харуулах бичлэг, зарлал, гэрээ, гэрчийн мэдээллээ бэлдээрэй. Тоглолтын эрхэд бүртгэл шаарддаггүй." : SAFE,
    SCREEN,
    ...(wants(t.get, PAY) ? [COUNTED] : []),
    ...(soulOnly(t.get) && !isPlay(t.get) && !isHeir(t.get) ? ["Бичигт байгаа «зохиогчийн амины эрх» гэдэг нь бүтээл дээрээ нэрээ дурдуулах, бүтээлээ зөвшөөрөлгүй өөрчлүүлэхгүй байх зэрэг зохиогчид өөрт нь байдаг эрх юм."] : []),
    ...(paid(t.get) ? [JUDGED, IMMATERIAL] : []),
    ...(wants(t.get, STOP) && usesOf(t.get).some((u) => u.copies) ? ["Зөрчилтэй бүтээгдэхүүнийг устгуулахын оронд хохирлынхоо төлбөрт тооцуулж өөртөө авах хүсэлт гаргаж болно."] : []),
    ...(isPlay(t.get) ? ["Бичлэгийг тань кафе, дэлгүүр, арга хэмжээнд тоглуулсан бол зохих төлбөр авах эрхтэй. Үүнийг гишүүнээр нь элссэн хамтын удирдлагын байгууллагаараа дамжуулж болно."] : []),
    "Хэд хэдэн хүн, байгууллага хамтарч зөрчсөн бол тэднийг хамт хариуцуулж болно.",
    "Зохиогчийн болон тоглогчийн эрхийг зөрчих нь торгох зөрчил болдог. Зөрчилтэй бараа хийж зарснаас их хэмжээний хохирол гарсан бол гэмт хэрэг байж болно: цагдаад мэдэгдээрэй.",
  ],
  warn: (t) => [
    ...(isPlay(t.get) || soulOnly(t.get) ? [] : [{ text: "Бүтээлийн хэсгийг сургалт, шүүмж, мэдээнд, хувийн хэрэгцээндээ ашиглах, эшлэл авахыг хууль зөвшөөрдөг. Гэхдээ зохиогч, эх сурвалжийг нь дурдсан, ашиг олох зорилгогүй, зорилгоосоо хэтрүүлээгүй, зах зээлд нь сөргөөр нөлөөлөөгүй байх ёстой. Нөгөө тал ингэж тайлбарлаж болзошгүй тул яаж ашигласныг нь тодорхой бичээрэй.", law: art("38.1") }]),
    ...(t.is("artRole", MINE) && !soulOnly(t.get) ? [{ text: "Хамтарч туурвисан бүтээл бол нөгөө зохиогчдынхоо зөвшөөрлийг аваарай. Хамтын бүтээлийн эрхийг бүгд хамт эдэлдэг.", law: art("9.4") }] : []),
    ...(t.is("artRole", STAFF) ? [{ text: "Ажлын байрны тодорхойлолт, гэрээнд нь заагаагүй бүтээлийг ашиглах эрх ажилтанд өөрт нь байдаг. Энэ бүтээл үүрэгт нь хамаарахыг, эрхийг нь ажилтанд үлдээгээгүйг харуулах баримтаа хавсаргаарай.", law: art("19.4") }] : []),
    ...(t.is("artKind", VIDEO) && t.is("artRole", MINE, ORDER) && !soulOnly(t.get) ? [{ text: "Олон хүн оролцсон кино, видеог ашиглах эрх нь гэрээнд өөрөөр заагаагүй бол продюсерт байдаг. Продюсер нь өөр хүн бол гэрээгээ шалгаарай.", law: art("21.2") }] : []),
    ...(isHeir(t.get) && !soulOnly(t.get) && !t.is("artKind", CRAFT) ? [{ text: "Бүтээл ашиглах эрх зохиогчийг нас барснаас хойш 50 дахь жилийн эцэст дуусдаг. Энэ хугацаа өнгөрсөн бол ашиглахыг нь зогсоолгож чадахгүй.", law: art("14.3") }] : []),
    ...(t.is("artKind", CRAFT) && !soulOnly(t.get) ? [{ text: "Гар урлал, ахуйн хэрэглээний бүтээлийг туурвиснаас нь хойш 25 дахь жилийн эцэс хүртэл хамгаалдаг.", law: art("14.4") }] : []),
    ...(t.is("artKind", DRAW) && usesOf(t.get).some((u) => u.law === "13.2.5") ? [{ text: "Уран зураг, баримлаа зарсан бол шинэ эзэн нь түүнийг нийтэд дэлгэж үзүүлж болно. Хуулбарлах, цахимд тавих бусад эрх нь танд үлдэнэ.", law: art("25.1") }] : []),
    ...(!isPlay(t.get) && wants(t.get, MORAL) && !unnamed(t.get) && !isChanged(t.get) ? [{ text: "Нэрийг нь бичсэн, бүтээлийг өөрчлөөгүй бол сэтгэл санааны хохирлыг мөнгөөр гаргуулах нь маргаантай. Ийм хохирлыг зөвхөн хуульд тусгайлан заасан тохиолдолд мөнгөөр гаргуулдаг тул шүүх хангахгүй байж болзошгүй.", law: "230.2" }] : []),
    // Тоглогчийн эрх хураамжаас чөлөөлөгдөх эсэх; `others` нь зөвхөн нэхэмжлэлд асуугддаг
    ...(isPlay(t.get) && t.get("others") ? [{ text: "Зохиогчийн эрхтэй холбогдсон нэхэмжлэл улсын тэмдэгтийн хураамжгүй. Тоглогчийн эрх үүнд хамаарах эсэхийг хууль тусад нь хэлээгүй тул хураамж төлөхөөсөө өмнө шүүхээс асуугаарай.", law: "L515-41.1.2" }] : []),
  ],
};

// ───────────────────────── Сайт, цахим хуудасны эзэн ─────────────────────────

const host: Omit<Case, "title" | "where"> = {
  asks: (_, w) => [deed("shut", "цахим хаягт байршуулсан бүтээлийг хаах", w)],
  facts: (c, w) => [
    ...madeBy(c, w),
    { key: "posted", text: `Уг бүтээлийг дараах цахим хаягт зөвшөөрөлгүйгээр байршуулсан байна: ${where(c)}.` },
    { key: "runs", text: `Энэ цахим хаягийг ${w.you.n} эрхэлдэг.` },
    c.yes("artTold") ? { key: "told", text: `${w.me.N} зөрчлийн тухай ${w.you.d} мэдэгдсэн боловч бүтээлийг хаагаагүй байна.` } : { key: "told", text: `${w.me.N} зөрчлийн тухай ${w.you.d} энэ бичгээр мэдэгдэж байна.` },
  ],
  grounds: (c, w) => [
    holder(c, w),
    { key: "posted", text: "Иймд бүтээлийг зөвшөөрөлгүйгээр цахим хаягт байршуулсан нь зохиогчийн эрхийн зөрчил болно.", law: [art("56.1.5")] },
    { key: "shut", text: `Иймд ${w.you.n} зөрчлийн тухай мэдсэн даруйдаа бүтээлийн ашиглалтыг зогсоож, хаах үүрэгтэй.`, law: [art("52.1"), art("52.2")] },
  ],
  office: (_, w) =>
    toInspector(
      "зохиогчийн",
      [
        { key: "check", text: `${w.you.N} зөрчилтэй бүтээлийг хаах үүргээ биелүүлсэн эсэхийг шалгаж, шийдвэрлэж өгнө үү.`, law: [art("52.3")] },
        { key: "stop", text: "Дээрх цахим хаягт байршуулсан бүтээлийн ашиглалтыг яаралтай зогсоож өгнө үү.", law: [art("52.4")] },
      ],
      COPYRIGHT_OFFICE,
    ),
  halt: () => "дээрх цахим хаягт байршуулсан бүтээлийг түр хаахыг",
  explain: () => [
    SAFE,
    "Байршуулсан хуудас бүрийн холбоос, дэлгэцийн зургийг огноотой нь хадгалаарай. Холбоос нь тодорхой бол хаахад амар.",
    "Гадаадын сүлжээнд тавьсан бол эхлээд тэр сүлжээний өөрийнх нь зохиогчийн эрхийн мэдэгдлийн маягтыг бөглөөрэй. Энэ бичгийг Монголд байгаа сайт, компанид өгнө.",
    "Бүтээлийг тань тавьсан хүнээс хохирлоо тусад нь шаардаж болно. Тэр бичгийг эхний асуултаас «Бүтээлийг минь зөвшөөрөлгүй ашигласан» гэснийг сонгож хийнэ.",
  ],
  warn: () => [],
};

// ───────────────────────── Барааны тэмдэг ─────────────────────────

const markUses = (get: Get) => picked(get("artMarkHow")).flatMap((x) => MARK_USES[x] ?? []);
/** Хэрэглэсэн газрууд, сүүлийнх нь тийн ялгалтай: «бараа, савлагаа, үйлчилгээ, цахим хуудас, сурталчилгаандаа» */
const places = (get: Get, form: 1 | 2): string => {
  const list = markUses(get).flatMap((u) => (u.place ? [u.place] : []));
  return list.map((x, i) => (i < list.length - 1 ? x[0] : x[0] + x[form])).join(", ");
};
const trades = (get: Get) => markUses(get).flatMap((u) => (u.did && u.end ? [{ did: u.did, end: u.end }] : []));
const mark: Omit<Case, "title" | "where"> = {
  asks: (c, w) => {
    const from = places(c.get, 2);
    const sold = trades(c.get).map((x) => x.end);
    // Зөвшөөрснөөс хэтрүүлсэн бол зөвшөөрсөн хэрэглээг нь арилгуулахгүй
    const undo: Did[] = [
      [`${how(c.get)} ашиглахаа зогсоож`, `${how(c.get)} ашиглахаа зогсоох`],
      ...(from && !isBeyond(c.get) ? [[`${from} арилгаж`, `${from} арилгах`] satisfies Did] : []),
      ...(sold.length && !isBeyond(c.get) ? [[`ийм тэмдэг бүхий барааг ${chain(sold)} зогсоож`, `ийм тэмдэг бүхий барааг ${chain(sold)} зогсоох`] satisfies Did] : []),
    ];
    return [...(wants(c.get, STOP) ? [deed("stop", `${c.is("artLike", LIKE) ? "барааны тэмдэгтэй төсөөтэй тэмдгийг" : "барааны тэмдгийг"} ${chain(undo)}`, w)] : []), ...payAsk(c)];
  },
  facts: (c, w) => {
    const own = c.is("artLike", LIKE) ? "уг тэмдэгтэй төсөөтэй" : "уг";
    const at = places(c.get, 1);
    const sold = trades(c.get).map((x) => x.did);
    const did = [...(at ? [`${own} тэмдгийг ${at} ${sold.length ? "хэрэглэж" : "хэрэглэсэн"}`] : []), ...(sold.length ? [`${at ? "ийм" : own} тэмдэг бүхий барааг ${chain(sold)}`] : [])].join(", ");
    return [
      { key: "mark", text: `${w.me.N} дараах барааны тэмдгийг улсын бүртгэлд бүртгүүлсэн: ${joined(c, "artTitle")}.` },
      { key: "used", text: `${w.you.N} ${did}: ${where(c)}.` },
      { key: "scope", text: `${w.you.G} тэмдэг хэрэглэсэн бараа, үйлчилгээ нь гэрчилгээнд бичигдсэн бараа, үйлчилгээнд хамаарна.` },
      ...(c.is("artLike", LIKE) ? [{ key: "like", text: "Хоёр тэмдэг төсөөтэйгээс хэрэглэгч тэдгээрийг андуурч байна." }] : []),
      allowed(c, w),
      ...known(c, w),
    ];
  },
  grounds: (c, { me, you }) => {
    const like = c.is("artLike", LIKE);
    const what = like ? "хэрэглэгчийг төөрөгдүүлэхүйц төсөөтэй тэмдгийг ингэж" : `барааны тэмдгийг ${me.g} зөвшөөрөлгүйгээр ингэж`;
    return [
      { key: "mark", text: `Иймд бүртгүүлсэн барааны тэмдгийг ашиглах онцгой эрхийг ${me.n} эдэлнэ.`, law: [`${MARKS}-12.1`, `${MARKS}-12.2`] },
      { key: "ban", text: `Иймд ${you.n} ${what} ашиглах эрхгүй байсан.`, law: [...markUses(c.get).map((u) => `${MARKS}-${u.law}`), `${MARKS}-${like ? "12.3.5" : "12.3.4"}`] },
      ...(wants(c.get, STOP) ? [{ key: "stop", text: `Иймд ${you.n} тэмдгийг ингэж ашиглахаа зогсоож, зөрчигдсөн эрхийг сэргээх үүрэгтэй.`, law: ["9.4.2", "228.1"] }] : []),
      ...(wants(c.get, PAY) ? [damage(you, [`${MARKS}-12.3.6`])] : []),
    ];
  },
  office: (c, w) =>
    toInspector(
      rightOf(c.get),
      [
        { key: "check", text: `${w.you.N} барааны тэмдэг эзэмшигчийн эрхийг зөрчсөн эсэхийг шалгаж, шийдвэрлэж өгнө үү.`, law: ["L12696-1.8#6.14"] },
        ...(wants(c.get, STOP) ? [{ key: "stop", text: "Зөрчил тогтоогдвол энэ үйл ажиллагааг зогсоож өгнө үү.", law: ["L12695-8.5#1"] }] : []),
        ...collect(c, w, "L12695-8.5#1"),
      ],
      ["L15356-14.5", "L12695-8.5#1"],
    ),
  halt: (c) => `дээрх ${c.is("artLike", LIKE) ? "барааны тэмдэгтэй төсөөтэй тэмдгийг" : "барааны тэмдгийг"} ашиглахгүй байхыг`,
  explain: (t) => [
    "Гэрчилгээ, бүртгэлийн бараа, үйлчилгээний жагсаалтаа хавсаргаарай. Эрх тань тэр жагсаалтын хүрээнд үйлчилдэг.",
    "Зөрчилтэй бараанаас нэгийг худалдаж авч, баримт, савлагааг нь хадгалаарай. Дэлгүүр, хуудасны зургийг огноотой нь аваарай.",
    ...(wants(t.get, PAY) ? ["Хохирлоо борлуулалтын бууралт, алдсан захиалга, тэмдгээ ашиглуулахдаа авдаг хөлсөөрөө харуулаарай. Баримтгүй дүнг шүүх багасгаж болно."] : []),
    ...(markUses(t.get).some((u) => u.law === "13.1.3") ? ["Ийм бараа хилээр орж ирж байгаа, гаалийн хяналтад байгаа бол гаальд гэрчилгээтэйгээ өргөдөл өгч, нэвтрүүлэхгүй байлгаж болно."] : []),
    "Хуурамч тэмдэгтэй бараа үйлдвэрлэх, зарах нь торгох зөрчил, хохирлын хэмжээнээс нь хамаарч гэмт хэрэг байж болно. Цагдаад бас мэдэгдэж болно.",
  ],
  warn: (t) => [
    { text: "Тэмдгээ хүндэтгэн үзэх шалтгаангүйгээр таван жил ашиглаагүй бол бүртгэлийг тань хүчингүй болгуулах хүсэлт гаргаж болдог. Ашиглаж байгаагаа харуулах баримтаа бэлдээрэй.", law: `${MARKS}-33.1.3` },
    ...(t.is("artLike", LIKE) ? [{ text: "Таныг мэдүүлэг өгөхөөс өмнө ижил тэмдгийг ижил бараанд шударгаар ашиглаж байсан хүний эрх хэвээр үлддэг.", law: `${MARKS}-12.4` }] : []),
  ],
};

// ───────────────────────── Патент ─────────────────────────

/** «…ийн», «…ийг», хамгаалах хугацаа */
const patentOf = (c: Ctx) =>
  c.is("artPatent", MODEL)
    ? { g: "ашигтай загварын", acc: "ашигтай загварыг", law: "40.1.2" }
    : c.is("artPatent", DESIGN)
      ? { g: "бүтээгдэхүүний загварын", acc: "бүтээгдэхүүний загварыг", law: "40.1.3" }
      : { g: "шинэ бүтээлийн", acc: "шинэ бүтээлийг", law: "40.1.1" };
const patent: Omit<Case, "title" | "where"> = {
  asks: (c, w) => [...(wants(c.get, STOP) ? [deed("stop", `патентаар хамгаалагдсан ${patentOf(c).acc} ${how(c.get)} ашиглахаа зогсоох`, w)] : []), ...payAsk(c)],
  facts: (c, w) => [
    { key: "patent", text: `${w.me.N} дараах ${patentOf(c).g} патентыг эзэмшдэг: ${joined(c, "artTitle")}.` },
    { key: "used", text: `${w.you.N} патентаар хамгаалагдсан ${c.is("artPatentHow", METHOD) ? "аргыг" : "бүтээгдэхүүнийг"} дараах байдлаар ашигласан: ${where(c)}.` },
    allowed(c, w),
    ...known(c, w),
  ],
  grounds: (c, { me, you }) => [
    { key: "patent", text: `Иймд ${me.n} патентынхаа хугацаанд ${patentOf(c).acc} бусдын зөвшөөрөлгүй ашиглалтаас хамгаалуулах эрхтэй.`, law: [`${PATENTS}-${patentOf(c).law}`, `${PATENTS}-46.2.3`] },
    { key: "ban", text: `Иймд ${you.n} үүнийг ${me.g} зөвшөөрөлгүйгээр ингэж ашиглах эрхгүй байсан.`, law: [`${PATENTS}-47.2`, `${PATENTS}-${c.is("artPatentHow", METHOD) ? "47.3.2" : "47.3.1"}`] },
    ...(wants(c.get, STOP) ? [{ key: "stop", text: `Иймд ${you.n} ингэж ашиглахаа зогсоож, зөрчигдсөн эрхийг сэргээх үүрэгтэй.`, law: ["9.4.2", "228.1"] }] : []),
    ...(wants(c.get, PAY) ? [damage(you, ["497.1"])] : []),
  ],
  office: (c, w) =>
    toInspector(
      rightOf(c.get),
      [
        { key: "check", text: `${w.you.N} патент эзэмшигчийн эрхийг зөрчсөн эсэхийг шалгаж, шийдвэрлэж өгнө үү.`, law: ["L12696-1.8#6.14"] },
        ...(wants(c.get, STOP) ? [{ key: "stop", text: "Зөрчлийг таслан зогсоож, зөрчилтэй бүтээгдэхүүнийг худалдахыг хориглож өгнө үү.", law: [`${PATENTS}-53.1.3`, `${PATENTS}-53.1.4`] }] : []),
        ...collect(c, w, "L12695-8.4#1"),
      ],
      ["L15356-14.5", "L12695-8.4#1"],
    ),
  halt: (c) => `дээрх патентаар хамгаалагдсан ${patentOf(c).acc} ашиглахгүй байхыг`,
  explain: (t) => [
    "Патентын гэрчилгээ, томьёолол, тодорхойлолтоо хавсаргаарай. Юуг хамгаалсныг тэндээс нь тогтооно.",
    "Зөрчилтэй бүтээгдэхүүнээс нэгийг худалдаж авч, баримт, гэрэл зургийг нь хадгалаарай.",
    ...(wants(t.get, PAY) ? ["Хохирлоо борлуулалтын бууралт, лицензийн хөлсний тооцоогоор харуулаарай. Баримтгүй дүнг шүүх багасгаж болно."] : []),
    "Патент эзэмшигчийн эрхийг зөрчих нь торгох зөрчил, хохирлын хэмжээнээс нь хамаарч гэмт хэрэг байж болно. Цагдаад бас мэдэгдэж болно.",
  ],
  warn: (t) => [
    { text: "Судалгаа, сургалт, туршилтад, ашиг олохгүйгээр хувийн хэрэгцээндээ хэрэглэх, таны зөвшөөрлөөр зах зээлд гарсан барааг дахин зарах нь зөрчил биш.", law: `${PATENTS}-48.1` },
    { text: "Таныг патентын мэдүүлэг өгөхөөс өмнө ижил шийдлийг Монголд шударгаар ашиглаж байсан, эсвэл ашиглахаар бэлтгэсэн хүн үргэлжлүүлэн ашиглаж болдог.", law: `${PATENTS}-48.1.5` },
    ...(t.is("artPatent", MODEL) ? [] : [{ text: "Патентаа хүчинтэй байлгах хураамжийг хугацаанд нь төлөөгүй бол патент хүчингүй болдог. Төлсөн баримтаа шалгаарай.", law: `${PATENTS}-41.3` }]),
  ],
};

const TITLE = { label: "Ямар бүтээл вэ? Мөр бүрд нэг", placeholder: "«Говийн үүр» гэрэл зураг, 2025 онд авсан", multiline: true };
const work: Case = { ...maker, title: TITLE, where: { label: "Хаана ашигласан бэ? Мөр бүрд нэг", placeholder: "Дэлгүүрийн фэйсбүүк хуудасны зар, холбоос …", multiline: true } };
const CASES: Record<string, Case> = {
  [WORK]: work,
  [HOST]: { ...host, title: TITLE, where: { label: "Бүтээл ямар цахим хаягт байна вэ? Мөр бүрд нэг", placeholder: "Хуудасны нэр, холбоос", multiline: true } },
  [PLAY]: { ...maker, title: { label: "Ямар тоглолт, бичлэг вэ? Мөр бүрд нэг", placeholder: "«Аялгуу» дууны тоглолт, 2025 оны намар", multiline: true }, where: { label: "Хаана ашигласан бэ? Мөр бүрд нэг", placeholder: "Зочид буудлын сурталчилгаа, холбоос …", multiline: true } },
  [MARK]: { ...mark, title: { label: "Барааны тэмдгийн нэр, гэрчилгээний дугаар, огноо", placeholder: "«Хангарьд», гэрчилгээ № 12345, 2024-03-15" }, where: { label: "Хаана, ямар бараа, үйлчилгээнд ашигласан бэ? Мөр бүрд нэг", placeholder: "Хувцасны дэлгүүр, «Хангарьд» тэмдэгтэй цамц", multiline: true } },
  [PATENT]: { ...patent, title: { label: "Патентын нэр, дугаар, огноо", placeholder: "Хөрс чийглэх төхөөрөмж, патент № 1234, 2024-06-20" }, where: { label: "Яг юу хийсэн бэ? Мөр бүрд нэг", placeholder: "Гурван төхөөрөмж үйлдвэрлэж, цахим хуудсаараа зарсан", multiline: true } },
};
const caseOf = (get: Get): Case => CASES[get("artWhat")] ?? work;
const stops = (get: Get) => get("artWhat") === HOST || wants(get, STOP);
const NOT_PAID = "Ашиглахыг зөвшөөрсөн ч хөлсөө аваагүй бол энэ нь гэрээний мөнгөний маргаан.";

export const ART: Kind = {
  key: "art",
  option: "Бүтээл, барааны тэмдгийг минь зөвшөөрөлгүй ашигласан",
  group: "Хохирол, хувийн эрх",
  subject: ({ get }) => {
    const right = rightOf(get).charAt(0).toUpperCase() + rightOf(get).slice(1);
    return stops(get) || wants(get, NAME) || soulOnly(get) ? `${right} эрхийн зөрчлийг арилгуулах тухай` : `${right} эрх зөрчигдсөнөөс учирсан гэм хорыг арилгуулах тухай`;
  },
  questions: [
    askChoice("artWhat", "Юу болсон бэ?", "Болсон явдал", [WORK, HOST, PLAY, MARK, PATENT], { help: "Бүтээл гэдэг нь зураг, дизайн, бичвэр, хөгжим, видео, программ юм. Өөрийнхөө дүрстэй зургийг бусад ашигласан бол «Зураг, хувийн мэдээллийг минь зөвшөөрөлгүй ашигласан» гэсэн төрлийг сонгоорой." }),
    askChoice("artKind", "Ямар бүтээл вэ?", "Бүтээлийн төрөл", Object.keys(WORKS), { showIf: [when("artWhat", WORK, HOST)], help: "Зөвхөн санааг тань авсан, харин үг, зураг, кодыг тань ашиглаагүй бол зохиогчийн эрхийн зөрчил болдоггүй." }),
    askChoice("artRole", "Бүтээлийг хэн туурвисан бэ?", "Туурвисан хүн", [MINE, KID, DUTY, ORDER, STAFF, HEIR, BOUGHT], { showIf: [when("artWhat", WORK, HOST)], help: "Ажлынхаа үүрэгт хамаарахгүй бүтээл бол «Би өөрөө» гэснийг сонгоно. Захиалж хийлгэсэн бол эрх нь танд шилжсэн эсэхийг гэрээнээсээ шалгаарай." }),
    askChoice("artPlayRole", "Тоглолтоо ямар журмаар хийсэн бэ?", "Тоглолтын журам", [SOLO, HIRED, FILM], { showIf: [when("artWhat", PLAY)], help: "Дуулсан, хөгжимдсөн, жүжиглэсэн, бүжиглэсэн бүгдийг тоглолт гэнэ. Дуу, аяыг нь өөрөө зохиосон бол эхний асуултаас бүтээлийн сонголтыг авч болно." }),
    askChoice("artDeal", "Ашиглах эрхийг гэрээгээр хэнд өгсөн бэ?", "Гэрээгээр тохирсон эрх", [TO_ME, TO_THEM, SILENT], { showIf: [when("artWhat", WORK, HOST, PLAY)], skip: (get) => !needsDeal(get), help: "Хөдөлмөрийн гэрээ, захиалгын гэрээгээ хараарай. Гэрээгүй бол «Энэ тухай тохироогүй» гэснийг сонгоно." }),
    askChoice("artMark", "Барааны тэмдгээ бүртгүүлсэн үү?", "Тэмдгийн бүртгэл", [VALID, EXPIRED, PENDING, UNLISTED], {
      showIf: [when("artWhat", MARK)],
      stop: [
        { is: EXPIRED, message: "Гэрчилгээний хугацаа дууссанаас хойш зургаан сарын дотор сунгуулах хүсэлтээ Оюуны өмчийн газарт гаргаж болно. Сунгуулсныхаа дараа бичгээ эндээс хийгээрэй." },
        { is: PENDING, message: "Барааны тэмдгийг дангаараа ашиглах эрх улсын бүртгэлд бүртгэгдсэнээр үүсдэг. Гэрчилгээгээ авсныхаа дараа бичгээ эндээс хийгээрэй." },
        { is: UNLISTED, message: "Бүртгэлгүй тэмдэгт барааны тэмдгийн эрх үүсдэггүй. Логогоо өөрөө зурсан бол эхний асуултаас «Бүтээлийг минь зөвшөөрөлгүй ашигласан» гэснийг сонгоорой. Тэмдгээ Оюуны өмчийн газарт бүртгүүлж болно." },
      ],
    }),
    askChoice("artLike", "Нөгөө талын хэрэглэсэн тэмдэг ямар байна вэ?", "Хэрэглэсэн тэмдэг", [SAME, LIKE, RIVAL], {
      showIf: [when("artWhat", MARK)],
      stop: { is: RIVAL, message: "Нөгөө тал тэмдгээ бас бүртгүүлсэн бол эхлээд тэр бүртгэлийг хүчингүй болгуулах хүсэлтээ Оюуны өмчийн газрын дэргэдэх маргаан шийдвэрлэх зөвлөлд гаргана. Хүсэлтийг бүртгэл нь нийтлэгдсэнээс хойш нэг жилийн дотор гаргадаг." },
    }),
    askYesNo("artScope", "Гэрчилгээнд тань бичигдсэн төрлийн бараа, үйлчилгээнд ашигласан уу?", "Гэрчилгээний хүрээ", { showIf: [when("artWhat", MARK)], stop: { is: "Үгүй", message: "Барааны тэмдгийн эрх зөвхөн гэрчилгээнд бичигдсэн бараа, үйлчилгээнд үйлчилдэг. Өөр төрлийн бараанд хэрэглэсэн бол энэ бичиг тохирохгүй: «Өөр асуудал» гэсэн төрлийг сонгоорой." } }),
    askChoice("artPatent", "Ямар патенттай вэ?", "Патентын төрөл", [INVENTION, MODEL, DESIGN, EMPLOYER, NO_PATENT], {
      showIf: [when("artWhat", PATENT)],
      stop: [
        { is: EMPLOYER, message: "Патент нь ажил олгогчийн тань нэр дээр бол зөрчлийг патент эзэмшигч нь шаардана. Ажлын байрандаа бүтээснийхээ төлбөрийг авах, гэрээ байгуулуулах бол «Өөр асуудал» гэсэн төрлийг сонгоорой." },
        { is: NO_PATENT, message: "Шинэ бүтээл, загварыг дангаараа ашиглах эрх патенттай, хүчинтэй хугацаанд нь л үйлчилдэг. Зураг, бичвэр, кодыг тань хуулсан бол эхний асуултаас «Бүтээлийг минь зөвшөөрөлгүй ашигласан» гэснийг сонгоорой." },
      ],
    }),
    askChoice("artPatentHow", "Яаж ашигласан бэ?", "Патентыг ашигласан байдал", [PRODUCT, METHOD], { showIf: [when("artPatent", INVENTION)], help: "Патент тань үйлдвэрлэх, ажиллуулах аргыг хамгаалсан бол «Аргыг нь хэрэглэсэн» гэснийг сонгоно." }),
    askChoice("artAllowed", "Ингэж ашиглахыг зөвшөөрсөн үү?", "Зөвшөөрөл", [NEVER, BEYOND, NAMELESS, UNPAID], { showIf: [when("artWhat", WORK, PLAY)], skip: (get) => !hasRight(get) || isHeld(get), stop: { is: UNPAID, message: `${NOT_PAID} Захиалгаар хийсэн ажлын хөлс бол «Бараа, ажил, түрээсийн мөнгөө өгөхгүй байна», бүтээлээ ашиглуулсны хөлс бол «Өөр асуудал» гэсэн төрлийг сонгоорой. Оюуны өмчийн улсын байцаагчид бас гомдол гаргаж болно.` } }),
    askChoice("artLicence", "Ашиглахыг нь зөвшөөрсөн үү?", "Зөвшөөрөл", [NEVER, BEYOND, UNPAID], { showIf: [when("artWhat", WORK, MARK, PATENT)], skip: (get) => !isHeld(get), stop: { is: UNPAID, message: `${NOT_PAID} «Өөр асуудал» гэсэн төрлийг сонгож, гэрээгээ хавсаргаарай.` } }),
    askSome("artHow", "Яаж ашигласан бэ?", "Ашигласан байдал", Object.keys(WORK_USES), { showIf: [when("artWhat", WORK)], skip: soulOnly, help: "Зардаа ашигласан бол зар нь хаана гарсныг бодож сонгоорой." }),
    askSome("artPlayHow", "Юу хийсэн бэ?", "Тоглолтыг ашигласан байдал", Object.keys(PLAY_USES), { showIf: [when("artWhat", PLAY)], skip: soulOnly }),
    askSome("artMarkHow", "Тэмдгийг яаж ашигласан бэ?", "Тэмдгийг ашигласан байдал", Object.keys(MARK_USES), { showIf: [when("artWhat", MARK)] }),
    askChoice("artName", "Ашиглахдаа нэрийг нь бичсэн үү?", "Нэр бичсэн эсэх", [NAMED, UNNAMED, OTHER_NAME], { showIf: [when("artWhat", WORK, PLAY)], skip: isHeld, ask: (get) => ({ label: isPlay(get) ? "Ашиглахдаа тоглосон хүний нэрийг бичсэн үү?" : "Ашиглахдаа зохиогчийн нэрийг бичсэн үү?" }) }),
    askYesNo("artAlter", "Зөвшөөрөлгүйгээр өөрчилсөн үү?", "Өөрчилсөн эсэх", { showIf: [when("artWhat", WORK, PLAY)], skip: (get) => !soulOnly(get), help: "Тайрсан, өнгийг нь хувиргасан, хэсгийг нь хассан бол «Тийм»." }),
    askYesNo("artTold", "Зөрчлийн тухай сайтад нь мэдэгдсэн үү?", "Сайтад мэдэгдсэн эсэх", { showIf: [when("artWhat", HOST)], help: "Цахим шуудан, зурвас, мэдэгдлийн маягтаар мэдэгдсэн бол «Тийм»." }),
    askDate("artWhen", "Үүнийг хэзээ мэдсэн бэ?", "Мэдсэн өдөр", { showIf: [when("artWhat", WORK, PLAY, MARK, PATENT)] }),
    askSome("artWants", "Юу шаардах вэ?", "Шаардлага", [STOP, NAME, PAY, MORAL], { showIf: [when("artWhat", WORK, PLAY)], skip: (get) => soulOnly(get) || isHeld(get) }),
    askSome("artWantsHeld", "Юу шаардах вэ?", "Шаардлага", [STOP, PAY], { showIf: [when("artWhat", WORK, MARK, PATENT)], skip: (get) => !isHeld(get) }),
    askYesNo("artSoul", "Сэтгэл санаа, нэр хүндийн хохирлоо мөнгөөр шаардах уу?", "Сэтгэл санааны хохирол", { showIf: [when("artWhat", WORK, PLAY)], skip: (get) => !soulOnly(get), help: "Нэрийг бичүүлэх, өөрчлөлтийг арилгуулах шаардлага бичигт заавал орно." }),
    askMoney("artSum", "Хэдэн төгрөгийн хохирол гарсан бэ?", "Гарсан хохирол", { example: "1 500 000", showIf: [when("artWhat", WORK, PLAY, MARK, PATENT)], skip: (get) => !wants(get, PAY), help: "Ингэж ашиглуулахад авдаг хөлс, алдсан захиалга, борлуулалтаа тооцоорой." }),
    askMoney("artMoral", "Сэтгэл санаа, нэр хүндийн хохиролд хэдэн төгрөг шаардах вэ?", "Сэтгэл санааны хохирлын дүн", { example: "2 000 000", showIf: [when("artWhat", WORK, PLAY)], skip: (get) => !paid(get), help: "Та дүнгээ бичнэ, эцсийн хэмжээг шүүх тогтооно." }),
    askYesNo("artHalt", "Шүүх шийдэх хүртэл ашиглахыг нь түр зогсоолгох уу?", "Түр зогсоолгох", { showIf: [when("artWhat", WORK, HOST, PLAY, MARK, PATENT)], skip: (get) => !stops(get), help: "Удах тусам хохирол нэмэгдэх бол «Тийм» гэж сонгоорой. Шийдэх эсэхийг шүүгч тогтооно." }),
  ],
  claimOnly: ["artHalt"],
  sample: { artWhen: "2026-10-12", artSum: "1500000", artMoral: "2000000" },
  early: { artTold: { is: "Үгүй", message: "Сайт, цахим хуудасны эзэн зөрчлийн тухай мэдсэнээс хойш хаах үүрэгтэй болдог. Эхлээд «Шаардах бичиг» өгч мэдэгдээд, хаахгүй бол нэхэмжлэлээ гаргаарай." } },
  later: { artTold: { from: "Үгүй", to: YES } },
  check: (a) => {
    const get = (id: string) => a[id] ?? "";
    if (get("artWhat") === HOST && !hasRight(get)) return { id: "artDeal", message: "Бүтээл ашиглах эрх ажил олгогч, захиалагчид байгаа тул сайтаас хаалгах шаардлагыг тэд гаргана. Нэрийг тань бичээгүй бол эхний асуултаас «Бүтээлийг минь зөвшөөрөлгүй ашигласан» гэснийг сонгоорой." };
    if (soulOnly(get) && !unnamed(get) && get("artAlter") === "Үгүй") return { id: "artAlter", message: "Ашиглах эрхтэй, эсвэл зөвшөөрөл авсан хүн зохиогч, тоглогчийн нэрийг бичиж, өөрчлөлт хийгээгүй бол зөрчил болохгүй. Хариултуудаа дахин хараарай." };
    if (wants(get, NAME) && !unnamed(get)) return { id: "artWants", message: `Нэрийг нь бичсэн бол нэр бичүүлэх шаардлага хэрэггүй. «${NAME}» сонголтоо болиорой.` };
    if (isPlay(get) && wants(get, MORAL) && !unnamed(get) && !isChanged(get)) return { id: "artWants", message: "Нэрийг тань бичиж, тоглолтыг тань өөрчлөөгүй бол сэтгэл санааны хохирол шаардах заалт хуульд алга. Энэ сонголтоо болиод гарсан хохирлоо шаардаарай." };
    return null;
  },
  fields: (a) => {
    const get = (id: string) => a[id] ?? "";
    const { title, where } = caseOf(get);
    return [
      ...(isKid(get) ? [childField("artKid")] : []),
      ...(isHeir(get) ? [{ key: "artDead", label: "Талийгаачийн овог, нэр", placeholder: "Дамбын Болд" }] : []),
      { key: "artTitle", ...title },
      { key: "artWhere", ...where },
      ...(get("artWhat") !== HOST && !soulOnly(get) && isBeyond(get) ? [{ key: "artTerms", label: "Юуг зөвшөөрсөн, юуг нь хэтрүүлсэн бэ? Мөр бүрд нэг", placeholder: "Нэг жил ашиглахыг зөвшөөрсөн, хугацаа дууссаны дараа үргэлжлүүлсэн", multiline: true }] : []),
      ...(soulOnly(get) && isChanged(get) ? [{ key: "artChange", label: "Юуг нь яаж өөрчилсөн бэ? Мөр бүрд нэг", placeholder: "Зургийг тайрч, гарын үсгийг арилгасан", multiline: true }] : []),
      ...(wants(get, PAY) ? [{ key: "artCount", label: "Энэ дүн юунаас бүрдсэн бэ? Мөр бүрд нэг", placeholder: "Гурван зургийн ашиглалтын хөлс, тус бүр 500 000 төгрөг", multiline: true }] : []),
    ];
  },
  asks: (c, w) => caseOf(c.get).asks(c, w),
  facts: (c, w) => caseOf(c.get).facts(c, w),
  grounds: (c, w) => caseOf(c.get).grounds(c, w),
  office: (c, w) => caseOf(c.get).office(c, w),
  requests: (c, { you }) => [
    ...(c.yes("artHalt") ? [{ key: "halt", text: `Хэргийг шийдвэрлэх хүртэл ${caseOf(c.get).halt(c)} ${you.d} даалгаж өгнө үү.`, law: ["IHSH-69.1.5"] }] : []),
    ...(wants(c.get, PAY) ? [{ key: "sales", text: `Ашигласан хэмжээ, борлуулалтын баримтыг ${you.abl} гаргуулж өгнө үү.`, law: ["IHSH-38.3", "IHSH-38.6"] }] : []),
  ],
  docs: [
    { option: "Эх файл, ноорог, гар эх", text: "Бүтээлийн эх файл, ноорог, гар эхийн хуулбар" },
    { option: "Анх нийтэлсэн огноотой хуудас", text: "Бүтээлийг анх нийтэлсэн огноотой хуудасны хуулбар" },
    { option: "Бүтээл, барааны тэмдгийн гэрчилгээ, патент", text: "Бүтээл, барааны тэмдгийн гэрчилгээ, патентын хуулбар" },
    { option: "Гэрээ, өгсөн зөвшөөрөл", text: "Гэрээ, өгсөн зөвшөөрлийн хуулбар" },
    { option: "Ашигласныг харуулах зураг, холбоос", text: "Зөвшөөрөлгүй ашигласныг харуулах дэлгэцийн зураг, гэрэл зураг" },
    { option: "Худалдаж авсан зөрчилтэй бараа, баримт", text: "Худалдаж авсан зөрчилтэй барааны гэрэл зураг, төлбөрийн баримт" },
    { option: "Хохирлын тооцоо, өмнөх гэрээ, үнийн санал", text: "Хохирлын тооцоо, өмнөх гэрээ, үнийн саналын хуулбар" },
    { option: "Төрсний, өвлөх эрхийн гэрчилгээ", text: "Төрсний, өвлөх эрхийн гэрчилгээний хуулбар" },
    GAVE_LETTER,
  ],
  venue: () => "defendant",
  quick: (c) => wants(c.get, PAY) && !paid(c.get),
  // Тоглогч уран бүтээлчийн эрх, барааны тэмдгийн нэхэмжлэл чөлөөлөгдөх эсэхийг хууль шууд хэлээгүй
  free: (c) => (c.is("artWhat", WORK, HOST, PATENT) ? { why: `${c.is("artWhat", PATENT) ? "Патенттай" : "Зохиогчийн эрхтэй"} холбогдсон нэхэмжлэл тул улсын тэмдэгтийн хураамж төлөхгүй.`, law: "L515-41.1.2" } : null),
  explain: (t) => caseOf(t.get).explain(t),
  warn: (t) => [
    ...caseOf(t.get).warn(t),
    ...(wants(t.get, PAY) ? [{ text: "Гарсан хохирлоо таван жилийн дотор шаардах ёстой. Хугацаа өнгөрсөн бол нөгөө тал төлөхөөс татгалзах эрхтэй болдог.", law: "75.2.4" }] : []),
    ...(wants(t.get, PAY) && isBeyond(t.get) ? [{ text: "Зөвшөөрлөө гэрээгээр өгсөн бол хохирлоо гурван жилийн дотор шаардаарай. Гэрээний шаардлагын хугацаа богино байдаг.", law: "75.2.1" }] : []),
    ...(paid(t.get) ? [{ text: "Сэтгэл санааны хохирол шаардах ерөнхий хугацаа арван жил. Гэхдээ баримт алга болохоос өмнө хойшлуулалгүй шаардаарай.", law: "75.1" }] : []),
    FINED,
    ...(t.yes("artHalt") ? [{ text: "Нэхэмжлэл тань хэрэгсэхгүй болбол түр зогсоосноос нөгөө талд гарсан хохирлыг танаас нэхэмжилж болно.", law: "IHSH-70.3" }] : []),
  ],
  relies: [
    ...["4.1.19", "4.1.21", "4.1.23", "4.1.24", "4.1.26", "7.1.7", "19.3", "19.4", "28.5", "28.6", "28.7", "48.1.1", "56.1.3", "9.2", "38.2"].map(art),
    ...["10.2", "32.3", "33.2"].map((x) => `${MARKS}-${x}`),
    ...["12.4", "12.6"].map((x) => `${PATENTS}-${x}`),
    ...["L209-263.1", "L209-264.1", "L209-264.2", "L15356-6.2", "L15356-6.4", "L15356-25.1.5", "L11634-18.4#1", "L11634-18.16#1", "L11634-18.17#1", "497.3", "84.5"],
    ...CHILD_LAW,
    ...IP_LAW,
  ],
};
