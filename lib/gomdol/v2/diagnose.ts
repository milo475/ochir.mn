import { verifyLawRefs } from "@/lib/geree/verify";
import type { LawArticleData } from "@/lib/geree/types";
import { hasArticleNumber } from "@/lib/gomdol/verify";
import type { RawDraftV2 } from "@/lib/gomdol/v2/prompts";

type Ref = { articleId: string; paragraph?: string; quote?: string };

/**
 * Админы туршилтын (test) гомдлын AI ноорогт хуулийн ишлэл бүр яагаад үлдсэн/хасагдсаныг лог-д бичих мөрүүд.
 * Хуулийн текстийн хэсэг, заалтын id-г л бичнэ — хүний хариулт, нэр, дүн орохгүй.
 *   OK · NO_ARTICLE (AI-д өгөөгүй зүйл) · NO_PARAGRAPH (тийм хэсэг алга) · NO_QUOTE (ишлэл хоосон) ·
 *   QUOTE (ишлэл хэсгийн текстэд олдоогүй) · CLAIM_NUMBER (тайлбарт заалтын дугаар бичсэн)
 */
export function diagnoseDraft(draft: RawDraftV2, articles: LawArticleData[]): string[] {
  const map = new Map(articles.map((a) => [a.id, a]));
  const status = (r: Ref): string => {
    const a = map.get(r.articleId);
    if (!a) return "NO_ARTICLE";
    if (r.paragraph && !a.paragraphs.some((p) => p.num === r.paragraph)) return "NO_PARAGRAPH";
    if (!r.quote?.trim()) return "NO_QUOTE";
    return verifyLawRefs([r], map, { lawRefs: 0 }).length ? "OK" : "QUOTE";
  };
  const line = (where: string, r: Ref, extra = "") =>
    `${where} ${r.articleId} ¶${r.paragraph ?? "-"} ${status(r)}${extra} «${(r.quote ?? "").replace(/\s+/g, " ").slice(0, 60)}»`;
  const terms = draft.contract?.terms ?? [];
  return [
    ...draft.legal.map((l) => line("legal", l.lawRef, hasArticleNumber(l.claim) ? " CLAIM_NUMBER" : "")),
    ...draft.escalation.map((e) => line("escalation", e.lawRef)),
    ...(draft.contract?.conflicts ?? []).map((c) => line(`conflict ${c.segmentId}`, c.lawRef)),
    `contract terms ${draft.contract ? terms.length : "none"}${terms.length ? `: ${terms.map((t) => t.segmentId).join(",")}` : ""}`,
  ];
}
