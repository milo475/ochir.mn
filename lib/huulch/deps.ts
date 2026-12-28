import "server-only";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { lawyerConfig } from "@/lib/huulch/config";
import { lawyerDocs } from "@/lib/huulch/docs";
import type { ReviewDeps } from "@/lib/huulch/service";
import { memoryReviewStore } from "@/lib/huulch/store-memory";
import { prismaReviewStore } from "@/lib/huulch/store-prisma";
import { notifyText } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";

const g = globalThis as unknown as { __reviewDeps?: ReviewDeps };

/** Процесс бүрт нэг. Wire-ийг гэрээ шалгагчтай хуваалцана */
export function getReviewDeps(): ReviewDeps {
  if (g.__reviewDeps) return g.__reviewDeps;
  const geree = getDeps();
  const lawyerHook = process.env.LAWYER_WEBHOOK_URL;
  g.__reviewDeps = {
    store: gereeConfig().store === "memory" ? memoryReviewStore() : prismaReviewStore(() => import("@/lib/prisma").then((m) => m.prisma)),
    ...lawyerDocs(geree.store, getGomdolDeps().store),
    wire: geree.wire,
    now: () => new Date(),
    notify: (t) => notifyText(t),
    notifyLawyer: async (t) => {
      if (lawyerHook) await notifyText(t, {}, lawyerHook);
    },
    siteUrl: SITE_URL,
    config: lawyerConfig(),
  };
  return g.__reviewDeps;
}
