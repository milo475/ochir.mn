import { tg } from "@/data/prices";
import { AiOutputError, type GereeAi, type ReviewDecision, type TranscribeResult } from "@/lib/geree/ai";
import { inForce } from "@/lib/geree/laws/in-force";
import { articlesForBasis } from "@/lib/geree/laws/selection";
import { lawLibraryStatus, maybeAutoSync } from "@/lib/geree/laws/sync";
import { pdfPageCount } from "@/lib/geree/pdf";
import { priceForPages, type Pricing } from "@/lib/geree/price";
import type { CheckRecord, GereeStore, StoredFile } from "@/lib/geree/store";
import { CHECK_ID_RE, TOKEN_RE, hashToken, newCheckId, newToken } from "@/lib/geree/token";
import {
  CONTRACT_TYPE_LABEL,
  type CheckStatus,
  type ContractType,
  type TranscriptPage,
  type Usage,
  type VerifiedFinding,
  type VerifiedReport,
} from "@/lib/geree/types";
import { LAW_WORDS, segmentTranscript, verifyReport } from "@/lib/geree/verify";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";

/**
 * Гэрээ шалгагчийн үйлчилгээ: шалгалт үүсгэх, Wire төлбөр (webhook-гүй —
 * API-аас шалгана), AI ажил (lease-тэй, нэг удаа нэг процесс), цэвэрлэгээ.
 * Гэрээний агуулга (текст, тайлан) log, Telegram-д хэзээ ч орохгүй.
 */

export interface GereeDeps {
  store: GereeStore;
  ai: GereeAi;
  wire: WirePort;
  now(): Date;
  notify(t: string): Promise<void>;
  siteUrl: string;
  /** Хуудасны тоогоор үнэ (lib/geree/price.ts) */
  pricing: Pricing;
  checklists: Record<ContractType, string[]>;
  relevant: Record<ContractType, string[]>;
  /** AI, Wire түлхүүр (эсвэл локал fake) бэлэн эсэх */
  configured: boolean;
  /** Хуулийн санг автоматаар шинэчлэх (production: fetchLegalinfo). Байхгүй бол алгасна. */
  fetchHtml?: (url: string) => Promise<string>;
}

export interface CheckView {
  id: string;
  type: ContractType;
  typeLabel: string;
  status: CheckStatus;
  pageCount: number;
  priceMnt: number;
  reuploadAvailable: boolean;
  report: VerifiedReport | null;
  transcript: TranscriptPage[] | null;
  createdAt: string;
  deleteAt: string | null;
  message: string | null;
}

export type ServiceErrorCode = "not_found" | "bad_state";

export class ServiceError extends Error {
  constructor(readonly code: ServiceErrorCode) {
    super(code);
    this.name = "ServiceError";
  }
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Ажлын түрээс — AI алхам бүрийн өмнө сунгана */
const LEASE_MS = 15 * MINUTE;
const WIRE_THROTTLE_MS = 10_000;
const UNPAID_TTL_MS = DAY;
const RETENTION_MS = 30 * DAY;
const MAX_ATTEMPTS = 3;
/** Алдааны дараа дахин оролдох хүртэл: 1, 2 минут */
const BACKOFF_MS = MINUTE;
const CHECKOUT_BUCKET_MS = 10 * MINUTE;
const MAX_UNREADABLE = 0.15;
const MIN_WORDS = 20;
const CLEANUP_EVERY_MS = HOUR;

const RUNNABLE: CheckStatus[] = ["PAID", "READING", "ANALYZING"];
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);
const ZERO: Usage = { inputTokens: 0, outputTokens: 0 };

type Problem = "language" | "notContract" | "unreadable" | "filesGone";
const PROBLEM: Record<Problem, { ask: string; short: string }> = {
  language: {
    ask: "Гэрээний текст монгол хэл дээр биш байна. Одоогоор зөвхөн монгол хэлээрх гэрээ шалгана — монгол хувилбарыг нь оруулна уу.",
    short: "монгол хэл дээр биш",
  },
  notContract: {
    ask: "Оруулсан хуудсууд гэрээ биш юм шиг байна. Гэрээний хуудсуудаа дахин оруулна уу.",
    short: "гэрээ биш",
  },
  unreadable: {
    ask: "Зарим хэсэг тод уншигдсангүй. Гэрэлтэй газар, хуудсыг бүтнээр нь, тод зураг авч дахин оруулна уу.",
    short: "тод уншигдахгүй",
  },
  filesGone: {
    ask: "Файл хадгалах хугацаа дууссан тул гэрээгээ дахин оруулна уу.",
    short: "файл устсан",
  },
};
const FAILED_TECH = "Техникийн алдааны улмаас шалгалт дуусаагүй. Бид мэдэгдэл авсан — дахин ажиллуулах эсвэл төлбөрийг буцаана.";
const failedAfterReupload = (p: Problem) =>
  `Дахин оруулсан хуудсуудыг ч шалгаж чадсангүй (${PROBLEM[p].short}). Төлбөрөө буцаалгахын тулд бидэнтэй холбогдоно уу.`;

