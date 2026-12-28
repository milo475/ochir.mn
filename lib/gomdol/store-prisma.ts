import { Prisma } from "@prisma/client";
import type { Complaint, PrismaClient } from "@prisma/client";
import { PAYMENT_MISMATCH, type StoredFile, type StoredMime } from "@/lib/geree/store";
import type { TranscriptPage, Usage } from "@/lib/geree/types";
import type { ComplaintPatch, ComplaintRecord, GomdolStore } from "@/lib/gomdol/store";
import type { ComplaintInputAny, ComplaintResultAny, ComplaintStatus, ComplaintType, Door } from "@/lib/gomdol/types";

/** Сайтын Postgres (Prisma) — production adapter */

const jsonOrNull = (v: unknown) => (v === null ? Prisma.DbNull : (v as Prisma.InputJsonValue));
const JSON_FIELDS = new Set(["input", "pendingInput", "result", "usage", "transcript"]);

function toRecord(c: Complaint): ComplaintRecord {
  return {
    id: c.id,
    tokenHash: c.tokenHash,
    type: c.type as ComplaintType,
    status: c.status as ComplaintStatus,
    priceMnt: c.priceMnt,
    door: (c.door === "signed" ? "signed" : "none") as Door,
    pageCount: c.pageCount,
    reuploadUsed: c.reuploadUsed,
    transcript: (c.transcript as unknown as TranscriptPage[] | null) ?? null,
    input: (c.input as unknown as ComplaintInputAny | null) ?? null,
    wirePaymentId: c.wirePaymentId,
    wireCheckedAt: c.wireCheckedAt,
    paidAt: c.paidAt,
    revisionUsed: c.revisionUsed,
    attempts: c.attempts,
    lockedUntil: c.lockedUntil,
    result: (c.result as unknown as ComplaintResultAny | null) ?? null,
    message: c.message,
    error: c.error,
    test: c.test,
    usage: (c.usage as unknown as Usage | null) ?? null,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    doneAt: c.doneAt,
    aiFailures: c.aiFailures,
    resubmits: c.resubmits,
    deliveredAt: c.deliveredAt,
    refundedAt: c.refundedAt,
    pendingInput: (c.pendingInput as unknown as ComplaintInputAny | null) ?? null,
    accountId: c.accountId,
    passId: c.passId,
  };
}

function toData(patch: ComplaintPatch): Prisma.ComplaintUpdateInput {
  const d: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    d[k] = JSON_FIELDS.has(k) ? jsonOrNull(v) : v;
  }
  return d as Prisma.ComplaintUpdateInput;
}

const ENDED: ComplaintStatus[] = ["DONE", "FAILED", "NEEDS_REVISION", "NEEDS_REUPLOAD"];
const fileRow = (f: StoredFile) => ({ index: f.index, mime: f.mime, bytes: Buffer.from(f.bytes), size: f.bytes.byteLength });

