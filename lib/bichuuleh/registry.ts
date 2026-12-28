import { loan } from "@/lib/bichuuleh/contracts/loan";
import { rental } from "@/lib/bichuuleh/contracts/rental";
import { vehicle } from "@/lib/bichuuleh/contracts/vehicle";
import { work } from "@/lib/bichuuleh/contracts/work";
import { DRAFT_TYPES, type ContractDef, type DraftType } from "@/lib/bichuuleh/types";

/** Гэрээний төрлүүд. Шинэ төрөл: contracts/<нэр>.ts бичээд энд, DRAFT_TYPES-д нэмнэ — маягт, төлбөр, PDF, админ нийтлэг */
const DEFS: Record<DraftType, ContractDef> = { loan, rental, vehicle, work };

export const contractDef = (t: DraftType): ContractDef => DEFS[t];
export const CONTRACTS: ContractDef[] = DRAFT_TYPES.map((t) => DEFS[t]);

/** Хуулийн санд байх ёстой зүйлс — дутуу бол шинэ захиалга авахгүй */
export const requiredDraftIds = (): string[] => [...new Set(CONTRACTS.flatMap((d) => d.articles))];
