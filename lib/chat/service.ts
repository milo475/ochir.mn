import { fitArticles, MAX_LAWS, OFF_TOPIC, talkAnswer, verifyAnswer, type ChatAi, type Past } from "@/lib/chat/ai";
import { FREE_DAILY, TALK_ACCOUNT, TALK_DAILY, TALK_GUEST } from "@/lib/chat/config";
import type { ChatStore } from "@/lib/chat/store";
import { HISTORY, type ChatAnswer, type ChatTurn } from "@/lib/chat/types";
import { spentOf } from "@/lib/geree/ai";
import { newCheckId } from "@/lib/geree/token";
import type { LawArticleData, Usage } from "@/lib/geree/types";
import { trimCompetence, withBasics } from "@/lib/laws/choose";
import type { Library } from "@/lib/laws/library";
import { addUsage, ZERO_USAGE } from "@/lib/geree/usage";
import { hasPass, takePass } from "@/lib/pass/service";
import type { PassStore } from "@/lib/pass/store";
import { takeTurn, type Turn } from "@/lib/stats/daily";
import { bumpSafe, type StatsStore } from "@/lib/stats/stats";
import { maskIds } from "@/lib/zaalt/clause";

export interface ChatDeps {
  ai: ChatAi;
  store: ChatStore;
  /** Мөрдөгдөж байгаа бүх хууль */
  library: Library;
  passes: PassStore;
  stats: StatsStore;
  dailyCap: number;
  now(): Date;
  log(line: string): void;
}
export type Asked =
  | { ok: true; turn: ChatTurn; /** Үлдсэн хуулийн асуулт; энгийн яриа тооцогдохгүй тул null */ left: number | null; /** Эрхээс тооцсон (өдрийн үнэгүй хэсгээс биш) */ paid: boolean; /** Хадгалсан яриа; бүртгэлгүй, эсвэл хадгалж чадаагүй бол null */ thread: string | null }
  | { ok: false; /** person — хуулийн асуултын хувийн хязгаар; talk — бүх мессежийн */ reason: "person" | "talk" | "full" | "failed" | "gone" };

/** Гурван дуудлагад нийт; хуудас үүнээс удаан хүлээхгүй */
const TIMEOUT_MS = 90_000;
const HISTORY_CHARS = 2000;
const FREE_TURN: Turn = { ok: true, left: () => Infinity, refund: () => undefined };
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
  /** Админаар нэвтэрсэн: туршилтын асуулт хязгаар, тоонд орохгүй */
  admin?: boolean;
}

