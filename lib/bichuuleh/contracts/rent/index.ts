import { bizlease } from "@/lib/bichuuleh/contracts/rent/bizlease";
import { carrent } from "@/lib/bichuuleh/contracts/rent/carrent";
import { equiprent } from "@/lib/bichuuleh/contracts/rent/equiprent";
import { freeuse } from "@/lib/bichuuleh/contracts/rent/freeuse";
import { landlease } from "@/lib/bichuuleh/contracts/rent/landlease";
import { lease } from "@/lib/bichuuleh/contracts/rent/lease";
import { sublease } from "@/lib/bichuuleh/contracts/rent/sublease";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const rent: ContractDef[] = [lease, sublease, carrent, equiprent, landlease, bizlease, freeuse];
