import { agency } from "@/lib/bichuuleh/contracts/agency";
import { business } from "@/lib/bichuuleh/contracts/business";
import { change } from "@/lib/bichuuleh/contracts/change";
import { debt } from "@/lib/bichuuleh/contracts/debt";
import { family } from "@/lib/bichuuleh/contracts/family";
import { labour } from "@/lib/bichuuleh/contracts/labour";
import { loan } from "@/lib/bichuuleh/contracts/loan";
import { rent } from "@/lib/bichuuleh/contracts/rent";
import { rental } from "@/lib/bichuuleh/contracts/rental";
import { sell } from "@/lib/bichuuleh/contracts/sell";
import { service } from "@/lib/bichuuleh/contracts/service";
import { vehicle } from "@/lib/bichuuleh/contracts/vehicle";
import { work } from "@/lib/bichuuleh/contracts/work";
import { free } from "@/lib/bichuuleh/free/def";
import { papers } from "@/lib/bichuuleh/papers";
import { addDefs, contractDef } from "@/lib/bichuuleh/defs";
import { DRAFT_TYPES, type ContractDef } from "@/lib/bichuuleh/types";

/**
 * Бүх гэрээ, бичиг. Шинэ төрөл: contracts/<бүлэг>/<нэр>.ts бичээд бүлгийнхээ index.ts, DRAFT_TYPES, catalog.ts-д нэмнэ —
 * маягт, төлбөр, PDF, админ, шалгалт нийтлэг; load.ts-ийн GROUP_OF-д бүлгийг нь заана. Нүүр, цэсэнд нэр л хэрэгтэй бол catalog.ts-ийг авна.
 * Энэ файл том тул зөвхөн серверт: хөтөч дээр ажилладаг код defs.ts, load.ts-ийг авна.
 */
const ALL: ContractDef[] = [loan, rental, vehicle, work, ...sell, ...rent, ...labour, ...service, ...agency, ...debt, ...business, ...family, ...change, ...papers, free];
addDefs(ALL);

export { contractDef };
/** Захиалж болох бүх төрөл, DRAFT_TYPES-ийн дарааллаар */
export const CONTRACTS: ContractDef[] = DRAFT_TYPES.filter((t) => t !== "free").map((t) => contractDef(t));
