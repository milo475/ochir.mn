import { loan } from "@/lib/bichuuleh/contracts/loan";
import { free } from "@/lib/bichuuleh/free/def";
import { rental } from "@/lib/bichuuleh/contracts/rental";
import { vehicle } from "@/lib/bichuuleh/contracts/vehicle";
import { work } from "@/lib/bichuuleh/contracts/work";
import { DRAFT_TYPES, type ContractDef, type DraftType } from "@/lib/bichuuleh/types";

/** Гэрээний төрлүүд. Шинэ төрөл: contracts/<нэр>.ts бичээд энд, DRAFT_TYPES-д нэмнэ — маягт, төлбөр, PDF, админ нийтлэг */
const DEFS: Record<DraftType, ContractDef> = { loan, rental, vehicle, work, free };

export const contractDef = (t: DraftType): ContractDef => DEFS[t];
/** Үндсэн заалтыг нь код бичдэг төрлүүд */
export const CONTRACTS: ContractDef[] = DRAFT_TYPES.filter((t) => t !== "free").map((t) => DEFS[t]);
/** Маягтад сонгох бүх төрөл */
export const ALL_TYPES: ContractDef[] = DRAFT_TYPES.map((t) => DEFS[t]);

/** Хуулийн санд байх ёстой зүйлс — дутуу бол шинэ захиалга авахгүй */
export const requiredDraftIds = (): string[] => [...new Set(CONTRACTS.flatMap((d) => d.articles))];
