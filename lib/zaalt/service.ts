import { spentOf } from "@/lib/geree/ai";
import type { ContractType, LawArticleData, Usage } from "@/lib/geree/types";
import { takeTurn } from "@/lib/stats/daily";
import { bumpSafe, type StatsStore } from "@/lib/stats/stats";
import { PER_IP } from "@/lib/zaalt/config";
import { verifyClause, type ClauseAi, type ClauseAnswer } from "@/lib/zaalt/clause";

export interface ClauseDeps {
  ai: ClauseAi;
  articles: (type: ContractType) => Promise<LawArticleData[]>;
  stats: StatsStore;
  dailyCap: number;
  now: () => Date;
  log: (line: string) => void;
}
export type ClauseResult = { ok: true; answer: ClauseAnswer; left: number } | { ok: false; reason: "person" | "full" | "not_clause" | "failed" };

export async function checkClause(d: ClauseDeps, i: { ip: string; type: ContractType; text: string }): Promise<ClauseResult> {
  const at = d.now();
  const turn = await takeTurn(d.stats, { service: "zaalt", who: i.ip, perPerson: PER_IP, cap: d.dailyCap, at });
  if (!turn.ok) return turn;
  const cost = (u: Usage) => d.log(`[zaalt] ${i.type} in=${u.inputTokens} out=${u.outputTokens}${u.costUsd === undefined ? "" : ` $${u.costUsd.toFixed(3)}`}`);
  try {
    const articles = await d.articles(i.type);
    const { raw, usage } = await d.ai.check({ type: i.type, text: i.text, articles });
    cost(usage);
    const answer = verifyClause(raw, articles);
    if (!answer) return { ok: false, reason: raw.isClause ? "failed" : "not_clause" };
    await bumpSafe(d.stats, "zaalt:done", at);
    return { ok: true, answer, left: turn.left() };
  } catch (e) {
    cost(spentOf(e));
    d.log(`[zaalt] ${e instanceof Error ? e.name : "error"}`);
    turn.refund();
    return { ok: false, reason: "failed" };
  }
}
