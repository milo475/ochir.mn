import { z } from "zod";
import { numbersIn } from "@/lib/gomdol/verify";
import { COMPLAINT_TYPES, DEMANDS, DEMANDS_FOR, DOOR_TYPES, DOORS, type ComplaintType, type Demand } from "@/lib/gomdol/types";
import { UB_DISTRICTS } from "@/lib/gomdol/v2/courts";
import { parseMoney } from "@/lib/gomdol/v2/money";
import { cleanName, nameError } from "@/lib/pick";
import { CONTRACT_QUESTIONS, LIMITS_V2, QUESTIONS, UNKNOWN, YES_NO, evidenceFor, visibleQuestions, type Question } from "@/lib/gomdol/v2/questions";

/**
 * Гомдол v2-ийн серверт илгээх оролт. Хувийн мэдээлэл (нэр, регистр, хаяг, утас) энд БАЙХГҮЙ — zod үл мэдэгдэх
 * түлхүүрийг хасна. Асуултын хариуг асуултын багцаар шалгаж, далд асуултын хариуг хаяна, мөнгийг цифр болгоно.
 */

/** Мөнгөн дүн байж болох шаардлага (нэхэмжлэлийн үнэ — 63.1.1, 63.1.3) */
export const MONEY_DEMANDS: Demand[] = ["refund", "pay", "compensation", "discount", "other"];

const clean = (s: string) => s.replace(/\r\n?/g, "\n").trim();
const text = (max: number) => z.string().transform(clean).pipe(z.string().max(max));

/** «450 000₮», «450,000», «450.000 төгрөг» → 450000; таних боломжгүй бол null */
export { parseMoney };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Хариуг асуултын төрлөөр шалгаж, хэвшүүлнэ; алдаатай бол null */
export function normalizeAnswer(qn: Question, raw: string): string | null {
  const v = clean(raw);
  // Сонголтын жагсаалтад «Мэдэхгүй» байж болно (комисс, гэрээ, баталгаа) — жагсаалтаар шалгана
  if (qn.kind === "choice" || qn.kind === "yesno") return (qn.options ?? YES_NO).includes(v) ? v : null;
  // Заавал биш асуултад «Мэдэхгүй» гэж бичсэнийг ч хүлээн авна
  if (v === UNKNOWN) return qn.unknownAllowed || !qn.required ? UNKNOWN : null;
  switch (qn.kind) {
    case "date":
      return DATE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) ? v : null;
    case "money": {
      const n = parseMoney(v);
      return n === null ? null : String(n);
    }
    case "text":
      return v.length <= LIMITS_V2.text ? v : null;
    case "long":
      return v.length <= LIMITS_V2.long ? v : null;
  }
}

export const DISTRICTS = [...UB_DISTRICTS, "other"] as const;

export const complaintInputV2Z = z
  .object({
    v: z.literal(2),
    type: z.enum(COMPLAINT_TYPES),
    door: z.enum(DOORS).default("none"),
    /** Асуудлын нэр: жагсаалтаас сонгосон эсвэл өөрийнх нь бичсэн */
    name: z.string().max(1000).default("").transform(cleanName),
    party: z.object({
      name: text(200).pipe(z.string().min(2)),
      kind: z.enum(["org", "person"]),
      district: z.enum(DISTRICTS),
      address: text(300).default(""),
      regNo: text(20).default(""),
      phone: text(30).default(""),
    }),
    answers: z.record(z.string().max(LIMITS_V2.long + 50)),
    evidence: z.array(z.string().max(100)).max(20).default([]),
    evidenceOther: text(500).default(""),
    demands: z
      .array(z.object({ id: z.enum(DEMANDS), amount: z.number().int().min(0).max(1e12).nullable() }))
      .max(DEMANDS.length),
    demandOther: text(300).default(""),
    extra: text(LIMITS_V2.long).default(""),
    followUps: z.array(z.object({ q: text(300).pipe(z.string().min(1)), a: text(1000) })).max(5).default([]),
  })
  .superRefine((v, ctx) => {
    const bad = nameError(v.name);
    if (bad) ctx.addIssue({ code: "custom", path: ["name"], message: bad });
    if (!DOOR_TYPES[v.door].includes(v.type)) {
      ctx.addIssue({ code: "custom", path: ["type"], message: "door" });
      return;
    }
    const visible = visibleQuestions(v.type, v.answers, v.door);
    for (const qn of visible) {
      const raw = v.answers[qn.id] ?? "";
      if (!clean(raw)) {
        if (qn.required) ctx.addIssue({ code: "custom", path: ["answers", qn.id], message: "required" });
        continue;
      }
      // Заавал асуултад «Мэдэхгүй» зөвшөөрөгдөөгүй бол «хариулна уу»
      if (normalizeAnswer(qn, raw) === null) ctx.addIssue({ code: "custom", path: ["answers", qn.id], message: clean(raw) === UNKNOWN ? "required" : "format" });
    }
    if (!v.demands.length) ctx.addIssue({ code: "custom", path: ["demands"], message: "empty" });
    const ids = v.demands.map((d) => d.id);
    if (new Set(ids).size !== ids.length || ids.some((d) => !DEMANDS_FOR[v.type].includes(d))) ctx.addIssue({ code: "custom", path: ["demands"], message: "type" });
    if (ids.includes("other") && !v.demandOther) ctx.addIssue({ code: "custom", path: ["demandOther"], message: "empty" });
    if (v.evidence.some((e) => !evidenceFor(v.type, v.door).includes(e))) ctx.addIssue({ code: "custom", path: ["evidence"], message: "list" });
  })
  .transform(({ name, ...v }) => {
    const answers: Record<string, string> = {};
    for (const qn of visibleQuestions(v.type, v.answers, v.door)) {
      const raw = v.answers[qn.id] ?? "";
      const n = clean(raw) ? normalizeAnswer(qn, raw) : null;
      if (n !== null) answers[qn.id] = n;
    }
    return { ...v, ...(name ? { name } : {}), answers, evidence: [...new Set(v.evidence)] };
  });

