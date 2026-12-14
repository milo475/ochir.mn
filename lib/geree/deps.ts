import "server-only";
import { notifyText } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { anthropicAi, AiOutputError, fakeAi, type GereeAi } from "@/lib/geree/ai";
import { gereeConfig } from "@/lib/geree/config";
import { CHECKLISTS, RELEVANT_ARTICLES } from "@/lib/geree/laws/selection";
import { fetchLegalinfo } from "@/lib/geree/laws/sync";
import type { GereeDeps } from "@/lib/geree/service";
import { memoryStore } from "@/lib/geree/store-memory";
import { prismaStore } from "@/lib/geree/store-prisma";
import { fakeWire, wireClient, type WirePort } from "@/lib/geree/wire";

/**
 * Процесс бүрт нэг GereeDeps (Next.js dev-ийн HMR-д алдагдахгүйн тулд globalThis-д).
 * Fake adapter-ууд зөвхөн GEREE_DEV_FAKES=1 үед (config.ts).
 */

const ZERO = { inputTokens: 0, outputTokens: 0 };
/** Түлхүүргүй үед — шалгалт хүлээж авахгүй (configured=false) тул дуудагдах ёсгүй */
const unconfiguredAi: GereeAi = {
  transcribe: () => Promise.reject(new AiOutputError("ANTHROPIC_API_KEY missing", ZERO)),
  analyze: () => Promise.reject(new AiOutputError("ANTHROPIC_API_KEY missing", ZERO)),
  review: () => Promise.reject(new AiOutputError("ANTHROPIC_API_KEY missing", ZERO)),
};

const g = globalThis as unknown as { __gereeDeps?: GereeDeps; __gereeFakeWire?: ReturnType<typeof fakeWire> };

/** Локал fake Wire (/geree/dev-pay хуудас төлбөрийг «төлөх»-д) */
export function devFakeWire(): ReturnType<typeof fakeWire> | null {
  return gereeConfig().wire === "fake" ? (g.__gereeFakeWire ??= fakeWire()) : null;
}

export function getDeps(): GereeDeps {
  if (g.__gereeDeps) return g.__gereeDeps;
  const c = gereeConfig();
  const ai: GereeAi =
    c.ai === "fake" ? fakeAi() : c.anthropicKey ? anthropicAi({ apiKey: c.anthropicKey, model: c.model }) : unconfiguredAi;
  const wire: WirePort =
    c.wire === "fake"
      ? devFakeWire()!
      : wireClient({ apiKey: c.wireKey ?? "", baseUrl: c.wireBaseUrl ?? undefined, allowedOperators: c.allowedOperators });
  g.__gereeDeps = {
    store: c.store === "memory" ? memoryStore() : prismaStore(() => import("@/lib/prisma").then((m) => m.prisma)),
    ai,
    wire,
    now: () => new Date(),
    notify: (t) => notifyText(t),
    siteUrl: SITE_URL,
    priceMnt: c.priceMnt,
    checklists: CHECKLISTS,
    relevant: RELEVANT_ARTICLES,
    configured: (c.ai === "fake" || !!c.anthropicKey) && (c.wire === "fake" || !!c.wireKey),
    fetchHtml: c.store === "memory" ? undefined : fetchLegalinfo,
  };
  return g.__gereeDeps;
}
