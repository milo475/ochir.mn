import { other } from "@/lib/bichuuleh/contracts/common";
import { atNumber, chapterWord } from "@/lib/geree/mn";
import { citationLead } from "@/lib/gomdol/letter";
import { fullQuote } from "@/lib/gomdol/quote";
import { BLANK } from "@/lib/bichuuleh/questions";
import { word } from "@/lib/bichuuleh/kit/words";
import { ownNotes, ownTerms } from "@/lib/bichuuleh/own";
import { isLead, parseCite } from "@/lib/laws/cite";
import { LINE, dayMn, orLine } from "@/lib/bichuuleh/text";
import { EMPTY_DETAILS, type BuildContext, type ClauseSource, type ContractDef, type Details, type DraftInput, type DraftResult, type FreeDoc, type Note, type SectionSource } from "@/lib/bichuuleh/types";

/**
 * Хариулт → бүтэн гэрээ, бичиг. Цэвэр функц: серверт, хөтөчид (нэр, хаягтай) ижил. AI оролцохгүй.
 * Харах, хэвлэх, PDF гурвуулаа энэ загвараас гарна. Тодорхойлолтыг нь (`def`) дуудагч өгнө: гэрээ бичүүлэх хэсэг төрлөөр нь (build.ts),
 * гомдлын багц өөрийнхөө бичгүүдээр (lib/gomdol/v3/flow.ts).
 */
export interface ClauseModel {
  no: string;
  key: string;
  text: string;
  law: string[];
  /** Хуучин гэрээнд AI-ийн найруулсан нэмэлт нөхцөл бол түүний id */
  ai: string | null;
}
export interface SignatureModel {
  role: string;
  lines: [string, string][];
  name: string;
}
export interface ContractModel {
  /** Нэг хүний бичиг (нэхэмжлэл, гомдол, итгэмжлэл) бол дээд хэсэг: хэнд, талууд. Гэрээнд байхгүй */
  head?: { to: string; parties: [string, string][] };
  title: string;
  place: string;
  date: string;
  preamble: string;
  sections: { no: string; heading: string; clauses: ClauseModel[] }[];
  signatures: SignatureModel[];
  attachments: { no: number; title: string; paragraphs: string[]; items: string[]; signatures: { role: string; name: string }[] }[];
}

/** Тайлбар, анхааруулга — хүн нөхцөлөө зассан ч гэрээтэйгээ үргэлж таарна */
export function notesOf(def: ContractDef, input: DraftInput): { explanation: string[]; cautions: Note[] } {
  const [c, side] = [contextOf(def, input), def.side(input.answers)];
  return { explanation: def.explain(c, side), cautions: [...def.warnings(c, side), ...((def.form ?? "contract") === "contract" ? ownNotes(c.own) : [])] };
}

export function contextOf(def: ContractDef, input: DraftInput, details: Details = EMPTY_DETAILS): BuildContext {
  return {
    get: (id) => {
      const v = input.answers[id] ?? "";
      return v === BLANK ? "" : v;
    },
    details,
    own: ownTerms(input.situation, def.form ?? "contract", def.roles, def.side(input.answers)),
    name: input.name ?? "",
    ...(input.terms?.length ? { terms: input.terms } : {}),
  };
}

const OWN_SECTION = "Нэмэлт нөхцөл";

/** Хуулийн заалтыг албан текстээр нь иш татаж, араас нь AI-ийн тайлбарыг тавина. Нэр, дугаарыг код бичнэ */
const withLaw = (x: FreeDoc["sections"][number]["items"][number], cited: Set<string>): string =>
  [
    ...x.law.flatMap((l) => {
      const line = `${citationLead(l.ref, l.paragraph || (l.ref.paragraphs[0]?.num ?? ""))} «${fullQuote({ quote: l.quote, law: l.ref })}» гэж заасан.`;
      // Нэг бичигт ижил өгүүлбэрийг хоёр удаа иш татахгүй
      if (cited.has(line)) return [];
      cited.add(line);
      return [line];
    }),
    x.text,
  ].join(" ");

