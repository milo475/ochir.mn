import { ordinalSuffix } from "@/lib/geree/mn";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { containsAtWordBoundary, normalizeForMatch } from "@/lib/geree/verify";
import { citationLead, dateDots, lawGenitive, letterModel, renderLetter, type LetterModel } from "@/lib/gomdol/letter";
import { COMPLAINT_TYPE_LABEL, type ComplaintResult, type LegalPoint } from "@/lib/gomdol/types";
import { sentences } from "@/lib/gomdol/verify";
import { COURTS_SOURCE, SIMPLIFIED_NOTE } from "@/lib/gomdol/v2/courts";
import { FEE_SOURCE } from "@/lib/gomdol/v2/fee";
import type { ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import type { ComplaintResultV2, ContractTerm, ProcedureKey } from "@/lib/gomdol/v2/types";
import { CONTRACT_COPY } from "@/lib/gomdol/v2/verify";

/**
 * Гомдол v2-ийн гурван бичгийн загвар (харах, хэвлэх, хуулах гурвуулаа үүнийг ашиглана; хөтөч, тест хоёул).
 * Хувийн мэдээлэл (Me) зөвхөн хөтөчид — сервер, AI-д очдоггүй. Хуулийн нэр, дугаарыг КОД бичнэ.
 *  - Нэхэмжлэл: Иргэний хэрэг шүүхэд хянан шийдвэрлэх тухай хуулийн 62.1-ийн бүрдлийн дарааллаар.
 *  - Өргөдөл (ажил олгогч): Хөдөлмөрийн тухай хуулийн 154.2 — комисс, эсвэл сум, дүүргийн гурван талт хороо.
 */

/** Нэхэмжлэгч / өргөдөл гаргагч (62.1.2: овог, эцгийн нэр, нэр, хаяг) — зөвхөн хөтөчид */
export interface Me {
  surname: string;
  parentName: string;
  givenName: string;
  /** Заавал биш */
  rd: string;
  address: string;
  phone: string;
  /** Заавал биш */
  email: string;
}

export const EMPTY_ME: Me = { surname: "", parentName: "", givenName: "", rd: "", address: "", phone: "", email: "" };
export const ME_PLACEHOLDER = {
  surname: "[Ургийн овог]",
  parentName: "[Эцэг (эх)-ийн нэр]",
  givenName: "[Нэр]",
  address: "[Оршин суугаа хаяг]",
  phone: "[Утасны дугаар]",
} as const;

const t = (s: string) => s.trim();
const or = (s: string, ph: string) => t(s) || ph;

/** «450 000» — мянгатын бүлгийн хооронд тасрахгүй зай */
export const fmtMnt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const nb = (s: string) => s.replace(/(\d) (?=\d{3}(?!\d))/g, "$1 ");

/** «Б.Сарангэрэл» (эцэг/эхийн нэрийн эхний үсэг + нэр); нэргүй бол орлуулагч */
export function shortName(me: Me): string {
  const g = t(me.givenName);
  if (!g) return ME_PLACEHOLDER.givenName;
  const p = t(me.parentName);
  return p ? `${p[0]!.toUpperCase()}.${g}` : g;
}

/** «… тухай хууль» → «… тухай хуулиар» */
const lawInstrumental = (title: string) => title.replace(/хууль$/u, "хуулиар");

const law = (l: VerifiedLawRef, paragraph = "") => citationLead(l, paragraph).replace(/-д$/, "").replace(/д$/, "");

// ───────────────────────── Шаардлага (албан бичиг) ─────────────────────────

/** Шүүхэд л хамаарах хавсралт — шаардлагын бичигт оруулахгүй (гэрээ нөгөө талд аль хэдийн бий) */
const COURT_ONLY = new Set(["Шаардлага хүргүүлсэн бичгийн хуулбар", "Улсын тэмдэгтийн хураамж төлсөн баримт", CONTRACT_COPY]);

// ───────────────────────── Гэрээний заалт (хаалга 2) ─────────────────────────

const pageLabel = (page: number) => `${page} ${ordinalSuffix(String(page))} хуудас`;
/** «5.3 дахь заалт (2 дугаар хуудас)» эсвэл «3 дугаар хуудас» */
export const clauseLabel = (t: Pick<ContractTerm, "clause" | "page">) => (t.clause ? `${t.clause} дахь заалт (${pageLabel(t.page)})` : pageLabel(t.page));
/** «Гэрээний 5.3 дахь заалтад «…» гэж заасан.» / «Гэрээний 3 дугаар хуудсанд …» */
const clauseSentence = (t: ContractTerm, lead = "Гэрээний") =>
  `${lead} ${t.clause ? `${t.clause} дахь заалтад` : `${pageLabel(t.page)}нд`.replace(/хуудаснд$/, "хуудсанд")} «${t.quote}» гэж заасан.`;

/** Үүнээс урт өгүүлбэрийг бүтнээр нь иш татахгүй — AI-ийн сонгосон хэсэг хэвээр */
const MAX_FULL_QUOTE = 700;

/**
 * AI ишлэлийг өгүүлбэрийн дундаас таслах нь бий («талууд гэрээний гүйцэтгэлийг биет байдлаар нь»). Албан бичигт
 * тухайн хэсгийн албан текстээс (AI-ийн үг биш) ишлэлийг багтаасан бүтэн өгүүлбэрээр нь гаргана.
 */
export function fullQuote(l: Pick<LegalPoint, "quote" | "law">): string {
  const needle = normalizeForMatch(l.quote.replace(/…$/, ""));
  for (const p of l.law.paragraphs) {
    const ss = sentences(p.text.replace(/\s+/g, " ").trim());
    for (let n = 1; n <= ss.length; n += 1) {
      for (let i = 0; i + n <= ss.length; i += 1) {
        const run = ss.slice(i, i + n).join(" ");
        if (!containsAtWordBoundary(normalizeForMatch(run), needle)) continue;
        return run.length <= MAX_FULL_QUOTE ? run.replace(/[\s.;:,]+$/, "") : l.quote;
      }
    }
  }
  return l.quote;
}

/**
 * Хөөн хэлэлцэх хугацаа нь хүнд өөрт нь өгөх сануулга («удаан хойшлуулахгүй байх нь зүйтэй») тул зөвхөн тайланд
 * гарна — нөгөө тал, шүүхэд өгөх бичигт орохгүй.
 */
const formalLegal = (r: ComplaintResultV2) =>
  r.legal.filter((l) => !l.law.paragraphs.some((p) => /хөөн\s+хэлэлцэх/iu.test(p.text))).map((l) => ({ ...l, quote: fullQuote(l) }));

function asV1(r: ComplaintResultV2): ComplaintResult {
  return {
    version: 1,
    docTitle: r.letter.docTitle,
    addressee: r.letter.addressee,
    subject: r.letter.subject,
    // Хаалга 2: фактын дараа гэрээний гол заалтууд (3 хүртэл) — ишлэл гэрээний уншилттай тулгагдсан
    facts: [...r.facts, ...(r.contract?.terms ?? []).slice(0, 3).map((t) => clauseSentence(t))],
    legal: formalLegal(r),
    demands: r.letter.demands,
    deadlineDays: r.letter.deadlineDays,
    escalation: r.escalation,
    attachments: r.attachments.filter((a) => !COURT_ONLY.has(a)),
    missingInfo: r.missingInfo,
    dropped: { lawRefs: 0, legal: 0, escalation: 0, numbers: 0, sentences: 0 },
  };
}

const sender = (me: Me) => ({ name: t(me.givenName) ? shortName(me) : "", address: me.address, phone: me.phone, email: me.email });

export const demandLetter = (r: ComplaintResultV2, me: Me, date: Date): LetterModel => letterModel(asV1(r), sender(me), date);
export const renderDemandLetter = (r: ComplaintResultV2, me: Me, date: Date): string => renderLetter(asV1(r), sender(me), date);

// ───────────────────────── Нэхэмжлэл / өргөдөл ─────────────────────────

export interface ClaimModel {
  /** Шүүх (баруун дээд) эсвэл комисс, хороо */
  court: string;
  title: "НЭХЭМЖЛЭЛ" | "ӨРГӨДӨЛ";
  subject: string;
  date: string;
  place: string;
  parties: { role: string; lines: [string, string][] }[];
  sections: { heading: string; items?: string[]; paragraphs?: string[] }[];
  signature: { role: string; name: string };
}

export const COURT_PLACEHOLDER = "[Шүүхийн нэр]";

function laborAddressee(r: ComplaintResultV2, input: ComplaintInputV2): string {
  const c = input.answers.commission;
  if (c === "Байгаа") return `${input.party.name}-ийн Хөдөлмөрийн эрхийн маргаан таслах комисст`;
  if (c === "Байхгүй") {
    const where = r.district === "other" ? "[Сум, дүүргийн нэр]" : `${r.district} дүүргийн`;
    return `${where} Хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороонд`;
  }
  return "[Ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комисс, комиссгүй бол сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо]";
}

export function claimModel(r: ComplaintResultV2, input: ComplaintInputV2, me: Me, date: Date, court: string | null): ClaimModel {
  const labor = r.kind === "labor";
  const meLines: [string, string][] = [
    ["Ургийн овог", or(me.surname, ME_PLACEHOLDER.surname)],
    ["Эцэг (эх)-ийн нэр", or(me.parentName, ME_PLACEHOLDER.parentName)],
    ["Нэр", or(me.givenName, ME_PLACEHOLDER.givenName)],
    ...(t(me.rd) ? ([["Регистрийн дугаар", t(me.rd)]] as [string, string][]) : []),
    ["Оршин суугаа хаяг", or(me.address, ME_PLACEHOLDER.address)],
    ["Утас", or(me.phone, ME_PLACEHOLDER.phone)],
    ...(t(me.email) ? ([["И-мэйл", t(me.email)]] as [string, string][]) : []),
  ];
  const p = input.party;
  const partyLines: [string, string][] = [
    ["Нэр", p.name],
    ...(t(p.regNo) ? ([[p.kind === "org" ? "Улсын бүртгэлийн дугаар" : "Регистрийн дугаар", t(p.regNo)]] as [string, string][]) : []),
    ["Хаяг", or(p.address, "[Хариуцагчийн хаяг]")],
    ...(t(p.phone) ? ([["Утас", t(p.phone)]] as [string, string][]) : []),
  ];
  const grounds = [
    ...r.facts,
    ...(r.contract?.terms ?? []).map((t) => clauseSentence(t, "Талуудын байгуулсан гэрээний")),
    ...(labor ? [] : ["Би хариуцагчид [огноо]-нд шаардлага хүргүүлсэн боловч [хариу өгөөгүй / шаардлагыг хүлээн аваагүй]."]),
    ...formalLegal(r).map((l) => `${citationLead(l.law, l.paragraph)} «${l.quote}» гэж заасан. ${l.claim}`.trim()),
  ].map(nb);
  const evidence = r.evidence.have.map((h) => nb(h.proves ? `${h.item} — ${h.proves}` : h.item));
  let value: string;
  if (r.claim.valueMnt !== null) value = `${fmtMnt(r.claim.valueMnt)} төгрөг${r.claim.nonMoney ? " (мөнгөн бус шаардлагын үнэ: [бичнэ үү])" : ""}`;
  else value = "[Нэхэмжлэлийн үнэ — шаардсан эд хөрөнгийн тухайн үеийн зах зээлийн үнэ]";

  const sections: ClaimModel["sections"] = labor
    ? [
        { heading: "Шийдвэрлүүлэх асуудал", items: r.claim.demands.map(nb) },
        { heading: "Үндэслэл", paragraphs: grounds },
        ...(evidence.length ? [{ heading: "Нотлох баримт", items: evidence }] : []),
        ...(r.attachments.length ? [{ heading: "Хавсралт", items: r.attachments.map(nb) }] : []),
      ]
    : [
        { heading: "Нэхэмжлэлийн шаардлага", items: r.claim.demands.map(nb) },
        { heading: "Нэхэмжлэлийн үнэ", paragraphs: [value] },
        { heading: "Нэхэмжлэлийн үндэслэл", paragraphs: grounds },
        { heading: "Нотлох баримт", items: evidence.length ? evidence : ["[Нотлох баримт]"] },
        { heading: "Хавсаргасан баримт", items: r.attachments.map(nb) },
      ];
  const name = t(me.givenName) ? shortName(me) : ME_PLACEHOLDER.givenName;
  return {
    court: labor ? laborAddressee(r, input) : t(court ?? "") || COURT_PLACEHOLDER,
    title: labor ? "ӨРГӨДӨЛ" : "НЭХЭМЖЛЭЛ",
    subject: nb(r.claim.subject || (labor ? "Хөдөлмөрийн эрхийн маргааныг урьдчилан шийдвэрлүүлэх тухай" : "")),
    date: dateDots(date),
    place: r.district === "other" ? "[Аймаг, сум]" : "Улаанбаатар хот",
    parties: [
      { role: labor ? "Өргөдөл гаргагч" : "Нэхэмжлэгч", lines: meLines },
      { role: labor ? "Ажил олгогч" : "Хариуцагч", lines: partyLines },
    ],
    sections,
    signature: { role: labor ? "Өргөдөл гаргагч" : "Нэхэмжлэгч", name },
  };
}

export function renderClaim(m: ClaimModel): string {
  const out: string[] = [m.court, "", m.title];
  if (m.subject) out.push(m.subject);
  out.push(`${m.date}, ${m.place}`, "");
  for (const p of m.parties) {
    out.push(`${p.role}:`);
    for (const [k, v] of p.lines) out.push(`  ${k}: ${v}`);
    out.push("");
  }
  for (const s of m.sections) {
    out.push(`${s.heading}:`);
    s.items?.forEach((x, i) => out.push(`${i + 1}. ${x}`));
    s.paragraphs?.forEach((x) => out.push(x));
    out.push("");
  }
  out.push(`${m.signature.role}: ................ /${m.signature.name}/`);
  return out.join("\n");
}

// ───────────────────────── Тайлан ─────────────────────────

export type ReportBlock =
  | { kind: "p"; text: string }
  | { kind: "quote"; lead: string; quote: string; note?: string }
  | { kind: "list"; items: string[]; ordered?: boolean }
  | { kind: "law"; lead: string; claim?: string; law: VerifiedLawRef };

export interface ReportModel {
  title: string;
  subtitle: string;
  date: string;
  chapters: { heading: string; blocks: ReportBlock[] }[];
}

const procLaw = (r: ComplaintResultV2, key: ProcedureKey) => r.procedure.find((p) => p.key === key)?.law;

function steps(r: ComplaintResultV2, input: ComplaintInputV2): ReportBlock[] {
  const party = input.party.name;
  const out: ReportBlock[] = [];
  if (r.kind === "labor") {
    out.push({
      kind: "list",
      ordered: true,
      items: [
        "Эхлээд ажил олгогчтойгоо тохиролцохыг оролдоно: шаардлагын бичгийг өгч, хүлээн авсан тухай гарын үсэг, огноо бүхий тэмдэглэл авна.",
        "Тохиролцохгүй бол өргөдлийг хөдөлмөрийн эрхийн маргаан таслах комисст, комиссгүй бол сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороонд өгнө. Хугацааг доорх хуулийн текстээс харна уу.",
        "Хорооны шийдвэрийг зөвшөөрөхгүй бол хуульд заасан хугацаанд шүүхэд нэхэмжлэл гаргана.",
      ],
    });
    if (input.answers.status === "Халагдсан" && input.answers.decisionDate && input.answers.decisionDate !== "Мэдэхгүй") {
      out.push({ kind: "p", text: `Таны хариултаар халах шийдвэрийг ${input.answers.decisionDate}-нд хүлээн авсан. Хугацаа энэ өдрөөс тоологдоно — бүү хойшлуулаарай.` });
    }
    const l = procLaw(r, "labor");
    if (l) out.push({ kind: "law", lead: law(l), law: l });
  } else {
    out.push({
      kind: "list",
      ordered: true,
      items: [
        `Шаардлагын бичигт нэр, хаяг, утсаа нөхөж, гарын үсэг зурна. ${party}-д гардуулж, хүлээн авсан тухай гарын үсэг, огноо бүхий тэмдэглэл авна (эсвэл баталгаат шуудангаар илгээж баримтыг хадгална).`,
        `Хариуг ${r.letter.deadlineDays} хоног хүлээнэ.`,
        "Шийдэгдэхгүй бол нэхэмжлэлийг хавсралтын хамт шүүхэд өгнө (эсвэл доорх байгууллагад хандана).",
      ],
    });
  }
  for (const e of r.escalation) {
    out.push({ kind: "law", lead: `${e.body}${e.note ? ` — ${e.note}` : ""}`, law: e.law });
  }
  if (r.kind === "court") {
    if (r.courts) {
      const names = [r.courts.civil, ...(r.courts.simplified ? [r.courts.simplified] : [])];
      out.push({
        kind: "p",
        text: `Хариуцагчийн хаяг ${r.district} дүүрэгт байгаа тул ${lawInstrumental(COURTS_SOURCE.law)} (${COURTS_SOURCE.checked}-нд шалгасан) энэ нутгийг дараах шүүх харьяалдаг: ${names.join("; ")}. ${r.courts.simplified ? `${SIMPLIFIED_NOTE} ` : ""}Аль шүүхэд өгөхөө шүүхийн бүртгэлээс эсвэл e-court.mn-ээс тодруулаад нэхэмжлэлийн дээд хэсэгт сонгоно уу.`,
      });
    } else {
      out.push({ kind: "p", text: `Хариуцагчийн хаягийн аймаг, сумыг харьяалах анхан шатны шүүхийг ${lawGenitive(COURTS_SOURCE.law)} хавсралтаас (legalinfo.mn) хараад нэхэмжлэлийн дээд хэсэгт бичнэ үү.` });
    }
    const where = procLaw(r, "where");
    if (where) out.push({ kind: "law", lead: law(where), law: where });
    if (r.claim.feeMnt !== null) {
      out.push({
        kind: "p",
        text: `Улсын тэмдэгтийн хураамж (тооцоо): ${fmtMnt(r.claim.feeMnt)}₮ — нэхэмжлэлийн үнэ ${fmtMnt(r.claim.valueMnt ?? 0)} төгрөгөөр, ${lawGenitive(FEE_SOURCE.law)} ${FEE_SOURCE.paragraph}-д заасны дагуу (legalinfo.mn, ${FEE_SOURCE.checked}-нд шалгасан). Шүүх эцэслэн тогтоох бөгөөд төлөх данс, хэлбэрийг шүүхээс тодруулна.${r.claim.nonMoney ? " Мөнгөн бус шаардлагын хураамжийг шүүх тогтооно." : ""}`,
      });
    } else {
      out.push({ kind: "p", text: "Улсын тэмдэгтийн хураамжийг шүүх нэхэмжлэлийн үнээс тогтооно — нэхэмжлэл өгөхдөө тодруулна уу." });
    }
    for (const key of ["contents", "refuse", "simple"] as const) {
      const l = procLaw(r, key);
      if (l) out.push({ kind: "law", lead: law(l), law: l });
    }
  }
  return out;
}

const NUMERALS = ["НЭГ", "ХОЁР", "ГУРАВ", "ДӨРӨВ", "ТАВ", "ЗУРГАА", "ДОЛОО", "НАЙМ"];

function contractBlocks(r: ComplaintResultV2): ReportBlock[] {
  const c = r.contract!;
  const out: ReportBlock[] = [];
  if (!c.terms.length) {
    out.push({ kind: "p", text: "Гэрээнээс энэ маргаанд холбогдох заалтыг баттай олж чадсангүй. Гэрээгээ өөрөө уншиж, холбогдох заалтыг шаардлага, нэхэмжлэлдээ нэмнэ үү." });
  } else {
    out.push({ kind: "p", text: "Таны оруулсан гэрээнээс энэ маргаанд холбогдох заалтууд (гэрээний текстээс үгчлэн):" });
    for (const t of c.terms) out.push({ kind: "quote", lead: clauseLabel(t), quote: nb(t.quote), ...(t.meaning ? { note: nb(t.meaning) } : {}) });
  }
  if (c.conflicts.length) {
    out.push({ kind: "p", text: "Хуульд нийцэхгүй байж болох заалт:" });
    for (const x of c.conflicts) {
      out.push({ kind: "quote", lead: clauseLabel(x), quote: nb(x.quote), note: nb(x.why) });
      out.push({ kind: "law", lead: law(x.law, x.paragraph), law: x.law });
    }
    out.push({ kind: "p", text: "Энэ нь AI-ийн анхааруулга. Заалт хүчин төгөлдөр эсэхийг эцэслэн шүүх тогтооно." });
  }
  return out;
}

export function reportModel(r: ComplaintResultV2, input: ComplaintInputV2, date: Date): ReportModel {
  const timeline = r.timeline.length
    ? r.timeline.map((x) => nb(x.date ? `${x.date.replace(/-/g, ".")} — ${x.text}` : x.text))
    : r.facts.map(nb);
  const legal: ReportBlock[] = r.legal.length
    ? r.legal.map((l) => ({ kind: "law" as const, lead: law(l.law, l.paragraph), claim: nb(l.claim), law: l.law }))
    : [{ kind: "p", text: "Таны хариултад яг тохирох хуулийн заалт сангаас олдсонгүй. Бичгүүд үйл баримт, шаардлагад тулгуурласан." }];
  const evidence: ReportBlock[] = [];
  if (r.evidence.have.length) evidence.push({ kind: "p", text: "Танд байгаа:" }, { kind: "list", items: r.evidence.have.map((h) => nb(`${h.item} — ${h.proves}`)) });
  if (r.evidence.missing.length) evidence.push({ kind: "p", text: "Нэмж цуглуулбал сайн:" }, { kind: "list", items: r.evidence.missing.map((m) => nb(m.where ? `${m.item} — ${m.where}` : m.item)) });
  if (!evidence.length) evidence.push({ kind: "p", text: "Нотлох баримт жагсаагаагүй байна. Төлбөрийн баримт, чат, зураг зэргийг цуглуулж хадгална уу." });
  const warn: ReportBlock[] = [
    {
      kind: "p",
      text: "Энэ тайлан, бичгүүд нь таны хариултад тулгуурласан AI загвар — хуулийн зөвлөгөө биш. Илгээх, өгөхөөсөө өмнө бүгдийг уншиж, үнэн зөвийг шалгана уу. Хуулийн текст legalinfo.mn-ийн албан ёсны хувилбараас.",
    },
  ];
  if (r.missingInfo.length) warn.push({ kind: "p", text: "Илгээхийн өмнө нөхөх, шалгах:" }, { kind: "list", items: r.missingInfo.map(nb) });
  return {
    title: "ТАЙЛАН",
    subtitle: `${COMPLAINT_TYPE_LABEL[input.type]} — ${input.party.name}`,
    date: dateDots(date),
    chapters: (
      [
        ["ТОВЧ ДҮГНЭЛТ", [{ kind: "p", text: nb(r.summary) }, ...(r.keyPoints.length ? [{ kind: "list" as const, items: r.keyPoints.map(nb) }] : [])]],
        ["ҮЙЛ БАРИМТ", [{ kind: "list", items: timeline }]],
        ...(r.contract ? [["ГЭРЭЭНИЙ ЗААЛТ", contractBlocks(r)] as [string, ReportBlock[]]] : []),
        ["ХУУЛИЙН ҮНДЭСЛЭЛ", legal],
        ["НОТЛОХ БАРИМТ", evidence],
        ["ДАРААГИЙН АЛХАМ", steps(r, input)],
        ["АНХААРУУЛГА", warn],
      ] as [string, ReportBlock[]][]
    ).map(([title, blocks], i) => ({ heading: `${NUMERALS[i]}. ${title}`, blocks })),
  };
}

export function renderReport(m: ReportModel): string {
  const out: string[] = [m.title, m.subtitle, m.date, ""];
  for (const c of m.chapters) {
    out.push(c.heading);
    for (const b of c.blocks) {
      if (b.kind === "p") out.push(b.text);
      else if (b.kind === "quote") out.push(`${b.lead}: «${b.quote}»${b.note ? ` — ${b.note}` : ""}`);
      else if (b.kind === "list") b.items.forEach((x, i) => out.push(b.ordered ? `${i + 1}. ${x}` : `• ${x}`));
      else {
        out.push(b.lead + (b.claim ? `: ${b.claim}` : ""));
        for (const p of b.law.paragraphs) out.push(`  ${p.num}. ${p.text}`);
      }
    }
    out.push("");
  }
  return out.join("\n");
}
