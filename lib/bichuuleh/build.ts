import { compose, contextOf, notesOf, refsIn, type ContractModel, type Made } from "@/lib/bichuuleh/compose";
import { contractDef } from "@/lib/bichuuleh/defs";
import { EMPTY_DETAILS, type BuildContext, type Details, type DraftInput } from "@/lib/bichuuleh/types";

/** Гэрээ бичүүлэх хэсгийн угсралт: төрлөөр нь тодорхойлолтыг олно. Угсрагч өөрөө compose.ts-д */
export { buildFree, contractText, hasBlanks, headingOf, type ClauseModel, type ContractModel, type Made, type SignatureModel } from "@/lib/bichuuleh/compose";

export const buildContract = (input: DraftInput, made: Made | null = null, details: Details = EMPTY_DETAILS): ContractModel => compose(contractDef(input.type), input, made, details);
export const contractNotes = (input: DraftInput) => notesOf(contractDef(input.type), input);
export const context = (input: DraftInput, details: Details = EMPTY_DETAILS): BuildContext => contextOf(contractDef(input.type), input, details);
/** Энэ бичгийн бүх эшлэл: заалт, анхааруулга */
export const citesOf = (input: DraftInput): string[] => refsIn(contractDef(input.type), input);
