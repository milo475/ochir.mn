import { fitArticles, NO_LAW, OFF_TOPIC, verifyAnswer, type ChatAi, type Past } from "@/lib/chat/ai";
import { PER_ACCOUNT, PER_GUEST } from "@/lib/chat/config";
import type { ChatStore } from "@/lib/chat/store";
import type { ChatAnswer, ChatTurn } from "@/lib/chat/types";
import { spentOf } from "@/lib/geree/ai";
import type { ArticleTitle } from "@/lib/geree/store";
import { newCheckId } from "@/lib/geree/token";
import type { LawArticleData, Usage } from "@/lib/geree/types";
import { addUsage, ZERO_USAGE } from "@/lib/geree/usage";
import { takeTurn } from "@/lib/stats/daily";
import { bumpSafe, type StatsStore } from "@/lib/stats/stats";
import { maskIds } from "@/lib/zaalt/clause";

export interface ChatDeps {
  ai: ChatAi;
  store: ChatStore;
  titles(): Promise<ArticleTitle[]>;
  /** Хүчинтэй заалтуудаар, өгсөн дарааллаар */
  articles(ids: string[]): Promise<LawArticleData[]>;
  stats: StatsStore;
  dailyCap: number;
  now(): Date;
  log(line: string): void;
}
export type Asked =
  | { ok: true; turn: ChatTurn; left: number; /** Хадгалсан яриа; бүртгэлгүй, эсвэл хадгалж чадаагүй бол null */ thread: string | null }
  | { ok: false; reason: "person" | "full" | "failed" | "gone" };

/** AI-д өгөх өмнөх асуулт хариултын тоо */
export const HISTORY = 3;
/** Хоёр дуудлагад нийт; хуудас үүнээс удаан хүлээхгүй */
const TIMEOUT_MS = 90_000;
const HISTORY_CHARS = 2000;
const TITLE_CHARS = 80;

export const toPast = (t: ChatTurn): Past => ({ question: t.question, answer: [t.answer.text, ...t.answer.steps, t.answer.ask].filter(Boolean).join("\n") });
const recent = (h: Past[]) => h.slice(-HISTORY).map((p) => ({ question: p.question.slice(0, HISTORY_CHARS), answer: p.answer.slice(0, HISTORY_CHARS) }));

export interface Ask {
  text: string;
  ip: string;
  accountId: string | null;
  /** Үргэлжлүүлж буй хадгалсан яриа (нэвтэрсэн хүн) */
  thread: string | null;
  /** Хөтчөөс ирсэн өмнөх яриа (бүртгэлгүй хүн; серверт хадгалагдаагүй) */
  history: Past[];
}

export async function askChat(d: ChatDeps, i: Ask): Promise<Asked> {
  const at = d.now();
  const question = maskIds(i.text);
  const me = i.accountId;
  const saved = me && i.thread ? await d.store.turns(i.thread, me) : null;
  if (me && i.thread && !saved) return { ok: false, reason: "gone" };
  const turn = await takeTurn(d.stats, { service: "chat", who: me ? `a:${me}` : `ip:${i.ip}`, perPerson: me ? PER_ACCOUNT : PER_GUEST, cap: d.dailyCap, at });
  if (!turn.ok) return turn;

  let usage: Usage = ZERO_USAGE;
  let answer: ChatAnswer | null;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const history = recent(saved ? saved.map(toPast) : i.history);
    const titles = await d.titles();
    if (!titles.length) throw new Error("LawLibraryEmpty");
    const picked = await d.ai.pick({ question, history, titles, signal });
    usage = addUsage(usage, picked.usage);
    const known = new Set(titles.map((t) => t.id));
    const ids = [...new Set(picked.data.articleIds)].filter((id) => known.has(id));
    const articles = picked.data.legal && ids.length ? fitArticles(await d.articles(ids)) : [];
    if (!picked.data.legal) answer = OFF_TOPIC;
    else if (!articles.length) answer = NO_LAW;
    else {
      const r = await d.ai.answer({ question, history, articles, signal });
      usage = addUsage(usage, r.usage);
      // Зөвхөн тоо: яагаад «хууль алга» гэснийг ойлгоход, асуултын агуулгагүй
      d.log(`[chat] articles=${articles.length} covered=${r.data.covered} refs=${r.data.lawRefs.length}`);
      answer = verifyAnswer(r.data, articles, [question, ...history.map((h) => h.question)].join("\n"));
    }
    if (!answer) throw new Error("ChatNothingLeft");
  } catch (e) {
    d.log(cost(addUsage(usage, spentOf(e))));
    d.log(`[chat] ${e instanceof Error ? (e.message === "ChatNothingLeft" || e.message === "LawLibraryEmpty" ? e.message : e.name) : "error"}`);
    turn.refund();
    return { ok: false, reason: "failed" };
  }
  d.log(cost(usage));
  await bumpSafe(d.stats, "chat:done", at);
  const done: ChatTurn = { question, answer };
  return { ok: true, turn: done, left: turn.left(), thread: me ? await keep(d, me, i.thread, done) : null };
}

const cost = (u: Usage) => `[chat] in=${u.inputTokens} out=${u.outputTokens}${u.costUsd === undefined ? "" : ` $${u.costUsd.toFixed(3)}`}`;

/** Хадгалж чадаагүй ч гарсан хариуг хүнд өгнө */
async function keep(d: ChatDeps, accountId: string, thread: string | null, t: ChatTurn): Promise<string | null> {
  const now = d.now();
  try {
    const id = thread ?? newCheckId();
    if (!thread) {
      const line = t.question.replace(/\s+/g, " ").trim();
      await d.store.create({ id, accountId, title: line.length > TITLE_CHARS ? `${line.slice(0, TITLE_CHARS - 1).trimEnd()}…` : line, now });
    }
    return (await d.store.addTurn(id, accountId, { ...t, id: newCheckId(), now })) ? id : null;
  } catch (e) {
    d.log(`[chat] keep ${e instanceof Error ? e.name : "error"}`);
    return null;
  }
}