const addUsage = (a: Usage, b: Usage): Usage => ({ inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens });
const later = (d: GereeDeps, ms: number) => new Date(d.now().getTime() + ms);

/** Алдааны товч нэр — гэрээний агуулгагүй */
function errLabel(e: unknown): string {
  if (e instanceof AiOutputError) return `${e.name}: ${e.message}`.slice(0, 200);
  if (e instanceof Error) {
    const status = (e as { status?: unknown }).status;
    return `${e.name}${typeof status === "number" ? ` ${status}` : ""}`.slice(0, 200);
  }
  return "Error";
}

// ───────────────────────── Нээлттэй эсэх ─────────────────────────

export async function gereeOpen(d: GereeDeps): Promise<{ open: boolean; reason: "config" | "library" | null }> {
  if (!d.configured) return { open: false, reason: "config" };
  if (!(await lawLibraryStatus(d.store)).ready) {
    // Хаалттай үед хүсэлт (cleanup) ирэхгүй тул санг эндээс өөрөө татаж эхлүүлнэ (24 цагийн backoff-тэй)
    if (d.fetchHtml) void maybeAutoSync({ store: d.store, fetchHtml: d.fetchHtml, now: d.now, notify: d.notify });
    return { open: false, reason: "library" };
  }
  return { open: true, reason: null };
}

// ───────────────────────── Харагдац ─────────────────────────

function toView(c: CheckRecord): CheckView {
  const deleted = c.status === "DELETED";
  let deleteAt: string | null = null;
  if ((c.status === "DONE" || c.status === "FAILED") && c.doneAt) deleteAt = new Date(c.doneAt.getTime() + RETENTION_MS).toISOString();
  else if (c.status === "AWAITING_PAYMENT") deleteAt = new Date(c.createdAt.getTime() + UNPAID_TTL_MS).toISOString();
  return {
    id: c.id,
    type: c.type,
    typeLabel: CONTRACT_TYPE_LABEL[c.type],
    status: c.status,
    pageCount: c.pageCount,
    priceMnt: c.priceMnt,
    reuploadAvailable: c.status === "NEEDS_REUPLOAD" && !c.reuploadUsed,
    report: deleted ? null : c.report,
    transcript: deleted ? null : c.transcript,
    createdAt: c.createdAt.toISOString(),
    deleteAt,
    message: deleted ? null : c.message,
  };
}

async function findByToken(d: GereeDeps, token: string): Promise<CheckRecord | null> {
  if (!TOKEN_RE.test(token)) return null;
  return d.store.getByTokenHash(hashToken(token));
}

const isRunnable = (c: CheckRecord, now: Date) => RUNNABLE.includes(c.status) && (!c.lockedUntil || c.lockedUntil.getTime() < now.getTime());

async function countPages(files: StoredFile[]): Promise<number> {
  let n = 0;
  for (const f of files) n += f.mime === "application/pdf" ? await pdfPageCount(f.bytes) : 1;
  return n;
}

// ───────────────────────── Үүсгэх, харах ─────────────────────────

export async function createCheck(
  d: GereeDeps,
  i: { type: ContractType; files: StoredFile[]; test?: boolean },
): Promise<{ id: string; token: string; priceMnt: number; pageCount: number }> {
  const id = newCheckId();
  const token = newToken();
  const pageCount = await countPages(i.files);
  const priceMnt = priceForPages(pageCount, d.pricing);
  await d.store.createCheck({
    id,
    tokenHash: hashToken(token),
    type: i.type,
    priceMnt,
    pageCount,
    files: i.files,
    test: !!i.test,
    status: i.test ? "PAID" : "AWAITING_PAYMENT",
  });
  if (i.test) {
    await d.store.update(id, { paidAt: d.now() });
    kick(d, id);
  }
  maybeCleanup(d);
  return { id, token, priceMnt, pageCount };
}

