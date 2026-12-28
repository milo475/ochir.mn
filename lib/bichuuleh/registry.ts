import { loan } from "@/lib/bichuuleh/contracts/loan";
import { DRAFT_TYPES, type ContractDef, type DraftType } from "@/lib/bichuuleh/types";

/** Гэрээний төрлүүд. Шинэ төрөл: contracts/<нэр>.ts бичээд энд, DRAFT_TYPES-д нэмнэ — маягт, төлбөр, PDF, админ нийтлэг */
const DEFS: Record<DraftType, ContractDef> = { loan };

export const contractDef = (t: DraftType): ContractDef => DEFS[t];
export const CONTRACTS: ContractDef[] = DRAFT_TYPES.map((t) => DEFS[t]);

/** Хуулийн санд байх ёстой зүйлс — дутуу бол шинэ захиалга авахгүй */
export const requiredDraftIds = (): string[] => [...new Set(CONTRACTS.flatMap((d) => d.articles))];
