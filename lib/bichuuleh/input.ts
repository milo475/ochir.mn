import { z } from "zod";
import { cleanAnswers, ownWordsError, visibleIn, withoutBlank } from "@/lib/bichuuleh/questions";
import { contractDef } from "@/lib/bichuuleh/defs";
import { DRAFT_TYPES, type Answers, type DraftInput, type DraftQuestion, type DraftType, type OwnStep } from "@/lib/bichuuleh/types";
import { cleanName, nameError } from "@/lib/pick";

/** Маягт, сервер хоёулаа энэ дүрмээр шалгана. Хувийн мэдээлэл (Details) энд орохгүй. Асуулт, хариултын нийтлэг дүрэм нь questions.ts-д */
export { BLANK, answerError, cleanAnswers, normalizeDraftAnswer, withoutBlank } from "@/lib/bichuuleh/questions";

export const SITUATION_MAX = 2000;
/** Хуучин `free` бичигт бүх зүйл хүний өөрийн үгээс гарна */
export const FREE_SITUATION = [60, 6000] as const;
/** «Өөрийн үгээр» алхам. Гэрээнд заавал биш: мөр бүр үгчлэн «Нэмэлт нөхцөл» болно */
export const ownStep = (type: DraftType): OwnStep =>
  contractDef(type).own ?? {
    label: "Өөр юу тохирсон бэ?",
    help: "Дээрх асуултад ороогүй тохиролцоогоо энгийн үгээр бичээрэй. Мөр бүр таны бичсэнээр, тусдаа заалт болж гэрээнд орно. Байхгүй бол алгасаарай.",
    min: type === "free" ? FREE_SITUATION[0] : 0,
    max: type === "free" ? FREE_SITUATION[1] : SITUATION_MAX,
  };
export const situationMax = (type: DraftType): number => ownStep(type).max;
export const visibleDraftQuestions = (type: DraftType, a: Answers): DraftQuestion[] => visibleIn(contractDef(type).questions, a);
export const situationError = (s: string, type: DraftType): string | null => ownWordsError(s, ownStep(type));

export const draftInputZ = z
  .object({
    v: z.literal(1),
    type: z.enum(DRAFT_TYPES),
    answers: z.record(z.string().max(2000)),
    name: z.string().max(1000).default("").transform(cleanName),
    situation: z.string().default("").transform((s) => s.replace(/\r\n?/g, "\n").trim()),
  })
  .transform((v, ctx): DraftInput => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    const clean = cleanAnswers(contractDef(v.type).questions, v.answers);
    if ("message" in clean) {
      fail(clean.id, `«${clean.label}» ${clean.message}`);
      return z.NEVER;
    }
    const { answers } = clean;
    const cross = contractDef(v.type).check(withoutBlank(answers));
    if (cross) {
      fail(cross.id, cross.message);
      return z.NEVER;
    }
    const s = situationError(v.situation, v.type);
    if (s) {
      fail("situation", s);
      return z.NEVER;
    }
    const name = v.type === "free" || contractDef(v.type).named ? v.name : "";
    const n = nameError(name);
    if (n) {
      fail(v.type === "free" ? "doc" : "name", n);
      return z.NEVER;
    }
    return { v: 1, type: v.type, answers, ...(name ? { name } : {}), situation: v.situation };
  });

export const draftInputError = (e: z.ZodError): string => {
  const i = e.issues[0];
  return i?.code === "custom" && i.message ? i.message : "Маягтаа шалгаад дахин илгээнэ үү";
};
