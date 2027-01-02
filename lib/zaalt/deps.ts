import "server-only";
import { anthropicAi } from "@/lib/geree/ai";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { gereeOpen } from "@/lib/geree/service";
import { getStats } from "@/lib/stats/deps";
import { clauseConfig } from "@/lib/zaalt/config";
import type { ClauseDeps } from "@/lib/zaalt/service";

export async function clauseOpen(): Promise<boolean> {
  return clauseConfig().enabled && clauseConfig().dailyCap > 0 && (await gereeOpen(getDeps())).open;
}

export function getClauseDeps(): ClauseDeps {
  const c = clauseConfig();
  const g = gereeConfig();
  const d = getDeps();
  return {
    // ZAALT_MODEL өгсөн бол энэ үнэгүй шалгалтыг өөр загвараар
    ai: c.model && g.ai !== "fake" && g.anthropicKey ? anthropicAi({ apiKey: g.anthropicKey, model: c.model }) : d.ai,
    library: d.library,
    stats: getStats(),
    dailyCap: c.dailyCap,
    now: d.now,
    log: (l) => console.info(l),
  };
}