/** Хуучин: AI-аар бичүүлсэн дурын бичиг (`free`) */
export function buildFree(doc: FreeDoc, details: Details = EMPTY_DETAILS): ContractModel {
  const contract = doc.form === "contract";
  const person = (k: "a" | "b") => details[k];
  const role = (k: "a" | "b") => doc.roles[k];
  const who = (k: "a" | "b") => `${orLine(person(k).name)} (регистрийн дугаар ${orLine(person(k).rd)})`;
  const signature = (k: "a" | "b"): SignatureModel => ({
    role: role(k),
    name: orLine(person(k).name),
    // Нэг хүний бичигт нэр, хаяг нь дээд хэсэгт бий
    lines: contract
      ? [
          ["Нэр", orLine(person(k).name)],
          ["Регистрийн дугаар", orLine(person(k).rd)],
          ["Хаяг", orLine(person(k).address)],
          ["Утас", orLine(person(k).phone)],
        ]
      : [["Утас", orLine(person(k).phone)]],
  });
  const more = (r: string): SignatureModel => ({ role: r, name: LINE, lines: [["Нэр", LINE], ["Регистрийн дугаар", LINE], ["Хаяг", LINE], ["Утас", LINE]] });
  const many = doc.signers.length > 0;
  /** Дурын гэрээнд тохируулсан хаалтын үг: хөдөлмөрийн маргаан гэх мэт нь шүүхээс өмнө өөр шаттай байдаг */
  const wording: Record<string, string> = {
    dispute: "Талууд маргаанаа эхлээд харилцан ярилцаж шийдвэрлэнэ. Тохиролцож чадахгүй бол хуульд заасан журмаар шийдвэрлүүлнэ.",
    ...(many ? { copies: "Энэ гэрээг талуудын тоогоор үйлдэж, хувь бүрд нь бүх тал гарын үсэг зурж, тал тус бүр нэг хувийг хадгална. Бүх хувь адил хүчинтэй." } : {}),
  };
  const closing = other()
    .clauses.filter((c) => c.key !== "attachments")
    .map((c) => ({ id: c.key, text: wording[c.key] ?? c.text, law: [], basis: "" }));
  const sections = [...doc.sections, ...(contract ? [{ heading: "Бусад зүйл", items: closing }] : [])];
  let n = 0;
  const cited = new Set<string>();
  return {
    ...(contract ? {} : { head: { to: doc.form === "letter" ? orLine(doc.addressee) : "", parties: (["a", "b"] as const).filter((k) => role(k)).map((k): [string, string] => [role(k), `${k === "a" || doc.form === "deed" ? who(k) : orLine(person(k).name)}, хаяг: ${orLine(person(k).address)}`]) } }),
    title: doc.title,
    place: orLine(details.place),
    date: dayMn(details.date),
    preamble: contract
      ? `Нэг талаас ${role("a")} ${who("a")}, нөгөө талаас ${role("b")} ${who("b")}${doc.signers.map((r) => `, мөн ${r} ${LINE} (регистрийн дугаар ${LINE})`).join("")} нар дараах нөхцөлөөр энэ гэрээг байгуулав.`
      : doc.subject,
    sections: [
      ...sections.map((s, i) => ({
        no: contract ? chapterWord(i + 1) : "",
        heading: s.heading,
        clauses: s.items.map((x, k) => ({ no: contract ? `${i + 1}.${k + 1}` : "", key: x.id, text: contract || doc.form === "deed" ? x.text : withLaw(x, cited), law: [], ai: x.id.startsWith("P") ? x.id : null })),
      })),
      ...(doc.attachments.length ? [{ no: "", heading: "Хавсаргасан баримт", clauses: doc.attachments.map((t, i) => ({ no: String((n = i + 1)), key: `A${n}`, text: t, law: [], ai: null })) }] : []),
    ],
    signatures: contract ? [signature("a"), signature("b"), ...doc.signers.map(more)] : [signature("a")],
    attachments: [],
  };
}

