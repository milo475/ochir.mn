import "server-only";
import { chatAi, fakeChatAi } from "@/lib/chat/ai";
import { chatConfig } from "@/lib/chat/config";
import type { ChatDeps } from "@/lib/chat/service";
import { chatStore } from "@/lib/chat/store-deps";
import { anthropicClient, jsonCaller } from "@/lib/geree/ai";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { gereeOpen } from "@/lib/geree/service";
import { getLibrary } from "@/lib/laws/deps";
import { passStore } from "@/lib/pass/store-deps";
import { getStats } from "@/lib/stats/deps";

/** Хууль, зүйлийн нэрээр сонгоно: ~370 хуулийн нэр, хэдэн зуун гарчиг асуулт бүрд очдог тул хямд загвар */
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
    library: getLibrary(),
    passes: passStore(),
    stats: getStats(),
    dailyCap: c.dailyCap,
    now: d.now,
    log: (l) => console.info(l),
  };
}
