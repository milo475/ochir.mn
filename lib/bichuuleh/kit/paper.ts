import { AIMAGS, DISTRICTS, OTHER_SOUM, PLACES, SOUM_COURTS, soumOption } from "@/lib/courts";
import { askChoice, askMany, when, type Ctx, type Part, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { orLine } from "@/lib/bichuuleh/text";
import type { BuildContext, ClauseSource, DraftQuestion, HeadSource, Note, OwnStep } from "@/lib/bichuuleh/types";

/**
 * Хаягласан бичиг (нэхэмжлэл, гомдол, өргөдөл, шаардлага, хариу тайлбар), нэг хүний баримт (итгэмжлэл, гэрээслэл)-ын нийтлэг хэсгүүд.
 *  - Болсон явдал: хүний өөрийн үг, мөр бүр нэг догол мөр. Засварлахгүй.
 *  - Хуулийн үндэслэл: албан бичвэрийг нь сангаас үгчлэн иш татаад (quote), хүний хариултаас гарсан нэг өгүүлбэр залгана.
 *  - Шаардлага, хавсралт: дугаарласан жагсаалт.
 */
type Text = string | ((c: Ctx) => string);
const text = (x: Text, c: Ctx) => (typeof x === "function" ? x(c) : x);

// ───────────────────────── Дээд хэсэг ─────────────────────────

/** «Б.Болд (регистрийн дугаар УБ…), хаяг: …, утас: …» */
export const personLine = (c: BuildContext, k: "a" | "b", o: { rd?: boolean; phone?: boolean } = {}): string => {
  const p = c.details[k];
  return `${orLine(p.name)}${o.rd === false ? "" : ` (регистрийн дугаар ${orLine(p.rd)})`}, хаяг: ${orLine(p.address)}${o.phone === false ? "" : `, утас: ${orLine(p.phone)}`}`;
};
/** Хэнд, хэнээс, хэнд холбогдох. `b` — нөгөө талын нэр томьёо («Хариуцагч»); байхгүй бол зөвхөн бичсэн хүн */
export const heading = (o: { to: (c: Ctx) => string; a: string; b?: string; rdB?: boolean }) => (c: Ctx): HeadSource => ({
  to: o.to(c),
  // Нөгөө талын утсыг мэдвэл л бичнэ
  parties: [[o.a, personLine(c, "a")], ...(o.b ? [[o.b, personLine(c, "b", { rd: o.rdB ?? false, phone: !!c.details.b.phone.trim() })] as [string, string]] : [])],
});

// ───────────────────────── Агуулга ─────────────────────────

/** Маягтын «болсон явдал» алхам */
export const tell = (label: string, help: string, min = 40): OwnStep => ({ label, help: `${help} Мөр бүр тусдаа догол мөр болж, таны бичсэнээр бичигт орно.`, min, max: 4000 });
/** Хүний өөрийн үг: мөр бүр нэг догол мөр */
export const story = (): Part => ({ clauses: (c) => c.own.map((t, i) => ({ key: `story${i + 1}`, text: t })) });

export interface Item {
  key: string;
  text: Text;
  law?: string[];
  /** Энэ хариултад л орно */
  when?(c: Ctx): boolean;
}
/** Догол мөр, дугаарласан мөрүүд (бүлгийн `numbered` тохируулна) */
export const items = (...list: Item[]): Part => ({
  clauses: (c) => list.filter((x) => x.when?.(c) ?? true).map((x): ClauseSource => ({ key: x.key, text: text(x.text, c), ...(x.law ? { law: x.law } : {}) })),
});
/** Хуулийн үндэслэл: `law`-ийн албан бичвэр + хариултаас гарсан нэг өгүүлбэр */
export const grounds = (...list: (Item & { law: string[] })[]): Part => ({
  clauses: (c) => list.filter((x) => x.when?.(c) ?? true).map((x): ClauseSource => ({ key: x.key, text: text(x.text, c), law: x.law, quote: true })),
});

export interface Doc {
  /** Маягт дээр: «Гэрээ» */
  option: string;
  /** Бичигт: «Гэрээний хуулбар»; өгөхгүй бол option */
  text?: string;
}
/** Хавсаргах баримт: хүн өөрт байгааг нь тэмдэглэнэ, бичигт зөвхөн тэр нь орно. `always` — заавал хавсаргадаг */
export const attached = (docs: Doc[], o: { id?: string; label?: string; short?: string; help?: string; always?: (c: Ctx) => string[] } = {}): Part => {
  const id = o.id ?? "docs";
  return {
    questions: [askMany(id, o.label ?? "Танд ямар баримт байна вэ?", o.short ?? "Хавсаргах баримт", docs.map((d) => d.option), { help: o.help ?? "Байгаа бүхнээ тэмдэглээрэй. Бичигт хавсаргасан баримтын жагсаалт болж орно." })],
    clauses: (c) => [...docs.filter((d) => c.has(id, d.option)).map((d) => d.text ?? d.option), ...(o.always?.(c) ?? [])].map((t, i) => ({ key: `doc${i + 1}`, text: t })),
  };
};

/** Хүнд хэлэх тайлбар, анхааруулга, дараагийн алхам */
export const advice = (o: { explain?(t: Tell): string[]; warn?(t: Tell): Note[]; before?(c: Ctx): string[] }): Part => ({
  ...(o.explain ? { explain: o.explain } : {}),
  ...(o.warn ? { warnings: o.warn } : {}),
  ...(o.before ? { before: o.before } : {}),
});

// ───────────────────────── Аль шүүх, аль нутаг ─────────────────────────

/** Асуултын id: сум дундын шүүхтэй аймаг бүрд тусдаа (сонголт нь өөр) */
const soumId = (id: string, aimag: string) => `${id}Soum${AIMAGS.indexOf(aimag as (typeof AIMAGS)[number]) + 1}`;
/** Дүүрэг, аймаг; сум дундын шүүхтэй аймагт аль сум болохыг нь мөн асууна */
export const place = (id: string, label: string, short: string, o: { help?: string; when?: DraftQuestion["showIf"]; ask?: DraftQuestion["ask"] } = {}): Part => ({
  questions: [
    askChoice(id, label, short, PLACES, { ...(o.help ? { help: o.help } : {}), ...(o.when ? { showIf: o.when } : {}), ...(o.ask ? { ask: o.ask } : {}) }),
    ...Object.entries(SOUM_COURTS).map(([aimag, courts]) =>
      askChoice(soumId(id, aimag), "Аль сум вэ?", `${aimag} аймгийн сум`, [...courts.map((x) => soumOption(x.soums)), OTHER_SOUM], { showIf: [...(o.when ?? []), when(id, `${aimag} аймаг`)] }),
    ),
  ],
});
/** `place` асуултын хариу: газар, сум */
export const placeOf = (c: Pick<BuildContext, "get">, id: string): [place: string, soums: string] => {
  const at = c.get(id);
  return [at, c.get(soumId(id, at.replace(/ аймаг$/u, "")))];
};
export const isDistrict = (at: string): boolean => (DISTRICTS as readonly string[]).includes(at.replace(/ дүүрэг$/u, "")) && at.endsWith(" дүүрэг");
/** «Баянзүрх дүүргийн», «Төв аймгийн» */
export const placeG = (at: string): string => at.replace(/дүүрэг$/u, "дүүргийн").replace(/аймаг$/u, "аймгийн");
