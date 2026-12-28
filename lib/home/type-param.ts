import { DRAFT_TYPES, type DraftType } from "@/lib/bichuuleh/types";
import { isContractType, type ContractType } from "@/lib/geree/types";
import { DOOR_TYPES, type ComplaintType, type Door } from "@/lib/gomdol/types";

/** `?type=` — нүүрний дүрстэй товчноос ирсэн төрөл. Тухайн маягтад байхгүй утгыг үл тооно. */
export type TypeQuery = Promise<{ type?: string | string[] }>;

export function contractTypeParam(v: unknown): ContractType | null {
  return isContractType(v) ? v : null;
}

export function draftTypeParam(v: unknown): DraftType | null {
  return DRAFT_TYPES.find((t) => t === v) ?? null;
}

export function complaintTypeParam(v: unknown, door: Door): ComplaintType | null {
  return DOOR_TYPES[door].find((t) => t === v) ?? null;
}
