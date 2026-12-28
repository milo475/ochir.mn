import { canReissue } from "@/lib/geree/delivery";
import { PAYMENT_MISMATCH, type StoredFile } from "@/lib/geree/store";
import type { ComplaintPatch, ComplaintRecord, CreateComplaintInput, GomdolStore } from "@/lib/gomdol/store";

const ENDED = new Set(["DONE", "FAILED", "NEEDS_REVISION", "NEEDS_REUPLOAD"]);

/** Тест, локал туршилтад — процессын санах ойд. Production-д хэрэглэхгүй. */
export function memoryGomdolStore(clock: () => Date = () => new Date()): GomdolStore {
  const rows = new Map<string, ComplaintRecord>();
  const files = new Map<string, StoredFile[]>();
  const copy = <T>(x: T): T => structuredClone(x);
  const must = (id: string) => {
    const c = rows.get(id);
    if (!c) throw new Error(`complaint not found: ${id}`);
    return c;
  };

  return {
    async create(i: CreateComplaintInput) {
      const now = clock();
      const rec: ComplaintRecord = {
        id: i.id,
        tokenHash: i.tokenHash,
        type: i.type,
        status: i.status ?? "AWAITING_PAYMENT",
        priceMnt: i.priceMnt,
        door: i.door ?? "none",
        pageCount: i.pageCount ?? 0,
        reuploadUsed: false,
        transcript: copy(i.transcript ?? null),
        input: copy(i.input),
        wirePaymentId: null,
        wireCheckedAt: null,
        paidAt: null,
        revisionUsed: false,
        attempts: 0,
        lockedUntil: null,
        result: null,
        message: null,
        error: null,
        test: i.test ?? false,
        usage: null,
        createdAt: now,
        updatedAt: now,
        doneAt: null,
        aiFailures: 0,
        resubmits: 0,
        deliveredAt: null,
        refundedAt: null,
        pendingInput: null,
        accountId: i.accountId ?? null,
        passId: null,
      };
      rows.set(i.id, rec);
      files.set(i.id, copy(i.files ?? []));
      return copy(rec);
    },
    async getById(id) {
      const c = rows.get(id);
      return c ? copy(c) : null;
    },
    async getByTokenHash(h) {
      for (const c of rows.values()) if (c.tokenHash === h) return copy(c);
      return null;
    },
    async update(id, patch: ComplaintPatch) {
      const c = must(id);
      Object.assign(c, copy(patch), { updatedAt: clock() });
      return copy(c);
    },
    async updateIf(id, from, patch: ComplaintPatch) {
      const c = rows.get(id);
      if (!c || !from.includes(c.status)) return null;
      Object.assign(c, copy(patch), { updatedAt: clock() });
      return copy(c);
    },
    async swapToken(id, from, to) {
      const c = rows.get(id);
      if (!c || c.tokenHash !== from || !canReissue(c)) return false;
      Object.assign(c, { tokenHash: to, updatedAt: clock() });
      return true;
    },
    async claim(id, from, to, leaseMs, now) {
      const c = rows.get(id);
      if (!c || !from.includes(c.status)) return null;
      if (c.lockedUntil && c.lockedUntil.getTime() >= now.getTime()) return null;
      c.status = to;
      c.lockedUntil = new Date(now.getTime() + leaseMs);
      c.attempts += 1;
      c.updatedAt = clock();
      return copy(c);
    },
    async listUnpaidOlderThan(t) {
      return [...rows.values()].filter((c) => c.status === "AWAITING_PAYMENT" && c.createdAt < t).map(copy);
    },
    async listDoneOlderThan(t) {
      return [...rows.values()].filter((c) => ENDED.has(c.status) && !(c.accountId && c.status === "DONE") && (c.doneAt ?? c.updatedAt) < t).map(copy);
    },
    async listByAccount(accountId, limit) {
      return [...rows.values()]
        .filter((c) => c.accountId === accountId && c.status !== "EXPIRED" && c.status !== "DELETED")
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map((c) => ({ ...copy(c), input: null, pendingInput: null, result: null, transcript: null }));
    },
    async listRecent(limit) {
      return [...rows.values()]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map((c) => ({ ...copy(c), input: null, pendingInput: null, result: null, transcript: null }));
    },
    async listRunnable(from, now, limit) {
      return [...rows.values()]
        .filter((c) => from.includes(c.status) && (!c.lockedUntil || c.lockedUntil < now))
        .sort((a, b) => (a.paidAt ?? a.createdAt).getTime() - (b.paidAt ?? b.createdAt).getTime())
        .slice(0, limit)
        .map(copy);
    },
    async listPayable(since, limit) {
      return [...rows.values()]
        .filter((c) => c.wirePaymentId && ((!c.paidAt && (c.status === "AWAITING_PAYMENT" || c.status === "EXPIRED" || c.status === "DELETED")) || c.passId) && c.createdAt >= since)
        .sort((a, b) => (a.wireCheckedAt?.getTime() ?? 0) - (b.wireCheckedAt?.getTime() ?? 0))
        .slice(0, limit)
        .map((c) => ({ ...copy(c), input: null, pendingInput: null, result: null, transcript: null }));
    },
    async listOwed(limit) {
      return [...rows.values()]
        .filter((c) => !c.test && ((c.paidAt && !c.deliveredAt && !c.refundedAt && c.status !== "DONE" && c.status !== "DELETED") || (!c.paidAt && c.error === PAYMENT_MISMATCH)))
        .sort((a, b) => (a.paidAt ?? a.createdAt).getTime() - (b.paidAt ?? b.createdAt).getTime())
        .slice(0, limit)
        .map((c) => ({ ...copy(c), input: null, pendingInput: null, result: null, transcript: null }));
    },
    async listPaid(since) {
      return [...rows.values()]
        .filter((c) => c.paidAt && c.paidAt >= since)
        .map((c) => copy({ id: c.id, paidAt: c.paidAt!, priceMnt: c.priceMnt, usage: c.usage, refundedAt: c.refundedAt, test: c.test, status: c.status, door: c.door }));
    },
    async files(id) {
      return copy(files.get(id) ?? []);
    },
    async replaceFiles(id, f) {
      files.set(id, copy(f));
    },
    async deleteFiles(id) {
      files.set(id, []);
    },
  };
}