/** Гарын үсэг зурах гуравдагч хүн: нэр, хаяг нь гараар */
const another = (role: string): SignatureModel => ({ role, name: LINE, lines: [["Овог, нэр", LINE], ["Регистрийн дугаар", LINE], ["Хаяг", LINE], ["Утас", LINE]] });
const titleOf = (def: ContractDef, c: BuildContext) => def.titleOf?.(c) ?? def.title;
const attachmentsOf = (def: ContractDef, c: BuildContext): ContractModel["attachments"] =>
  def.attachments(c).map((x, i) => ({
    no: i + 1,
    title: x.title,
    paragraphs: x.paragraphs,
    items: x.items ?? [],
    signatures: x.sign.map((k) => (k === "a" || k === "b" ? { role: def.roles[k], name: orLine(c.details[k].name) } : { role: k, name: LINE })),
  }));

/** Захиалгын үр дүнгээс бичвэрт нөлөөлөх хэсэг. null — төлөхөөс өмнө харуулах */
export type Made = Pick<DraftResult, "version" | "clauses" | "doc" | "laws">;

export function compose(def: ContractDef, input: DraftInput, made: Made | null = null, details: Details = EMPTY_DETAILS): ContractModel {
  if (made?.doc) return buildFree(made.doc, details);
  const c = contextOf(def, input, details);
  if (def.form && def.form !== "contract") return buildPaper(def, c, made?.laws ?? {});

  const sources: (Omit<SectionSource, "key" | "clauses"> & { clauses: { key: string; text: string; law?: string[]; ai?: string }[] })[] = [...def.sections(c)];
  const extra = made?.version === 1 ? made.clauses.map((x) => ({ key: x.id, text: x.text, ai: x.id })) : def.own ? [] : c.own.map((text, i) => ({ key: `own${i + 1}`, text }));
  // «Бусад зүйл» үргэлж сүүлд
  if (extra.length) sources.splice(sources.length - 1, 0, { heading: OWN_SECTION, clauses: extra });
  const more = def.more?.(c) ?? [];
  const signature = (k: "a" | "b"): SignatureModel => ({
    role: def.roles[k],
    name: orLine(details[k].name),
    lines: [
      ["Овог, нэр", orLine(details[k].name)],
      ["Регистрийн дугаар", orLine(details[k].rd)],
      ["Хаяг", orLine(details[k].address)],
      ["Утас", orLine(details[k].phone)],
    ],
  });
  const who = (k: "a" | "b") => `${def.roles[k]} ${orLine(details[k].name)} (регистрийн дугаар ${orLine(details[k].rd)})`;
  return {
    title: titleOf(def, c),
    place: orLine(details.place),
    date: dayMn(details.date),
    preamble: `Нэг талаас ${who("a")}, нөгөө талаас ${who("b")}${more.map((r) => `, мөн ${r} ${LINE} (регистрийн дугаар ${LINE})`).join("")} нар ${def.basisOf?.(c) ?? def.basis} үндэслэн дараах нөхцөлөөр энэ ${word(def.self ?? "гэрээ").acc} байгуулав.`,
    sections: sources
      .filter((s) => s.clauses.length)
      .map((s, i) => ({
        no: chapterWord(i + 1),
        heading: s.heading,
        clauses: s.clauses.map((x, k) => ({ no: `${i + 1}.${k + 1}`, key: x.key, text: x.text, law: x.law ?? [], ai: x.ai ?? null })),
      })),
    signatures: [signature("a"), signature("b"), ...more.map(another)],
    attachments: attachmentsOf(def, c),
  };
}

/** Албан бичвэр: хэсэг, дэд заалтуудыг нь нэг өгүүлбэр болгоно; хэт урт бол зөвхөн тухайн хэсэг */
const official = (paragraphs: { text: string }[]): string => {
  const all = paragraphs.map((p) => p.text.replace(/\s+/g, " ").trim()).join(" ");
  return (all.length <= 900 ? all : paragraphs[0]!.text.replace(/\s+/g, " ").trim()).replace(/[\s.;:,]+$/u, "");
};

