import { copyright } from "@/lib/bichuuleh/contracts/business/copyright";
import { founders } from "@/lib/bichuuleh/contracts/business/founders";
import { franchise } from "@/lib/bichuuleh/contracts/business/franchise";
import { invest } from "@/lib/bichuuleh/contracts/business/invest";
import { mou } from "@/lib/bichuuleh/contracts/business/mou";
import { nda } from "@/lib/bichuuleh/contracts/business/nda";
import { partnership } from "@/lib/bichuuleh/contracts/business/partnership";
import { shareholders } from "@/lib/bichuuleh/contracts/business/shareholders";
import { shares } from "@/lib/bichuuleh/contracts/business/shares";
import { trademark } from "@/lib/bichuuleh/contracts/business/trademark";
import type { ContractDef } from "@/lib/bichuuleh/types";

export const business: ContractDef[] = [nda, partnership, mou, founders, shareholders, shares, invest, franchise, trademark, copyright];
