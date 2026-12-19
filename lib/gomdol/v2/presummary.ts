import type { Door } from "@/lib/gomdol/types";
import { courtsFor, type District } from "@/lib/gomdol/v2/courts";
import { courtFeeMnt } from "@/lib/gomdol/v2/fee";
import { MONEY_DEMANDS, claimValueMnt, type ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import { evidenceFor } from "@/lib/gomdol/v2/questions";
import { splitList } from "@/lib/gomdol/v2/verify";

/** Төлсний дараа бичиг гарах хугацаа (12/19 хэмжилт: «Гэрээ хийсэн» гэрээ уншина) */
export const WAIT_MINUTES: Record<Door, string> = { none: "2–4", signed: "2–5" };

export type PreSummary = {
  valueMnt: number | null;
  nonMoney: boolean;
  feeMnt: number | null;
  labor: boolean;
  laborWhere: string | null;
  courts: { civil: string; simplified: string | null } | null;
  district: District;
  evidence: string[];
  docs: string[];
  minutes: string;
};

function laborWhere(input: ComplaintInputV2): string {
  const c = input.answers.commission;
  if (c === "Байгаа") return "Ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комисс";
  if (c === "Байхгүй") {
    const where = input.party.district === "other" ? "Сум, дүүргийн" : `${input.party.district} дүүргийн`;
    return `${where} хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо`;
  }
  return "Ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комисс, комиссгүй бол сум, дүүргийн хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороо";
}

/**
 * Төлөхөөс өмнөх үнэгүй товч дүн — бүгд кодоор (AI-гүй), бичгүүдийн тооцоотой ижил функцаар:
 * нэхэмжлэлийн үнэ (ИХШХШТХ 63.1), хураамж (Улсын тэмдэгтийн хураамжийн тухай 7.1.1), харьяалах шүүх.
 */
export function preSummary(input: ComplaintInputV2): PreSummary {
  const labor = input.type === "employment";
  const valueMnt = claimValueMnt(input);
  const known = evidenceFor(input.type, input.door);
  return {
    valueMnt,
    nonMoney: input.demands.some((d) => !MONEY_DEMANDS.includes(d.id)),
    feeMnt: labor || valueMnt === null ? null : courtFeeMnt(valueMnt),
    labor,
    laborWhere: labor ? laborWhere(input) : null,
    courts: labor ? null : courtsFor(input.party.district),
    district: input.party.district,
    evidence: [...input.evidence.filter((e) => known.includes(e)), ...splitList(input.evidenceOther)],
    docs: ["Тайлан", "Шаардлага", labor ? "Өргөдөл" : "Нэхэмжлэл"],
    minutes: WAIT_MINUTES[input.door],
  };
}
