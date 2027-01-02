import { care } from "@/lib/bichuuleh/contracts/family/care";
import { child_support } from "@/lib/bichuuleh/contracts/family/child-support";
import { division } from "@/lib/bichuuleh/contracts/family/division";
import { divorce } from "@/lib/bichuuleh/contracts/family/divorce";
import { inheritance } from "@/lib/bichuuleh/contracts/family/inheritance";
import { marital } from "@/lib/bichuuleh/contracts/family/marital";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const family: ContractDef[] = [marital, divorce, child_support, division, inheritance, care];