export async function askChat(d: ChatDeps, i: Ask): Promise<Asked> {
  const at = d.now();
  const question = maskIds(i.text);
  const me = i.accountId;
  const saved = me && i.thread ? await d.store.turns(i.thread, me) : null;
  if (me && i.thread && !saved) return { ok: false, reason: "gone" };
  const who = me ? `a:${me}` : `ip:${i.ip}`;
  let paid: boolean;
  try {
    paid = !i.admin && !!me && (await hasPass(d.passes, me, at));
  } catch (e) {
    d.log(`[chat] pass ${e instanceof Error ? e.name : "error"}`);
    return { ok: false, reason: "failed" };
  }
  // Мессеж бүр хямд хязгаарт; үндсэн загвар дуудах хуулийн асуулт л чанга хязгаарт тооцогдоно
  const talk = i.admin ? FREE_TURN : await takeTurn(d.stats, paid ? { service: "passtalk", who, perPerson: TALK_ACCOUNT, cap: Infinity, at } : { service: "talk", who, perPerson: me ? TALK_ACCOUNT : TALK_GUEST, cap: TALK_DAILY, at });
  if (!talk.ok) return talk.reason === "person" ? { ok: false, reason: "talk" } : talk;
  let legal: { left: number; paid: boolean; refund(): unknown } | null = null;

  let usage: Usage = ZERO_USAGE;
  let answer: ChatAnswer | null;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const history = recent(saved ? saved.map(toPast) : i.history);
    const laws = await d.library.laws();
    if (!laws.length) throw new Error("LawLibraryEmpty");
    const find = async (careful: boolean) => {
      const about = await d.ai.laws({ question, history, laws, careful, signal });
      usage = addUsage(usage, about.usage);
      const { topic } = about.data;
      const chosen = topic === "legal" ? laws.filter((l) => about.data.lawCodes.includes(l.code)).slice(0, MAX_LAWS) : [];
      let articles: LawArticleData[] = [];
      if (chosen.length) {
        const titles = await d.library.titles(chosen.map((l) => l.code));
        const picked = await d.ai.pick({ question: about.data.question.trim() || question, laws: chosen, titles, careful, signal });
        usage = addUsage(usage, picked.usage);
        const known = new Set(titles.map((t) => t.id));
        articles = fitArticles(trimCompetence(await d.library.articles(withBasics([...new Set(picked.data.articleIds)].filter((id) => known.has(id))))));
      }
      return { topic, chosen, articles };
    };
    let found = await find(false);
    // Хямд загвар заримдаа юу ч сонгохгүй: «хууль алга» гэхээсээ өмнө илүү чадалтайгаар нэг удаа дахин хайна
    let careful = found.topic === "legal" && !found.articles.length;
    if (careful) found = await find(true);
    const { topic } = found;
    const said = [question, ...history.map((h) => h.question)].join("\n");
    if (topic === "other") answer = OFF_TOPIC;
    else if (!found.articles.length) {
      const noLaw = topic === "legal";
      const r = await d.ai.talk({ question, history, noLaw, signal });
      usage = addUsage(usage, r.usage);
      answer = talkAnswer(r.data.reply, noLaw, said);
    } else {
      // Төлсөн хүн сайтын өдрийн хязгаарт баригдахгүй. Эрхийнх нь тоо дууссан бол бусадтай адил үнэгүй хэсгээс
      const pass = paid && me ? await takePass(d.passes, me, at) : null;
      if (i.admin) {
        // хязгааргүй
      } else if (pass) {
        legal = { ...pass, paid: true };
        await bumpSafe(d.stats, "pass:asked", at);
      } else {
        const turn = await takeTurn(d.stats, { service: "chat", who, perPerson: FREE_DAILY, cap: d.dailyCap, at });
        if (!turn.ok) {
          d.log(cost(usage));
          return turn;
        }
        legal = { left: turn.left(), paid: false, refund: turn.refund };
      }
      const reply = async ({ chosen, articles }: typeof found) => {
        const r = await d.ai.answer({ question, history, articles, signal });
        usage = addUsage(usage, r.usage);
        // Зөвхөн тоо: яагаад «хууль алга» гэснийг ойлгоход, асуултын агуулгагүй
        d.log(`[chat] laws=${chosen.length} articles=${articles.length} covered=${r.data.covered} refs=${r.data.lawRefs.length}`);
        return verifyAnswer(r.data, articles, said);
      };
      answer = await reply(found);
      if (answer?.kind === "no_law" && !careful) {
        careful = true;
        const had = new Set(found.articles.map((a) => a.id));
        const again = await find(true);
        if (again.articles.some((a) => !had.has(a.id))) answer = await reply(again);
      }
    }
    if (!answer) throw new Error("ChatNothingLeft");
  } catch (e) {
    d.log(cost(addUsage(usage, spentOf(e))));
    d.log(`[chat] ${e instanceof Error ? (e.message === "ChatNothingLeft" || e.message === "LawLibraryEmpty" ? e.message : e.name) : "error"}`);
    talk.refund();
    try {
      await legal?.refund();
    } catch (x) {
      d.log(`[chat] refund ${x instanceof Error ? x.name : "error"}`);
    }
    return { ok: false, reason: "failed" };
  }
  d.log(cost(usage));
  if (legal) await bumpSafe(d.stats, "chat:done", at);
  const done: ChatTurn = { question, answer };
  return { ok: true, turn: done, left: legal?.left ?? null, paid: legal?.paid ?? false, thread: me ? await keep(d, me, i.thread, done) : null };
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
