import { rows } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askMany, when, type Ctx, type Part, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { personLine, type Doc } from "@/lib/bichuuleh/kit/paper";
import { LINE } from "@/lib/bichuuleh/text";
import type { Answers, BuildContext, ClauseSource, DraftQuestion, HeadSource, Note, PrivateField, Stop } from "@/lib/bichuuleh/types";

/**
 * Гомдол (papers/complaint.ts), өргөдөл (papers/petition.ts)-ийн нийтлэг угсралт. Нэг бичигт олон сэдэв: эхний асуулт нь аль сэдэв болохыг
 * тогтооно, сэдэв бүр хаанаа өгөх, асуулт, үйл баримт, хуулийн үндэслэл, хүсэлт, хавсралт, тайлбараа өөртөө авч явна.
 *  - Хүний хариулаагүй зүйлийг бичихгүй. Нэр, хаяг, байгууллагын нэр зөвхөн хувийн талбарт (`fields`).
 *  - Хуулийн үндэслэл: `law`-ийн албан бичвэрийг үгчлэн иш татаад (quote), хариултаас гарсан нэг өгүүлбэр залгана.
 */
export interface Topic {
  /** Тогтмол түлхүүр, хавсралтын асуултын id-д орно. Өөрчлөхгүй */
  key: string;
  /** Эхний асуултын сонголт */
  option: string;
  /** Хэнд: өгөх оршихын тийн ялгалаар, баруун дээд буланд */
  to?(c: Ctx): string;
  /** Байгууллагын нэрийг хүн өөрөө бичдэг бол: «Хэнд: …» мөр. Хоосон бол мөр гарахгүй */
  whom?(c: Ctx): string;
  /** Бичгийн нэр нь төрлийнхөөс өөр бол */
  title?(c: BuildContext): string;
  /** Дээд хэсэгт бичсэн хүнээс доош: «Гомдол холбогдох байгууллага» гэх мэт */
  parties?(c: Ctx): [string, string][];
  /** Бичиж байгаа хүний регистрийн дугаар хэрэгтэй эсэх (бүртгэлээр нь олдог байгууллага). L294-10-аар нэр, хаяг, гарын үсэг л шаардлагатай */
  rd?: boolean;
  /** «… тухай» */
  subject(c: Ctx): string;
  /** `about`-ын нөхцөлийг угсрагч нэмнэ. id нь бусад сэдвийнхээс өөр */
  questions: DraftQuestion[];
  /** Сонголтгүй асуулт бүрийн жишээ хариу */
  sample: Answers;
  check?(a: Answers): { id: string; message: string } | null;
  fields?(a: Answers, c: Ctx): PrivateField[];
  /** Хариултаас гарсан үйл баримт; хүний өөрийн үгийн өмнө орно */
  facts(c: Ctx): ClauseSource[];
  grounds?(c: Ctx): ClauseSource[];
  asks(c: Ctx): ClauseSource[];
  /** Хүсэлтийн дараах мөрүүд: хариу өгөх хугацаа, мэдэгдэл */
  closing?(c: Ctx): ClauseSource[];
  docs: Doc[];
  /** Энэ хариултад баримт хэрэггүй: асуултыг алгасна */
  noDocs?(get: (id: string) => string): boolean;
  /** Заавал хавсаргах баримт */
  always?(c: Ctx): string[];
  explain?(t: Tell): string[];
  warn?(t: Tell): Note[];
  before?(c: Ctx): string[];
  /** Асуулт, хаяг, тайлбар, зогсоох хариу тулгуурласан боловч иш татдаггүй хуулийн хэсгүүд */
  relies?: string[];
}

export const topicOf = (list: readonly Topic[], get: (id: string) => string): Topic | undefined => list.find((t) => t.option === get("about"));

/** Дээд хэсэг: хэнд, хэнээс, сэдвийн нэмэлт мөрүүд */
export const headOf = (list: readonly Topic[], role: string) => (c: Ctx): HeadSource => {
  const t = topicOf(list, c.get);
  const whom = t?.whom?.(c);
  return { to: t?.to?.(c) ?? "", parties: [...(whom ? [["Хэнд", whom] as [string, string]] : []), [role, personLine(c, "a", { rd: !!t?.rd })], ...(t?.parties?.(c) ?? [])] };
};

