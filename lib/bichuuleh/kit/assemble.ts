import { LABELS } from "@/lib/bichuuleh/catalog";
import { SIGNING, SIGNING_MANY, YES, YES_NO, other } from "@/lib/bichuuleh/contracts/common";
import { YOU, otherWord, roleWord, word, type Said } from "@/lib/bichuuleh/kit/words";
import { NONE, picked } from "@/lib/bichuuleh/multi";
import { LINE, orLine } from "@/lib/bichuuleh/text";
import type { Answers, AttachmentSource, BuildContext, ClauseSource, ContractDef, DraftQuestion, DraftType, FreeForm, HeadSource, Note, OwnStep, PrivateField } from "@/lib/bichuuleh/types";

/**
 * Гэрээний бүтээгч: гэрээг хэсгүүдээс (Part) угсарна. Нэг хэсэгт тухайн сэдвийн асуулт, гэрээний заалт, хүнд хэлэх тайлбар, анхааруулга
 * зэрэгцэн байдаг тул аль нэг нь зөрөх боломжгүй. Нийтлэг хэсгүүд kit/parts.ts-д.
 */
export interface Ctx extends BuildContext {
  /** Гэрээний бичвэрт талуудын нэр: `A.d` → «Захиалагчид» */
  A: Said;
  B: Said;
  /** Тоон хариу; хоосон бол 0 */
  num(id: string): number;
  /** Хариу нь эдгээрийн аль нэг мөн эсэх */
  is(id: string, ...options: string[]): boolean;
  /** «Тийм» гэсэн эсэх */
  yes(id: string): boolean;
  /** multi асуултад энэ сонголтыг тэмдэглэсэн эсэх */
  has(id: string, option: string): boolean;
  /** Хувийн талбарын бичвэр; хоосон бол гараар бөглөх зураас */
  field(key: string, line?: string): string;
  /** «Хавсралт 2», «Хавсралт 2-т» (d), «Хавсралт 2-ыг» (acc), «Хавсралт 2-ын» (g) — хавсралтын түлхүүрээр; тийм хавсралт байхгүй бол алдаа */
  att(key: string, form?: "d" | "acc" | "g"): string;
}
/** Хүнд хэлэх үг: `a`, `b` нь уншиж байгаа хүнд «та», нөгөө талд үүргийнх нь нэр */
export interface Tell extends Ctx {
  side: "a" | "b";
  a: Said;
  b: Said;
  me(k: "a" | "b"): boolean;
}

export interface Part {
  questions?: DraftQuestion[];
  check?(a: Answers): { id: string; message: string } | null;
  /** `c` — зөвхөн хариултууд нь бөглөгдсөн, нэр хаяг нь хоосон контекст */
  fields?(a: Answers, c: Ctx): PrivateField[];
  clauses?(c: Ctx): ClauseSource[];
  attachments?(c: Ctx): AttachmentSource[];
  explain?(t: Tell): string[];
  warnings?(t: Tell): Note[];
  /** Гарын үсэг зурахаас өмнөх жагсаалтад нэмэх */
  before?(c: Ctx): string[];
  /** Тайлбар, зогсоох хариулт, шүүхийн нэр тулгуурласан хуулийн хэсгүүд: бичвэрт иш татдаггүй ч өөрчлөгдвөл төрлийг хаана */
  relies?: string[];
}

interface Base {
  /** Нэр, тайлбар нь catalog.ts-ийн LABELS-д */
  type: DraftType;
  /** Албан нэр, том үсгээр */
  title: string;
  titleOf?(c: BuildContext): string;
  roles: { a: string; b: string };
  sections: { key: string; heading: string; numbered?: boolean; parts: Part[] }[];
  /** Заалт гаргадаггүй, эсвэл бүх асуултын өмнө асуух хэсгүүд (зогсоох асуулт гэх мэт) */
  first?: Part[];
  /** Асуултын дараалал бүлгүүдийнхээс өөр бол id-ийн жагсаалт; дурдаагүй нь араас нь */
  order?: string[];
  check?(a: Answers): { id: string; message: string } | null;
  sample: Answers;
  own?: OwnStep;
  named?: ContractDef["named"];
  /** a, b-ээс гадна гарын үсэг зурах хүмүүс */
  more?(c: BuildContext): string[];
}
export interface ContractSpec extends Base {
  /** «Иргэний хуулийн 343 дугаар зүйлийг» — «… үндэслэн» гэж залгагдана */
  basis: string;
  /** Үндэслэл нь хариултаас хамаарах бол */
  basisOf?(c: BuildContext): string;
  /** «Та аль тал вэ?» асуултын сонголтууд */
  side: { a: string; b: string; label?: string; help?: string };
  situationExamples: string[];
  /** Маргаан шийдвэрлэх журам нь өөр бол; null буцаавал анхдагч нь үлдэнэ */
  dispute?: ClauseSource | ((c: Ctx) => ClauseSource | null);
  copies?: ClauseSource;
  self?: string;
}
/** Нэг хүний бичиг: өргөдөл, нэхэмжлэл, итгэмжлэл */
export interface PaperSpec extends Base {
  form: Exclude<FreeForm, "contract">;
  head(c: Ctx): HeadSource;
  subject?(c: Ctx): string;
}

