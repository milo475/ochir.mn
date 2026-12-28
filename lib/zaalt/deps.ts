import "server-only";
import { anthropicClient, jsonCaller } from "@/lib/geree/ai";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { inForce } from "@/lib/geree/laws/in-force";
import { articlesForBasis } from "@/lib/geree/laws/selection";
import { gereeOpen } from "@/lib/geree/service";
import { getStats } from "@/lib/stats/deps";
import { clauseAi, fakeClauseAi } from "@/lib/zaalt/clause";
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
    ai: g.ai === "fake" ? fakeClauseAi() : clauseAi(jsonCaller(anthropicClient(g.anthropicKey ?? ""), c.model ?? g.model)),
    async articles(type) {
      const wanted = d.relevant[type];
      const stored = await d.store.articles(wanted);
      if (stored.length < wanted.length) throw new Error("LawLibraryIncomplete");
      // Орон сууц захиалга: нэг заалтаас бүлгийг нь мэдэхгүй тул баригдаж байгаа (ажил гүйцэтгэх) гэж үзнэ — үндсэн тохиолдол
      return articlesForBasis(type, undefined, inForce(stored, d.now()));
    },
    stats: getStats(),
    dailyCap: c.dailyCap,
    now: d.now,
    log: (l) => console.info(l),
  };
}