/** «Юуны тухай вэ?» + сэдэв бүрийн асуулт. `away` — энд хийдэггүй зүйл: хаана хандахыг нь хэлж зогсооно */
export const topicPart = (list: readonly Topic[], o: { label: string; short: string; help?: string; away?: Stop[] }): Part => ({
  questions: [
    askChoice("about", o.label, o.short, [...list.map((t) => t.option), ...(o.away ?? []).map((x) => x.is)], { ...(o.help ? { help: o.help } : {}), ...(o.away ? { stop: o.away } : {}) }),
    ...list.flatMap((t) => t.questions.map((q) => ({ ...q, showIf: [when("about", t.option), ...(q.showIf ?? [])] }))),
  ],
  check: (a) => list.find((t) => t.option === a.about)?.check?.(a) ?? null,
  fields: (a, c) => list.find((t) => t.option === a.about)?.fields?.(a, c) ?? [],
  relies: [...new Set(list.flatMap((t) => t.relies ?? []))],
});

/** Сонгосон сэдвийн мөрүүд; түлхүүр нь бичиг дотор давхцахгүйн тулд `prefix`-тэй */
export const linesOf = (list: readonly Topic[], prefix: string, get: (t: Topic, c: Ctx) => ClauseSource[]): Part => ({
  clauses: (c) => {
    const t = topicOf(list, c.get);
    return t ? get(t, c).map((x) => ({ ...x, key: `${prefix}_${x.key}` })) : [];
  },
});
/** Албан бичвэрийг нь иш татах үндэслэл */
export const quotedOf = (list: readonly Topic[]): Part => linesOf(list, "law", (t, c) => (t.grounds?.(c) ?? []).map((x) => (x.law?.length ? { ...x, quote: true } : x)));

const docsId = (t: Topic): string => `${t.key}Docs`;
/** Сэдэв бүрийн баримтын жагсаалт тусдаа асуулт */
export const docsOf = (list: readonly Topic[]): Part => ({
  questions: list.filter((t) => t.docs.length).map((t) => askMany(docsId(t), "Танд ямар баримт байна вэ?", "Хавсаргах баримт", t.docs.map((d) => d.option), { showIf: [when("about", t.option)], ...(t.noDocs ? { skip: t.noDocs } : {}), help: "Байгаа бүхнээ тэмдэглээрэй. Бичигт хавсаргасан баримтын жагсаалт болж орно." })),
  clauses: (c) => {
    const t = topicOf(list, c.get);
    return t ? [...t.docs.filter((d) => c.has(docsId(t), d.option)).map((d) => d.text ?? d.option), ...(t.always?.(c) ?? [])].map((text, i) => ({ key: `doc${i + 1}`, text })) : [];
  },
});

/** Сонгосон сэдвийн тайлбар, анхааруулга, дараагийн алхам; `all` — бүх сэдэвт */
export const saidOf = (list: readonly Topic[], all: { explain?(t: Tell): string[]; warn?(t: Tell): Note[]; before?(c: Ctx): string[] }): Part => ({
  explain: (t) => [...(topicOf(list, t.get)?.explain?.(t) ?? []), ...(all.explain?.(t) ?? [])],
  warnings: (t) => [...(topicOf(list, t.get)?.warn?.(t) ?? []), ...(all.warn?.(t) ?? [])],
  before: (c) => [...(topicOf(list, c.get)?.before?.(c) ?? []), ...(all.before?.(c) ?? [])],
});
export const samplesOfTopics = (list: readonly Topic[]): Answers => Object.assign({}, ...list.map((t) => t.sample)) as Answers;

/** Хувийн талбарын мөрүүд нэг өгүүлбэрт: «а; б; в». Төгсгөлийн цэгийг нь авна (өгүүлбэр өөрөө цэгтэй төгсдөг) */
export const listed = (c: Ctx, key: string): string =>
  rows(c, key, [LINE])
    .map((x) => x.replace(/[\s.;,:]+$/u, "") || LINE)
    .join("; ");
/** Нэг мөрт хувийн талбар, төгсгөлийн цэггүй */
export const one = (c: Ctx, key: string, line = LINE): string => c.field(key, line).trim().replace(/[\s.;,:]+$/u, "") || line;
