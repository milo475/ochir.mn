import { chapterWord } from "@/lib/geree/mn";
import { BLANK } from "@/lib/bichuuleh/input";
import { contractDef } from "@/lib/bichuuleh/registry";
import { LINE, dayMn, orLine } from "@/lib/bichuuleh/text";
import { EMPTY_DETAILS, type AiClause, type BuildContext, type Details, type DraftInput, type Note } from "@/lib/bichuuleh/types";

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

export function buildContract(input: DraftInput, extra: AiClause[] = [], details: Details = EMPTY_DETAILS): ContractModel {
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
  const all = [m.place, m.date, m.preamble, ...m.sections.flatMap((s) => s.clauses.map((x) => x.text)), ...m.signatures.flatMap((s) => s.lines.map((l) => l[1]))];
  return all.some((t) => t.includes("___") || t.includes(LINE));
};

/** Энгийн текст — AI-д (нэргүй), хуулахад */
export function contractText(m: ContractModel): string {
  return [
    m.title,
    `${m.place}\t${m.date}`,
    "",
    m.preamble,
    ...m.sections.flatMap((s) => ["", `${s.no}. ${s.heading.toUpperCase()}`, ...s.clauses.map((x) => `${x.no}. ${x.text}`)]),
    "",
    ...m.signatures.flatMap((s) => [`${s.role}:`, ...s.lines.map(([k, v]) => `${k}: ${v}`), "Гарын үсэг: ____________________", ""]),
    ...m.attachments.flatMap((a) => [`Хавсралт ${a.no}. ${a.title}`, ...a.paragraphs, ...a.items.map((x, i) => `${i + 1}. ${x}`), ""]),
  ].join("\n");
}
