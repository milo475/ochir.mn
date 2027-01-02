import { amend } from "@/lib/bichuuleh/contracts/change/amend";
import { compensation } from "@/lib/bichuuleh/contracts/change/compensation";
import { general } from "@/lib/bichuuleh/contracts/change/general";
import { settlement } from "@/lib/bichuuleh/contracts/change/settlement";
import { terminate } from "@/lib/bichuuleh/contracts/change/terminate";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const change: ContractDef[] = [amend, terminate, settlement, compensation, general];
