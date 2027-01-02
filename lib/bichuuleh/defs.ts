import type { ContractDef, DraftType } from "@/lib/bichuuleh/types";

/**
 * Гэрээ, бичгийн тодорхойлолтын сан. Сервер бүгдийг нэг дор бүртгэнэ (registry.ts); хөтөч зөвхөн сонгосон төрлийн
 * бүлгийг татаж бүртгэнэ (load.ts) — бүх заалт нэг дор очвол утсан дээр 5 МБ болдог.
 */
const DEFS = new Map<DraftType, ContractDef>();

export const addDefs = (defs: readonly ContractDef[]): void => {
  for (const d of defs) DEFS.set(d.type, d);
};
export const hasDef = (t: DraftType): boolean => DEFS.has(t);

export function contractDef(t: DraftType): ContractDef {
  const d = DEFS.get(t);
  if (!d) throw new Error(`Бүртгэгдээгүй төрөл: ${t}`);
  return d;
}