/** Хаягласан бичиг, нэг хүний баримт: дугааргүй, дээд хэсэгтэй, бичсэн хүн нь гарын үсэг зурна */
function buildPaper(def: ContractDef, c: BuildContext, laws: NonNullable<DraftResult["laws"]>): ContractModel {
  const { details } = c;
  const head = def.head?.(c);
  // Нэг бичигт ижил заалтыг, дэд заалтын толгой өгүүлбэрийг хоёр удаа иш татахгүй
  const cited = new Set<string>();
  const quoted = (x: ClauseSource): string[] =>
    (x.quote ? (x.law ?? []) : []).flatMap((ref) => {
      const l = laws[ref];
      if (!l?.paragraphs.length || cited.has(ref)) return [];
      cited.add(ref);
      const { paragraph } = parseCite(ref);
      const leads = l.paragraphs.filter((p) => isLead(p.num, paragraph));
      const own = official(l.paragraphs.filter((p) => !leads.includes(p)));
      const lead = leads.at(-1);
      if (!lead || cited.has(`${l.articleId}/${lead.num}`)) return [`${citationLead(l, paragraph)} «${own}» гэж заасан.`];
      cited.add(`${l.articleId}/${lead.num}`);
      return [`${citationLead(l, lead.num)} «${official([lead])}», ${atNumber(paragraph)} «${own}» гэж заасан.`];
    });
  return {
    ...(head && (head.to || head.parties.length) ? { head } : {}),
    title: titleOf(def, c),
    place: orLine(details.place),
    date: dayMn(details.date),
    preamble: def.subject?.(c) ?? "",
    sections: def.sections(c).map((s) => ({
      no: "",
      heading: s.heading,
      clauses: s.clauses.map((x, i) => ({ no: s.numbered ? String(i + 1) : "", key: x.key, text: [...quoted(x), x.text].join(" "), law: x.law ?? [], ai: null })),
    })),
    signatures: [{ role: def.roles.a, name: orLine(details.a.name), lines: [["Утас", orLine(details.a.phone)]] }, ...(def.more?.(c) ?? []).map(another)],
    attachments: attachmentsOf(def, c),
  };
}

/** Энэ бичгийн бүх эшлэл: заалт, анхааруулга */
export const refsIn = (def: ContractDef, input: DraftInput): string[] => [
  ...new Set([...compose(def, input).sections.flatMap((s) => s.clauses.flatMap((x) => x.law)), ...notesOf(def, input).cautions.flatMap((n) => n.law ?? [])]),
];

/** Гараар бөглөх зураас хэдэн газар үлдсэн (хүнд сануулна) */
export const hasBlanks = (m: ContractModel): boolean => {
  const all = [m.place, m.date, m.preamble, m.head?.to ?? "", ...(m.head?.parties.map((p) => p[1]) ?? []), ...m.sections.flatMap((s) => s.clauses.map((x) => x.text)), ...m.signatures.flatMap((s) => s.lines.map((l) => l[1]))];
  return all.some((t) => t.includes("___") || t.includes(LINE));
};

/** «НЭГ. ГЭРЭЭНИЙ ЗҮЙЛ»; дугааргүй бичигт зөвхөн гарчиг */
export const headingOf = (s: { no: string; heading: string }): string => (s.no ? `${s.no}. ${s.heading.toUpperCase()}` : s.heading);

/** Энгийн текст — хуулахад, шалгахад */
export function contractText(m: ContractModel): string {
  return [
    ...(m.head ? [...(m.head.to ? [m.head.to, ""] : []), ...m.head.parties.map(([k, v]) => `${k}: ${v}`), ""] : []),
    m.title,
    `${m.place}\t${m.date}`,
    ...(m.preamble ? ["", m.preamble] : []),
    ...m.sections.flatMap((s) => ["", ...(s.heading ? [headingOf(s)] : []), ...s.clauses.map((x) => (x.no ? `${x.no}. ${x.text}` : x.text))]),
    "",
    ...m.signatures.flatMap((s) => [`${s.role}:`, ...s.lines.map(([k, v]) => `${k}: ${v}`), "Гарын үсэг: ____________________", ""]),
    ...m.attachments.flatMap((a) => [`Хавсралт ${a.no}. ${a.title}`, ...a.paragraphs, ...a.items.map((x, i) => `${i + 1}. ${x}`), ...a.signatures.flatMap((s) => ["", `${s.role}: ${s.name}`, "Гарын үсэг: ____________________"]), ""]),
  ].join("\n");
}
