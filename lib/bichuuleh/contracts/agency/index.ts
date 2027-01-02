import { agent } from "@/lib/bichuuleh/contracts/agency/agent";
import { broker } from "@/lib/bichuuleh/contracts/agency/broker";
import { commission } from "@/lib/bichuuleh/contracts/agency/commission";
import { mandate } from "@/lib/bichuuleh/contracts/agency/mandate";
import { trust } from "@/lib/bichuuleh/contracts/agency/trust";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const agency: ContractDef[] = [broker, mandate, agent, commission, trust];
