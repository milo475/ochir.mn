import { construction } from "@/lib/bichuuleh/contracts/service/construction";
import { design } from "@/lib/bichuuleh/contracts/service/design";
import { service as serviceContract } from "@/lib/bichuuleh/contracts/service/service";
import { software } from "@/lib/bichuuleh/contracts/service/software";
import { storage } from "@/lib/bichuuleh/contracts/service/storage";
import { tour } from "@/lib/bichuuleh/contracts/service/tour";
import { transport } from "@/lib/bichuuleh/contracts/service/transport";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const service: ContractDef[] = [serviceContract, construction, design, software, storage, transport, tour];