export async function viewByToken(d: GereeDeps, token: string): Promise<CheckView | null> {
  let c = await findByToken(d, token);
  if (!c) return null;
  if ((c.status === "AWAITING_PAYMENT" || c.status === "EXPIRED") && c.wirePaymentId) c = await refreshPayment(d, c);
  if (isRunnable(c, d.now())) kick(d, c.id);
  maybeCleanup(d);
  return toView(c);
}

/** Wire-аас буцаж ирэх хуудас (/geree/r/<id>) — token-гүй, зөвхөн төлбөр шалгана */
export async function confirmById(d: GereeDeps, id: string): Promise<CheckRecord | null> {
  if (!CHECK_ID_RE.test(id)) return null;
  let c = await d.store.getById(id);
  if (!c) return null;
  if ((c.status === "AWAITING_PAYMENT" || c.status === "EXPIRED") && c.wirePaymentId) c = await refreshPayment(d, c);
  if (isRunnable(c, d.now())) kick(d, c.id);
  return c;
}

// ───────────────────────── Төлбөр ─────────────────────────

/** Манай энэ шалгалтад зориулж үүсгэсэн, бүтэн дүнтэй PI эсэх */
const piMatches = (pi: WirePaymentIntent, c: CheckRecord) =>
  pi.metadata.app === "ochir-site" && pi.metadata.kind === "geree" && pi.metadata.ref === c.id && pi.amount === c.priceMnt && pi.currency === "MNT";

async function markPaid(d: GereeDeps, c: CheckRecord, now: Date): Promise<CheckRecord | null> {
  const r = await d.store.updateIf(c.id, ["AWAITING_PAYMENT", "EXPIRED"], { status: "PAID", paidAt: now, wireCheckedAt: now, lockedUntil: null, attempts: 0 });
  if (!r) return null;
  if (!r.test) {
    await d.notify(`💳 Гэрээ шалгалт: ${tg(r.priceMnt)} орлоо — ${CONTRACT_TYPE_LABEL[r.type]}, ${r.pageCount} хуудас`).catch(() => undefined);
  }
  kick(d, r.id);
  return r;
}

/** Wire-аас PI-г дахин унших (нэг шалгалтад ~10 секундэд нэгээс олон удаа асуухгүй) */
async function refreshPayment(d: GereeDeps, c: CheckRecord): Promise<CheckRecord> {
  const now = d.now();
  if (!c.wirePaymentId) return c;
  if (c.wireCheckedAt && now.getTime() - c.wireCheckedAt.getTime() < WIRE_THROTTLE_MS) return c;
  let pi: WirePaymentIntent;
  try {
    pi = await d.wire.retrievePaymentIntent(c.wirePaymentId);
  } catch (e) {
    console.warn(`[geree] Wire retrieve ${c.id}: ${errLabel(e)}`);
    return d.store.update(c.id, { wireCheckedAt: now });
  }
  if (pi.status === "succeeded") {
    if (piMatches(pi, c)) {
      const paid = await markPaid(d, c, now);
      if (paid) return paid;
    } else {
      console.warn(`[geree] Wire PI ${pi.id} succeeded but does not match check ${c.id}`);
    }
  }
  return d.store.update(c.id, { wireCheckedAt: now });
}

export async function startPayment(d: GereeDeps, token: string): Promise<{ url: string }> {
  const c = await findByToken(d, token);
  if (!c) throw new ServiceError("not_found");
  const viewUrl = `${d.siteUrl}/geree/${token}`;
  if (c.status !== "AWAITING_PAYMENT") {
    if (c.status === "EXPIRED" || c.status === "DELETED") throw new ServiceError("bad_state");
    return { url: viewUrl };
  }
  const now = d.now();
  let piId: string | null = null;
  if (c.wirePaymentId) {
    const pi = await d.wire.retrievePaymentIntent(c.wirePaymentId);
    if (pi.status === "succeeded" && piMatches(pi, c)) {
      await markPaid(d, c, now);
      return { url: viewUrl };
    }
    const expired = pi.expiresAt !== null && pi.expiresAt * 1000 <= now.getTime();
    const dead = WIRE_DEAD.has(pi.status) || (expired && pi.status !== "processing");
    if (!dead) piId = pi.id;
  }
  if (!piId) {
    const pi = await d.wire.createPaymentIntent({
      amount: c.priceMnt,
      description: `Гэрээ шалгах — ${CONTRACT_TYPE_LABEL[c.type]}`,
      metadata: { app: "ochir-site", kind: "geree", ref: c.id },
      // Хуучин PI цуцлагдсан/хугацаа дууссан бол шинэ түлхүүр — зэрэг дарсан ч нэг PI
      idempotencyKey: c.wirePaymentId ? `geree-${c.id}-pi-${c.wirePaymentId}` : `geree-${c.id}-pi`,
    });
    piId = pi.id;
    if (!(await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { wirePaymentId: piId }))) throw new ServiceError("bad_state");
  }
  const s = await d.wire.createCheckoutSession({
    paymentIntentId: piId,
    successUrl: `${d.siteUrl}/geree/r/${c.id}?paid=1`,
    cancelUrl: `${d.siteUrl}/geree/r/${c.id}`,
    idempotencyKey: `geree-${c.id}-cs-${piId}-${Math.floor(now.getTime() / CHECKOUT_BUCKET_MS)}`,
  });
  return { url: s.url };
}

