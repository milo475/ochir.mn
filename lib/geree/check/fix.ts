import { z } from "zod";
import { isCheckKey } from "@/lib/geree/check/kinds";
import { addClause, correct, setAside } from "@/lib/geree/check/read";
import type { CheckReport, Reading, Side, Topic } from "@/lib/geree/check/types";

/** Хүн тайлангийнхаа уншилтыг засах, байдлаа хэлэх. AI оролцохгүй: засвар бүрийн дараа дүрэм шууд дахин ажиллана */
const values = z.record(z.string().max(40)).refine((v) => Object.keys(v).length <= 12);
const id = z.string().max(12);
const topic = z.string().max(40);

export const fixZ = z.discriminatedUnion("act", [
  /** Уншсан утгыг засах, батлах */
  z.object({ act: z.literal("clause"), id, values }),
  /** Заалт энэ сэдэвт хамаагүй */
  z.object({ act: z.literal("aside"), id, on: z.boolean() }),
  /** AI олоогүй заалтыг өөрөө оруулах */
  z.object({ act: z.literal("add"), topic, values }),
  /** «Гэрээнд минь байгаа» */
  z.object({ act: z.literal("here"), topic, on: z.boolean() }),
  z.object({ act: z.literal("side"), side: z.enum(["a", "b"]) }),
  z.object({ act: z.literal("org"), org: z.boolean().nullable() }),
  /** Өөр төрлийн дүрмээр дахин шалгуулах: энэ нь л AI-аар шинээр уншуулна */
  z.object({ act: z.literal("rules"), key: z.string().refine(isCheckKey) }),
]);
export type Fix = z.output<typeof fixZ>;
export type InstantFix = Exclude<Fix, { act: "rules" }>;

export interface Fixed {
  reading: Reading;
  side: Side;
  askSide: boolean;
  org: boolean | null;
}
/** Засвар орсны дараах байдал; боломжгүй засвар бол null */
export function applyFix(r: CheckReport, topics: readonly Topic[], f: InstantFix): Fixed | null {
  const same = { reading: r.reading, side: r.side, askSide: r.askSide, org: r.org };
  const read = (reading: Reading | null) => reading && { ...same, reading };
  switch (f.act) {
    case "clause":
      return read(correct(r.reading, topics, f.id, f.values));
    case "aside":
      return read(setAside(r.reading, f.id, f.on));
    case "add":
      return read(addClause(r.reading, topics, f.topic, f.values));
    case "here": {
      if (!topics.some((t) => t.id === f.topic)) return null;
      const rest = r.reading.here.filter((t) => t !== f.topic);
      return read({ ...r.reading, here: f.on ? [...rest, f.topic] : rest });
    }
    case "side":
      return { ...same, side: f.side, askSide: false };
    case "org":
      return { ...same, org: f.org };
  }
}
