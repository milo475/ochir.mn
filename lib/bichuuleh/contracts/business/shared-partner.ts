import type { Part } from "@/lib/bichuuleh/kit/assemble";
import { picked } from "@/lib/bichuuleh/multi";
import type { BuildContext, ContractDef } from "@/lib/bichuuleh/types";

/** Хамтран ажиллах гэрээ, санамж бичиг, өөр гэрээнд хэрэглэх туслах функцууд */
type Cond = { id: string; is: readonly string[] };
export type Get = (id: string) => string | undefined;

/** Нөхцөл бүрийн асуултад дурдсан хариултын аль нэг нь сонгогдсон эсэх */
const met = (get: Get, conds: readonly Cond[]): boolean => conds.every((x) => picked(get(x.id)).some((v) => x.is.includes(v)));

/** Асуултаас бусдыг нь: нөхцөл биелээгүй бол заалт, тайлбар, талбар, хавсралт нь огт гарахгүй */
function gated(test: (get: Get) => boolean, p: Part): Part {
  const on = (c: { get: Get }) => test(c.get);
  const { questions, check, fields, clauses, attachments, explain, warnings, before } = p;
  return {
    ...(p.relies ? { relies: p.relies } : {}),
    ...(questions ? { questions } : {}),
    ...(check ? { check: (a) => (test((id) => a[id]) ? check(a) : null) } : {}),
    ...(fields ? { fields: (a, c) => (test((id) => a[id]) ? fields(a, c) : []) } : {}),
    ...(clauses ? { clauses: (c) => (on(c) ? clauses(c) : []) } : {}),
    ...(attachments ? { attachments: (c) => (on(c) ? attachments(c) : []) } : {}),
    ...(explain ? { explain: (t) => (on(t) ? explain(t) : []) } : {}),
    ...(warnings ? { warnings: (t) => (on(t) ? warnings(t) : []) } : {}),
    ...(before ? { before: (c) => (on(c) ? before(c) : []) } : {}),
  };
}
/** Бэлэн хэсгийг бүхэлд нь нөхцөлтэй болгоно: нөхцөл бүр биелсэн үед л гарна */
export const only = (conds: Cond[], p: Part): Part =>
  gated((get) => met(get, conds), { ...p, ...(p.questions ? { questions: p.questions.map((q) => ({ ...q, showIf: [...conds, ...(q.showIf ?? [])] })) } : {}) });
/** Мөн адил, гэхдээ нөхцөл нь хэд хэдэн асуултын «эсвэл» холбоос бол */
export const onlyIf = (test: (get: Get) => boolean, p: Part): Part =>
  gated(test, { ...p, ...(p.questions ? { questions: p.questions.map((q) => ({ ...q, skip: (get: (id: string) => string) => !test(get) || !!q.skip?.(get) })) } : {}) });

/** Гарын үсэг зурахаас өмнөх нийтлэг жагсаалтын үгийг энэ баримтад тааруулна: баримтын нэр, талын тоо */
export const signing = (def: ContractDef, fit: (line: string, c: BuildContext) => string): ContractDef => ({ ...def, beforeSigning: (c) => def.beforeSigning(c).map((x) => fit(x, c)) });
