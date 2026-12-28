import { spentOf } from "@/lib/geree/ai";
import type { ContractType, LawArticleData, Usage } from "@/lib/geree/types";
import { bumpSafe, statDay, type StatsStore } from "@/lib/stats/stats";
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

/** Хаяг → өнөөдөр хэдэн удаа. Зөвхөн санах ойд, өдөр солигдоход арилна; хаяг хаана ч бичигдэхгүй */
interface Today {
  day: string;
  byIp: Map<string, number>;
  /** Энэ процессын эхлүүлсэн — тоолуур бичигдэхээс өмнөх давхцлыг барина */
  asked: number;
}
const todays = new WeakMap<StatsStore, Today>();

export async function checkClause(d: ClauseDeps, i: { ip: string; type: ContractType; text: string }): Promise<ClauseResult> {
  const at = d.now();
  const day = statDay(at);
  let t = todays.get(d.stats);
  if (!t || t.day !== day) todays.set(d.stats, (t = { day, byIp: new Map(), asked: 0 }));
  const mine = t.byIp.get(i.ip) ?? 0;
  if (mine >= PER_IP) return { ok: false, reason: "person" };
  // Сервер дахин ассан ч өдрийн хязгаар хэвээр: тоог сангаас. Уншиж чадахгүй бол алдаа — хязгааргүй нээхгүй
  t.byIp.set(i.ip, mine + 1);
  t.asked += 1;
  const giveBack = () => {
    t.asked -= 1;
    t.byIp.set(i.ip, Math.max(0, (t.byIp.get(i.ip) ?? 1) - 1));
  };
  try {
    const saved = (await d.stats.range(day, day)).find((r) => r.key === "zaalt:asked")?.count ?? 0;
    if (Math.max(saved + 1, t.asked) > d.dailyCap) {
      giveBack();
      await bumpSafe(d.stats, "zaalt:full", at);
      return { ok: false, reason: "full" };
    }
    await d.stats.bump("zaalt:asked", day);
  } catch {
    giveBack();
    return { ok: false, reason: "failed" };
  }
  const cost = (u: Usage) => d.log(`[zaalt] ${i.type} in=${u.inputTokens} out=${u.outputTokens}${u.costUsd === undefined ? "" : ` $${u.costUsd.toFixed(3)}`}`);
  try {
    const articles = await d.articles(i.type);
    const { raw, usage } = await d.ai.check({ type: i.type, text: i.text, articles });
    cost(usage);
    const answer = verifyClause(raw, articles);
    if (!answer) return { ok: false, reason: raw.isClause ? "failed" : "not_clause" };
    await bumpSafe(d.stats, "zaalt:done", at);
    return { ok: true, answer, left: Math.max(0, PER_IP - (t.byIp.get(i.ip) ?? 0)) };
  } catch (e) {
    cost(spentOf(e));
    d.log(`[zaalt] ${e instanceof Error ? e.name : "error"}`);
    // Хүний буруу биш — түүний оролдлогыг буцаана, нийт хязгаар хэвээр
    t.byIp.set(i.ip, Math.max(0, (t.byIp.get(i.ip) ?? 1) - 1));
    return { ok: false, reason: "failed" };
  }
}
