import { Prisma } from "@prisma/client";
import type { ContractDraft, PrismaClient } from "@prisma/client";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import type { Usage } from "@/lib/geree/types";
import { ENDED, type DraftPatch, type DraftRecord, type DraftStore } from "@/lib/bichuuleh/store";
import type { DraftInput, DraftResult, DraftStatus, DraftType } from "@/lib/bichuuleh/types";

/** Сайтын Postgres (Prisma) — production adapter */
const JSON_FIELDS = new Set(["input", "pendingInput", "result", "usage"]);
const json = <T>(v: unknown) => (v as T | null) ?? null;

const toRecord = (c: ContractDraft): DraftRecord => ({
  ...c,
  type: c.type as DraftType,
  status: c.status as DraftStatus,
  input: json<DraftInput>(c.input),
  pendingInput: json<DraftInput>(c.pendingInput),
  result: json<DraftResult>(c.result),
  usage: json<Usage>(c.usage),
});

function toData(patch: DraftPatch): Prisma.ContractDraftUpdateManyMutationInput {
  const d: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) if (v !== undefined) d[k] = JSON_FIELDS.has(k) && v === null ? Prisma.DbNull : v;
  return d as Prisma.ContractDraftUpdateManyMutationInput;
}

/** Агуулгагүй жагсаалт */
const SLIM = { input: true, pendingInput: true, result: true } as const;
const slim = (r: Omit<ContractDraft, "input" | "pendingInput" | "result">) => toRecord({ ...r, input: null, pendingInput: null, result: null });

export function draftStoreFor(prisma: PrismaClient): DraftStore {
  const t = prisma.contractDraft;
  const get = async (where: Prisma.ContractDraftWhereUniqueInput) => {
    const c = await t.findUnique({ where });
    return c ? toRecord(c) : null;
  };
  return {
    async create(i) {
      return toRecord(await t.create({ data: { ...i, input: i.input as unknown as Prisma.InputJsonValue } }));
    },
    getById: (id) => get({ id }),
    getByTokenHash: (tokenHash) => get({ tokenHash }),
    async update(id, patch) {
      return toRecord(await t.update({ where: { id }, data: toData(patch) }));
    },
    async updateIf(id, from, patch) {
      const r = await t.updateMany({ where: { id, status: { in: from } }, data: toData(patch) });
      return r.count === 1 ? get({ id }) : null;
    },
    async swapToken(id, from, to) {
      // Нөхцөл нь lib/geree/delivery.ts → canReissue-тай ижил
      const r = await t.updateMany({ where: { id, tokenHash: from, paidAt: { not: null }, refundedAt: null, status: { not: "DELETED" } }, data: { tokenHash: to } });
      return r.count === 1;
    },
    async claim(id, from, to, leaseMs, now) {
      const r = await t.updateMany({
        where: { id, status: { in: from }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }] },
        data: { status: to, lockedUntil: new Date(now.getTime() + leaseMs), attempts: { increment: 1 } },
      });
      return r.count === 1 ? get({ id }) : null;
    },
    async listUnpaidOlderThan(before) {
      return (await t.findMany({ where: { status: "AWAITING_PAYMENT", createdAt: { lt: before } }, take: 200 })).map(toRecord);
    },
    async listDoneOlderThan(before) {
      const rows = await t.findMany({ where: { status: { in: ENDED }, NOT: { status: "DONE", accountId: { not: null } }, OR: [{ doneAt: { lt: before } }, { doneAt: null, updatedAt: { lt: before } }] }, take: 200 });
      return rows.map(toRecord);
    },
    async listByAccount(accountId, limit) {
      return (await t.findMany({ where: { accountId, status: { notIn: ["EXPIRED", "DELETED"] } }, orderBy: { createdAt: "desc" }, take: limit, omit: SLIM })).map(slim);
    },
    async listRecent(limit) {
      return (await t.findMany({ orderBy: { createdAt: "desc" }, take: limit, omit: SLIM })).map(slim);
    },
    async listRunnable(from, now, limit) {
      const rows = await t.findMany({
        where: { status: { in: from }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }] },
        orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
        take: limit,
        omit: SLIM,
      });
      return rows.map(slim);
    },
    async listPayable(since, limit) {
      const rows = await t.findMany({
        // Багцаас эхлүүлсэн нь: нээлттэй үлдсэн төлбөрийн хуудсаар давхар төлсөн эсэхийг мэднэ
        where: { wirePaymentId: { not: null }, createdAt: { gte: since }, OR: [{ paidAt: null, status: { in: ["AWAITING_PAYMENT", "EXPIRED", "DELETED"] } }, { passId: { not: null } }] },
        orderBy: { wireCheckedAt: { sort: "asc", nulls: "first" } },
        take: limit,
        omit: SLIM,
      });
      return rows.map(slim);
    },
    async listOwed(limit) {
      const rows = await t.findMany({
        where: {
          test: false,
          OR: [
            { paidAt: { not: null }, deliveredAt: null, refundedAt: null, status: { notIn: ["DONE", "DELETED"] } },
            { paidAt: null, error: PAYMENT_MISMATCH },
          ],
        },
        orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
        take: limit,
        omit: SLIM,
      });
      return rows.map(slim);
    },
    async listPaid(since) {
      const rows = await t.findMany({
        where: { paidAt: { gte: since } },
        select: { id: true, paidAt: true, priceMnt: true, usage: true, refundedAt: true, test: true, status: true },
      });
      return rows.map((r) => ({ ...r, paidAt: r.paidAt!, status: r.status as DraftStatus, usage: json<Usage>(r.usage) }));
    },
  };
}

/** PrismaClient-ийг эхний дуудлагад л үүсгэнэ */
export function prismaDraftStore(source: () => Promise<PrismaClient>): DraftStore {
  let inner: Promise<DraftStore> | null = null;
  return new Proxy({} as DraftStore, {
    get: (_, k: keyof DraftStore) => async (...a: unknown[]) => ((await (inner ??= source().then(draftStoreFor)))[k] as (...x: unknown[]) => unknown)(...a),
  });
}
