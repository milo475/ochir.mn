import "server-only";
import { anthropicClient, jsonCaller, type AnthropicLike } from "@/lib/geree/ai";
import { articleBlocks } from "@/lib/geree/prompts";
import type { LawArticleData, Segment, Usage } from "@/lib/geree/types";
import { DRAFT_SCHEMA, WRITE_SYSTEM, draftZ, writeTask } from "@/lib/gomdol/prompts";
import { DEMAND_LABEL, type ComplaintInput, type RawDraft } from "@/lib/gomdol/types";
import type { ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import { CONTRACT_RULES, DRAFT_V2C_SCHEMA, DRAFT_V2_SCHEMA, WRITE_V2_SYSTEM, draftV2cZ, draftV2Z, writeTaskV2, type RawDraftV2 } from "@/lib/gomdol/v2/prompts";
import { UNKNOWN, visibleQuestions } from "@/lib/gomdol/v2/questions";

/** `signal` — гомдол устгагдвал ажиллаж буй дуудлагыг тасална */
export interface GomdolAi {
  write(i: { input: ComplaintInput; articles: LawArticleData[]; today: string; signal?: AbortSignal }): Promise<{ draft: RawDraft; usage: Usage }>;
  /** v2: тайлан + шаардлага + нэхэмжлэл (өргөдөл) нэг дуудлагаар; `segments` — гэрээ хийсэн хаалганы гэрээ */
  writeV2(i: { input: ComplaintInputV2; articles: LawArticleData[]; today: string; segments?: Segment[]; signal?: AbortSignal }): Promise<{ draft: RawDraftV2; usage: Usage }>;
}

/** Opus 5.5-д thinking үргэлж асаалттай — max_tokens түүнийг ч багтаана */
const MAX_TOKENS = 24_000;
/** v2 нь 3 бичгийн агуулга — урт гаралт */
const MAX_TOKENS_V2 = 32_000;

export function anthropicGomdolAi(o: { apiKey: string; model: string; client?: AnthropicLike }): GomdolAi {
  const callJson = jsonCaller(o.client ?? anthropicClient(o.apiKey), o.model);
  return {
    async write(i) {
      const r = await callJson({
        system: WRITE_SYSTEM,
        content: [
          { type: "text", text: `Laws:\n\n${articleBlocks(i.articles)}`, cache_control: { type: "ephemeral" } },
          { type: "text", text: writeTask(i.input, i.today) },
        ],
        schema: DRAFT_SCHEMA,
        zod: draftZ,
        maxTokens: MAX_TOKENS,
        effort: "high",
        // ok=true атлаа баримтгүй бол хэлбэр алдсан — нэг удаа дахин
        check: (v) => (v.ok && !v.facts.length ? "no_facts" : null),
        signal: i.signal,
      });
      return { draft: r.data, usage: r.usage };
    },
    async writeV2(i) {
      const contract = i.input.door === "signed" && !!i.segments?.length;
      const r = await callJson({
        system: contract ? `${WRITE_V2_SYSTEM}\n\n${CONTRACT_RULES}` : WRITE_V2_SYSTEM,
        content: [
          { type: "text", text: `Laws:\n\n${articleBlocks(i.articles)}`, cache_control: { type: "ephemeral" } },
          { type: "text", text: writeTaskV2(i.input, i.today, contract ? i.segments : undefined) },
        ],
        schema: contract ? DRAFT_V2C_SCHEMA : DRAFT_V2_SCHEMA,
        zod: contract ? draftV2cZ : draftV2Z,
        maxTokens: MAX_TOKENS_V2,
        effort: "high",
        check: (v) => (v.ok && (!v.facts.length || !v.claim.demands.length) ? "no_facts" : null),
        signal: i.signal,
      });
      return { draft: r.data, usage: r.usage };
    },
  };
}

// ───────────────────────── Локал/тестийн fake ─────────────────────────

const ZERO: Usage = { inputTokens: 0, outputTokens: 0 };

/** Үгийн заагаар (эхнээс нь) тасдах */
function words(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return sp > 20 ? cut.slice(0, sp) : cut;
}

/**
 * Локал туршилт: хэрэглэгчийн текстээс ноорог хийнэ. «ТЕСТ_БОЛОХГҮЙ» гэж бичвэл ok=false (засуулах урсгал).
 * Анхны боломжит хуулийн хэсгээс жинхэнэ ишлэл, «Хариу ирэхгүй бол»-д тухайн хэсгийн эхний 2 үгийг хэрэглэнэ.
 */
export function fakeGomdolAi(script: Partial<GomdolAi> = {}): GomdolAi {
  const base: Omit<GomdolAi, "writeV2"> = {
    async write({ input, articles }) {
      if (input.facts.includes("ТЕСТ_БОЛОХГҮЙ")) {
        return {
          draft: {
            ok: false,
            reason: "Юу болсныг тодорхой бичнэ үү: хэзээ, юу, хэдэн төгрөг.",
            docTitle: "ГОМДОЛ",
            addressee: "",
            subject: "",
            facts: [],
            legal: [],
            demands: [],
            deadlineDays: 10,
            escalation: [],
            missingInfo: [],
          },
          usage: ZERO,
        };
      }
      const withPara = articles.filter((a) => a.paragraphs.some((p) => p.num && p.text.split(/\s+/).length >= 4));
      const legalArt = withPara.find((a) => a.id === "IH-232") ?? withPara[0];
      const legalPara = legalArt?.paragraphs.find((p) => p.num && p.text.split(/\s+/).length >= 4);
      const escArt = withPara.find((a) => a !== legalArt);
      const escPara = escArt?.paragraphs.find((p) => p.num);
      return {
        draft: {
          ok: true,
          reason: "",
          docTitle: input.demands.some((d) => d !== "other") ? "ШААРДЛАГА" : "ГОМДОЛ",
          addressee: `${input.recipient}-ийн удирдлагад`,
          subject: input.demands.some((d) => d !== "other") ? "Шаардлага хүргүүлэх тухай" : "Гомдол гаргах тухай",
          facts: [`Би ${words(input.facts, 400)}`, "Баримтын дугаар: [баримтын дугаар]."],
          legal:
            legalArt && legalPara
              ? [{ claim: "Энэ заалт миний нөхцөл байдалд хамаарна.", lawRef: { articleId: legalArt.id, paragraph: legalPara.num, quote: words(legalPara.text, 60) } }]
              : [],
          demands: input.demands.map((d) => (d === "other" ? input.demandOther : `Би ${DEMAND_LABEL[d].toLowerCase()} хүсэлтэй байна.`)),
          deadlineDays: 10,
          escalation:
            escArt && escPara
              ? [
                  {
                    body: escPara.text.split(/\s+/).slice(0, 2).join(" ").replace(/[.,;:]$/, ""),
                    note: "Хариу ирэхгүй бол хандана.",
                    lawRef: { articleId: escArt.id, paragraph: escPara.num, quote: words(escPara.text, 50) },
                  },
                ]
              : [],
          missingInfo: ["Төлбөрийн баримтын дугаар"],
        },
        usage: ZERO,
      };
    },
  };
  return { ...base, writeV2: fakeWriteV2, ...script };
}

/** Локал туршилт v2: хариултаас ноорог; «ТЕСТ_БОЛОХГҮЙ» → ok=false; «Мэдэхгүй» хариулт бүрд нэмэлт асуулт */
async function fakeWriteV2({ input, articles, segments }: Parameters<GomdolAi["writeV2"]>[0]): Promise<{ draft: RawDraftV2; usage: Usage }> {
  const problem = input.answers.problem ?? input.answers.eventWhat ?? "";
  const empty: RawDraftV2 = {
    ok: false,
    reason: "Юу болсныг тодорхой бичнэ үү: хэзээ, юу, хэдэн төгрөг.",
    summary: "",
    keyPoints: [],
    timeline: [],
    facts: [],
    legal: [],
    letter: { docTitle: "ГОМДОЛ", addressee: "", subject: "", demands: [], deadlineDays: 10 },
    claim: { subject: "", demands: [] },
    evidence: { have: [], missing: [] },
    escalation: [],
    followUps: [],
    missingInfo: [],
  };
  if (problem.includes("ТЕСТ_БОЛОХГҮЙ")) return { draft: empty, usage: ZERO };
  const withPara = articles.filter((a) => a.paragraphs.some((p) => p.num && p.text.split(/\s+/).length >= 4));
  const legalArt = withPara[0];
  const legalPara = legalArt?.paragraphs.find((p) => p.num && p.text.split(/\s+/).length >= 4);
  const escArt = withPara.find((a) => a !== legalArt);
  const escPara = escArt?.paragraphs.find((p) => p.num);
  const qs = visibleQuestions(input.type, input.answers, input.door);
  const dated = qs.filter((q) => q.kind === "date" && input.answers[q.id] && input.answers[q.id] !== UNKNOWN);
  const demand = (d: ComplaintInputV2["demands"][number]) => (d.id === "other" ? input.demandOther : DEMAND_LABEL[d.id].toLowerCase());
  const amount = (d: ComplaintInputV2["demands"][number]) => (d.amount !== null ? ` ${d.amount} төгрөг` : "");
  return {
    draft: {
      ...empty,
      ok: true,
      reason: "",
      summary: `Би ${input.party.name}-тай маргаантай байна. ${words(problem, 200)}`,
      keyPoints: input.evidence.length ? [`Танд ${input.evidence[0]} байгаа нь чухал.`] : ["Нотлох баримтаа цуглуулна уу."],
      timeline: dated.map((q) => ({ date: input.answers[q.id]!, text: q.label.replace(/\?$/, "") })),
      facts: [`Би ${words(problem, 400)}`, "Баримтын дугаар: [баримтын дугаар]."],
      legal: legalArt && legalPara ? [{ claim: "Энэ заалт миний нөхцөл байдалд хамаарна.", lawRef: { articleId: legalArt.id, paragraph: legalPara.num, quote: words(legalPara.text, 60) } }] : [],
      letter: {
        docTitle: "ШААРДЛАГА",
        addressee: `${input.party.name}-д`,
        subject: "Шаардлага хүргүүлэх тухай",
        demands: input.demands.map((d) => `Би ${demand(d)}${amount(d)} хүсэлтэй байна.`),
        deadlineDays: 10,
      },
      claim: {
        subject: input.type === "employment" ? "Хөдөлмөрийн эрхийн маргааныг урьдчилан шийдвэрлүүлэх тухай" : "Төлбөр гаргуулах тухай",
        demands: input.demands.map((d) => `Хариуцагч ${input.party.name}-аас${amount(d)} ${demand(d)}`),
      },
      evidence: {
        have: input.evidence.map((item) => ({ item, proves: "Болсон явдлыг нотолно." })),
        missing: [{ item: "Дансны хуулга", where: "Банкнаас" }],
      },
      escalation: escArt && escPara ? [{ body: escPara.text.split(/\s+/).slice(0, 2).join(" ").replace(/[.,;:]$/, ""), note: "Хариу ирэхгүй бол хандана.", lawRef: { articleId: escArt.id, paragraph: escPara.num, quote: words(escPara.text, 50) } }] : [],
      followUps: qs.filter((q) => input.answers[q.id] === UNKNOWN).slice(0, 5).map((q) => q.label),
      missingInfo: ["Төлбөрийн баримтын дугаар"],
      ...(input.door === "signed" && segments?.length ? { contract: fakeContract(segments, problem, legalArt, legalPara) } : {}),
    },
    usage: ZERO,
  };
}

/** Хаалга 2-ын локал туршилт: 5+ үгтэй эхний сегментийг иш татна; «ТЕСТ_ЗӨРЧИЛ» бол хоёр дахь сегментийг зөрчил гэнэ */
function fakeContract(segments: Segment[], problem: string, art?: LawArticleData, para?: LawArticleData["paragraphs"][number]): NonNullable<RawDraftV2["contract"]> {
  const usable = segments.filter((x) => x.text.split(/\s+/).length >= 6);
  const quote = (x: Segment) => x.text.replace(/^\s*\d+(?:\.\d+)*[.)]\s*/, "").split(/\s+/).slice(0, 6).join(" ");
  const terms = usable.slice(0, 2).map((x) => ({ segmentId: x.id, quote: quote(x), meaning: "Энэ заалтаар талууд үүргээ тохирсон." }));
  const bad = usable[1] ?? usable[0];
  const conflicts =
    problem.includes("ТЕСТ_ЗӨРЧИЛ") && bad && art && para
      ? [{ segmentId: bad.id, quote: quote(bad), why: "Энэ заалт хуульд нийцэхгүй байж болзошгүй.", lawRef: { articleId: art.id, paragraph: para.num, quote: words(para.text, 60) } }]
      : [];
  return { terms, conflicts };
}