function storeFor(prisma: PrismaClient): GomdolStore {
  return {
    async create(i) {
      const c = await prisma.complaint.create({
        data: {
          id: i.id,
          tokenHash: i.tokenHash,
          type: i.type,
          status: i.status ?? "AWAITING_PAYMENT",
          priceMnt: i.priceMnt,
          door: i.door ?? "none",
          pageCount: i.pageCount ?? 0,
          input: i.input === null ? Prisma.DbNull : (i.input as unknown as Prisma.InputJsonValue),
          transcript: i.transcript ? (i.transcript as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
          test: i.test ?? false,
          accountId: i.accountId ?? null,
          ...(i.files?.length ? { files: { create: i.files.map(fileRow) } } : {}),
        },
      });
      return toRecord(c);
    },
    async getById(id) {
      const c = await prisma.complaint.findUnique({ where: { id } });
      return c ? toRecord(c) : null;
    },
    async getByTokenHash(tokenHash) {
      const c = await prisma.complaint.findUnique({ where: { tokenHash } });
      return c ? toRecord(c) : null;
    },
    async update(id, patch) {
      return toRecord(await prisma.complaint.update({ where: { id }, data: toData(patch) }));
    },
    async updateIf(id, from, patch) {
      const r = await prisma.complaint.updateMany({ where: { id, status: { in: from } }, data: toData(patch) as Prisma.ComplaintUpdateManyMutationInput });
      if (r.count !== 1) return null;
      const c = await prisma.complaint.findUnique({ where: { id } });
      return c ? toRecord(c) : null;
    },
    async swapToken(id, from, to) {
      // Нөхцөл нь lib/geree/delivery.ts → canReissue-тай ижил
      const r = await prisma.complaint.updateMany({
        where: { id, tokenHash: from, paidAt: { not: null }, refundedAt: null, status: { not: "DELETED" } },
        data: { tokenHash: to },
      });
      return r.count === 1;
    },
    async claim(id, from, to, leaseMs, now) {
      const r = await prisma.complaint.updateMany({
        where: { id, status: { in: from }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }] },
        data: { status: to, lockedUntil: new Date(now.getTime() + leaseMs), attempts: { increment: 1 } },
      });
      if (r.count !== 1) return null;
      const c = await prisma.complaint.findUnique({ where: { id } });
      return c ? toRecord(c) : null;
    },
    async listUnpaidOlderThan(t) {
      const rows = await prisma.complaint.findMany({ where: { status: "AWAITING_PAYMENT", createdAt: { lt: t } }, take: 200 });
      return rows.map(toRecord);
    },
    async listDoneOlderThan(t) {
      const rows = await prisma.complaint.findMany({
        where: { status: { in: ENDED }, NOT: { status: "DONE", accountId: { not: null } }, OR: [{ doneAt: { lt: t } }, { doneAt: null, updatedAt: { lt: t } }] },
        take: 200,
      });
      return rows.map(toRecord);
    },
    async listByAccount(accountId, limit) {
      const rows = await prisma.complaint.findMany({ where: { accountId, status: { notIn: ["EXPIRED", "DELETED"] } }, orderBy: { createdAt: "desc" }, take: limit, omit: { input: true, pendingInput: true, result: true, transcript: true } });
      return rows.map((r) => toRecord({ ...r, input: null, pendingInput: null, result: null, transcript: null } as Complaint));
    },
    async listRecent(limit) {
      const rows = await prisma.complaint.findMany({ orderBy: { createdAt: "desc" }, take: limit, omit: { input: true, pendingInput: true, result: true, transcript: true } });
      return rows.map((r) => toRecord({ ...r, input: null, pendingInput: null, result: null, transcript: null } as Complaint));
    },
    async listRunnable(from, now, limit) {
      const rows = await prisma.complaint.findMany({
        where: { status: { in: from }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }] },
        orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
        take: limit,
      });
      return rows.map(toRecord);
    },
    async listPayable(since, limit) {
      const rows = await prisma.complaint.findMany({
        // Багцаас эхлүүлсэн нь: нээлттэй үлдсэн төлбөрийн хуудсаар давхар төлсөн эсэхийг мэднэ
        where: { wirePaymentId: { not: null }, createdAt: { gte: since }, OR: [{ paidAt: null, status: { in: ["AWAITING_PAYMENT", "EXPIRED", "DELETED"] } }, { passId: { not: null } }] },
        orderBy: { wireCheckedAt: { sort: "asc", nulls: "first" } },
        take: limit,
        omit: { input: true, pendingInput: true, result: true, transcript: true },
      });
      return rows.map((r) => toRecord({ ...r, input: null, pendingInput: null, result: null, transcript: null } as Complaint));
    },
    async listOwed(limit) {
      const rows = await prisma.complaint.findMany({
        where: {
          test: false,
          OR: [
            { paidAt: { not: null }, deliveredAt: null, refundedAt: null, status: { notIn: ["DONE", "DELETED"] } },
            { paidAt: null, error: PAYMENT_MISMATCH },
          ],
        },
        orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
        take: limit,
        omit: { input: true, pendingInput: true, result: true, transcript: true },
      });
      return rows.map((r) => toRecord({ ...r, input: null, pendingInput: null, result: null, transcript: null } as Complaint));
    },
    async listPaid(since) {
      const rows = await prisma.complaint.findMany({
        where: { paidAt: { gte: since } },
        select: { id: true, paidAt: true, priceMnt: true, usage: true, refundedAt: true, test: true, status: true, door: true },
      });
      return rows.map((r) => ({ ...r, paidAt: r.paidAt!, status: r.status as ComplaintStatus, usage: (r.usage as unknown as Usage | null) ?? null, door: (r.door === "signed" ? "signed" : "none") as Door }));
    },
    async files(id) {
      const rows = await prisma.complaintFile.findMany({ where: { complaintId: id }, orderBy: { index: "asc" } });
      return rows.map((r): StoredFile => ({ index: r.index, mime: r.mime as StoredMime, bytes: new Uint8Array(r.bytes) }));
    },
    async replaceFiles(id, files) {
      await prisma.$transaction([
        prisma.complaintFile.deleteMany({ where: { complaintId: id } }),
        prisma.complaintFile.createMany({ data: files.map((f) => ({ complaintId: id, ...fileRow(f) })) }),
      ]);
    },
    async deleteFiles(id) {
      await prisma.complaintFile.deleteMany({ where: { complaintId: id } });
    },
  };
}

/** Prisma adapter — PrismaClient-ийг эхний дуудлагад л үүсгэнэ */
export function prismaGomdolStore(source: () => Promise<PrismaClient>): GomdolStore {
  let inner: Promise<GomdolStore> | null = null;
  const get = () => (inner ??= source().then(storeFor));
  const m = <K extends keyof GomdolStore>(k: K): GomdolStore[K] =>
    (async (...a: unknown[]) => ((await get())[k] as (...x: unknown[]) => unknown)(...a)) as GomdolStore[K];
  return {
    create: m("create"),
    getById: m("getById"),
    getByTokenHash: m("getByTokenHash"),
    update: m("update"),
    updateIf: m("updateIf"),
    swapToken: m("swapToken"),
    claim: m("claim"),
    listUnpaidOlderThan: m("listUnpaidOlderThan"),
    listDoneOlderThan: m("listDoneOlderThan"),
    listByAccount: m("listByAccount"),
    listRecent: m("listRecent"),
    listRunnable: m("listRunnable"),
    listPayable: m("listPayable"),
    listOwed: m("listOwed"),
    listPaid: m("listPaid"),
    files: m("files"),
    replaceFiles: m("replaceFiles"),
    deleteFiles: m("deleteFiles"),
  };
}