const clash = (...fs: ((a: Answers) => { id: string; message: string } | null)[]) => (a: Answers) => {
  for (const f of fs) {
    const e = f(a);
    if (e) return e;
  }
  return null;
};

const NO_ONE = { name: "", rd: "", address: "", phone: "" };
const NOBODY: BuildContext["details"] = { place: "", date: "", a: NO_ONE, b: NO_ONE, extra: {} };

const nouns = (roles: Base["roles"]) => ({ A: roleWord(roles.a), B: roleWord(roles.b || "тал") });
const withTools = (c: BuildContext, roles: Pick<Ctx, "A" | "B">, att: Ctx["att"]): Ctx => ({
  ...c,
  ...roles,
  num: (id) => Number(c.get(id)) || 0,
  is: (id, ...o) => o.includes(c.get(id)),
  yes: (id) => c.get(id) === YES,
  has: (id, o) => picked(c.get(id)).includes(o),
  field: (key, line = LINE) => orLine(c.details.extra[key] ?? "", line),
  att,
});
/** Бичиг угсрахаас гадуур (хураангуй, тайланд) хариултаас дүгнэхэд */
export const toolsOf = (c: BuildContext, roles: Base["roles"]): Ctx => withTools(c, nouns(roles), () => "");

function kit(s: Base): { parts: Part[]; ctx(c: BuildContext): Ctx; tell(c: BuildContext, side: "a" | "b"): Tell; questions: DraftQuestion[]; fields(a: Answers): PrivateField[]; attachments(c: BuildContext): AttachmentSource[] } {
  const parts = [...(s.first ?? []), ...s.sections.flatMap((x) => x.parts)];
  const roles = nouns(s.roles);
  const base = (c: BuildContext, att: Ctx["att"]): Ctx => withTools(c, roles, att);
  const attachments = (c: BuildContext): AttachmentSource[] => {
    // Хавсралт дотроос өөр хавсралтыг нэрлэж болно: эхлээд түлхүүрүүдийг нь цуглуулна
    const keys = parts.flatMap((p) => p.attachments?.(base(c, () => "")) ?? []).map((x) => x.key);
    return parts.flatMap((p) => p.attachments?.(base(c, (k, f) => numbered(keys, k, f))) ?? []);
  };
  const ctx = (c: BuildContext): Ctx => {
    let keys: string[] | null = null;
    return base(c, (k, f) => numbered((keys ??= attachments(c).map((x) => x.key)), k, f));
  };
  const all = parts.flatMap((p) => p.questions ?? []);
  const rank = new Map((s.order ?? []).map((id, i) => [id, i]));
  const questions = s.order ? [...all].sort((x, y) => (rank.get(x.id) ?? all.length + all.indexOf(x)) - (rank.get(y.id) ?? all.length + all.indexOf(y))) : all;
  return { parts, ctx, questions, attachments, fields: (a) => parts.flatMap((p) => p.fields?.(a, base({ get: (id) => a[id] ?? "", details: NOBODY, own: [], name: "" }, () => "")) ?? []), tell: (c, side) => ({ ...ctx(c), side, a: side === "a" ? YOU : otherWord(s.roles.a), b: side === "b" ? YOU : s.roles.b ? otherWord(s.roles.b) : otherWord("тал"), me: (k) => k === side }) };
}

const CASES = { d: ["д", "т", "т", "т", "д", "д"], acc: ["ийг", "ыг", "ыг", "ийг", "ыг", "г"], g: ["ийн", "ын", "ын", "ийн", "ын", "гийн"] } as const;
function numbered(keys: string[], key: string, form?: keyof typeof CASES): string {
  const i = keys.indexOf(key);
  if (i < 0 || i >= CASES.d.length) throw new Error(`Хавсралт алга: ${key}`);
  return `Хавсралт ${i + 1}${form ? `-${CASES[form][i]}` : ""}`;
}

