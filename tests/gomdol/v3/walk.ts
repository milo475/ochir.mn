import { claim } from "@/lib/bichuuleh/papers/claim";
import { commission } from "@/lib/bichuuleh/papers/commission";
import { demand } from "@/lib/bichuuleh/papers/demand";
import { flowOf } from "@/lib/gomdol/v3/flow";
import type { Walkable } from "../../bichuuleh/walk";

/** Гомдлын багцын нэгтгэсэн асуултуудаар явахад (tests/bichuuleh/walk.ts) */
export function flowDef(key: string): Walkable {
  const f = flowOf(key)!;
  return { type: "claim", questions: f.questions, sample: { ...claim.sample, ...demand.sample, ...commission.sample }, own: f.own, check: f.check };
}
