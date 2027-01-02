import { z } from "zod";
import type { CheckKey } from "@/lib/geree/check/kinds";
import { NAME_MAX, cleanName, nameError } from "@/lib/pick";
import { CONTRACT_TYPE_LABEL, type ContractType } from "@/lib/geree/types";

/**
 * «Гэрээ хийх гэж байна» (хаалга 1, 2026-12-16): шалгахаас өмнөх асуултууд — хэнтэй, хүн аль тал нь, юунд санаа зовж байна.
 * Бүгд заавал биш. Тал, нөгөө тал хэн болох нь дүрэмд, санаа зовнил нь тайлангийн эхэнд холбогдох заалтыг гаргахад,
 * нөгөө талын нэр өөрчлөлтийн саналын хүлээн авагчид хэрэглэгдэнэ.
 */

export interface CheckContext {
  /** Гэрээний нэр: жагсаалтаас сонгосон эсвэл хүний өөрийнх нь бичсэн. Хуучин бүртгэлд байхгүй */
  kind?: string;
  party: string;
  partyKind: "org" | "person" | "";
  side: string;
  worry: string;
  /** Тайлан гарсны дараа хүний сольсон дүрмийн багц, сольсон тоо. Маягтаас авахгүй, сервер тавина */
  rules?: CheckKey;
  switched?: number;
}

export const CONTEXT_LIMITS = { kind: NAME_MAX, party: 200, side: 60, worry: 1000 } as const;

export const checkContextZ = z.object({
  kind: z
    .string()
    .max(1000)
    .optional()
    .transform((v, ctx) => {
      const e = nameError(v ?? "");
      if (e) ctx.addIssue({ code: "custom", message: e });
      return cleanName(v ?? "") || undefined;
    }),
  party: z.string().trim().max(CONTEXT_LIMITS.party).default(""),
  partyKind: z.enum(["org", "person", ""]).default(""),
  side: z.string().trim().max(CONTEXT_LIMITS.side).default(""),
  worry: z.string().trim().max(CONTEXT_LIMITS.worry).default(""),
});

/** Хүний байдлын тухай юу ч хэлээгүй (гэрээний нэр энд хамаарахгүй) */
export const noSituation = (c: CheckContext): boolean => !c.party && !c.side && !c.worry;
export const isEmptyContext = (c: CheckContext): boolean => !c.kind && noSituation(c);

/** Хүнд харуулах нэр: «Малчин ажиллуулах гэрээ», эсвэл төрлийнх нь нэр */
export const checkLabel = (c: { type: ContractType; context: CheckContext | null }): string => c.context?.kind || CONTRACT_TYPE_LABEL[c.type];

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
