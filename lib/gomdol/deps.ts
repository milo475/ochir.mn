import "server-only";
import { notifyText } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { missingKeyError } from "@/lib/geree/delivery";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps as getGereeDeps } from "@/lib/geree/deps";
import { anthropicGomdolAi, fakeGomdolAi, type GomdolAi } from "@/lib/gomdol/ai";
import { gomdolConfig } from "@/lib/gomdol/config";
import type { GomdolDeps } from "@/lib/gomdol/service";
import { memoryGomdolStore } from "@/lib/gomdol/store-memory";
import { prismaGomdolStore } from "@/lib/gomdol/store-prisma";
import { passDocs } from "@/lib/pass/docs";
import { passStore } from "@/lib/pass/store-deps";
import { docKeys } from "@/lib/account/store-deps";
import { getStats } from "@/lib/stats/deps";

/**
 * Процесс бүрт нэг GomdolDeps (globalThis-д). Хуулийн сан, Wire-ийг гэрээ шалгагчтай хуваалцана;
 * fake adapter-ууд зөвхөн GEREE_DEV_FAKES=1 үед (lib/geree/config.ts).
 */

const missingKey = () => Promise.reject(missingKeyError());
const unconfiguredAi: GomdolAi = { write: missingKey, writeV2: missingKey };

const g = globalThis as unknown as { __gomdolDeps?: GomdolDeps };

export function getGomdolDeps(): GomdolDeps {
  if (g.__gomdolDeps) return g.__gomdolDeps;
  const gc = gereeConfig();
  const c = gomdolConfig();
  const geree = getGereeDeps();
  const ai: GomdolAi =
    gc.ai === "fake" ? fakeGomdolAi() : gc.anthropicKey ? anthropicGomdolAi({ apiKey: gc.anthropicKey, model: c.model }) : unconfiguredAi;
  g.__gomdolDeps = {
    store: gc.store === "memory" ? memoryGomdolStore() : prismaGomdolStore(() => import("@/lib/prisma").then((m) => m.prisma)),
    laws: geree.store,
    more: geree.more?.choose,
    ai,
    wire: geree.wire,
    now: () => new Date(),
    notify: (t) => notifyText(t),
    siteUrl: SITE_URL,
    priceMnt: c.priceMnt,
    configured: (gc.ai === "fake" || !!gc.anthropicKey) && (gc.wire === "fake" || !!gc.wireKey),
    enabled: c.enabled,
    v2: c.v2,
    contractAi: geree.ai,
    signedPriceMnt: c.signedPriceMnt,
    margaanEnabled: c.margaanEnabled,
    stats: getStats(),
    keys: docKeys,
    pass: passDocs(passStore(), () => new Date()),
  };
  return g.__gomdolDeps;
}
