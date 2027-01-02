import { appeal } from "@/lib/bichuuleh/papers/appeal";
import { claim } from "@/lib/bichuuleh/papers/claim";
import { complaint } from "@/lib/bichuuleh/papers/complaint";
import { demand } from "@/lib/bichuuleh/papers/demand";
import { notice } from "@/lib/bichuuleh/papers/notice";
import { paper } from "@/lib/bichuuleh/papers/paper";
import { petition } from "@/lib/bichuuleh/papers/petition";
import { poa } from "@/lib/bichuuleh/papers/poa";
import { receipt } from "@/lib/bichuuleh/papers/receipt";
import { reply } from "@/lib/bichuuleh/papers/reply";
import { travel_consent } from "@/lib/bichuuleh/papers/travel-consent";
import { will } from "@/lib/bichuuleh/papers/will";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const papers: ContractDef[] = [claim, demand, complaint, petition, reply, appeal, poa, will, notice, receipt, travel_consent, paper];