// ───────────────────────── Дахин оруулах, устгах ─────────────────────────

export async function reupload(d: GereeDeps, token: string, files: StoredFile[]): Promise<void> {
  const c = await findByToken(d, token);
  if (!c) throw new ServiceError("not_found");
  if (c.status !== "NEEDS_REUPLOAD" || c.reuploadUsed) throw new ServiceError("bad_state");
  const pageCount = await countPages(files);
  await d.store.replaceFiles(c.id, files);
  const r = await d.store.updateIf(c.id, ["NEEDS_REUPLOAD"], {
    status: "PAID",
    reuploadUsed: true,
    transcript: null,
    message: null,
    error: null,
    attempts: 0,
    lockedUntil: null,
    pageCount,
  });
  if (!r) throw new ServiceError("bad_state");
  kick(d, c.id);
}

export async function deleteCheck(d: GereeDeps, token: string): Promise<boolean> {
  const c = await findByToken(d, token);
  if (!c) return false;
  await d.store.deleteFiles(c.id);
  await d.store.update(c.id, { status: "DELETED", transcript: null, report: null, message: null, error: null, lockedUntil: null });
  controllers.get(d.store)?.get(c.id)?.abort(); // ажиллаж буй AI дуудлагыг тасална
  return true;
}

// ───────────────────────── Админ ─────────────────────────

/** Амжилтгүй (FAILED) шалгалтыг дахин ажиллуулах — оролдлогыг 0-ээс */
export async function adminRetry(d: GereeDeps, id: string): Promise<boolean> {
  const r = await d.store.updateIf(id, ["FAILED"], { status: "PAID", attempts: 0, lockedUntil: null, error: null, message: null, doneAt: null });
  if (!r) return false;
  kick(d, id);
  return true;
}

// ───────────────────────── Ажил ─────────────────────────

function transcriptProblem(t: TranscribeResult): Problem | null {
  if (t.language !== "mn") return "language";
  if (!t.isContract) return "notContract";
  const words = t.pages.reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0);
  const unreadable = t.pages.reduce((n, p) => n + p.unreadable, 0);
  if (words < MIN_WORDS || unreadable / words > MAX_UNREADABLE) return "unreadable";
  return null;
}

/** Нягтлалтын шийдвэрийг хэрэглээд, хууль дурдсан үндэслэлгүй зүйлсийг эцэслэн хасна */
function applyReview(report: VerifiedReport, decisions: ReviewDecision[]): VerifiedReport {
  const byId = new Map(decisions.map((x) => [x.findingId, x]));
  const dropped = { ...report.dropped };
  const findings: VerifiedFinding[] = [];
  for (const f of report.findings) {
    const dec = byId.get(f.id);
    if (dec?.action === "drop") {
      dropped.findings += 1;
      continue;
    }
    const { needsReview, ...g } = f;
    if (dec?.action === "fix") {
      if (dec.explanation?.trim()) g.explanation = dec.explanation.trim();
      if (dec.recommendation?.trim()) g.recommendation = dec.recommendation.trim();
    }
    const lawy = g.basis === "advice" && (LAW_WORDS.test(g.explanation) || LAW_WORDS.test(g.recommendation));
    if (lawy || (needsReview && !dec)) {
      dropped.findings += 1;
      continue;
    }
    findings.push(g);
  }
  const missing = report.missing.flatMap(({ needsReview, ...m }) => {
    if (needsReview) {
      dropped.missing += 1;
      return [];
    }
    return [m];
  });
  return {
    ...report,
    riskLevel: findings[0]?.severity ?? "low",
    top: findings.slice(0, 3).map((f) => f.title),
    findings,
    missing,
    dropped,
  };
}

