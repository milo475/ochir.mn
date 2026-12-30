import { Prisma } from "@prisma/client";
import type { CheckContext } from "@/lib/geree/context";
import type { ContractCheck, PrismaClient } from "@prisma/client";
import { lawSource } from "@/lib/geree/laws/sources";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import type {
  CheckPatch,
  CheckRecord,
  CreateCheckInput,
  GereeStore,
  LawSourceRecord,
  StoredFile,
  StoredMime,
} from "@/lib/geree/store";
import type {
  CheckStatus,
  ContractType,
  LawArticleData,
  LawCode,
  LawParagraph,
  TranscriptPage,
  Usage,
  VerifiedReport,
} from "@/lib/geree/types";

/** Сайтын Postgres (Prisma) — production adapter */

const jsonOrNull = (v: unknown) => (v === null ? Prisma.DbNull : (v as Prisma.InputJsonValue));

function toRecord(c: ContractCheck): CheckRecord {
  return {
    id: c.id,
    tokenHash: c.tokenHash,
    type: c.type as ContractType,
    status: c.status as CheckStatus,
    pageCount: c.pageCount,
    priceMnt: c.priceMnt,
    wirePaymentId: c.wirePaymentId,
    wireCheckedAt: c.wireCheckedAt,
    paidAt: c.paidAt,
    reuploadUsed: c.reuploadUsed,
    attempts: c.attempts,
    lockedUntil: c.lockedUntil,
    transcript: (c.transcript as unknown as TranscriptPage[] | null) ?? null,
    context: (c.context as unknown as CheckContext | null) ?? null,
    report: (c.report as unknown as VerifiedReport | null) ?? null,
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
    accountId: c.accountId,
    passId: c.passId,
  };
}

function toData(patch: CheckPatch): Prisma.ContractCheckUpdateInput {
  const d: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    d[k] = k === "transcript" || k === "report" || k === "usage" || k === "context" ? jsonOrNull(v) : v;
  }
  return d as Prisma.ContractCheckUpdateInput;
}