export type ComplaintInputV2 = Omit<z.output<typeof complaintInputV2Z>, "name"> & { name?: string };
export type ComplaintInputV2Raw = z.input<typeof complaintInputV2Z>;

const STEP_ERROR: Record<string, string> = {
  type: "Асуудлын төрлөө сонгоно уу",
  party: "Хэнтэй маргаантай байгаагаа (нэр, хаяг) бөглөнө үү",
  demands: "Юу хүсч байгаагаа сонгоно уу",
  demandOther: "«Бусад» шаардлагаа бичнэ үү (300 хүртэл тэмдэгт)",
  evidence: "Нотлох баримтаа жагсаалтаас сонгоно уу",
  evidenceOther: "Бусад баримтын жагсаалт хэт урт байна (500 хүртэл тэмдэгт)",
  extra: "Нэмэлт тайлбар хэт урт байна (1500 хүртэл тэмдэгт)",
  followUps: "Нэмэлт асуултын хариугаа шалгана уу",
};

/** zod алдааг нэг ойлгомжтой өгүүлбэр болгоно (асуултын нэрийг хэлнэ) */
export function inputErrorV2(e: z.ZodError, type?: ComplaintType): string {
  const issue = e.issues[0];
  const [step, id] = (issue?.path ?? []).map(String);
  if (step === "answers" && id) {
    const qn = type ? [...CONTRACT_QUESTIONS, ...QUESTIONS[type]].find((x) => x.id === id) : undefined;
    const what = qn ? `«${qn.label}»` : "Асуулт";
    return issue?.message === "format" ? `${what} — хариултын хэлбэр буруу байна` : `${what} асуултад хариулна уу`;
  }
  if (step === "name" && issue?.code === "custom") return issue.message;
  return STEP_ERROR[step ?? ""] ?? "Маягтаа шалгаад дахин илгээнэ үү";
}

/**
 * AI-ийн бичвэрт зөвшөөрөх тоонууд: хүний бүх хариулт, дүн, тайлбараас. «2026-11-03» → 2026, 11, 03, 3
 * (AI «3-ны» гэж бичиж болно), эхний тэггүй хувилбар.
 */
export function allowedNumbers(input: ComplaintInputV2): Set<string> {
  const parts = [
    input.name ?? "",
    input.party.name,
    input.party.address,
    input.party.regNo,
    input.party.phone,
    ...Object.values(input.answers),
    input.evidenceOther,
    input.demandOther,
    input.extra,
    ...input.demands.map((d) => (d.amount === null ? "" : String(d.amount))),
    ...input.followUps.flatMap((f) => [f.q, f.a]),
  ];
  const out = new Set<string>();
  for (const n of numbersIn(parts.join("\n"))) {
    out.add(n);
    if (/^0\d+$/.test(n)) out.add(n.replace(/^0+/, ""));
  }
  return out;
}

/** Нэхэмжлэлийн үнэ — мөнгөн шаардлагын нийлбэр (ИХШХШТХ 63.1.1, 63.1.3); дүнгүй бол null */
export function claimValueMnt(input: ComplaintInputV2): number | null {
  const amounts = input.demands.filter((d) => MONEY_DEMANDS.includes(d.id) && d.amount !== null && d.amount > 0).map((d) => d.amount!);
  return amounts.length ? amounts.reduce((a, b) => a + b, 0) : null;
}
