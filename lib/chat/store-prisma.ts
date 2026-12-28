import type { Prisma, PrismaClient } from "@prisma/client";
import type { ChatStore } from "@/lib/chat/store";
import type { ChatAnswer } from "@/lib/chat/types";

function storeFor(prisma: PrismaClient): ChatStore {
  return {
    list: (accountId, take) => prisma.chatThread.findMany({ where: { accountId }, orderBy: { updatedAt: "desc" }, take, select: { id: true, title: true, updatedAt: true } }),
    async turns(id, accountId) {
      const t = await prisma.chatThread.findFirst({ where: { id, accountId }, include: { turns: { orderBy: { createdAt: "asc" } } } });
      return t && t.turns.map((x) => ({ question: x.question, answer: x.answer as unknown as ChatAnswer }));
    },
    async create({ id, accountId, title, now }) {
      await prisma.chatThread.create({ data: { id, accountId, title, createdAt: now, updatedAt: now } });
    },
    async addTurn(threadId, accountId, { id, question, answer, now }) {
      return prisma.$transaction(async (tx) => {
        const { count } = await tx.chatThread.updateMany({ where: { id: threadId, accountId }, data: { updatedAt: now } });
        if (!count) return false;
        await tx.chatTurn.create({ data: { id, threadId, question, answer: answer as unknown as Prisma.InputJsonValue, createdAt: now } });
        return true;
      });
    },
    async delete(id, accountId) {
      return (await prisma.chatThread.deleteMany({ where: { id, accountId } })).count > 0;
    },
    async deleteAll(accountId) {
      await prisma.chatThread.deleteMany({ where: { accountId } });
    },
  };
}

/** PrismaClient-ийг эхний дуудлагад л үүсгэнэ */
export function prismaChatStore(source: () => Promise<PrismaClient>): ChatStore {
  let inner: Promise<ChatStore> | null = null;
  return new Proxy({} as ChatStore, {
    get: (_, k: keyof ChatStore) => async (...a: unknown[]) => ((await (inner ??= source().then(storeFor)))[k] as (...x: unknown[]) => unknown)(...a),
  });
}