async function notifyFailed(d: GereeDeps, id: string) {
  await d.notify(`⚠️ Гэрээ шалгалт амжилтгүй: ${id}`).catch(() => undefined);
}

async function needsReupload(d: GereeDeps, c: CheckRecord, problem: Problem, usage: Usage, from: CheckStatus[]) {
  await d.store.deleteFiles(c.id);
  if (c.reuploadUsed) {
    const r = await d.store.updateIf(c.id, from, {
      status: "FAILED",
      message: failedAfterReupload(problem),
      transcript: null,
      lockedUntil: null,
      usage,
      doneAt: d.now(),
    });
    if (r) await notifyFailed(d, c.id);
  } else {
    await d.store.updateIf(c.id, from, { status: "NEEDS_REUPLOAD", message: PROBLEM[problem].ask, transcript: null, lockedUntil: null, usage });
  }
}

/**
 * Нэг шалгалтыг ажиллуулна: унших → (файл устгах) → шинжлэх → баталгаажуулах → нягтлах → DONE.
 * Lease-ээр нэг удаа нэг л процесс; алдаа гарвал 1, 2 минутын дараа дахин, 3 дахь удаад FAILED.
 */
/** Энэ процесст ажиллаж буй ажлууд — устгахад AI дуудлагыг тасална (store тус бүрээр) */
const controllers = new WeakMap<GereeStore, Map<string, AbortController>>();

export async function runJob(d: GereeDeps, id: string): Promise<void> {
  const c = await d.store.claim(id, RUNNABLE, "READING", LEASE_MS, d.now());
  if (!c) return;
  let reg = controllers.get(d.store);
  if (!reg) controllers.set(d.store, (reg = new Map()));
  const ctl = new AbortController();
  reg.set(id, ctl);
  const { signal } = ctl;
  let usage = c.usage ?? ZERO;
  /** Lease сунгана. Шалгалт устгагдсан/өөрчлөгдсөн бол (өөр процесс ч байж болно) AI дуудлагыг тасална. */
  const renew = async (status: CheckStatus): Promise<boolean> => {
    const ok = !!(await d.store.updateIf(id, [status], { lockedUntil: later(d, LEASE_MS) }));
    if (!ok) ctl.abort();
    return ok;
  };
  try {
    let transcript = c.transcript;
    if (!transcript) {
      const files = await d.store.files(id);
      if (!files.length) return await needsReupload(d, c, "filesGone", usage, ["READING"]);
      const t = await d.ai.transcribe(
        files.map((f) => ({ mime: f.mime, bytes: f.bytes })),
        { onBatch: async () => void (await renew("READING")), signal },
      );
      usage = addUsage(usage, t.usage);
      const problem = transcriptProblem(t);
      if (problem) return await needsReupload(d, c, problem, usage, ["READING"]);
      const saved = await d.store.updateIf(id, ["READING"], { transcript: t.pages, status: "ANALYZING", lockedUntil: later(d, LEASE_MS), usage });
      if (!saved) return; // устгагдсан
      await d.store.deleteFiles(id);
      transcript = t.pages;
    } else if (!(await d.store.updateIf(id, ["READING"], { status: "ANALYZING", lockedUntil: later(d, LEASE_MS) }))) {
      return;
    }

    const segments = segmentTranscript(transcript);
    const wanted = d.relevant[c.type];
    const stored = await d.store.articles(wanted);
    if (stored.length < wanted.length) throw new Error("LawLibraryIncomplete");
    // Хүчингүй болсон, хараахан мөрдөгдөөгүй хэсгийг AI-д, тайланд хуулийн заалт гэж өгөхгүй
    const articles = inForce(stored, d.now());
    const a = await d.ai.analyze({ type: c.type, segments, articles, checklist: d.checklists[c.type], signal });
    usage = addUsage(usage, a.usage);
    if (!a.report.isContract) return await needsReupload(d, c, "notContract", usage, ["ANALYZING"]);

    // Орон сууц захиалга: AI-ийн сонгосон бүлгийн зүйлсийг л үлдээнэ — нөгөө бүлгийн ишлэл хасагдана
    const usable = articlesForBasis(c.type, a.report.apartmentBasis, articles);
    let report = verifyReport(a.report, segments, usable);
    let decisions: ReviewDecision[] = [];
    if (report.findings.length) {
      if (!(await renew("ANALYZING"))) return; // устгагдсан — хянах дуудлагад мөнгө үрэхгүй
      const r = await d.ai.review({ findings: report.findings, segments, articles: usable, signal });
      usage = addUsage(usage, r.usage);
      decisions = r.decisions;
    }
    report = applyReview(report, decisions);
    await d.store.updateIf(id, ["ANALYZING"], { status: "DONE", report, doneAt: d.now(), lockedUntil: null, usage, error: null, message: null });
  } catch (e) {
    if (signal.aborted) return; // устгагдсан — дуудлагыг санаатай тасалсан
    if (e instanceof AiOutputError) usage = addUsage(usage, e.usage);
    const error = errLabel(e);
    console.warn(`[geree] job ${id} attempt ${c.attempts}: ${error}`);
    if (c.attempts >= MAX_ATTEMPTS) {
      const r = await d.store.updateIf(id, ["READING", "ANALYZING"], { status: "FAILED", message: FAILED_TECH, error, lockedUntil: null, usage, doneAt: d.now() });
      if (r) await notifyFailed(d, id);
    } else {
      await d.store.updateIf(id, ["READING", "ANALYZING"], { error, usage, lockedUntil: later(d, BACKOFF_MS * c.attempts) });
    }
  } finally {
    if (reg.get(id) === ctl) reg.delete(id);
  }
}