function storeFor(prisma: PrismaClient): GereeStore {
  return {
    async createCheck(i: CreateCheckInput) {
      const c = await prisma.contractCheck.create({
        data: {
          id: i.id,
          tokenHash: i.tokenHash,
          type: i.type,
          status: i.status ?? "AWAITING_PAYMENT",
          pageCount: i.pageCount,
          priceMnt: i.priceMnt,
          test: i.test ?? false,
          accountId: i.accountId ?? null,
          context: i.context ? (i.context as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
          transcript: i.transcript ? (i.transcript as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
          files: {
            create: i.files.map((f) => ({ index: f.index, mime: f.mime, bytes: Buffer.from(f.bytes), size: f.bytes.byteLength })),
          },
        },
      });
      return toRecord(c);
    },
    async getById(id) {
      const c = await prisma.contractCheck.findUnique({ where: { id } });
      return c ? toRecord(c) : null;
    },
    async getByTokenHash(tokenHash) {
      const c = await prisma.contractCheck.findUnique({ where: { tokenHash } });
      return c ? toRecord(c) : null;
    },
    async update(id, patch) {
      const c = await prisma.contractCheck.update({ where: { id }, data: toData(patch) });
      return toRecord(c);
    },
    async updateIf(id, from, patch) {
      const r = await prisma.contractCheck.updateMany({ where: { id, status: { in: from } }, data: toData(patch) as Prisma.ContractCheckUpdateManyMutationInput });
      if (r.count !== 1) return null;
      const c = await prisma.contractCheck.findUnique({ where: { id } });
      return c ? toRecord(c) : null;
    },
    async swapToken(id, from, to) {
      // Нөхцөл нь lib/geree/delivery.ts → canReissue-тай ижил
      const r = await prisma.contractCheck.updateMany({
        where: { id, tokenHash: from, paidAt: { not: null }, refundedAt: null, status: { not: "DELETED" } },
        data: { tokenHash: to },
      });
      return r.count === 1;
    },
    async claim(id, from, to, leaseMs, now) {
      const r = await prisma.contractCheck.updateMany({
        where: { id, status: { in: from }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }] },
        data: { status: to, lockedUntil: new Date(now.getTime() + leaseMs), attempts: { increment: 1 } },
      });
      if (r.count !== 1) return null;
      const c = await prisma.contractCheck.findUnique({ where: { id } });
      return c ? toRecord(c) : null;
    },
    async files(id) {
      const rows = await prisma.contractFile.findMany({ where: { checkId: id }, orderBy: { index: "asc" } });
      return rows.map((r): StoredFile => ({ index: r.index, mime: r.mime as StoredMime, bytes: new Uint8Array(r.bytes) }));
    },
    async replaceFiles(id, files) {
      await prisma.$transaction([
        prisma.contractFile.deleteMany({ where: { checkId: id } }),
        prisma.contractFile.createMany({
          data: files.map((f) => ({ checkId: id, index: f.index, mime: f.mime, bytes: Buffer.from(f.bytes), size: f.bytes.byteLength })),
        }),
      ]);
    },
    async deleteFiles(id) {
      await prisma.contractFile.deleteMany({ where: { checkId: id } });
    },
    async listUnpaidOlderThan(t) {
      const rows = await prisma.contractCheck.findMany({ where: { status: "AWAITING_PAYMENT", createdAt: { lt: t } }, take: 200 });
      return rows.map(toRecord);
    },
    async listDoneOlderThan(t) {
      const rows = await prisma.contractCheck.findMany({ where: { NOT: { status: "DONE", accountId: { not: null } }, OR: [{ status: { in: ["DONE", "FAILED"] }, doneAt: { lt: t } }, { status: "NEEDS_REUPLOAD", updatedAt: { lt: t } }] }, take: 200 });
      return rows.map(toRecord);
    },
    async listByAccount(accountId, limit) {
      const rows = await prisma.contractCheck.findMany({ where: { accountId, status: { notIn: ["EXPIRED", "DELETED"] } }, orderBy: { createdAt: "desc" }, take: limit, omit: { transcript: true, report: true } });
      // `context`-д гэрээний нэр бий: хүн жагсаалтаасаа таньж олно
      return rows.map((r) => toRecord({ ...r, transcript: null, report: null } as ContractCheck));
    },
    async listRecent(limit) {
      const rows = await prisma.contractCheck.findMany({
        orderBy: { createdAt: "desc" },
        take: limit,
        omit: { transcript: true, report: true, context: true },
      });
      return rows.map((r) => toRecord({ ...r, transcript: null, report: null, context: null } as ContractCheck));
    },
    async listRunnable(from, now, limit) {
      const rows = await prisma.contractCheck.findMany({
        where: { status: { in: from }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }] },
        orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
        take: limit,
      });
      return rows.map(toRecord);
    },
    async listPayable(since, limit) {
      const rows = await prisma.contractCheck.findMany({
        // Багцаас эхлүүлсэн нь: нээлттэй үлдсэн төлбөрийн хуудсаар давхар төлсөн эсэхийг мэднэ
        where: { wirePaymentId: { not: null }, createdAt: { gte: since }, OR: [{ paidAt: null, status: { in: ["AWAITING_PAYMENT", "EXPIRED", "DELETED"] } }, { passId: { not: null } }] },
        orderBy: { wireCheckedAt: { sort: "asc", nulls: "first" } },
        take: limit,
        omit: { transcript: true, report: true, context: true },
      });
      return rows.map((r) => toRecord({ ...r, transcript: null, report: null, context: null } as ContractCheck));
    },
    async listOwed(limit) {
      const rows = await prisma.contractCheck.findMany({
        where: {
          test: false,
          OR: [
            { paidAt: { not: null }, deliveredAt: null, refundedAt: null, status: { notIn: ["DONE", "DELETED"] } },
            { paidAt: null, error: PAYMENT_MISMATCH },
          ],
        },
        orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
        take: limit,
        omit: { transcript: true, report: true, context: true },
      });
      return rows.map((r) => toRecord({ ...r, transcript: null, report: null, context: null } as ContractCheck));
    },
    async listPaid(since) {
      const rows = await prisma.contractCheck.findMany({
        where: { paidAt: { gte: since } },
        select: { id: true, paidAt: true, priceMnt: true, usage: true, refundedAt: true, test: true, status: true },
      });
      return rows.map((r) => ({ ...r, paidAt: r.paidAt!, usage: (r.usage as unknown as Usage | null) ?? null, status: r.status as CheckStatus }));
    },
    async replaceLaw(code, meta, list) {
      await prisma.$transaction([
        prisma.lawArticle.deleteMany({ where: { lawCode: code } }),
        prisma.lawArticle.createMany({
          data: list.map((a) => ({
            id: a.id,
            lawCode: a.lawCode,
            number: a.number,
            title: a.title,
            paragraphs: a.paragraphs as unknown as Prisma.InputJsonValue,
            text: a.text,
            sourceUrl: a.sourceUrl,
            fetchedAt: meta.syncedAt,
          })),
        }),
        prisma.lawSource.upsert({
          where: { code },
          create: { code, title: meta.title, url: meta.url, syncedAt: meta.syncedAt, articleCount: list.length },
          update: { title: meta.title, url: meta.url, syncedAt: meta.syncedAt, articleCount: list.length, error: null, errorAt: null },
        }),
      ]);
    },
    async lawSources() {
      const rows = await prisma.lawSource.findMany();
      return rows.map(
        (r): LawSourceRecord => ({
          code: r.code as LawCode,
          title: r.title,
          url: r.url,
          syncedAt: r.syncedAt,
          articleCount: r.articleCount,
          error: r.error,
          errorAt: r.errorAt,
        }),
      );
    },
    async articleTitles(codes) {
      if (!codes.length) return [];
      const rows = await prisma.lawArticle.findMany({ where: { lawCode: { in: codes } }, select: { id: true, lawCode: true, title: true } });
      return rows.map((r) => ({ ...r, lawCode: r.lawCode as LawCode }));
    },
    async articles(ids) {
      if (!ids.length) return [];
      const rows = await prisma.lawArticle.findMany({ where: { id: { in: ids } } });
      const byId = new Map(rows.map((r) => [r.id, r]));
      return ids
        .map((id) => byId.get(id))
        .filter((r): r is NonNullable<typeof r> => !!r)
        .map(
          (r): LawArticleData => ({
            id: r.id,
            lawCode: r.lawCode as LawCode,
            number: r.number,
            title: r.title,
            paragraphs: r.paragraphs as unknown as LawParagraph[],
            text: r.text,
            sourceUrl: r.sourceUrl,
          }),
        );
    },
    async recordLawError(code, error, at) {
      const src = lawSource(code);
      await prisma.lawSource.upsert({
        where: { code },
        create: { code, title: src?.title ?? code, url: src?.url ?? "", error, errorAt: at },
        update: { error, errorAt: at },
      });
    },
  };
}

