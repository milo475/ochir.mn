import { barter } from "@/lib/bichuuleh/contracts/sell/barter";
import { bizsale } from "@/lib/bichuuleh/contracts/sell/bizsale";
import { gift } from "@/lib/bichuuleh/contracts/sell/gift";
import { landright } from "@/lib/bichuuleh/contracts/sell/landright";
import { preorder } from "@/lib/bichuuleh/contracts/sell/preorder";
import { property } from "@/lib/bichuuleh/contracts/sell/property";
import { sale } from "@/lib/bichuuleh/contracts/sell/sale";
import { supply } from "@/lib/bichuuleh/contracts/sell/supply";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const sell: ContractDef[] = [sale, preorder, supply, gift, barter, property, landright, bizsale];
