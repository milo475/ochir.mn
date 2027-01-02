import { NO, YES } from "@/lib/bichuuleh/contracts/common";
import { picked } from "@/lib/bichuuleh/multi";
import type { when, Part } from "@/lib/bichuuleh/kit/assemble";
import type { Answers, ClauseSource, DraftQuestion } from "@/lib/bichuuleh/types";

/** Төлөөлөх, зуучлах, борлуулах гэрээний нийтлэг хэсэг */
export type Get = (id: string) => string | undefined;
type Cond = ReturnType<typeof when>;

/**
 * Бэлэн хэсгийг (payment, monthly, penalty …) бүхэлд нь нөхцөлтэй болгоно: нөхцөл биелээгүй бол асуухгүй, заалт, тайлбар, хавсралт ч гарахгүй.
 * Нөхцөл бүр өмнө асуусан асуултынх байна; хэд хэдэн нөхцөл зэрэг биелсэн байх ёстой.
 */
export function gated(p: Part, ...conds: Cond[]): Part {
  const on = (get: Get) => conds.every((s) => s.is.includes(get(s.id) ?? "") || picked(get(s.id) ?? "").some((o) => s.is.includes(o)));
  return switched(p, on, (q) => ({ ...q, showIf: [...conds, ...(q.showIf ?? [])] }));
}
/** Эсрэгээрээ: `off` биелсэн үед бэлэн хэсгийг бүхэлд нь хасна. Мөн зөвхөн өмнө асуусан асуултаас хамаарна */
export const unless = (p: Part, off: (get: Get) => boolean): Part => switched(p, (get) => !off(get), (q) => ({ ...q, skip: (get) => off(get) || !!q.skip?.(get) }));

function switched(p: Part, on: (get: Get) => boolean, ask: (q: DraftQuestion) => DraftQuestion): Part {
  return {
    ...(p.questions ? { questions: p.questions.map(ask) } : {}),
    check: (a) => (on((k) => a[k]) ? (p.check?.(a) ?? null) : null),
    fields: (a, c) => (on((k) => a[k]) ? (p.fields?.(a, c) ?? []) : []),
    clauses: (c) => (on(c.get) ? (p.clauses?.(c) ?? []) : []),
    attachments: (c) => (on(c.get) ? (p.attachments?.(c) ?? []) : []),
    explain: (t) => (on(t.get) ? (p.explain?.(t) ?? []) : []),
    warnings: (t) => (on(t.get) ? (p.warnings?.(t) ?? []) : []),
    before: (c) => (on(c.get) ? (p.before?.(c) ?? []) : []),
    ...(p.relies ? { relies: p.relies } : {}),
  };
}

/** Kit-ийн алдангийн асуулт хэний, ямар мөнгө хоцрохыг нэрлэдэггүй тул энд бүтнээр нь асууна */
export const askLate = (p: Part, label: string): Part => ({ ...p, questions: p.questions?.map((q) => (q.id === "penalty" ? { ...q, label } : q)) });

/** Хөлс, орлогыг сар бүрийн эцэст төлдөг (415.4) тул сарын тооцоог түүнээс өмнө энэ өдөр хаана */
export const CUT_DAY = 25;

/** Хугацаатай гэрээнд урьдчилж хэлэх хугацаа нь гэрээний хугацаанаас богино байх ёстой. `fixed` — «term» асуултын хугацаатай гэсэн сонголт */
export const noticeFits = (fixed: string) => (a: Answers) =>
  a.term === fixed && a.early === YES && Number(a.noticeDays) >= Number(a.months) * 30 ? { id: "noticeDays", message: `Гэрээ ${a.months} сар үргэлжлэх тул урьдчилж хэлэх хугацаа түүнээс богино байх хэрэгтэй. Цөөн хоног бичээрэй.` } : null;

/** Хугацаанаас өмнө урьдчилж хэлээд болихгүй гэж тохирсон ч хүндэтгэх шалтгаанаар татгалзах хуулийн эрх үлдэнэ: зөвхөн энэ үед бичнэ */
export const seriousGround = (get: Get): ClauseSource[] =>
  get("early") === NO
    ? [{ key: "reason", text: "Хүндэтгэн үзэх үндэслэл байвал талууд гэрээний хугацааг харгалзахгүйгээр гэрээнээс татгалзаж болно. Гэнэтийн буюу давагдашгүй хүчний шинжтэй онцгой нөхцөл байдал, гэрээг үргэлжлүүлэхийг шаардах боломжгүй нөхцөл байдлыг ийм үндэслэл гэж үзнэ.", law: ["221.1", "221.2"] }]
    : [];
