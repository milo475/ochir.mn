import type { PrismaClient } from "@prisma/client";
import type { AccountStore } from "@/lib/account/store";

function storeFor(prisma: PrismaClient): AccountStore {
  return {
    async signIn({ sub, email }, newId, now) {
      const a = await prisma.account.upsert({ where: { googleSub: sub }, create: { id: newId, googleSub: sub, email, createdAt: now, seenAt: now }, update: { email, seenAt: now } });
      return { id: a.id, email: a.email };
    },
    async createSession(tokenHash, accountId, expiresAt) {
      await prisma.accountSession.create({ data: { tokenHash, accountId, expiresAt } });
    },
    async bySession(tokenHash, now) {
      const s = await prisma.accountSession.findUnique({ where: { tokenHash }, include: { account: true } });
      return s && s.expiresAt > now ? { id: s.account.id, email: s.account.email } : null;
    },
    async deleteSession(tokenHash) {
      await prisma.accountSession.deleteMany({ where: { tokenHash } });
    },
    async putKey(k) {
      await prisma.docKey.upsert({ where: { tokenHash: k.tokenHash }, create: k, update: {} });
    },
    async byKey(kind, tokenHash, now) {
      const k = await prisma.docKey.findUnique({ where: { tokenHash }, include: { session: true } });
      return k && k.kind === kind && k.session.expiresAt > now ? { refId: k.refId, accountId: k.session.accountId } : null;
    },
    async deleteAccount(id) {
      await prisma.account.deleteMany({ where: { id } });
    },
    async prune(now) {
      await prisma.accountSession.deleteMany({ where: { expiresAt: { lte: now } } });
    },
    count: () => prisma.account.count(),
  };
}

/** PrismaClient-ийг эхний дуудлагад л үүсгэнэ */
export function prismaAccountStore(source: () => Promise<PrismaClient>): AccountStore {
  let inner: Promise<AccountStore> | null = null;
  return new Proxy({} as AccountStore, {
    get: (_, k: keyof AccountStore) => async (...a: unknown[]) => ((await (inner ??= source().then(storeFor)))[k] as (...x: unknown[]) => unknown)(...a),
  });
}
