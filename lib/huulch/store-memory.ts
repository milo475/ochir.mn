import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { UNPAID, type ReviewRecord, type ReviewStore } from "@/lib/huulch/store";

/** Тест, локал туршилтад — процессын санах ойд */
export function memoryReviewStore(clock: () => Date = () => new Date()): ReviewStore {
  const rows = new Map<string, ReviewRecord>();
  const copy = <T>(x: T): T => structuredClone(x);
  const put = (r: ReviewRecord, patch: object) => copy(Object.assign(r, copy(patch), { updatedAt: clock() }));
  const list = (f: (r: ReviewRecord) => boolean, at: (r: ReviewRecord) => Date | null) =>
    [...rows.values()].filter(f).sort((a, b) => (at(a)?.getTime() ?? 0) - (at(b)?.getTime() ?? 0)).map(copy);
  return {
    async create(i) {
      if ([...rows.values()].some((r) => r.kind === i.kind && r.refId === i.refId)) return null;
      const now = clock();
      const r: ReviewRecord = {
        ...i,
        status: "AWAITING_PAYMENT",
        answer: null,
        wirePaymentId: null,
        wireCheckedAt: null,
        paidAt: null,
        dueAt: null,
        remindedAt: null,
        answeredAt: null,
        refundedAt: null,
        error: null,
        orderedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      rows.set(i.id, r);
      return copy(r);
    },
    async getById(id) {
      return copy(rows.get(id) ?? null);
    },
    async getByRef(kind, refId) {
      return copy([...rows.values()].find((r) => r.kind === kind && r.refId === refId) ?? null);
    },
    async update(id, patch) {
      return put(rows.get(id)!, patch);
    },
    async updateIf(id, from, patch) {
      const r = rows.get(id);
      return r && from.includes(r.status) ? put(r, patch) : null;
    },
    async listForLawyer(limit) {
      return list((r) => !r.refundedAt && (r.status === "PAID" || r.status === "ANSWERED"), (r) => r.paidAt).reverse().slice(0, limit);
    },
    async listPayable(since, limit) {
      return list((r) => !r.paidAt && !!r.wirePaymentId && UNPAID.includes(r.status) && r.orderedAt >= since, (r) => r.wireCheckedAt).slice(0, limit);
    },
    async listUnpaidOlderThan(t) {
      return list((r) => r.status === "AWAITING_PAYMENT" && r.orderedAt < t, (r) => r.createdAt);
    },
    async listWithContent(limit) {
      return list((r) => r.question !== null || r.phone !== null || r.answer !== null, (r) => r.createdAt).slice(0, limit);
    },
    async listOwed(limit) {
      return list((r) => (r.paidAt ? !r.answeredAt && !r.refundedAt : r.error === PAYMENT_MISMATCH), (r) => r.paidAt ?? r.createdAt).slice(0, limit);
    },
    async listPaid(since) {
      return list((r) => !!r.paidAt && r.paidAt >= since, (r) => r.paidAt).map((r) => ({ id: r.id, paidAt: r.paidAt!, priceMnt: r.priceMnt, usage: null, refundedAt: r.refundedAt, test: false, status: r.status }));
    },
  };
}
