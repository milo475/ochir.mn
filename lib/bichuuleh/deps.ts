import "server-only";
import { gereeConfig } from "@/lib/geree/config";
import { missingKeyError } from "@/lib/geree/delivery";
import { getDeps as getGereeDeps } from "@/lib/geree/deps";
import { getLibrary } from "@/lib/laws/deps";
import { notifyText } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { passDocs } from "@/lib/pass/docs";
import { passStore } from "@/lib/pass/store-deps";
import { docKeys } from "@/lib/account/store-deps";
import { getStats } from "@/lib/stats/deps";
import { anthropicDraftAi, fakeDraftAi, type DraftAi } from "@/lib/bichuuleh/ai";
import { draftConfig } from "@/lib/bichuuleh/config";
import type { DraftDeps } from "@/lib/bichuuleh/service";
import { memoryDraftStore } from "@/lib/bichuuleh/store-memory";
import { prismaDraftStore } from "@/lib/bichuuleh/store-prisma";

/** Процесс бүрт нэг. Хуулийн сан, Wire-ийг гэрээ шалгагчтай хуваалцана; fake нь зөвхөн GEREE_DEV_FAKES=1 үед */
const missingKey = () => Promise.reject(missingKeyError());
const unconfiguredAi: DraftAi = { draft: missingKey, review: missingKey, chooser: { laws: missingKey, articles: missingKey }, writeFree: missingKey, reviewFree: missingKey };

const g = globalThis as unknown as { __draftDeps?: DraftDeps };

export function getDraftDeps(): DraftDeps {
  if (g.__draftDeps) return g.__draftDeps;
  const gc = gereeConfig();
  const c = draftConfig();
  const geree = getGereeDeps();
  g.__draftDeps = {
    store: gc.store === "memory" ? memoryDraftStore() : prismaDraftStore(() => import("@/lib/prisma").then((m) => m.prisma)),
    laws: geree.store,
    library: getLibrary(),
    ai: gc.ai === "fake" ? fakeDraftAi() : gc.anthropicKey ? anthropicDraftAi({ apiKey: gc.anthropicKey, model: c.model }) : unconfiguredAi,
    wire: geree.wire,
    now: () => new Date(),
    notify: (t) => notifyText(t),
    siteUrl: SITE_URL,
    priceMnt: c.priceMnt,
    configured: (gc.ai === "fake" || !!gc.anthropicKey) && (gc.wire === "fake" || !!gc.wireKey),
    enabled: c.enabled,
    stats: getStats(),
    keys: docKeys,
    pass: passDocs(passStore(), () => new Date()),
  };
  return g.__draftDeps;
}
