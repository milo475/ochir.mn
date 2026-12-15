import "server-only";
import { anthropicClient, jsonCaller, type AnthropicLike } from "@/lib/geree/ai";
import { articleBlocks } from "@/lib/geree/prompts";
import type { LawArticleData, Usage } from "@/lib/geree/types";
import { DRAFT_SCHEMA, WRITE_SYSTEM, draftZ, writeTask } from "@/lib/gomdol/prompts";
import { DEMAND_LABEL, type ComplaintInput, type RawDraft } from "@/lib/gomdol/types";

/** `signal` — гомдол устгагдвал ажиллаж буй дуудлагыг тасална */
export interface GomdolAi {
  write(i: { input: ComplaintInput; articles: LawArticleData[]; today: string; signal?: AbortSignal }): Promise<{ draft: RawDraft; usage: Usage }>;
}

/** Opus 5.5-д thinking үргэлж асаалттай — max_tokens түүнийг ч багтаана */
const MAX_TOKENS = 24_000;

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
  const base: GomdolAi = {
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
  return { ...base, ...script };
}
