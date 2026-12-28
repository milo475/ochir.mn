import "server-only";
import type { KeyLookup } from "@/lib/account/keys";
import type { AccountStore } from "@/lib/account/store";
import { memoryAccountStore } from "@/lib/account/store-memory";
import { prismaAccountStore } from "@/lib/account/store-prisma";
import { chatStore } from "@/lib/chat/store-deps";
import { gereeConfig } from "@/lib/geree/config";
import { passMemory } from "@/lib/pass/store-deps";

const g = globalThis as unknown as { __accountStore?: AccountStore };

/** Локал хуурамч орчинд санах ойд, бусад үед Postgres */
export function accountStore(): AccountStore {
  return (g.__accountStore ??=
    gereeConfig().store === "memory"
      ? memoryAccountStore((id) => {
          void chatStore().deleteAll(id);
          passMemory()?.orphan(id);
        })
      : prismaAccountStore(() => import("@/lib/prisma").then((m) => m.prisma)));
}

/** Гурван үйлчилгээний deps-д: бүртгэлээс нээсэн түр линк */
export const docKeys: KeyLookup = (kind, hash) => accountStore().byKey(kind, hash, new Date());
