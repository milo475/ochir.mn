import type { ChatPass, Prisma, PrismaClient } from "@prisma/client";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import type { PlanId } from "@/lib/pass/plans";
import { ACCOUNT_GONE, type PassRecord, type PassStatus, type PassStore } from "@/lib/pass/store";

const rec = (r: ChatPass): PassRecord => ({ ...r, plan: r.plan as PlanId, status: r.status as PassStatus });

export function passStoreFor(prisma: PrismaClient): PassStore {
  const t = prisma.chatPass;
  const get = async (id: string) => {
    const r = await t.findUnique({ where: { id } });
    return r && rec(r);
  };
  const list = async (a: Prisma.ChatPassFindManyArgs) => (await t.findMany(a)).map(rec);
  return {
    create: async ({ now, ...i }) => rec(await t.create({ data: { ...i, status: "AWAITING_PAYMENT", orderedAt: now, createdAt: now } })),
    getById: get,
    update: async (id, data) => rec(await t.update({ where: { id }, data })),
    async updateUnpaid(id, data) {
      return (await t.updateMany({ where: { id, paidAt: null }, data })).count === 1 ? get(id) : null;
    },
    listLive: (accountId, now) => list({ where: { accountId, paidAt: { not: null }, refundedAt: null, endsAt: { gt: now } }, orderBy: { endsAt: "asc" } }),
    listPayable: (since, take, accountId) =>
      list({
        where: { paidAt: null, wirePaymentId: { not: null }, orderedAt: { gte: since }, ...(accountId ? { accountId } : {}) },
        orderBy: { wireCheckedAt: { sort: "asc", nulls: "first" } },
        take,
      }),
    async take(id, period, quota) {
      // Шинэ үе эхэлсэн бол тоо 1-ээс; эс бөгөөс дээд хэмжээнд хүрээгүй бол л нэмнэ
      const fresh = await t.updateMany({ where: { id, refundedAt: null, period: { lt: period } }, data: { period, used: 1, usedTotal: { increment: 1 } } });
      if (fresh.count === 1) return get(id);
      const more = await t.updateMany({ where: { id, refundedAt: null, period, used: { lt: quota } }, data: { used: { increment: 1 }, usedTotal: { increment: 1 } } });
      return more.count === 1 ? get(id) : null;
    },
    async giveBack(id, period) {
      await t.updateMany({ where: { id, period, used: { gt: 0 } }, data: { used: { decrement: 1 }, usedTotal: { decrement: 1 } } });
    },
    async expireUnpaid(before) {
      await t.updateMany({ where: { status: "AWAITING_PAYMENT", orderedAt: { lt: before } }, data: { status: "EXPIRED" } });
    },
    listOwed: (take) =>
      list({
        where: { OR: [{ paidAt: { not: null }, error: ACCOUNT_GONE, refundedAt: null }, { paidAt: null, error: PAYMENT_MISMATCH }] },
        orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
        take,
      }),
    async listPaid(since) {
      const rows = await t.findMany({ where: { paidAt: { gte: since } }, select: { id: true, paidAt: true, priceMnt: true, refundedAt: true, status: true } });
      return rows.map((r) => ({ ...r, paidAt: r.paidAt!, usage: null, test: false, status: r.status as PassStatus }));
    },
    recent: (take) => list({ where: { paidAt: { not: null } }, orderBy: { paidAt: "desc" }, take }),
  };
}

/** PrismaClient-ийг эхний дуудлагад л үүсгэнэ */
export function prismaPassStore(source: () => Promise<PrismaClient>): PassStore {
  let inner: Promise<PassStore> | null = null;
  return new Proxy({} as PassStore, {
    get: (_, k: keyof PassStore) => async (...a: unknown[]) => ((await (inner ??= source().then(passStoreFor)))[k] as (...x: unknown[]) => unknown)(...a),
  });
}
