import { z } from "zod";
import { contractDef } from "@/lib/bichuuleh/registry";
import { DRAFT_TYPES, type Answers, type DraftInput, type DraftQuestion, type DraftType } from "@/lib/bichuuleh/types";
import { parseMoney } from "@/lib/gomdol/v2/money";

/** Маягт, сервер хоёулаа энэ дүрмээр шалгана. Хувийн мэдээлэл (Details) энд орохгүй */

/** Хүн одоо мэдэхгүй бол: гэрээнд гараар бөглөх зураас үлдэнэ */
export const BLANK = "Хоосон үлдээх";
export const SITUATION_MAX = 2000;
/** Дурын сэдвийн бичигт бүх зүйл хүний өөрийн үгээс гарна */
export const FREE_SITUATION = [60, 6000] as const;
export const situationMax = (type: DraftType): number => (type === "free" ? FREE_SITUATION[1] : SITUATION_MAX);
const MAX_MONEY = 100_000_000_000;

export const visibleDraftQuestions = (type: DraftType, a: Answers): DraftQuestion[] => {
  const all = contractDef(type).questions;
  const shown = new Set<string>();
  // Далд асуултын хуучин хариу дараагийн асуултыг гаргахгүй
  return all.filter((q) => {
    const ok = (q.showIf ?? []).every((s) => shown.has(s.id) && s.is.includes(a[s.id] ?? ""));
    if (ok) shown.add(q.id);
    return ok;
  });
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
function validDate(v: string): boolean {
  if (!DATE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  const y = Number(v.slice(0, 4));
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && y >= 2000 && y <= 2100;
}

/** Хариуг хэвшүүлнэ; буруу бол null */
export function normalizeDraftAnswer(q: DraftQuestion, raw: string): string | null {
  const v = raw.trim();
  if (v === BLANK) return q.blankAllowed ? BLANK : null;
  switch (q.kind) {
    case "choice":
    case "yesno":
      return (q.options ?? []).includes(v) ? v : null;
    case "date":
      return validDate(v) ? v : null;
    case "money": {
      const n = parseMoney(v);
      return n !== null && n >= 1000 && n <= MAX_MONEY ? String(n) : null;
    }
    case "count": {
      const n = /^\d{1,4}$/.test(v) ? Number(v) : NaN;
      return n >= (q.min ?? 1) && n <= (q.max ?? 9999) ? String(n) : null;
    }
    case "percent": {
      const t = v.replace(/%|хувь/giu, "").trim().replace(",", ".");
      const n = /^\d{1,3}(\.\d{1,3})?$/.test(t) ? Number(t) : NaN;
      return n >= (q.min ?? 0) && n <= (q.max ?? 100) ? String(n) : null;
    }
  }
}

const FORMAT_ERROR: Record<DraftQuestion["kind"], (q: DraftQuestion) => string> = {
  choice: () => "Хариултаа нэг сонгоорой.",
  yesno: () => "Хариултаа нэг сонгоорой.",
  date: () => "Огноогоо шалгаарай.",
  money: () => "Дүнгээ төгрөгөөр, тоогоор бичээрэй (ж: 5 000 000).",
  count: (q) => `${q.min}–${q.max} хооронд бүхэл тоо бичээрэй.`,
  percent: (q) => `${String(q.min).replace(".", ",")}–${String(q.max).replace(".", ",")} хооронд хувиар бичээрэй.`,
};

/** Нэг асуултын алдаа; зөв бол null */
export function answerError(q: DraftQuestion, raw: string | undefined): string | null {
  if (!raw?.trim()) return q.blankAllowed ? `Хариултаа бичээрэй. Одоо мэдэхгүй бол «${BLANK}» гэж дараарай.` : "Энэ асуултад хариулаад үргэлжлүүлээрэй.";
  const v = normalizeDraftAnswer(q, raw);
  if (v === null) return FORMAT_ERROR[q.kind](q);
  return q.stop && v === q.stop.is ? q.stop.message : null;
}

/** Регистр (УБ90010112), утас, данс (9–12 орон), и-мэйл — серверт, AI-д явуулах ёсгүй */
const PRIVATE = [/(?<![\p{L}\p{N}])[А-ЯЁӨҮ]{2}\s?\d{8}(?!\d)/iu, /(?<!\d)[5-9]\d{3}[\s-]?\d{4}(?![\d\s]*(?:төг|₮))(?!\d)/iu, /(?<!\d)\d{9,12}(?!\d)(?!\s*(?:төг|₮))/iu, /\S+@\S+\.\S+/u];
export const situationError = (s: string, type: DraftType): string | null =>
  s.length > situationMax(type)
    ? `Тайлбараа ${situationMax(type)} тэмдэгтэд багтаагаарай.`
    : type === "free" && s.trim().length < FREE_SITUATION[0]
      ? "Юу болсон, юу хүсэж байгаагаа арай дэлгэрэнгүй бичээрэй. Бичгийг зөвхөн таны хэлснээр бичнэ."
      : PRIVATE.some((r) => r.test(s))
      ? "Энд регистр, утас, данс, и-мэйлгүйгээр бичээрэй. Нэр, хаяг, утас, дансаа гэрээ бэлэн болсны дараа өөрийн төхөөрөмж дээр бөглөнө."
      : null;

/** «Өөр гэрээ, бичиг»-ийн нэр. Хоосон байж болно */
export const NAME_MAX = 120;
export const cleanName = (s: string): string => s.replace(/\s+/g, " ").trim();
export const nameError = (s: string): string | null =>
  cleanName(s).length > NAME_MAX ? `Нэрийг ${NAME_MAX} тэмдэгтэд багтаагаарай. Дэлгэрэнгүйг дараагийн алхамд бичнэ.` : PRIVATE.some((r) => r.test(s)) ? "Энд регистр, утас, данс, и-мэйл бичихгүй. Зөвхөн бичгийн нэрийг бичээрэй." : null;

export const draftInputZ = z
  .object({
    v: z.literal(1),
    type: z.enum(DRAFT_TYPES),
    answers: z.record(z.string().max(200)),
    name: z.string().max(1000).default("").transform(cleanName),
    situation: z.string().default("").transform((s) => s.replace(/\r\n?/g, "\n").trim()),
  })
  .transform((v, ctx): DraftInput => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    const answers: Answers = {};
    for (const q of visibleDraftQuestions(v.type, v.answers)) {
      const e = answerError(q, v.answers[q.id]);
      if (e) {
        fail(q.id, `«${q.label}» ${e}`);
        return z.NEVER;
      }
      answers[q.id] = normalizeDraftAnswer(q, v.answers[q.id]!)!;
    }
    const plain = Object.fromEntries(Object.entries(answers).filter(([, x]) => x !== BLANK));
    const cross = contractDef(v.type).check(plain);
    if (cross) {
      fail(cross.id, cross.message);
      return z.NEVER;
    }
    const s = situationError(v.situation, v.type);
    if (s) {
      fail("situation", s);
      return z.NEVER;
    }
    const name = v.type === "free" ? v.name : "";
    const n = nameError(name);
    if (n) {
      fail("doc", n);
      return z.NEVER;
    }
    return { v: 1, type: v.type, answers, ...(name ? { name } : {}), situation: v.situation };
  });

export const draftInputError = (e: z.ZodError): string => {
  const i = e.issues[0];
  return i?.code === "custom" && i.message ? i.message : "Маягтаа шалгаад дахин илгээнэ үү";
};
