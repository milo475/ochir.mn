import { askChoice, askMany, when, type Ctx, type Part, type Tell } from "@/lib/bichuuleh/kit/assemble";
import { dayMn } from "@/lib/bichuuleh/text";
import { atNumber } from "@/lib/geree/mn";
import { KIND_GROUPS, type Ground, type Kind, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { stopsOf, type Answers, type ClauseSource, type ContractTerm, type DraftQuestion, type Note, type PrivateField } from "@/lib/bichuuleh/types";

/** Нэхэмжлэл, шаардах бичгийн нийтлэг угсралт: сонгосон төрлийн асуулт, үйл баримт, хуулийн үндэслэл */
export interface Form {
  kinds: readonly Kind[];
  who(c: Ctx): Who;
}

export const kindOf = (f: Form, get: (id: string) => string): Kind | undefined => f.kinds.find((k) => k.option === get("about"));
/** Төрлийн асуулт бүрд «энэ төрлийг сонгосон» нөхцөл нэмнэ; нэхэмжлэлд эрт хариултуудыг зогсооно */
const questionsOf = (k: Kind, letter: boolean): DraftQuestion[] =>
  k.questions
    .filter((q) => !letter || !k.claimOnly?.includes(q.id))
    .map((q) => {
      const early = letter ? undefined : k.early?.[q.id];
      return { ...q, showIf: [when("about", k.option), ...(q.showIf ?? [])], ...(early ? { stop: [...stopsOf(q), early] } : {}) };
    });

const groupsOf = (kinds: readonly Kind[]) => KIND_GROUPS.map((title) => ({ title, options: kinds.filter((k) => k.group === title).map((k) => k.option) })).filter((g) => g.options.length);

export const docsId = (k: Kind): string => `${k.key}Docs`;
/** «Юуны тухай вэ?» + төрөл бүрийн асуултууд */
export const kindPart = (f: Form, letter: boolean, label: string, short: string): Part => ({
  questions: [askChoice("about", label, short, f.kinds.map((k) => k.option), { groups: groupsOf(f.kinds) }), ...f.kinds.flatMap((k) => questionsOf(k, letter))],
  check: (a: Answers) => f.kinds.find((k) => k.option === a.about)?.check?.(a) ?? null,
  // Төрлийн өөрийнх нь `relies`-ийг хуулийн хамгаалалт төрлөөр нь (`kind:lent`) бүртгэнэ: tests/laws/uses.ts
  fields: (a: Answers): PrivateField[] => f.kinds.find((k) => k.option === a.about)?.fields?.(a) ?? [],
});
/** Төрөл бүрийн баримтын жагсаалт тусдаа асуулт */
export const docsPart = (f: Form, always: (c: Ctx, k: Kind) => string[]): Part => ({
  questions: f.kinds.map((k) => askMany(docsId(k), "Танд ямар баримт байна вэ?", "Хавсаргах баримт", k.docs.map((d) => d.option), { showIf: [when("about", k.option)], help: "Байгаа бүхнээ тэмдэглээрэй. Бичигт хавсаргасан баримтын жагсаалт болж орно." })),
  clauses: (c) => {
    const k = kindOf(f, c.get);
    if (!k) return [];
    const list = [...k.docs.filter((d) => c.has(docsId(k), d.option) || !!d.must?.(c)).map((d) => d.text ?? d.option), ...always(c, k)];
    // Гэрээнээсээ иш татсан бол гэрээ, шаардах бичгээ өгсөн гэж бичсэн бол тэр нь заавал хавсарна
    const first = [c.terms?.length && !list.some((x) => x.startsWith("Гэрээний хуулбар")) ? "Гэрээний хуулбар" : "", c.yes(LETTER_GIVEN) && !list.some((x) => /^Шаард/u.test(x)) ? "Шаардах бичгийн хуулбар" : ""];
    return [...first.filter(Boolean), ...list].map((text, i) => ({ key: `doc${i + 1}`, text }));
  },
});

/**
 * Шаардах бичгээ өгсөн ч биелүүлээгүй бол (гомдлын багц: lib/gomdol/v3/flow.ts энэ хариуг өөрөө нэмнэ, маягтад асуудаггүй).
 * Өгсөн өдөр нь зөвхөн хүний төхөөрөмжид: `extra.givenOn`
 */
export const LETTER_GIVEN = "given";
export const givenFact = (c: Ctx, w: Who): ClauseSource[] => (c.yes(LETTER_GIVEN) ? [{ key: "fact_letterGiven", text: `${w.me.N} шаардах бичгийг ${w.you.d} ${dayMn(c.details.extra.givenOn ?? "")} хүргүүлсэн боловч бичигт заасан хугацаанд биелүүлээгүй.` }] : []);

/** Гэрээний заалт бичигт хэрхэн нэрлэгдэх вэ */
const termName = (t: ContractTerm): string => (t.no ? `Гэрээний ${atNumber(t.no)}` : "Гэрээнд");
/** Гэрээ хийсэн маргаан: хүний өөрийнх нь сонгосон гэрээний заалтууд, үгчлэн */
export const termFacts: Part = { clauses: (c) => (c.terms ?? []).map((t) => ({ key: `term_${t.id}`, text: `${termName(t)} «${t.quote.replace(/[.;,\s]+$/u, "")}» гэж заасан.` })) };
/** Тэдгээрээс хуулийн хязгаараас хэтэрсэн нь: хуулийн бичвэрийн ард */
export const termGrounds: Part = {
  clauses: (c) => (c.terms ?? []).flatMap((t): ClauseSource[] => (t.law?.length ? [{ key: `limit_${t.id}`, text: `${t.no ? `Гэрээний ${atNumber(t.no)} заасан нөхцөл` : "Дээр иш татсан гэрээний нөхцөл"} үүнд нийцэхгүй байна.`, law: t.law, quote: true }] : [])),
};

/** Сонгосон төрлөөс заалт авах хэсэг */
export const from = (f: Form, get: (k: Kind, c: Ctx, w: Who) => ClauseSource[]): Part => ({
  clauses: (c) => {
    const k = kindOf(f, c.get);
    return k ? get(k, c, f.who(c)) : [];
  },
});
/** Хуулийн үндэслэл: албан бичвэрийг нь үгчлэн иш татна */
export const quoted = (list: Ground[]): ClauseSource[] => list.map((x) => ({ ...x, quote: x.law.length > 0 }));
/** Сонгосон төрлийн тайлбар, анхааруулга, дараагийн алхам */
export const said = (f: Form, o: { explain?(k: Kind, t: Tell): string[]; warn?(k: Kind, t: Tell): Note[]; before?(k: Kind, c: Ctx): string[] }): Part => ({
  explain: (t) => {
    const k = kindOf(f, t.get);
    return k ? [...(k.explain?.(t) ?? []), ...(o.explain?.(k, t) ?? [])] : [];
  },
  warnings: (t) => {
    const k = kindOf(f, t.get);
    return k ? [...(k.warn?.(t) ?? []), ...(o.warn?.(k, t) ?? [])] : [];
  },
  before: (c) => {
    const k = kindOf(f, c.get);
    return k ? [...(k.before?.(c) ?? []), ...(o.before?.(k, c) ?? [])] : [];
  },
});
/** Бүх төрлийн жишээ хариу */
export const samplesOf = (f: Form): Answers => Object.assign({}, ...f.kinds.map((k) => k.sample)) as Answers;
