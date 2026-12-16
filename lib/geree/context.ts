import { z } from "zod";
import type { ContractType } from "@/lib/geree/types";

/**
 * «Гэрээ хийх гэж байна» (хаалга 1, 2026-12-16): шалгахаас өмнөх 4 асуулт — хэнтэй, хүн аль тал нь, гэрээний дүн,
 * юунд санаа зовж байна. Бүгд заавал биш; AI шинжилгээг тэр рүү төвлөрүүлнэ, өөрчлөлтийн саналын хүлээн авагч болно.
 */

export interface CheckContext {
  party: string;
  partyKind: "org" | "person" | "";
  side: string;
  amountMnt: number | null;
  worry: string;
}

export const CONTEXT_LIMITS = { party: 200, side: 60, worry: 1000 } as const;

export const checkContextZ = z.object({
  party: z.string().trim().max(CONTEXT_LIMITS.party).default(""),
  partyKind: z.enum(["org", "person", ""]).default(""),
  side: z.string().trim().max(CONTEXT_LIMITS.side).default(""),
  amountMnt: z.number().int().min(0).max(1e13).nullable().default(null),
  worry: z.string().trim().max(CONTEXT_LIMITS.worry).default(""),
});

export const isEmptyContext = (c: CheckContext): boolean => !c.party && !c.side && c.amountMnt === null && !c.worry;

/** Гэрээний төрөл бүрт хүний тал (сонголт); «Бусад»-д чөлөөтэй бичнэ */
export const CONTRACT_SIDES: Record<ContractType, readonly string[]> = {
  apartment: ["Худалдан авагч (захиалагч)", "Барилгын компани"],
  property: ["Худалдан авагч", "Худалдагч"],
  rental: ["Түрээслэгч", "Түрээслүүлэгч"],
  loan: ["Зээлдэгч", "Зээлдүүлэгч"],
  employment: ["Ажилтан", "Ажил олгогч"],
  vehicle: ["Худалдан авагч", "Худалдагч"],
  work: ["Захиалагч", "Гүйцэтгэгч"],
  service: ["Үйлчлүүлэгч", "Үйлчилгээ үзүүлэгч"],
  insurance: ["Даатгуулагч", "Даатгагч"],
  telecom: ["Хэрэглэгч", "Үйлчилгээ үзүүлэгч"],
  other: [],
};
