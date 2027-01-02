import { isCheckKey, type CheckKey } from "@/lib/geree/check/kinds";
import { APARTMENT } from "@/lib/geree/check/topics/apartment";
import { APPRENTICE } from "@/lib/geree/check/topics/apprentice";
import { BROKER } from "@/lib/geree/check/topics/broker";
import { CHANGE } from "@/lib/geree/check/topics/change";
import { CLINIC } from "@/lib/geree/check/topics/clinic";
import { DIVORCE } from "@/lib/geree/check/topics/divorce";
import { EMPLOYMENT } from "@/lib/geree/check/topics/employment";
import { FRANCHISE } from "@/lib/geree/check/topics/franchise";
import { FREEUSE } from "@/lib/geree/check/topics/freeuse";
import { GOODS } from "@/lib/geree/check/topics/goods";
import { HIRE } from "@/lib/geree/check/topics/hire";
import { HIREWORK } from "@/lib/geree/check/topics/hirework";
import { HOA } from "@/lib/geree/check/topics/hoa";
import { INSURANCE } from "@/lib/geree/check/topics/insurance";
import { INVEST } from "@/lib/geree/check/topics/invest";
import { LANDRIGHT } from "@/lib/geree/check/topics/landright";
import { LEASING } from "@/lib/geree/check/topics/leasing";
import { LICENCE } from "@/lib/geree/check/topics/licence";
import { LOAN } from "@/lib/geree/check/topics/loan";
import { MANDATE } from "@/lib/geree/check/topics/mandate";
import { MARITAL } from "@/lib/geree/check/topics/marital";
import { MATERIAL } from "@/lib/geree/check/topics/material";
import { NDA } from "@/lib/geree/check/topics/nda";
import { NONCOMPETE } from "@/lib/geree/check/topics/noncompete";
import { PARTNERSHIP } from "@/lib/geree/check/topics/partnership";
import { PAWN } from "@/lib/geree/check/topics/pawn";
import { PLEDGE } from "@/lib/geree/check/topics/pledge";
import { PROPERTY } from "@/lib/geree/check/topics/property";
import { RENTAL } from "@/lib/geree/check/topics/rental";
import { REPAY } from "@/lib/geree/check/topics/repay";
import { SCHOOL } from "@/lib/geree/check/topics/school";
import { SERVICE } from "@/lib/geree/check/topics/service";
import { SETTLEMENT } from "@/lib/geree/check/topics/settlement";
import { STORAGE } from "@/lib/geree/check/topics/storage";
import { SUPPLY } from "@/lib/geree/check/topics/supply";
import { SURETY } from "@/lib/geree/check/topics/surety";
import { TELECOM } from "@/lib/geree/check/topics/telecom";
import { TENDER } from "@/lib/geree/check/topics/tender";
import { TOUR } from "@/lib/geree/check/topics/tour";
import { TRANSPORT } from "@/lib/geree/check/topics/transport";
import { VEHICLE } from "@/lib/geree/check/topics/vehicle";
import { WORK } from "@/lib/geree/check/topics/work";
import type { CheckDef } from "@/lib/geree/check/types";
import { checkRulesOf } from "@/lib/geree/options";
import type { ContractType } from "@/lib/geree/types";

export const OTHER: CheckDef = { key: "other", what: "Any contract that fits none of the other kinds.", topics: [], before: [] };

export const CHECK_DEFS: readonly CheckDef[] = [
  RENTAL, GOODS, SUPPLY, FREEUSE, HIRE, STORAGE, CLINIC, SCHOOL,
  TOUR, TRANSPORT, BROKER, MANDATE, PLEDGE, REPAY, SURETY, INVEST,
  PARTNERSHIP, FRANCHISE, LICENCE, NDA, DIVORCE, MARITAL, APPRENTICE, NONCOMPETE,
  CHANGE, HOA, SETTLEMENT, TENDER, APARTMENT, LANDRIGHT, PROPERTY, LEASING,
  LOAN, PAWN, EMPLOYMENT, HIREWORK, MATERIAL, SERVICE, VEHICLE, WORK,
  INSURANCE, TELECOM, OTHER,
];
const BY_KEY = new Map<CheckKey, CheckDef>(CHECK_DEFS.map((d) => [d.key, d]));

export const checkDefByKey = (key: string): CheckDef | undefined => (isCheckKey(key) ? BY_KEY.get(key) : undefined);
/** Хүний сонгосон нэр, төрлөөр. Жагсаалтад байхгүй, эсвэл дүрэм нь бичигдээгүй бол OTHER */
export const checkDef = (type: ContractType, name?: string): CheckDef => checkDefByKey(checkRulesOf(type, name)) ?? OTHER;