const inflight = new WeakMap<GereeStore, Map<string, Promise<void>>>();
const all = new Set<Promise<void>>();

/** Ажлыг арын дэвсгэрт эхлүүлнэ (нэг процесс дотор давхардуулахгүй) */
export function kick(d: GereeDeps, id: string): void {
  let m = inflight.get(d.store);
  if (!m) inflight.set(d.store, (m = new Map()));
  if (m.has(id)) return;
  const map = m;
  const p = runJob(d, id)
    .catch((e: unknown) => console.warn(`[geree] job ${id}: ${errLabel(e)}`))
    .finally(() => {
      map.delete(id);
      all.delete(p);
    });
  map.set(id, p);
  all.add(p);
}

/** Тест, админд: арын ажлууд дуустал хүлээнэ */
export async function jobsIdle(): Promise<void> {
  while (all.size) await Promise.allSettled([...all]);
}

// ───────────────────────── Цэвэрлэгээ ─────────────────────────

const lastCleanup = new WeakMap<GereeStore, number>();

function maybeCleanup(d: GereeDeps): void {
  const t = d.now().getTime();
  const last = lastCleanup.get(d.store);
  if (last !== undefined && t - last < CLEANUP_EVERY_MS) return;
  lastCleanup.set(d.store, t);
  void cleanup(d).catch((e: unknown) => console.warn(`[geree] cleanup: ${errLabel(e)}`));
}

/**
 * 24 цагаас хуучин төлөгдөөгүйг EXPIRED (өмнө нь Wire-аас шалгана — төлөгдсөн бол ажиллуулна),
 * 30 хоногоос хуучин тайлан/текстийг устгана, гацсан ажлыг сэргээнэ, хуулийн санг шинэчилнэ.
 */
export async function cleanup(d: GereeDeps): Promise<{ expired: number; purged: number }> {
  const now = d.now();
  let expired = 0;
  let purged = 0;
  for (const c of await d.store.listUnpaidOlderThan(new Date(now.getTime() - UNPAID_TTL_MS))) {
    if (c.wirePaymentId) {
      let pi: WirePaymentIntent;
      try {
        pi = await d.wire.retrievePaymentIntent(c.wirePaymentId);
      } catch {
        continue; // Wire хүрэхгүй бол дараагийн удаа
      }
      if (pi.status === "succeeded" && piMatches(pi, c)) {
        await markPaid(d, c, now);
        continue;
      }
      if (pi.status === "processing") continue;
    }
    if (await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { status: "EXPIRED", lockedUntil: null })) {
      await d.store.deleteFiles(c.id);
      expired += 1;
    }
  }
  for (const c of await d.store.listDoneOlderThan(new Date(now.getTime() - RETENTION_MS))) {
    if (await d.store.updateIf(c.id, ["DONE", "FAILED"], { status: "DELETED", transcript: null, report: null, message: null })) {
      await d.store.deleteFiles(c.id);
      purged += 1;
    }
  }
  for (const c of await d.store.listRecent(100)) if (isRunnable(c, now)) kick(d, c.id);
  if (d.fetchHtml) void maybeAutoSync({ store: d.store, fetchHtml: d.fetchHtml, now: d.now, notify: d.notify });
  return { expired, purged };
}
