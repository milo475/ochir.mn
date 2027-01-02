import { YES, rows } from "@/lib/bichuuleh/contracts/common";
import { askMany, askYesNo, paper, toolsOf, when, type Ctx, type Part } from "@/lib/bichuuleh/kit/assemble";
import { place, personLine, story, tell } from "@/lib/bichuuleh/kit/paper";
import { capital, type Said } from "@/lib/bichuuleh/kit/words";
import { courtOf, feeOf, type Court } from "@/lib/bichuuleh/papers/kinds/court";
import { docsPart, from, givenFact, kindOf, kindPart, quoted, said, samplesOf, termFacts, termGrounds, type Form } from "@/lib/bichuuleh/papers/kinds/form";
import { KINDS } from "@/lib/bichuuleh/papers/kinds";
import { hasNonMoney, isMoney, priceLater, valueOf, type Ask, type CourtKind, type Kind, type Venue, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { LINE, mnt, mntWords } from "@/lib/bichuuleh/text";
import type { Answers, BuildContext, ClauseSource } from "@/lib/bichuuleh/types";
import { COURT_LAW } from "@/lib/courts";

/**
 * Шүүхэд өгөх нэхэмжлэл. Бүтэц нь IHSH-62.1 (иргэний, гэр бүлийн), L11703-52.2 (захиргааны): шүүх, талууд, шаардлага, үнэ, үйл баримт,
 * үндэслэл, хүсэлт, хавсралт. Аль шүүх, хэдэн төгрөгийн хураамж болохыг хуулийн дүрмээр код тогтооно.
 */
const [CLAIMANT, DEFENDANT] = ["Нэхэмжлэгч", "Хариуцагч"];
const MANY: Said = { n: "Хариуцагч нар", g: "Хариуцагч нарын", d: "Хариуцагч нарт", acc: "Хариуцагч нарыг", abl: "Хариуцагч нараас", ins: "Хариуцагч нараар", com: "Хариуцагч нартай", N: "Хариуцагч нар", G: "Хариуцагч нарын", D: "Хариуцагч нарт", Acc: "Хариуцагч нарыг", Abl: "Хариуцагч нараас", Com: "Хариуцагч нартай" };

const form: Form = { kinds: KINDS, who: (c) => ({ me: c.A, you: c.yes("others") ? MANY : c.B, both: "Талууд", letter: false, court: true }) };
const courtKind = (k: Kind, get: (id: string) => string): CourtKind => k.court?.(get) ?? "civil";
const options = (test: (k: Kind) => boolean) => KINDS.filter(test).map((k) => k.option);

// ───────────────────────── Асуултууд ─────────────────────────

const AT: Record<Venue, { label: string; help?: string }> = {
  defendant: { label: "Нөгөө тал аль дүүрэг, аймагт байдаг вэ?", help: "Хүн бол амьдардаг, байгууллага бол үйл ажиллагаа явуулдаг газар. Мэдэхгүй бол хөрөнгө нь байгаа газрыг, гадаадад байгаа бол өөрийн амьдардаг газрыг сонгоорой." },
  estate: { label: "Байр, газар аль дүүрэг, аймагт байдаг вэ?" },
  mine: { label: "Та аль дүүрэг, аймагт амьдардаг вэ?" },
  child: { label: "Хүүхэд аль дүүрэг, аймагт амьдардаг вэ?" },
};
const AT_ADMIN = { label: "Шийдвэр гаргасан байгууллага аль дүүрэг, аймагт байдаг вэ?" };
/** Хэнтэй маргаж байгаагаас шүүх нь өөр болно */
const where = place("at", "Аль дүүрэг, аймаг вэ?", "Аль нутгийн шүүх", {
  ask: (get) => {
    const k = kindOf(form, get);
    return !k ? { label: "Аль дүүрэг, аймаг вэ?" } : courtKind(k, get) === "admin" ? AT_ADMIN : (k.at ?? AT[k.venue(get)]);
  },
});

const others: Part = {
  questions: [askYesNo("others", "Хамт хариуцах өөр хүн, компани бий юү?", "Өөр хариуцагч", { showIf: [when("about", ...options((k) => k.others ?? !k.court))], help: "Хамт зээлсэн, хамт хохироосон, хамт өвлөсөн хүмүүс байвал «Тийм». Нэхэмжлэлд бүгд хариуцагч болно." })],
  fields: (a: Answers) => (a.others === YES ? [{ key: "othersWho", label: "Өөр хариуцагч бүрийн овог, нэр, хаяг. Мөр бүрд нэг", placeholder: "Батын Ганбат, Баянгол дүүрэг, 3-р хороо, 15-р байр, 24 тоот", multiline: true }] : []),
};

const hold: Part = {
  questions: [askYesNo("hold", "Нөгөө тал хөрөнгөө зарж, нуухаас сэргийлж түр битүүмжлүүлэх үү?", "Хөрөнгө битүүмжлүүлэх", { showIf: [when("about", ...options((k) => !!k.hold))], help: "Шүүгч нэхэмжлэлийн дүнгийн хэмжээгээр хөрөнгө, мөнгийг нь битүүмжилж болно. Нэхэмжлэл хангагдахгүй бол үүнээс гарсан хохирлыг танаас нэхэж болзошгүй." })],
};

const NO_FEE = "Мөнгөгүй тул хураамжаас чөлөөлүүлэх";
const IN_PARTS = "Хураамжийг хэсэгчлэн, хожуу төлөх";
const PROOF = "Өөрөө авч чадахгүй баримтыг шүүхээр гаргуулах";
const WITNESS = "Гэрч асуулгах";
const EXPERT = "Шинжээч томилуулах";
const FIND = "Хариуцагчийн хаягийг тогтоолгох";
const wishes: Part = {
  questions: [askMany("wishes", "Шүүхээс нэмж юу хүсэх вэ?", "Нэмэлт хүсэлт", [NO_FEE, IN_PARTS, PROOF, WITNESS, EXPERT, FIND], { showIf: [when("about", ...options((k) => k.key !== "act"))], help: "Хэрэгтэйгээ тэмдэглээрэй. Хэрэггүй бол «Байхгүй» гэж дараарай." })],
  check: (a) => ((a.wishes ?? "").includes(NO_FEE) && (a.wishes ?? "").includes(IN_PARTS) ? { id: "wishes", message: "Хураамжаас чөлөөлүүлэх, хэсэгчлэн төлөх хоёроос нэгийг нь сонгоорой." } : null),
  fields: (a) => [
    ...((a.wishes ?? "").includes(PROOF) ? [{ key: "wishProof", label: "Ямар баримтыг хаанаас гаргуулах вэ?", placeholder: "Хариуцагчийн дансны хуулга, тухайн банкнаас", multiline: true }] : []),
    ...((a.wishes ?? "").includes(WITNESS) ? [{ key: "wishWitness", label: "Гэрчийн овог, нэр, хаяг, утас, юу мэдэхийг нь бичнэ үү", placeholder: "Дорж Сараа, 99112233, мөнгө өгөхөд хамт байсан", multiline: true }] : []),
    ...((a.wishes ?? "").includes(EXPERT) ? [{ key: "wishExpert", label: "Шинжээчээр юуг тогтоолгох вэ?", placeholder: "Засварын чанар, доголдлыг арилгах зардлын хэмжээ" }] : []),
    ...((a.wishes ?? "").includes(FIND) && a.others === YES ? [{ key: "wishFind", label: "Аль хариуцагчийн хаягийг тогтоолгох вэ? Овог, нэрийг нь бичнэ үү", placeholder: "Батын Ганбат" }] : []),
  ],
};
const lines = (c: Ctx, key: string) => rows(c, key, [LINE]).join("; ");
/** Хураамжаас хуулиар чөлөөлөгдсөн нэхэмжлэлд (`free`) хураамжийн хүсэлт гаргахгүй */
const wished = (c: Ctx, free: boolean): ClauseSource[] => [
  ...(c.yes("hold") ? [{ key: "hold", text: `Шүүхээс гарах шийдвэрийн биелэлтийг баталгаажуулахаар ${c.yes("others") ? MANY.g : c.B.g} эд хөрөнгө, мөнгийг нэхэмжлэлийн үнийн дүнгийн хэмжээгээр битүүмжилж өгнө үү.`, law: ["IHSH-69.1.1"] }] : []),
  ...(!free && c.has("wishes", NO_FEE) ? [{ key: "noFee", text: `${CLAIMANT} төлбөрийн чадваргүй тул улсын тэмдэгтийн хураамж төлөхөөс чөлөөлж өгнө үү.`, law: ["IHSH-58.3"] }] : []),
  ...(!free && c.has("wishes", IN_PARTS) ? [{ key: "inParts", text: `${CLAIMANT}ийн эд хөрөнгийн байдлыг харгалзан улсын тэмдэгтийн хураамжийг хэсэгчлэн, эсхүл хойшлуулан төлүүлж өгнө үү.`, law: ["IHSH-58.4"] }] : []),
  ...(c.has("wishes", PROOF) ? [{ key: "proof", text: `Дараах нотлох баримтыг ${CLAIMANT} өөрөө авах боломжгүй тул шүүх гаргуулж өгнө үү: ${lines(c, "wishProof")}.`, law: ["IHSH-38.6"] }] : []),
  ...(c.has("wishes", WITNESS) ? [{ key: "witness", text: `Дараах гэрчээс мэдүүлэг авч өгнө үү: ${lines(c, "wishWitness")}.`, law: ["IHSH-38.6"] }] : []),
  ...(c.has("wishes", EXPERT) ? [{ key: "wishExpert", text: `Шинжээч томилж, дараах асуудлаар дүгнэлт гаргуулж өгнө үү: ${c.field("wishExpert")}.`, law: ["IHSH-47.1"] }] : []),
  ...(c.has("wishes", FIND) ? [{ key: "find", text: `${c.yes("others") ? "Дараах хариуцагчийн" : `${DEFENDANT}ийн`} одоо оршин суугаа (оршин байгаа) газрын хаяг мэдэгдэхгүй байгаа тул түүнийг эрэн сурвалжлуулж өгнө үү${c.yes("others") ? `: ${c.field("wishFind")}` : ""}.`, law: ["IHSH-14.4"] }] : []),
];

// ───────────────────────── Шаардлага, үнэ ─────────────────────────

const askText = (x: Ask, w: Who): string => (isMoney(x) ? `${capital(x.what)} ${mntWords(x.sum)}ийг ${w.you.abl} гаргуулж, ${w.me.d} олгох.` : x.claim);
const costs = (k: Kind, c: Ctx, w: Who): ClauseSource => ({
  key: "costs",
  text: `${k.free?.(c) ? "Шүүхийн зардлыг" : "Улсын тэмдэгтийн хураамж, шүүхийн бусад зардлыг"} ${w.you.abl} гаргуулах.`,
  law: courtKind(k, c.get) === "admin" ? ["L11703-47.1", "L11703-48.1"] : ["IHSH-56.1"],
});
/** Нэхэмжлэлийн үнэ (IHSH-62.1.5, 63.1). Захиргааны хэрэгт зөвхөн хохирол шаардсан бол */
const price = (k: Kind, c: Ctx, w: Who): ClauseSource[] => {
  const asks = k.asks(c, w);
  const value = valueOf(asks);
  if (courtKind(k, c.get) === "admin") return value ? [{ key: "price", text: `Хохирлын шаардлагын үнэ: ${mntWords(value)}.` }] : [];
  return [
    ...(value ? [{ key: "price", text: `${priceLater(asks) ? "Дүн нь тодорхой шаардлагын үнэ" : "Нэхэмжлэлийн үнэ"}: ${mntWords(value)}.`, law: ["IHSH-63.1"] }] : []),
    ...(priceLater(asks) ? [{ key: "later", text: `${value ? "Бусад шаардлагын" : "Нэхэмжлэлийн"} үнийг одоо шууд тогтооход бэрхшээлтэй тул улсын тэмдэгтийн хураамжийн хэмжээг урьдчилан тогтоож өгнө үү.`, law: ["IHSH-58.1"] }] : []),
    ...(hasNonMoney(asks) ? [{ key: "none", text: value || priceLater(asks) ? "Эд хөрөнгийн бус шаардлагад үнийн дүн тогтоогоогүй." : "Эд хөрөнгийн бус нэхэмжлэл тул үнийн дүн тогтоогоогүй." }] : []),
  ];
};

// ───────────────────────── Хүнд хэлэх үг ─────────────────────────

const WHY: Record<Venue, string> = {
  defendant: "Нэхэмжлэлийг хариуцагчийн амьдардаг, байрладаг газрын шүүхэд гаргадаг.",
  estate: "Байр, газартай холбоотой маргааныг тэр хөрөнгө байгаа газрын шүүх шийддэг.",
  mine: "Ийм нэхэмжлэлийг өөрийн амьдардаг газрын шүүхэд гаргаж болно.",
  child: "Хүүхдийн асрамж, уулзах хуваарийн маргааныг хүүхдийн амьдардаг газрын шүүх шийддэг.",
};
const WHY_ADMIN = "Нэхэмжлэлийг шийдвэр гаргасан байгууллага байгаа газрын захиргааны хэргийн шүүхэд гаргадаг.";
const talk = said(form, {
  explain: (k, t) => {
    const asks = k.asks(t, form.who(t));
    const [court, fee, free] = [courtOf(k, t, asks), feeOf(asks), k.free?.(t)];
    const admin = court?.kind === "admin";
    return [
      ...(court ? [`${court.name}эд өгнө. ${admin ? WHY_ADMIN : WHY[k.venue(t.get)]}`] : []),
      free ? free.why : `${fee === null ? "Улсын тэмдэгтийн хураамжийг шүүгч урьдчилан тогтоож, хэрэг шийдэгдсэний дараа тохируулна." : `Улсын тэмдэгтийн хураамж ойролцоогоор ${mnt(fee)} болно. Яг дүнг шүүх тогтооно.`} Нэхэмжлэл хангагдвал хураамжийг хариуцагчаас гаргуулна.`,
      ...(court?.quick ? ["Ийм дүнтэй мөнгөн нэхэмжлэлийг нэг удаагийн хурлаар, хэрэг үүсгэснээс хойш 45 хоногийн дотор шийддэг. Баримтаа эхнээс нь бүрэн өгөөрэй."] : []),
      ...(admin ? [] : ["Шаардлагаа нотлох баримтыг та өөрөө цуглуулж өгнө. Шүүх хурал эхлэхээс өмнө нэмж өгч болно."]),
      ...(court?.kind === "civil" ? ["Хурлаас өмнө эвлэрвэл хураамжийн хэмжээ тал хувиар буурна. Гэхдээ тэр асуудлаар дахин нэхэмжлэл, гомдол гаргах эрхгүй болно."] : []),
    ];
  },
  warn: (k, t) => {
    const court = courtOf(k, t, k.asks(t, form.who(t)));
    return [
      ...(court?.unsure ? [{ text: "Энэ дүнтэй нэхэмжлэлийг хялбар журмаар шийдэх эсэх нь хөдөлмөрийн хөлсний доод хэмжээнээс хамаарна. Доод хэмжээ маргаантай байгаа тул аль шүүхэд өгөхөө шүүхийн тамгын газраас асуугаарай.", law: "IHSH-75¹.1" }] : []),
      ...(k.deal ? [{ text: "Гэрээндээ маргаанаа арбитраар, эсвэл эвлэрүүлэн зуучлалаар шийднэ гэж бичсэн бол эхлээд тэнд хандана. Шүүх ийм нэхэмжлэлийг хүлээж авахгүй.", law: "IHSH-13.2" }] : []),
      ...(court?.kind === "admin" || t.has("wishes", FIND) ? [] : [{ text: "Хариуцагчийн хаяг тодорхойгүй бол шүүх нэхэмжлэлийг хүлээж авахгүй. Хаягийг нь мэдэхгүй бол тогтоолгох хүсэлтээ хамт гаргаарай.", law: "IHSH-65.1.9" }]),
      ...(t.yes("hold") ? [{ text: "Нэхэмжлэл хангагдахгүй бол хөрөнгийг нь битүүмжилснээс гарсан хохирлыг хариуцагч танаас нэхэмжилж болно.", law: "IHSH-70.3" }] : []),
    ];
  },
  before: (k, c) => [
    "Нэхэмжлэлээ хэвлэж, хоосон зураас бүрийг бөглөөд гарын үсгээ зураарай.",
    ...(k.free?.(c) || c.has("wishes", NO_FEE) || c.has("actWishes", "Мөнгөгүй тул хураамжаас чөлөөлүүлэх") ? [] : ["Улсын тэмдэгтийн хураамжаа төлж, баримтыг нь хавсаргаарай."]),
    "Нэхэмжлэл, хавсралтаа хариуцагчийн тоогоор хувилаарай. Өөртөө нэг хувь үлдээнэ.",
    "Өөрөө биш, төлөөлөгч өгөх бол итгэмжлэлээ хавсаргаарай.",
    "Шүүгч хүлээж авахаас татгалзвал захирамжид нь юуг яаж засахыг бичсэн байна. Засаад дахин өгч болно.",
  ],
});

const ROLES = { a: CLAIMANT!, b: DEFENDANT! };

/** Нэхэмжлэлийн товч: юу шаардах, нийт дүн, аль шүүх, хураамж. Гомдлын багцын хураангуй, тайланд */
export interface ClaimFacts {
  asks: { text: string; sum: number | null }[];
  /** Мөнгөн шаардлага, үнэтэй зүйлийн нийт; байхгүй бол null */
  value: number | null;
  court: Court | null;
  /** Яагаад тэр шүүх гэж */
  courtWhy: string;
  /** null — шүүгч тогтооно, эсвэл чөлөөлөгддөг */
  fee: number | null;
  free: string | null;
}
export function claimFacts(input: BuildContext): ClaimFacts | null {
  const c = toolsOf(input, ROLES);
  const k = kindOf(form, c.get);
  if (!k) return null;
  const asks = k.asks(c, form.who(c));
  const [court, free] = [courtOf(k, c, asks), k.free?.(c)?.why ?? null];
  return {
    asks: asks.map((x) => (isMoney(x) ? { text: capital(x.what), sum: x.sum } : { text: x.letter ?? x.claim, sum: null })),
    value: valueOf(asks),
    court,
    courtWhy: court?.kind === "admin" ? WHY_ADMIN : WHY[k.venue(c.get)],
    fee: free ? null : feeOf(asks),
    free,
  };
}

export const claim = paper({
  type: "claim",
  form: "letter",
  title: "НЭХЭМЖЛЭЛ",
  roles: ROLES,
  head: (c) => {
    const k = kindOf(form, c.get);
    const court = k ? courtOf(k, c, k.asks(c, form.who(c))) : null;
    return {
      to: court ? `${court.name}эд` : LINE,
      parties: [[CLAIMANT!, personLine(c, "a")], [DEFENDANT!, personLine(c, "b", { rd: false, phone: !!c.details.b.phone.trim() })], ...(c.yes("others") ? rows(c, "othersWho", [LINE]).map((t): [string, string] => [DEFENDANT!, t]) : [])],
    };
  },
  subject: (c) => kindOf(form, c.get)?.subject(c) ?? "",
  own: tell("Юу болсныг дарааллаар нь бичээрэй", "Хэзээ, хаана, хэн юу хийсэн, нөгөө тал юу гэж хариулсныг энгийн үгээр бичнэ. Дээрх хариултууд бичигт өөрөө орно, давтах хэрэггүй."),
  first: [kindPart(form, false, "Юуны тухай нэхэмжлэл вэ?", "Нэхэмжлэлийн төрөл"), where, others, hold, wishes, { relies: [COURT_LAW, "IHSH-13.5", "IHSH-13.6", "IHSH-14.1", "IHSH-14.2", "IHSH-14.3", "IHSH-15.1", "IHSH-15.3", "IHSH-16.1", "IHSH-16.2", "IHSH-38.1", "IHSH-38.7", "IHSH-61.1", "IHSH-62.1", "IHSH-62.2", "IHSH-62.3", "IHSH-65.2", "IHSH-74.4", "IHSH-74.5", "IHSH-75¹.3", "IHSH-75².1", "IHSH-75².3", "L515-7.1"] }],
  sections: [
    { key: "asks", heading: "Нэхэмжлэлийн шаардлага", numbered: true, parts: [from(form, (k, c, w) => [...k.asks(c, w).map((x) => ({ key: x.key, text: askText(x, w) })), costs(k, c, w)])] },
    { key: "price", heading: "Нэхэмжлэлийн үнэ", parts: [from(form, price)] },
    { key: "facts", heading: "Үйл баримт", parts: [from(form, (k, c, w) => [...k.facts(c, w).map((x) => ({ ...x, key: `fact_${x.key}` })), ...givenFact(c, w)]), story(), termFacts] },
    { key: "grounds", heading: "Хуулийн үндэслэл", parts: [from(form, (k, c, w) => quoted(k.grounds(c, w)).map((x) => ({ ...x, key: x.key.startsWith("own") ? x.key : `law_${x.key}` }))), termGrounds] },
    { key: "requests", heading: "Шүүхэд гаргах хүсэлт", numbered: true, parts: [from(form, (k, c, w) => [...(k.requests?.(c, w) ?? []), ...wished(c, !!k.free?.(c))].map((x) => ({ ...x, key: `ask_${x.key}` })))] },
    { key: "docs", heading: "Хавсаргасан баримт бичиг", numbered: true, parts: [docsPart(form, (c, k) => {
      const free = k.free?.(c);
      return [
        ...(free ? [] : c.has("wishes", NO_FEE) || c.has("actWishes", NO_FEE) ? ["Төлбөрийн чадваргүйг нотлох баримт"] : c.has("wishes", IN_PARTS) ? ["Эд хөрөнгийн байдлыг харуулах баримт"] : ["Улсын тэмдэгтийн хураамж төлсөн баримт"]),
        c.yes("others") ? "Хариуцагч бүрд өгөх нэхэмжлэлийн хувь" : "Хариуцагчид өгөх нэхэмжлэлийн хувь",
      ];
    })] },
    { key: "talk", heading: "", parts: [talk] },
  ],
  sample: samplesOf(form),
});
