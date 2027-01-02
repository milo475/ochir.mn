import { z } from "zod";
import { cleanAnswers, ownWordsError, withoutBlank } from "@/lib/bichuuleh/questions";
import type { Answers } from "@/lib/bichuuleh/types";
import { DOORS, isV2Input, isV3Input, type ComplaintInputAny, type ComplaintType } from "@/lib/gomdol/types";
import { flowOf } from "@/lib/gomdol/v3/flow";
import type { ComplaintInputV3 } from "@/lib/gomdol/v3/types";
import { cleanName, nameError } from "@/lib/pick";

/** Маягт, сервер хоёулаа энэ дүрмээр шалгана */
export const complaintInputV3Z = z
  .object({
    v: z.literal(3),
    door: z.enum(DOORS).default("none"),
    kind: z.string().max(40),
    name: z.string().max(1000).default("").transform(cleanName),
    answers: z.record(z.string().max(2000)),
    situation: z.string().default("").transform((s) => s.replace(/\r\n?/g, "\n").trim()),
  })
  .transform((v, ctx): ComplaintInputV3 => {
    const fail = (path: string, message: string) => {
      ctx.addIssue({ code: "custom", path: [path], message });
      return z.NEVER;
    };
    const flow = flowOf(v.kind);
    if (!flow) return fail("kind", "Асуудлаа сонгоно уу.");
    const bad = nameError(v.name);
    if (bad) return fail("name", bad);
    const clean = cleanAnswers(flow.questions, v.answers);
    if ("message" in clean) return fail(clean.id, `«${clean.label}» ${clean.message}`);
    const cross = flow.check(withoutBlank(clean.answers));
    if (cross) return fail(cross.id, cross.message);
    const own = ownWordsError(v.situation, flow.own);
    if (own) return fail("situation", own);
    return { v: 3, door: v.door, kind: v.kind, name: v.name || flow.kind.option, answers: clean.answers, situation: v.situation };
  });

export const inputErrorV3 = (e: z.ZodError): string => {
  const i = e.issues[0];
  return i?.code === "custom" && i.message ? i.message : "Маягтаа шалгаад дахин илгээнэ үү";
};

/** Захиалгын `type` багана: админ, тоо, төстэй шүүхийн хэрэг хайхад */
export const typeOf = (kind: string, a: Answers): ComplaintType => flowOf(kind)?.kind.type?.((id) => a[id] ?? "") ?? "other";

/** Хуучин маягтад өөрийн үгээр бичсэн түүх нь: шинэ маягтад дахин бичүүлэхгүй */
export const oldStory = (i: ComplaintInputAny | null): string =>
  !i || isV3Input(i) ? "" : isV2Input(i) ? [...Object.values(i.answers).filter((a) => a.length > 60), i.extra].filter(Boolean).join("\n\n") : i.facts;
