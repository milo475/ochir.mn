import { apprentice } from "@/lib/bichuuleh/contracts/labour/apprentice";
import { collective } from "@/lib/bichuuleh/contracts/labour/collective";
import { employment } from "@/lib/bichuuleh/contracts/labour/employment";
import { herder } from "@/lib/bichuuleh/contracts/labour/herder";
import { hire } from "@/lib/bichuuleh/contracts/labour/hire";
import { household } from "@/lib/bichuuleh/contracts/labour/household";
import { labour_supply } from "@/lib/bichuuleh/contracts/labour/labour-supply";
import { liability } from "@/lib/bichuuleh/contracts/labour/liability";
import { noncompete } from "@/lib/bichuuleh/contracts/labour/noncompete";
import { training } from "@/lib/bichuuleh/contracts/labour/training";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const labour: ContractDef[] = [employment, household, herder, apprentice, hire, liability, training, noncompete, labour_supply, collective];
