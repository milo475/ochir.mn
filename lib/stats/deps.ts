import { gereeConfig } from "@/lib/geree/config";
import { prismaStats } from "@/lib/stats/prisma";
import { memoryStats, type StatsStore } from "@/lib/stats/stats";

const g = globalThis as unknown as { __stats?: StatsStore };

/** Локал хуурамч орчинд (GEREE_STORE=memory) санах ойд, бусад үед Postgres */
export function getStats(): StatsStore {
  if (g.__stats) return g.__stats;
  g.__stats = gereeConfig().store === "memory" ? memoryStats() : prismaStats(() => import("@/lib/prisma").then((m) => m.prisma));
  return g.__stats;
}
