import type { ComplaintPatch, ComplaintRecord, CreateComplaintInput, GomdolStore } from "@/lib/gomdol/store";

const ENDED = new Set(["DONE", "FAILED", "NEEDS_REVISION"]);

/** Тест, локал туршилтад — процессын санах ойд. Production-д хэрэглэхгүй. */
export function memoryGomdolStore(clock: () => Date = () => new Date()): GomdolStore {
  const rows = new Map<string, ComplaintRecord>();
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
      return [...rows.values()].filter((c) => ENDED.has(c.status) && (c.doneAt ?? c.updatedAt) < t).map(copy);
    },
    async listRecent(limit) {
      return [...rows.values()]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map((c) => ({ ...copy(c), input: null, result: null }));
    },
  };
}
