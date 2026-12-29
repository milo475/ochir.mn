import { other } from "@/lib/bichuuleh/contracts/common";
import { chapterWord } from "@/lib/geree/mn";
import { citationLead } from "@/lib/gomdol/letter";
import { fullQuote } from "@/lib/gomdol/quote";
import { BLANK } from "@/lib/bichuuleh/input";
import { contractDef } from "@/lib/bichuuleh/registry";
import { LINE, dayMn, orLine } from "@/lib/bichuuleh/text";
import { EMPTY_DETAILS, type AiClause, type BuildContext, type Details, type DraftInput, type FreeDoc, type Note } from "@/lib/bichuuleh/types";

/**
 * Хариулт → бүтэн гэрээ. Цэвэр функц: серверт (AI-д, нэргүй), хөтөчид (нэр, хаягтай) хоёуланд ижил.
 * Харах, хэвлэх, PDF гурвуулаа энэ загвараас гарна.
 */
export interface ClauseModel {
  no: string;
  key: string;
  text: string;
  law: string[];
  /** AI-ийн найруулсан нэмэлт нөхцөл бол түүний id */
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

/** Кодоор бичсэн тайлбар, анхааруулга — AI бүтэлгүйтсэн, хүн нөхцөлөө зассан үед ч гэрээтэйгээ таарна */
export function contractNotes(input: DraftInput): { explanation: string[]; cautions: Note[] } {
  const def = contractDef(input.type);
  const [c, side] = [context(input), def.side(input.answers)];
  return { explanation: def.explain(c, side), cautions: def.warnings(c, side) };
}

export const context = (input: DraftInput, details: Details = EMPTY_DETAILS): BuildContext => ({
  get: (id) => {
    const v = input.answers[id] ?? "";
    return v === BLANK ? "" : v;
  },
  details,
});

const AI_SECTION = "Нэмэлт нөхцөл";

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

/** Дурын сэдвийн бичиг (`free`) */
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

export function buildContract(input: DraftInput, extra: AiClause[] = [], details: Details = EMPTY_DETAILS, doc?: FreeDoc): ContractModel {
  if (doc) return buildFree(doc, details);
  const def = contractDef(input.type);
  const c = context(input, details);
  const sources: { heading: string; clauses: { key: string; text: string; law?: string[]; ai?: string }[] }[] = [...def.sections(c)];
  // «Бусад зүйл» үргэлж сүүлд
  if (extra.length) sources.splice(sources.length - 1, 0, { heading: AI_SECTION, clauses: extra.map((x) => ({ key: x.id, text: x.text, ai: x.id })) });
  const person = (k: "a" | "b") => details[k];
  const signature = (k: "a" | "b"): SignatureModel => ({
    role: def.roles[k],
    name: orLine(person(k).name),
    lines: [
      ["Овог, нэр", orLine(person(k).name)],
      ["Регистрийн дугаар", orLine(person(k).rd)],
      ["Хаяг", orLine(person(k).address)],
      ["Утас", orLine(person(k).phone)],
    ],
  });
  const who = (k: "a" | "b") => `${def.roles[k]} ${orLine(person(k).name)} (регистрийн дугаар ${orLine(person(k).rd)})`;
  return {
    title: def.title,
    place: orLine(details.place),
    date: dayMn(details.date),
    preamble: `Нэг талаас ${who("a")}, нөгөө талаас ${who("b")} нар ${def.basis} үндэслэн дараах нөхцөлөөр энэ гэрээг байгуулав.`,
    sections: sources
      .filter((s) => s.clauses.length)
      .map((s, i) => ({
        no: chapterWord(i + 1),
        heading: s.heading,
        clauses: s.clauses.map((x, k) => ({ no: `${i + 1}.${k + 1}`, key: x.key, text: x.text, law: x.law ?? [], ai: x.ai ?? null })),
      })),
    signatures: [signature("a"), signature("b")],
    attachments: def.attachments(c).map((x, i) => ({
      no: i + 1,
      title: x.title,
      paragraphs: x.paragraphs,
      items: x.items ?? [],
      signatures: x.sign.map((k) => ({ role: def.roles[k], name: orLine(person(k).name) })),
    })),
  };
}

/** Гараар бөглөх зураас хэдэн газар үлдсэн (хүнд сануулна) */
export const hasBlanks = (m: ContractModel): boolean => {
  const all = [m.place, m.date, m.preamble, m.head?.to ?? "", ...(m.head?.parties.map((p) => p[1]) ?? []), ...m.sections.flatMap((s) => s.clauses.map((x) => x.text)), ...m.signatures.flatMap((s) => s.lines.map((l) => l[1]))];
  return all.some((t) => t.includes("___") || t.includes(LINE));
};

/** «НЭГ. ГЭРЭЭНИЙ ЗҮЙЛ»; дугааргүй бичигт зөвхөн гарчиг */
export const headingOf = (s: { no: string; heading: string }): string => (s.no ? `${s.no}. ${s.heading.toUpperCase()}` : s.heading);

/** Энгийн текст — AI-д (нэргүй), хуулахад */
export function contractText(m: ContractModel): string {
  return [
    ...(m.head ? [...(m.head.to ? [m.head.to, ""] : []), ...m.head.parties.map(([k, v]) => `${k}: ${v}`), ""] : []),
    m.title,
    `${m.place}\t${m.date}`,
    ...(m.preamble ? ["", m.preamble] : []),
    ...m.sections.flatMap((s) => ["", ...(s.heading ? [headingOf(s)] : []), ...s.clauses.map((x) => (x.no ? `${x.no}. ${x.text}` : x.text))]),
    "",
    ...m.signatures.flatMap((s) => [`${s.role}:`, ...s.lines.map(([k, v]) => `${k}: ${v}`), "Гарын үсэг: ____________________", ""]),
    ...m.attachments.flatMap((a) => [`Хавсралт ${a.no}. ${a.title}`, ...a.paragraphs, ...a.items.map((x, i) => `${i + 1}. ${x}`), ""]),
  ].join("\n");
}
