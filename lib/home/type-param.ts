import { CATALOG } from "@/lib/bichuuleh/catalog";
import { typeOfFree } from "@/lib/bichuuleh/legacy";
import type { Preset } from "@/lib/bichuuleh/start";
import { DRAFT_TYPES } from "@/lib/bichuuleh/types";
import { isContractType, type ContractType } from "@/lib/geree/types";
import { COMPLAINT_TYPES, type ComplaintType } from "@/lib/gomdol/types";
import { PAPER_PROBLEMS } from "@/lib/gomdol/v2/options";
import type { Pick } from "@/lib/gomdol/v3/start";
import { cleanName, loose, nameError } from "@/lib/pick";

/** `?type=` — нүүрний дүрстэй товчноос ирсэн төрөл. Тухайн маягтад байхгүй утгыг үл тооно. */
export type TypeQuery = Promise<{ type?: string | string[]; doc?: string | string[]; name?: string | string[] }>;

export function contractTypeParam(v: unknown): ContractType | null {
  return isContractType(v) ? v : null;
}

const nameParam = (v: unknown): string => (typeof v === "string" && v.length <= 1000 && !nameError(v) ? cleanName(v) : "");

/**
 * `?type=claim&name=…` — нүүр, гомдлын маягт, чатаас дагуулсан бичиг. Буруу утгыг үл тооно.
 * Хуучин `?type=free&doc=Гомдол&name=…` холбоосууд тохирох шинэ төрөл рүү очно.
 */
export function draftParam(q: { type?: unknown; doc?: unknown; name?: unknown }): Preset | null {
  const name = nameParam(q.name);
  const type = q.type === "free" ? (typeof q.doc === "string" ? typeOfFree(q.doc, name) : null) : (DRAFT_TYPES.find((t) => t === q.type) ?? null);
  if (!type) return null;
  const listed = CATALOG.find((o) => o.type === type && loose(o.label) === loose(name)) ?? PAPER_PROBLEMS.find((o) => o.paper === type && loose(o.label) === loose(name));
  return { type, ...(name ? { name } : {}), ...(listed?.answers ? { answers: listed.answers } : {}) };
}

export const complaintTypeParam = (v: unknown): ComplaintType | null => COMPLAINT_TYPES.find((t) => t === v) ?? null;

/** «Гомдол бичих»: `?type=shop` — том товч, `?name=…` — жагсаалтын асуудал, эсвэл өөрийнх нь үг */
export function complaintParam(q: { type?: unknown; name?: unknown }): Pick | null {
  const [card, name] = [complaintTypeParam(q.type), nameParam(q.name)];
  return name ? { name } : card && card !== "other" ? { card } : null;
}
