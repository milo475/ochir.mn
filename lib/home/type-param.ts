import { FREE_KINDS } from "@/lib/bichuuleh/free/kinds";
import { DRAFT_TYPES, type DraftType } from "@/lib/bichuuleh/types";
import { isContractType, type ContractType } from "@/lib/geree/types";
import { DOOR_TYPES, type ComplaintType, type Door } from "@/lib/gomdol/types";
import { cleanName, nameError } from "@/lib/pick";

/** `?type=` — нүүрний дүрстэй товчноос ирсэн төрөл. Тухайн маягтад байхгүй утгыг үл тооно. */
export type TypeQuery = Promise<{ type?: string | string[]; doc?: string | string[]; name?: string | string[] }>;

export function contractTypeParam(v: unknown): ContractType | null {
  return isContractType(v) ? v : null;
}

export function draftTypeParam(v: unknown): DraftType | null {
  return DRAFT_TYPES.find((t) => t === v) ?? null;
}

/** `?type=free&doc=…&name=…` — гомдлын маягтаас дагуулсан бичиг. Буруу утгыг үл тооно */
export function freeParam(q: { doc?: unknown; name?: unknown }): { doc: string; name: string } | null {
  const kind = FREE_KINDS.find((k) => k.label === q.doc);
  if (!kind) return null;
  const name = typeof q.name === "string" && q.name.length <= 1000 && !nameError(q.name) ? cleanName(q.name) : "";
  return { doc: kind.label, name };
}

export function complaintTypeParam(v: unknown, door: Door): ComplaintType | null {
  return DOOR_TYPES[door].find((t) => t === v) ?? null;
}
