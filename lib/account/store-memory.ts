import type { DocKind } from "@/lib/account/kinds";
import type { AccountStore } from "@/lib/account/store";

/** Тест, локал туршилтад. `onDelete` — сангийн cascade-ийн оронд чатыг устгана */
export function memoryAccountStore(onDelete: (accountId: string) => void = () => undefined): AccountStore {
  const accounts = new Map<string, { id: string; sub: string; email: string }>();
  const sessions = new Map<string, { accountId: string; expiresAt: Date }>();
  const keys = new Map<string, { sessionHash: string; kind: DocKind; refId: string }>();
  const live = (h: string, now: Date) => {
    const s = sessions.get(h);
    return s && s.expiresAt > now ? s : null;
  };
  const drop = (h: string) => {
    sessions.delete(h);
    for (const [k, v] of keys) if (v.sessionHash === h) keys.delete(k);
  };
  return {
    async signIn({ sub, email }, newId) {
      const a = [...accounts.values()].find((x) => x.sub === sub) ?? { id: newId, sub, email };
      a.email = email;
      accounts.set(a.id, a);
      return { id: a.id, email };
    },
    async createSession(h, accountId, expiresAt) {
      sessions.set(h, { accountId, expiresAt });
    },
    async bySession(h, now) {
      const a = accounts.get(live(h, now)?.accountId ?? "");
      return a ? { id: a.id, email: a.email } : null;
    },
    async deleteSession(h) {
      drop(h);
    },
    async putKey({ tokenHash, ...k }) {
      keys.set(tokenHash, k);
    },
    async byKey(kind, h, now) {
      const k = keys.get(h);
      const s = k && k.kind === kind ? live(k.sessionHash, now) : null;
      return k && s ? { refId: k.refId, accountId: s.accountId } : null;
    },
    async deleteAccount(id) {
      accounts.delete(id);
      for (const [h, s] of sessions) if (s.accountId === id) drop(h);
      onDelete(id);
    },
    async prune(now) {
      for (const [h, s] of sessions) if (s.expiresAt <= now) drop(h);
    },
    async count() {
      return accounts.size;
    },
  };
}
