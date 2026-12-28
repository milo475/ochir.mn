import { canReissue } from "@/lib/geree/delivery";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { ENDED, type DraftRecord, type DraftStore } from "@/lib/bichuuleh/store";

/** Тест, локал туршилтад — процессын санах ойд. Production-д хэрэглэхгүй. */
export function memoryDraftStore(clock: () => Date = () => new Date()): DraftStore {
  const rows = new Map<string, DraftRecord>();
  const copy = <T>(x: T): T => structuredClone(x);
  const slim = (c: DraftRecord): DraftRecord => ({ ...copy(c), input: null, pendingInput: null, result: null });
  const byPaid = (a: DraftRecord, b: DraftRecord) => (a.paidAt ?? a.createdAt).getTime() - (b.paidAt ?? b.createdAt).getTime();
  const put = (c: DraftRecord, patch: object) => copy(Object.assign(c, copy(patch), { updatedAt: clock() }));
  return {
    async create(i) {
      const now = clock();
      const rec: DraftRecord = {
        ...copy(i),
        pendingInput: null,
        result: null,
        wirePaymentId: null,
        wireCheckedAt: null,
        paidAt: null,
        revisionUsed: false,
        attempts: 0,
        aiFailures: 0,
        resubmits: 0,
        lockedUntil: null,
        message: null,
        error: null,
        usage: null,
        createdAt: now,
        updatedAt: now,
        doneAt: null,
        deliveredAt: null,
        refundedAt: null,
        accountId: i.accountId ?? null,
        passId: null,
      };
      rows.set(i.id, rec);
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
    async update(id, patch) {
      const c = rows.get(id);
      if (!c) throw new Error(`draft not found: ${id}`);
      return put(c, patch);
    },
    async updateIf(id, from, patch) {
      const c = rows.get(id);
      return c && from.includes(c.status) ? put(c, patch) : null;
    },
    async swapToken(id, from, to) {
      const c = rows.get(id);
      if (!c || c.tokenHash !== from || !canReissue(c)) return false;
      put(c, { tokenHash: to });
      return true;
    },
    async claim(id, from, to, leaseMs, now) {
      const c = rows.get(id);
      if (!c || !from.includes(c.status) || (c.lockedUntil && c.lockedUntil >= now)) return null;
      return put(c, { status: to, lockedUntil: new Date(now.getTime() + leaseMs), attempts: c.attempts + 1 });
    },
    async listUnpaidOlderThan(t) {
      return [...rows.values()].filter((c) => c.status === "AWAITING_PAYMENT" && c.createdAt < t).map(copy);
    },
    async listDoneOlderThan(t) {
      return [...rows.values()].filter((c) => ENDED.includes(c.status) && !(c.accountId && c.status === "DONE") && (c.doneAt ?? c.updatedAt) < t).map(copy);
    },
    async listByAccount(accountId, limit) {
      return [...rows.values()]
        .filter((c) => c.accountId === accountId && c.status !== "EXPIRED" && c.status !== "DELETED")
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map(slim);
    },
    async listRecent(limit) {
      return [...rows.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit).map(slim);
    },
    async listRunnable(from, now, limit) {
      return [...rows.values()].filter((c) => from.includes(c.status) && (!c.lockedUntil || c.lockedUntil < now)).sort(byPaid).slice(0, limit).map(slim);
    },
    async listPayable(since, limit) {
      return [...rows.values()]
        .filter((c) => c.wirePaymentId && ((!c.paidAt && ["AWAITING_PAYMENT", "EXPIRED", "DELETED"].includes(c.status)) || c.passId) && c.createdAt >= since)
        .sort((a, b) => (a.wireCheckedAt?.getTime() ?? 0) - (b.wireCheckedAt?.getTime() ?? 0))
        .slice(0, limit)
        .map(slim);
    },
    async listOwed(limit) {
      return [...rows.values()]
        .filter((c) => !c.test && ((c.paidAt && !c.deliveredAt && !c.refundedAt && c.status !== "DONE" && c.status !== "DELETED") || (!c.paidAt && c.error === PAYMENT_MISMATCH)))
        .sort(byPaid)
        .slice(0, limit)
        .map(slim);
    },
    async listPaid(since) {
      return [...rows.values()]
        .filter((c) => c.paidAt && c.paidAt >= since)
        .map((c) => copy({ id: c.id, paidAt: c.paidAt!, priceMnt: c.priceMnt, usage: c.usage, refundedAt: c.refundedAt, test: c.test, status: c.status }));
    },
  };
}
