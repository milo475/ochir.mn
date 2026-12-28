import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { ACCOUNT_GONE, type PassRecord, type PassStore } from "@/lib/pass/store";

/** Тест, локал туршилтад */
export function memoryPassStore(): PassStore & { orphan(accountId: string): void } {
  const rows = new Map<string, PassRecord>();
  const copy = <T>(x: T): T => structuredClone(x);
  const put = (r: PassRecord, patch: object) => copy(Object.assign(r, copy(patch), { updatedAt: new Date() }));
  const list = (f: (r: PassRecord) => boolean, at: (r: PassRecord) => Date | null) => [...rows.values()].filter(f).sort((a, b) => (at(a)?.getTime() ?? 0) - (at(b)?.getTime() ?? 0)).map(copy);
  return {
    async create({ now, ...i }) {
      const r: PassRecord = { ...i, status: "AWAITING_PAYMENT", wirePaymentId: null, wireCheckedAt: null, paidAt: null, startsAt: null, endsAt: null, period: 0, used: 0, usedTotal: 0, periods: 1, docsUsed: 0, refundedAt: null, error: null, orderedAt: now, createdAt: now, updatedAt: now };
      rows.set(i.id, r);
      return copy(r);
    },
    async getById(id) {
      return copy(rows.get(id) ?? null);
    },
    async update(id, patch) {
      return put(rows.get(id)!, patch);
    },
    async updateUnpaid(id, patch) {
      const r = rows.get(id);
      return r && !r.paidAt ? put(r, patch) : null;
    },
    async listLive(accountId, now) {
      return list((r) => r.accountId === accountId && !!r.paidAt && !r.refundedAt && !!r.endsAt && r.endsAt > now, (r) => r.endsAt);
    },
    async listPayable(since, limit, accountId) {
      return list((r) => !r.paidAt && !!r.wirePaymentId && r.orderedAt >= since && (!accountId || r.accountId === accountId), (r) => r.wireCheckedAt).slice(0, limit);
    },
    async take(id, period, quota) {
      const r = rows.get(id);
      if (!r || r.refundedAt || r.period > period || (r.period === period && r.used >= quota)) return null;
      return put(r, { period, used: r.period === period ? r.used + 1 : 1, usedTotal: r.usedTotal + 1 });
    },
    async giveBack(id, period) {
      const r = rows.get(id);
      if (r && r.period === period && r.used > 0) put(r, { used: r.used - 1, usedTotal: r.usedTotal - 1 });
    },
    async takeDoc(id, force) {
      const r = rows.get(id);
      if (!r || (!force && (r.refundedAt || r.docsUsed >= r.docs))) return false;
      put(r, { docsUsed: r.docsUsed + 1 });
      return true;
    },
    async giveBackDoc(id, until) {
      const r = rows.get(id);
      if (r && r.docsUsed > 0) put(r, { docsUsed: r.docsUsed - 1, endsAt: until && r.endsAt && r.endsAt < until ? until : r.endsAt });
    },
    async expireUnpaid(before) {
      for (const r of rows.values()) if (r.status === "AWAITING_PAYMENT" && r.orderedAt < before) put(r, { status: "EXPIRED" });
    },
    async listOwed(limit) {
      return list((r) => (r.paidAt ? r.error === ACCOUNT_GONE && !r.refundedAt : r.error === PAYMENT_MISMATCH), (r) => r.paidAt ?? r.createdAt).slice(0, limit);
    },
    async listPaid(since) {
      return list((r) => !!r.paidAt && r.paidAt >= since, (r) => r.paidAt).map((r) => ({ id: r.id, paidAt: r.paidAt!, priceMnt: r.priceMnt, usage: null, refundedAt: r.refundedAt, test: false, status: r.status }));
    },
    async recent(limit) {
      return list((r) => !!r.paidAt, (r) => r.paidAt).reverse().slice(0, limit);
    },
    orphan(accountId) {
      for (const r of rows.values()) if (r.accountId === accountId) r.accountId = null;
    },
  };
}
