import type { Answers } from "@/lib/bichuuleh/types";
import { flowOf } from "@/lib/gomdol/v3/flow";
import type { ComplaintInputV3 } from "@/lib/gomdol/v3/types";
import { samples } from "../../bichuuleh/walk";
import { flowDef } from "./walk";

/** Нэг маргааны бүрэн бөглөгдсөн маягт: анхдагч нь зээлсэн мөнгө. Үр нь тогтмол тул үргэлж ижил; `answers` нь жишээ хариултаас ялна */
export function flow(kind = "lent", answers: Answers = {}): ComplaintInputV3 {
  const x = samples(flowDef(kind), 1)[0]!;
  return { v: 3, door: "none", kind, name: flowOf(kind)!.kind.option, answers: { ...x.answers, ...answers }, situation: "Найздаа мөнгө зээлсэн ч хэлсэн өдрөө буцааж өгөөгүй, утсаа авахаа больсон." };
}
