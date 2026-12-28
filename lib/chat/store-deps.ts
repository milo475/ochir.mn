import "server-only";
import type { ChatStore } from "@/lib/chat/store";
import { memoryChatStore } from "@/lib/chat/store-memory";
import { prismaChatStore } from "@/lib/chat/store-prisma";
import { gereeConfig } from "@/lib/geree/config";

const g = globalThis as unknown as { __chatStore?: ChatStore };

export function chatStore(): ChatStore {
  return (g.__chatStore ??= gereeConfig().store === "memory" ? memoryChatStore() : prismaChatStore(() => import("@/lib/prisma").then((m) => m.prisma)));
}
