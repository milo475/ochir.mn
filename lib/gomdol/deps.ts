import "server-only";
import { notifyText } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps as getGereeDeps } from "@/lib/geree/deps";
import { gomdolConfig } from "@/lib/gomdol/config";
import type { GomdolDeps } from "@/lib/gomdol/service";
import { memoryGomdolStore } from "@/lib/gomdol/store-memory";
import { prismaGomdolStore } from "@/lib/gomdol/store-prisma";
import { passDocs } from "@/lib/pass/docs";
import { passStore } from "@/lib/pass/store-deps";
import { docKeys } from "@/lib/account/store-deps";
import { getLibrary } from "@/lib/laws/deps";
import { getStats } from "@/lib/stats/deps";

/**
 * Процесс бүрт нэг GomdolDeps (globalThis-д). Хуулийн сан, Wire-ийг гэрээ шалгагчтай хуваалцана;
 * fake adapter-ууд зөвхөн GEREE_DEV_FAKES=1 үед (lib/geree/config.ts).
 */

const g = globalThis as unknown as { __gomdolDeps?: GomdolDeps };

export function getGomdolDeps(): GomdolDeps {
  if (g.__gomdolDeps) return g.__gomdolDeps;
  const gc = gereeConfig();
  const c = gomdolConfig();
  const geree = getGereeDeps();
  g.__gomdolDeps = {
    store: gc.store === "memory" ? memoryGomdolStore() : prismaGomdolStore(() => import("@/lib/prisma").then((m) => m.prisma)),
    library: getLibrary(),
    wire: geree.wire,
    now: () => new Date(),
    notify: (t) => notifyText(t),
    siteUrl: SITE_URL,
    priceMnt: c.priceMnt,
    configured: gc.wire === "fake" || !!gc.wireKey,
    aiReady: gc.ai === "fake" || !!gc.anthropicKey,
    enabled: c.enabled,
    contractAi: geree.ai,
    signedPriceMnt: c.signedPriceMnt,
    margaanEnabled: c.margaanEnabled,
    stats: getStats(),
    keys: docKeys,
    pass: passDocs(passStore(), () => new Date()),
  };
  return g.__gomdolDeps;
}
