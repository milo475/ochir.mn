import "server-only";
import { notifyText } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { PICK_MODEL, lawChooser, moreLaws } from "@/lib/laws/choose";
import { getLibrary } from "@/lib/laws/deps";
import { anthropicAi, anthropicClient, fakeAi, jsonCaller, type GereeAi } from "@/lib/geree/ai";
import { gereeConfig } from "@/lib/geree/config";
import { missingKeyError } from "@/lib/geree/delivery";
import { CHECKLISTS, RELEVANT_ARTICLES } from "@/lib/geree/laws/selection";
import { fetchLegalinfo } from "@/lib/geree/laws/sync";
import type { GereeDeps } from "@/lib/geree/service";
import { seedDevLibrary } from "@/lib/geree/dev-seed";
import { memoryStore } from "@/lib/geree/store-memory";
import { prismaStore } from "@/lib/geree/store-prisma";
import { fakeWire, wireClient, type WirePort } from "@/lib/geree/wire";
import { passDocs } from "@/lib/pass/docs";
import { passStore } from "@/lib/pass/store-deps";
import { docKeys } from "@/lib/account/store-deps";
import { getStats } from "@/lib/stats/deps";

/**
 * Процесс бүрт нэг GereeDeps (Next.js dev-ийн HMR-д алдагдахгүйн тулд globalThis-д).
 * Fake adapter-ууд зөвхөн GEREE_DEV_FAKES=1 үед (config.ts).
 */

/** Түлхүүргүй үед — шалгалт хүлээж авахгүй (configured=false) тул дуудагдах ёсгүй */
const unconfiguredAi: GereeAi = {
  transcribe: () => Promise.reject(missingKeyError()),
  analyze: () => Promise.reject(missingKeyError()),
  review: () => Promise.reject(missingKeyError()),
};

const g = globalThis as unknown as { __gereeDeps?: GereeDeps; __gereeFakeWire?: ReturnType<typeof fakeWire> };

/** Локал fake Wire (/geree/dev-pay хуудас төлбөрийг «төлөх»-д) */
export function devFakeWire(): ReturnType<typeof fakeWire> | null {
  return gereeConfig().wire === "fake" ? (g.__gereeFakeWire ??= fakeWire()) : null;
}

/** Локалд «уншиж байна» төлөвийг харахад: GEREE_FAKE_DELAY_MS — fake AI алхам бүрийг удаашруулна */
function slowed(ai: GereeAi, ms: number): GereeAi {
  if (!ms) return ai;
  const wait = () => new Promise((r) => setTimeout(r, ms));
  return {
    transcribe: async (f, o) => (await wait(), ai.transcribe(f, o)),
    analyze: async (i) => (await wait(), ai.analyze(i)),
    review: async (i) => (await wait(), ai.review(i)),
  };
}

export function getDeps(): GereeDeps {
  if (g.__gereeDeps) return g.__gereeDeps;
  const c = gereeConfig();
  const fakeDelay = c.ai === "fake" ? Number(process.env.GEREE_FAKE_DELAY_MS ?? 0) || 0 : 0;
  const ai: GereeAi = slowed(
    c.ai === "fake"
      ? // Локалд «монгол биш» төлөвийг харуулахад: GEREE_FAKE_LANGUAGE=other
        fakeAi(process.env.GEREE_FAKE_LANGUAGE === "other" ? { transcribe: async (f) => ({ ...(await fakeAi().transcribe(f)), language: "other" }) } : {})
      : c.anthropicKey
        ? anthropicAi({ apiKey: c.anthropicKey, model: c.model })
        : unconfiguredAi,
    fakeDelay,
  );
  const wire: WirePort =
    c.wire === "fake"
      ? devFakeWire()!
      : wireClient({ apiKey: c.wireKey ?? "", baseUrl: c.wireBaseUrl ?? undefined, allowedOperators: c.allowedOperators });
  const store = c.store === "memory" ? memoryStore() : prismaStore(() => import("@/lib/prisma").then((m) => m.prisma));
  if (c.store === "memory" && process.env.GEREE_DEV_SEED_LAWS === "1") seedDevLibrary(store);
  g.__gereeDeps = {
    store,
    ai,
    wire,
    now: () => new Date(),
    notify: (t) => notifyText(t),
    siteUrl: SITE_URL,
    pricing: c.pricing,
    checklists: CHECKLISTS,
    relevant: RELEVANT_ARTICLES,
    ...(c.ai !== "fake" && c.anthropicKey
      ? { more: { choose: moreLaws(lawChooser(jsonCaller(anthropicClient(c.anthropicKey), c.model)), getLibrary, lawChooser(jsonCaller(anthropicClient(c.anthropicKey), PICK_MODEL))), articles: (ids: string[]) => getLibrary().articles(ids) } }
      : {}),
    configured: (c.ai === "fake" || !!c.anthropicKey) && (c.wire === "fake" || !!c.wireKey),
    fetchHtml: c.store === "memory" ? undefined : fetchLegalinfo,
    stats: getStats(),
    keys: docKeys,
    pass: passDocs(passStore(), () => new Date()),
  };
  return g.__gereeDeps;
}
