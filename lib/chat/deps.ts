import "server-only";
import { chatAi, fakeChatAi } from "@/lib/chat/ai";
import { chatConfig } from "@/lib/chat/config";
import type { ChatDeps } from "@/lib/chat/service";
import { chatStore } from "@/lib/chat/store-deps";
import { anthropicClient, jsonCaller } from "@/lib/geree/ai";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { inForce } from "@/lib/geree/laws/in-force";
import { gereeOpen } from "@/lib/geree/service";
import { passStore } from "@/lib/pass/store-deps";
import { getStats } from "@/lib/stats/deps";

/** Зөвхөн гарчиг уншиж сонгоно: ~1000 гарчиг бүх асуултад очдог тул хямд загвар */
const PICK_MODEL = "claude-haiku-5-5";
/** Мэндчилгээ, санд хууль нь байхгүй үеийн зөвлөмж: монголоор чөлөөтэй ярих чадвар, үнэ хоёрын дунд */
const TALK_MODEL = "claude-sonnet-5-6";

export async function chatOpen(): Promise<boolean> {
  const c = chatConfig();
  return c.enabled && c.dailyCap > 0 && (await gereeOpen(getDeps())).open;
}

export function getChatDeps(): ChatDeps {
  const c = chatConfig();
  const g = gereeConfig();
  const d = getDeps();
  const client = () => anthropicClient(g.anthropicKey ?? "");
  return {
    ai: g.ai === "fake" ? fakeChatAi() : chatAi(jsonCaller(client(), PICK_MODEL), jsonCaller(client(), c.model ?? g.model), jsonCaller(client(), TALK_MODEL)),
    store: chatStore(),
    titles: () => d.store.articleTitles(),
    articles: async (ids) => inForce(await d.store.articles(ids), d.now()),
    passes: passStore(),
    stats: getStats(),
    dailyCap: c.dailyCap,
    now: d.now,
    log: (l) => console.info(l),
  };
}
