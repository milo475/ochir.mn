import type { Ctx, Part } from "@/lib/bichuuleh/kit/assemble";
import { picked } from "@/lib/bichuuleh/multi";
import type { ClauseSource, DraftQuestion } from "@/lib/bichuuleh/types";

/** Хадгалалт, тээвэр, аяллын гэрээний нийтлэг туслахууд */

type Get = (id: string) => string | undefined;

/**
 * Бэлэн хэсгийг (сарын төлбөр, алданги …) бүхэлд нь зөвхөн тодорхой хариултад гаргана: асуулт бүрд нь нөхцөлийг нэмж,
 * заалт, хавсралт, тайлбарыг нь нөхцөл биелэхэд л авна.
 */
export function partIf(p: Part, showIf: NonNullable<DraftQuestion["showIf"]>): Part {
  const on = (get: Get) => showIf.every((s) => picked(get(s.id)).some((x) => s.is.includes(x)));
  return {
    ...(p.relies ? { relies: p.relies } : {}),
    ...(p.questions ? { questions: p.questions.map((q) => ({ ...q, showIf: [...showIf, ...(q.showIf ?? [])] })) } : {}),
    check: (a) => (on((id) => a[id]) ? (p.check?.(a) ?? null) : null),
    fields: (a, c) => (on((id) => a[id]) ? (p.fields?.(a, c) ?? []) : []),
    clauses: (c) => (on(c.get) ? (p.clauses?.(c) ?? []) : []),
    attachments: (c) => (on(c.get) ? (p.attachments?.(c) ?? []) : []),
    explain: (t) => (on(t.get) ? (p.explain?.(t) ?? []) : []),
    warnings: (t) => (on(t.get) ? (p.warnings?.(t) ?? []) : []),
    before: (c) => (on(c.get) ? (p.before?.(c) ?? []) : []),
  };
}

/** Бэлэн хэсгийн зарим заалтын эшлэлийг тухайн гэрээний тусгай хуулийн хэсгээр солино (түлхүүрээр нь) */
export const relaw = (p: Part, law: Record<string, string[] | ((c: Ctx) => string[])>): Part => ({
  ...p,
  clauses: (c) =>
    (p.clauses?.(c) ?? []).map((x) => {
      const by = law[x.key];
      return by ? { ...x, law: typeof by === "function" ? by(c) : by } : x;
    }),
});

/**
 * Хувь хүнд үйлчлэх гэрээний заалт. Гэрээний нөхцөл хэрэглэгчийн эрхийг дордуулахгүй (HEHT-11.2). Доголдлыг арилгах боломжит хугацаа,
 * анзын хэмжээг гэрээнд заавал бичнэ (HEHT-10.4): хугацаа нь шаардсанаас хойш 10 хоног буюу Иргэний хуулийн ерөнхий хугацаа (208.3),
 * алданги нь хуулиар тогтоосон 0,1 хувь (HEHT-15.2; үнэгүй үйлчилгээнд тооцох үнийн дүн байхгүй).
 */
export const consumer = ({ who, by, paid = true }: { who: string; by: string; paid?: boolean }): ClauseSource => ({
  key: "consumer",
  text: `${who} бол энэ гэрээний нөхцөл хуулиар хэрэглэгчид олгосон эрхийг нь дордуулахгүй. ${by} үйлчилгээнийхээ доголдлыг хэрэглэгч шаардсанаас хойш 10 хоногийн дотор арилгана.${paid ? ` Энэ хугацааг хүндэтгэн үзэх шалтгаангүйгээр хэтрүүлбэл ${by} хэтэрсэн хоног тутамд үйлчилгээний үнийн дүнгийн 0,1 хувьтай тэнцэх алданги төлнө.` : ""}`,
  law: ["HEHT-11.2", "HEHT-10.4", ...(paid ? ["HEHT-15.2"] : [])],
});

/** Бэлэн хэсгийн нэг заалтын төгсгөлд тухайн гэрээний тусгай журмыг залгана (түлхүүрээр нь) */
export const also = (p: Part, key: string, more: string, law: string[] = []): Part => ({
  ...p,
  clauses: (c) => (p.clauses?.(c) ?? []).map((x) => (x.key === key ? { ...x, text: `${x.text} ${more}`, law: [...(x.law ?? []), ...law] } : x)),
});

const SPARE = "Гэрээнд тусгайлан бичсэнээс бусад үед";

/**
 * Доголдол арилгахад хоцорсны алдангитай (HEHT-10.4, 15.2) гэрээнд «анз тохироогүй» гэсэн бэлэн заалт, тайлбар, анхааруулга
 * түүнийг үгүйсгэсэн мэт уншигдахгүй байх ёстой
 */
export const besideLaw = (p: Part, on: (get: Get) => boolean = () => true): Part => ({
  ...p,
  clauses: (c) => (p.clauses?.(c) ?? []).map((x) => (x.key === "noPenalty" && on(c.get) ? { ...x, text: "Талууд энэ гэрээ, хуульд тусгайлан зааснаас өөр анз (торгууль, алданги) тохироогүй." } : x)),
  explain(t) {
    const said = p.explain?.(t) ?? [];
    return said.length && !t.yes("penalty") && on(t.get) ? [`${SPARE} хоцорсон ч алданги тооцохгүй. Харин учирсан хохирлыг нэхэж болно.`] : said;
  },
  warnings: (t) => (p.warnings?.(t) ?? []).map((x) => (x.law === "232.7" && on(t.get) ? { ...x, text: `${SPARE} нөгөө тал хоцорсон ч та алданги шаардах эрхгүй. Харин учирсан хохирлоо нотолж нэхэмжилж болно.` } : x)),
});
