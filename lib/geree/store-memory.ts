import { canReissue } from "@/lib/geree/delivery";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import type {
  CheckPatch,
  CheckRecord,
  CreateCheckInput,
  GereeStore,
  LawSourceRecord,
  StoredFile,
} from "@/lib/geree/store";
import type { LawArticleData, LawCode } from "@/lib/geree/types";

/** Тест, локал туршилтад — процессын санах ойд. Production-д хэрэглэхгүй. */
export function memoryStore(clock: () => Date = () => new Date()): GereeStore {
  const checks = new Map<string, CheckRecord>();
  const files = new Map<string, StoredFile[]>();
  const articles = new Map<string, LawArticleData>();
  const sources = new Map<LawCode, LawSourceRecord>();

  const copy = <T>(x: T): T => structuredClone(x);
  const must = (id: string) => {
    const c = checks.get(id);
    if (!c) throw new Error(`check not found: ${id}`);
    return c;
  };

  return {
    async createCheck(i: CreateCheckInput) {
      const now = clock();
      const rec: CheckRecord = {
        id: i.id,
        tokenHash: i.tokenHash,
        type: i.type,
        status: i.status ?? "AWAITING_PAYMENT",
        pageCount: i.pageCount,
        priceMnt: i.priceMnt,
        wirePaymentId: null,
        wireCheckedAt: null,
        paidAt: null,
        reuploadUsed: false,
        attempts: 0,
        lockedUntil: null,
        transcript: copy(i.transcript ?? null),
        report: null,
        context: copy(i.context ?? null),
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
        accountId: i.accountId ?? null,
        passId: null,
      };
      checks.set(i.id, rec);
      files.set(i.id, copy(i.files));
      return copy(rec);
    },
    async getById(id) {
      const c = checks.get(id);
      return c ? copy(c) : null;
    },
    async getByTokenHash(h) {
      for (const c of checks.values()) if (c.tokenHash === h) return copy(c);
      return null;
    },
    async update(id, patch: CheckPatch) {
      const c = must(id);
      Object.assign(c, copy(patch), { updatedAt: clock() });
      return copy(c);
    },
    async updateIf(id, from, patch: CheckPatch) {
      const c = checks.get(id);
      if (!c || !from.includes(c.status)) return null;
      Object.assign(c, copy(patch), { updatedAt: clock() });
      return copy(c);
    },
    async swapToken(id, from, to) {
      const c = checks.get(id);
      if (!c || c.tokenHash !== from || !canReissue(c)) return false;
      Object.assign(c, { tokenHash: to, updatedAt: clock() });
      return true;
    },
    async claim(id, from, to, leaseMs, now) {
      const c = checks.get(id);
      if (!c || !from.includes(c.status)) return null;
      if (c.lockedUntil && c.lockedUntil.getTime() >= now.getTime()) return null;
      c.status = to;
      c.lockedUntil = new Date(now.getTime() + leaseMs);
      c.attempts += 1;
      c.updatedAt = clock();
      return copy(c);
    },
    async files(id) {
      return copy(files.get(id) ?? []);
    },
    async replaceFiles(id, f) {
      must(id);
      files.set(id, copy(f));
    },
    async deleteFiles(id) {
      files.set(id, []);
    },
    async listUnpaidOlderThan(t) {
      return [...checks.values()].filter((c) => c.status === "AWAITING_PAYMENT" && c.createdAt < t).map(copy);
    },
    async listDoneOlderThan(t) {
      return [...checks.values()].filter((c) => !(c.accountId && c.status === "DONE") && (((c.status === "DONE" || c.status === "FAILED") && c.doneAt !== null && c.doneAt < t) || (c.status === "NEEDS_REUPLOAD" && c.updatedAt < t))).map(copy);
    },
    async listByAccount(accountId, limit) {
      return [...checks.values()]
        .filter((c) => c.accountId === accountId && c.status !== "EXPIRED" && c.status !== "DELETED")
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map((c) => ({ ...copy(c), transcript: null, report: null, context: null }));
    },
    async listRecent(limit) {
      return [...checks.values()]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map((c) => ({ ...copy(c), transcript: null, report: null, context: null }));
    },
    async listRunnable(from, now, limit) {
      return [...checks.values()]
        .filter((c) => from.includes(c.status) && (!c.lockedUntil || c.lockedUntil < now))
        .sort((a, b) => (a.paidAt ?? a.createdAt).getTime() - (b.paidAt ?? b.createdAt).getTime())
        .slice(0, limit)
        .map(copy);
    },
    async listPayable(since, limit) {
      return [...checks.values()]
        .filter((c) => c.wirePaymentId && ((!c.paidAt && (c.status === "AWAITING_PAYMENT" || c.status === "EXPIRED" || c.status === "DELETED")) || c.passId) && c.createdAt >= since)
        .sort((a, b) => (a.wireCheckedAt?.getTime() ?? 0) - (b.wireCheckedAt?.getTime() ?? 0))
        .slice(0, limit)
        .map((c) => ({ ...copy(c), transcript: null, report: null, context: null }));
    },
    async listOwed(limit) {
      return [...checks.values()]
        .filter((c) => !c.test && ((c.paidAt && !c.deliveredAt && !c.refundedAt && c.status !== "DONE" && c.status !== "DELETED") || (!c.paidAt && c.error === PAYMENT_MISMATCH)))
        .sort((a, b) => (a.paidAt ?? a.createdAt).getTime() - (b.paidAt ?? b.createdAt).getTime())
        .slice(0, limit)
        .map((c) => ({ ...copy(c), transcript: null, report: null, context: null }));
    },
    async listPaid(since) {
      return [...checks.values()]
        .filter((c) => c.paidAt && c.paidAt >= since)
        .map((c) => copy({ id: c.id, paidAt: c.paidAt!, priceMnt: c.priceMnt, usage: c.usage, refundedAt: c.refundedAt, test: c.test, status: c.status }));
    },
    async replaceLaw(code, meta, list) {
      for (const [id, a] of articles) if (a.lawCode === code) articles.delete(id);
      for (const a of list) articles.set(a.id, copy(a));
      sources.set(code, {
        code,
        title: meta.title,
        url: meta.url,
        syncedAt: meta.syncedAt,
        articleCount: list.length,
        error: null,
        errorAt: null,
      });
    },
    async lawSources() {
      return [...sources.values()].map(copy);
    },
    async articleTitles(codes) {
      return [...articles.values()].filter((a) => (codes as string[]).includes(a.lawCode)).map(({ id, lawCode, title }) => ({ id, lawCode, title }));
    },
    async articles(ids) {
      return ids.map((id) => articles.get(id)).filter((a): a is LawArticleData => !!a).map(copy);
    },
    async recordLawError(code, error, at) {
      const prev = sources.get(code);
      sources.set(code, {
        code,
        title: prev?.title ?? code,
        url: prev?.url ?? "",
        syncedAt: prev?.syncedAt ?? null,
        articleCount: prev?.articleCount ?? 0,
        error,
        errorAt: at,
      });
    },
  };
}
