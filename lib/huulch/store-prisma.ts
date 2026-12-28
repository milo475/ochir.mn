import { Prisma } from "@prisma/client";
import type { LawyerReview, PrismaClient } from "@prisma/client";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { UNPAID, type ReviewKind, type ReviewRecord, type ReviewStatus, type ReviewStore } from "@/lib/huulch/store";

const rec = (r: LawyerReview): ReviewRecord => ({ ...r, kind: r.kind as ReviewKind, status: r.status as ReviewStatus });

export function reviewStoreFor(prisma: PrismaClient): ReviewStore {
  const t = prisma.lawyerReview;
  const get = async (where: Prisma.LawyerReviewWhereUniqueInput) => {
    const r = await t.findUnique({ where });
    return r && rec(r);
  };
  const list = async (a: Prisma.LawyerReviewFindManyArgs) => (await t.findMany(a)).map(rec);
  return {
    async create(i) {
      try {
        return rec(await t.create({ data: { ...i, status: "AWAITING_PAYMENT" } }));
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return null;
        throw e;
      }
    },
    getById: (id) => get({ id }),
    getByRef: (kind, refId) => get({ kind_refId: { kind, refId } }),
    async update(id, data) {
      return rec(await t.update({ where: { id }, data }));
    },
    async updateIf(id, from, data) {
      const r = await t.updateMany({ where: { id, status: { in: from } }, data });
      return r.count === 1 ? get({ id }) : null;
    },
    listForLawyer: (take) => list({ where: { status: { in: ["PAID", "ANSWERED"] }, refundedAt: null }, orderBy: { paidAt: "desc" }, take }),
    listPayable: (since, take) =>
      list({
        where: { paidAt: null, wirePaymentId: { not: null }, status: { in: UNPAID }, orderedAt: { gte: since } },
        orderBy: { wireCheckedAt: { sort: "asc", nulls: "first" } },
        take,
      }),
    listUnpaidOlderThan: (before) => list({ where: { status: "AWAITING_PAYMENT", orderedAt: { lt: before } }, take: 200 }),
    listWithContent: (take) => list({ where: { OR: [{ question: { not: null } }, { phone: { not: null } }, { answer: { not: null } }] }, orderBy: { createdAt: "asc" }, take }),
    listOwed: (take) =>
      list({
        where: { OR: [{ paidAt: { not: null }, answeredAt: null, refundedAt: null }, { paidAt: null, error: PAYMENT_MISMATCH }] },
        orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
        take,
      }),
    async listPaid(since) {
      const rows = await t.findMany({ where: { paidAt: { gte: since } }, select: { id: true, paidAt: true, priceMnt: true, refundedAt: true, status: true } });
      return rows.map((r) => ({ ...r, paidAt: r.paidAt!, usage: null, test: false, status: r.status as ReviewStatus }));
    },
  };
}

/** PrismaClient-ийг эхний дуудлагад л үүсгэнэ */
export function prismaReviewStore(source: () => Promise<PrismaClient>): ReviewStore {
  let inner: Promise<ReviewStore> | null = null;
  return new Proxy({} as ReviewStore, {
    get: (_, k: keyof ReviewStore) => async (...a: unknown[]) => ((await (inner ??= source().then(reviewStoreFor)))[k] as (...x: unknown[]) => unknown)(...a),
  });
}