/**
 * Prisma adapter. Функц өгвөл PrismaClient-ийг эхний дуудлагад л үүсгэнэ
 * (импорт хийхэд engine ачаалахгүй — тест, memory горимд хэрэгтэй).
 */
export function prismaStore(source: PrismaClient | (() => Promise<PrismaClient>)): GereeStore {
  if (typeof source !== "function") return storeFor(source);
  let inner: Promise<GereeStore> | null = null;
  const get = () => (inner ??= source().then(storeFor));
  const m = <K extends keyof GereeStore>(k: K): GereeStore[K] =>
    (async (...a: unknown[]) => ((await get())[k] as (...x: unknown[]) => unknown)(...a)) as GereeStore[K];
  return {
    createCheck: m("createCheck"),
    getById: m("getById"),
    getByTokenHash: m("getByTokenHash"),
    update: m("update"),
    updateIf: m("updateIf"),
    swapToken: m("swapToken"),
    claim: m("claim"),
    files: m("files"),
    replaceFiles: m("replaceFiles"),
    deleteFiles: m("deleteFiles"),
    listUnpaidOlderThan: m("listUnpaidOlderThan"),
    listDoneOlderThan: m("listDoneOlderThan"),
    listByAccount: m("listByAccount"),
    listRecent: m("listRecent"),
    listRunnable: m("listRunnable"),
    listPayable: m("listPayable"),
    listOwed: m("listOwed"),
    listPaid: m("listPaid"),
    replaceLaw: m("replaceLaw"),
    lawSources: m("lawSources"),
    articleTitles: m("articleTitles"),
    articles: m("articles"),
    recordLawError: m("recordLawError"),
  };
}
