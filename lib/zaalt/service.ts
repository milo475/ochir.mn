import { spentOf } from "@/lib/geree/ai";
import type { CheckKey } from "@/lib/geree/check/kinds";
import type { Usage } from "@/lib/geree/types";
import type { Library } from "@/lib/laws/library";
import { takeTurn } from "@/lib/stats/daily";
import { bumpSafe, type StatsStore } from "@/lib/stats/stats";
import { PER_IP } from "@/lib/zaalt/config";
import { readClause, type ClauseAi, type ClauseAnswer } from "@/lib/zaalt/clause";

export interface ClauseDeps {
  ai: ClauseAi;
  library: Library;
  stats: StatsStore;
  dailyCap: number;
  now: () => Date;
  log: (line: string) => void;
}
export type ClauseResult = { ok: true; answer: ClauseAnswer; left: number } | { ok: false; reason: "person" | "full" | "failed" };

export async function checkClause(d: ClauseDeps, i: { ip: string; key: CheckKey; text: string }): Promise<ClauseResult> {
  const at = d.now();
  const turn = await takeTurn(d.stats, { service: "zaalt", who: i.ip, perPerson: PER_IP, cap: d.dailyCap, at });
  if (!turn.ok) return turn;
  const cost = (u: Usage) => d.log(`[zaalt] ${i.key} in=${u.inputTokens} out=${u.outputTokens}${u.costUsd === undefined ? "" : ` $${u.costUsd.toFixed(3)}`}`);
  try {
    const { answer, usage } = await readClause(d, i.key, i.text);
    cost(usage);
    await bumpSafe(d.stats, "zaalt:done", at);
    return { ok: true, answer, left: turn.left() };
  } catch (e) {
    cost(spentOf(e));
    d.log(`[zaalt] ${e instanceof Error ? e.name : "error"}`);
    turn.refund();
    return { ok: false, reason: "failed" };
  }
}
