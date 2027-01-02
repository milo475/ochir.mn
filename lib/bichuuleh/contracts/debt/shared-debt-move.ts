import type { Part } from "@/lib/bichuuleh/kit/assemble";
import { CONTACT as KIT_CONTACT, type Extra } from "@/lib/bichuuleh/kit/parts";
import { picked } from "@/lib/bichuuleh/multi";
import type { DraftQuestion } from "@/lib/bichuuleh/types";

/** Авлага, өр шилжүүлэх, тооцоо нийлэх, хөрөнгө итгэмжлэх гэрээнүүдийн хамтын туслахууд */

export type Get = (id: string) => string | undefined;
type Need = NonNullable<DraftQuestion["showIf"]>[number];

/** Тооцоо нийлэх, тайлан өгөх давтамж */
export const MONTH = "Сар бүр";
export const QUARTER = "Улирал бүр";
export const HALF = "Хагас жил бүр";
export const YEAR = "Жил бүр";
const EVERY: Record<string, { every: string; of: string }> = {
  [MONTH]: { every: "сар бүр", of: "тухайн сарын" },
  [QUARTER]: { every: "улирал бүр", of: "тухайн улирлын" },
  [HALF]: { every: "хагас жил бүр", of: "тухайн хагас жилийн" },
  [YEAR]: { every: "жил бүр", of: "тухайн жилийн" },
};
export const everyOf = (option: string | undefined) => EVERY[option ?? ""] ?? EVERY[MONTH]!;

/** Нийтлэг «хаяг өөрчлөгдвөл мэдэгдэнэ»: заалтад «эсвэл» биш «эсхүл» гэж бичнэ */
export const CONTACT: Extra = { ...KIT_CONTACT, clause: () => "Аль нэг тал хаяг, утас, дансны дугаараа өөрчилбөл нөгөө талдаа нэн даруй бичгээр эсхүл мессежээр мэдэгдэнэ." };

/** Бэлэн хэсгийн заалтад «эсвэл» байвал албан бичгийн «эсхүл» болгоно; асуулт, тайлбар хэвээр */
export const formal = (part: Part): Part => ({ ...part, clauses: (c) => (part.clauses?.(c) ?? []).map((x) => ({ ...x, text: x.text.replaceAll(" эсвэл ", " эсхүл ") })) });

/** Тоон хариу; асуугаагүй, хоосон бол 0 */
export const numOf = (get: Get, id: string): number => Number(get(id)) || 0;

/**
 * Бэлэн хэсгийг (төлбөр, алданги) зөвхөн эдгээр хариултад гаргана: асуулт бүрд нь нөхцөл нэмж, бусад үед заалт, хавсралт, тайлбаргүй болгоно.
 * `needs` — бүгд зэрэг биелэх нөхцөлүүд, kit/assemble.ts-ийн `when`
 */
export function only(part: Part, ...needs: Need[]): Part {
  const on = (get: Get) => needs.every((n) => n.is.includes(get(n.id) ?? "") || picked(get(n.id)).some((o) => n.is.includes(o)));
  return {
    questions: (part.questions ?? []).map((q) => ({ ...q, showIf: [...needs, ...(q.showIf ?? [])] })),
    check: (a) => (on((k) => a[k]) ? (part.check?.(a) ?? null) : null),
    fields: (a, c) => (on((k) => a[k]) ? (part.fields?.(a, c) ?? []) : []),
    clauses: (c) => (on(c.get) ? (part.clauses?.(c) ?? []) : []),
    attachments: (c) => (on(c.get) ? (part.attachments?.(c) ?? []) : []),
    explain: (t) => (on(t.get) ? (part.explain?.(t) ?? []) : []),
    warnings: (t) => (on(t.get) ? (part.warnings?.(t) ?? []) : []),
    before: (c) => (on(c.get) ? (part.before?.(c) ?? []) : []),
    relies: part.relies ?? [],
  };
}
