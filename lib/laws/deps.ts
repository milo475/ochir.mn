import "server-only";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { fetchLegalinfo } from "@/lib/geree/laws/sync";
import { watchCites } from "@/lib/laws/cited";
import { lawsOnce, postLegalinfo } from "@/lib/laws/collect";
import { lawLibrary, type Library } from "@/lib/laws/library";
import type { LawsStore } from "@/lib/laws/store";
import { devLaws, memoryLawsStore } from "@/lib/laws/store-memory";
import { prismaLawsStore } from "@/lib/laws/store-prisma";
import { useName } from "@/lib/laws/use-name";
import { notifyText } from "@/lib/notify";

const g = globalThis as unknown as { __lawsStore?: LawsStore; __lawLibrary?: Library };

export function getLawsStore(): LawsStore {
  g.__lawsStore ??= gereeConfig().store === "memory" ? memoryLawsStore(process.env.GEREE_DEV_SEED_LAWS === "1" ? devLaws() : undefined) : prismaLawsStore(() => import("@/lib/prisma").then((m) => m.prisma));
  return g.__lawsStore;
}

export function getLibrary(): Library {
  const d = getDeps();
  g.__lawLibrary ??= lawLibrary({ store: getLawsStore(), core: d.store, now: d.now });
  return g.__lawLibrary;
}

/** Серверийн хуваариас. Локал хуурамч орчинд legalinfo.mn руу хандахгүй */
export async function lawsTick(): Promise<void> {
  if (gereeConfig().store === "memory") return;
  await lawsOnce({ store: getLawsStore(), fetchHtml: fetchLegalinfo, postList: postLegalinfo, now: () => new Date(), notify: (t) => notifyText(t) });
}

/** Эшилсэн хууль өөрчлөгдсөн эсэхийг хуваариар шалгаж, эзэнд хэлнэ */
export async function citesTick(): Promise<void> {
  if (gereeConfig().store === "memory") return;
  await watchCites(getLibrary(), new Date(), useName, (t) => notifyText(t));
}