/** Гэрээ: сүүлийн «Бусад зүйл» бүлгийг өөрөө нэмнэ */
export function contract(s: ContractSpec): ContractDef {
  const k = kit(s);
  const { parts } = k;
  return {
    type: s.type,
    ...LABELS[s.type],
    title: s.title,
    ...(s.titleOf ? { titleOf: s.titleOf } : {}),
    ...(s.more ? { more: s.more } : {}),
    ...(s.self ? { self: s.self } : {}),
    ...(s.own ? { own: s.own } : {}),
    ...(s.named ? { named: s.named } : {}),
    basis: s.basis,
    ...(s.basisOf ? { basisOf: s.basisOf } : {}),
    roles: s.roles,
    questions: [{ id: "side", label: s.side.label ?? "Та аль тал вэ?", short: "Таны тал", kind: "choice", options: [s.side.a, s.side.b], blankAllowed: false, ...(s.side.help ? { help: s.side.help } : {}) }, ...k.questions],
    side: (a) => (a.side === s.side.b ? "b" : "a"),
    check: clash(...parts.flatMap((p) => (p.check ? [p.check] : [])), ...(s.check ? [s.check] : [])),
    privateFields: k.fields,
    sample: { side: s.side.a, ...s.sample },
    situationExamples: s.situationExamples,
    sections: (c) => {
      const x = k.ctx(c);
      const end = other(k.attachments(c).length > 0, word(s.self ?? "гэрээ"), !!s.more?.(c).length);
      const swap = (key: string, by: ClauseSource | null | undefined) => by && end.clauses.splice(end.clauses.findIndex((y) => y.key === key), 1, { ...by, key });
      swap("dispute", typeof s.dispute === "function" ? s.dispute(x) : s.dispute);
      swap("copies", s.copies);
      return [...s.sections.map((y) => ({ key: y.key, heading: y.heading, clauses: y.parts.flatMap((p) => p.clauses?.(x) ?? []) })).filter((y) => y.clauses.length), end];
    },
    attachments: k.attachments,
    explain: (c, side) => parts.flatMap((p) => p.explain?.(k.tell(c, side)) ?? []),
    warnings: (c, side) => parts.flatMap((p) => p.warnings?.(k.tell(c, side)) ?? []),
    relies: [...new Set(parts.flatMap((p) => p.relies ?? []))],
    beforeSigning: (c) => [...(s.more?.(c).length ? SIGNING_MANY : SIGNING), ...parts.flatMap((p) => p.before?.(k.ctx(c)) ?? [])],
  };
}

/** Хаягласан бичиг (letter), нэг хүний баримт (deed): дугаарлахгүй, нэг хүн гарын үсэг зурна */
export function paper(s: PaperSpec): ContractDef {
  const k = kit(s);
  const { parts } = k;
  return {
    type: s.type,
    ...LABELS[s.type],
    title: s.title,
    ...(s.titleOf ? { titleOf: s.titleOf } : {}),
    form: s.form,
    head: (c) => s.head(k.ctx(c)),
    ...(s.subject ? { subject: (c) => s.subject!(k.ctx(c)) } : {}),
    ...(s.more ? { more: s.more } : {}),
    ...(s.own ? { own: s.own } : {}),
    ...(s.named ? { named: s.named } : {}),
    basis: "",
    roles: s.roles,
    questions: k.questions,
    side: () => "a",
    check: clash(...parts.flatMap((p) => (p.check ? [p.check] : [])), ...(s.check ? [s.check] : [])),
    privateFields: k.fields,
    sample: s.sample,
    situationExamples: [],
    sections: (c) => {
      const x = k.ctx(c);
      return s.sections.map((y) => ({ key: y.key, heading: y.heading, ...(y.numbered ? { numbered: true } : {}), clauses: y.parts.flatMap((p) => p.clauses?.(x) ?? []) })).filter((y) => y.clauses.length);
    },
    attachments: k.attachments,
    explain: (c, side) => parts.flatMap((p) => p.explain?.(k.tell(c, side)) ?? []),
    warnings: (c, side) => parts.flatMap((p) => p.warnings?.(k.tell(c, side)) ?? []),
    relies: [...new Set(parts.flatMap((p) => p.relies ?? []))],
    beforeSigning: (c) => parts.flatMap((p) => p.before?.(k.ctx(c)) ?? []),
  };
}

// ───────────────────────── Асуулт бичих товчлол ─────────────────────────

type More = Partial<Omit<DraftQuestion, "id" | "label" | "short" | "kind">>;
const ask = (kind: DraftQuestion["kind"]) => (id: string, label: string, short: string, more: More = {}): DraftQuestion => ({ id, label, short, kind, blankAllowed: false, ...more });
export const askDate = (id: string, label: string, short: string, more: More = {}) => ask("date")(id, label, short, { blankAllowed: true, ...more });
export const askMoney = ask("money");
export const askCount = ask("count");
export const askPercent = ask("percent");
export const askChoice = (id: string, label: string, short: string, options: readonly string[], more: More = {}) => ask("choice")(id, label, short, { options, ...more });
export const askYesNo = (id: string, label: string, short: string, more: More = {}) => ask("yesno")(id, label, short, { options: YES_NO, ...more });
/** Хэдийг ч сонгож болох бэлэн заалтууд. Юу ч сонгохгүй бол «Байхгүй» */
export const askMany = (id: string, label: string, short: string, options: readonly string[], more: More = {}) => ask("multi")(id, label, short, { options: [...options, NONE], ...more });
/** Дор хаяж нэгийг нь сонгох ёстой: «Байхгүй» гэсэн сонголтгүй */
export const askSome = (id: string, label: string, short: string, options: readonly string[], more: More = {}) => ask("multi")(id, label, short, { options, ...more });
export const when = (id: string, ...is: string[]) => ({ id, is });
