import type { ChatStore } from "@/lib/chat/store";
import type { ChatTurn } from "@/lib/chat/types";

/** Тест, локал туршилтад */
export function memoryChatStore(): ChatStore {
  const threads = new Map<string, { id: string; accountId: string; title: string; updatedAt: Date; turns: ChatTurn[] }>();
  const own = (id: string, accountId: string) => {
    const t = threads.get(id);
    return t?.accountId === accountId ? t : null;
  };
  return {
    async list(accountId, limit) {
      return [...threads.values()]
        .filter((t) => t.accountId === accountId)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, limit)
        .map(({ id, title, updatedAt }) => ({ id, title, updatedAt }));
    },
    async turns(id, accountId) {
      const t = own(id, accountId);
      return t && structuredClone(t.turns);
    },
    async create({ id, accountId, title, now }) {
      threads.set(id, { id, accountId, title, updatedAt: now, turns: [] });
    },
    async addTurn(threadId, accountId, { question, answer, now }) {
      const t = own(threadId, accountId);
      if (!t) return false;
      t.turns.push(structuredClone({ question, answer }));
      t.updatedAt = now;
      return true;
    },
    async delete(id, accountId) {
      return !!own(id, accountId) && threads.delete(id);
    },
    async deleteAll(accountId) {
      for (const t of threads.values()) if (t.accountId === accountId) threads.delete(t.id);
    },
  };
}
