import "server-only";
import { collectOnce, fetchShuukh, type CollectDeps } from "@/lib/cases/collect";
import { devCases } from "@/lib/cases/dev-seed";
import type { CasesStore } from "@/lib/cases/store";
import { memoryCasesStore } from "@/lib/cases/store-memory";
import { prismaCasesStore } from "@/lib/cases/store-prisma";
import { gereeConfig } from "@/lib/geree/config";
import { notifyText } from "@/lib/notify";

/** CASES_ENABLED=0 — цуглуулах, харуулахыг хоёуланг нь зогсооно (анхдагч асаалттай, AI зардалгүй) */
export const casesEnabled = (env: Record<string, string | undefined> = process.env) => env.CASES_ENABLED?.trim() !== "0";

const g = globalThis as unknown as { __casesStore?: CasesStore };

export function getCasesStore(): CasesStore {
  g.__casesStore ??= gereeConfig().store === "memory" ? memoryCasesStore(devCases()) : prismaCasesStore(() => import("@/lib/prisma").then((m) => m.prisma));
  return g.__casesStore;
}

/** Серверийн хуваариас. Локал хуурамч орчинд shuukh.mn руу хандахгүй */
export async function collectTick(): Promise<void> {
  if (!casesEnabled() || gereeConfig().store === "memory") return;
  const d: CollectDeps = { store: getCasesStore(), fetchText: fetchShuukh, now: () => new Date(), notify: (t) => notifyText(t) };
  await collectOnce(d);
}
