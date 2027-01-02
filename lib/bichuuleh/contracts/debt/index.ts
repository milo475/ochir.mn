import { assign } from "@/lib/bichuuleh/contracts/debt/assign";
import { debt_transfer } from "@/lib/bichuuleh/contracts/debt/debt-transfer";
import { netting } from "@/lib/bichuuleh/contracts/debt/netting";
import { pledge } from "@/lib/bichuuleh/contracts/debt/pledge";
import { repay } from "@/lib/bichuuleh/contracts/debt/repay";
import { surety } from "@/lib/bichuuleh/contracts/debt/surety";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const debt: ContractDef[] = [pledge, surety, repay, debt_transfer, assign, netting];
