import { tg } from "@/data/prices";
import { AiOutputError, type GereeAi } from "@/lib/geree/ai";
import { inForce } from "@/lib/geree/laws/in-force";
import type { StoredFile } from "@/lib/geree/store";
import { PROBLEM, failedAfterReupload, transcriptProblem, type Problem } from "@/lib/geree/transcript";
import { segmentTranscript } from "@/lib/geree/verify";
import { CHECK_ID_RE, TOKEN_RE, hashToken, newCheckId, newToken } from "@/lib/geree/token";
import type { LawArticleData, TranscriptPage, Usage } from "@/lib/geree/types";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import type { GomdolAi } from "@/lib/gomdol/ai";
import { GOMDOL_ARTICLES, PROCEDURE_ARTICLES, gomdolRequiredIds } from "@/lib/gomdol/selection";
import type { ComplaintRecord, GomdolStore } from "@/lib/gomdol/store";
import {
  COMPLAINT_TYPE_LABEL,
  isV2Input,
  type ComplaintInputAny,
  type ComplaintResultAny,
  type ComplaintStatus,
  type ComplaintType,
  type Door,
} from "@/lib/gomdol/types";
import { applyConflictReview, conflictsAsFindings } from "@/lib/gomdol/v2/contract";
import { diagnoseDraft } from "@/lib/gomdol/v2/diagnose";
import { verifyDraft } from "@/lib/gomdol/verify";
import { verifyDraftV2 } from "@/lib/gomdol/v2/verify";
import { bumpSafe, type StatKey, type StatsStore } from "@/lib/stats/stats";

/**
 * Гомдол бичих үйлчилгээ: үүсгэх, Wire төлбөр (webhook-гүй — API-аас шалгана), AI ажил (lease-тэй),
 * нэг удаагийн засвар, цэвэрлэгээ. Гомдлын агуулга log, Telegram-д хэзээ ч орохгүй.
 * Гэрээ шалгагчийн (lib/geree/service.ts) загвартай ижил.
 */

export interface GomdolDeps {
  store: GomdolStore;
  /** Хуулийн сан — гэрээ шалгагчтай нэг (LawArticle) */
  laws: { articles(ids: string[]): Promise<LawArticleData[]> };
  ai: GomdolAi;
  wire: WirePort;
  now(): Date;
  notify(t: string): Promise<void>;
  siteUrl: string;
  priceMnt: number;
  /** AI, Wire түлхүүр (эсвэл локал fake) бэлэн эсэх */
  configured: boolean;
  /** GOMDOL_ENABLED=1 — олон нийтэд нээлттэй */
  enabled: boolean;
  /** GOMDOL_V2=1 — олон нийтийн маягт v2 */
  v2?: boolean;
  /** «Гэрээ хийсэн» хаалга: гэрээ унших, «хуульд нийцэхгүй байж болох заалт»-ыг нягтлах (гэрээ шалгагчийн AI) */
  contractAi?: Pick<GereeAi, "transcribe" | "review">;
  /** «Гэрээ хийсэн» хаалганы үнэ (анхдагч 25 000₮) */
  signedPriceMnt?: number;
  /** MARGAAN_ENABLED=1 — /margaan олон нийтэд нээлттэй */
  margaanEnabled?: boolean;
  /** Хэмжилт: өдрийн нийлбэр тоо (үүссэн, төлсөн, бичиг гарсан) — туршилт, засвар тоолохгүй */
  stats?: StatsStore;
}

/** Хэмжилтийн түлхүүр: «Гэрээ хийсэн» хаалга → margaan, бусад → gomdol */
const statKey = (door: Door, step: "created" | "paid" | "done"): StatKey => `${door === "signed" ? "margaan" : "gomdol"}:${step}`;

export interface ComplaintView {
  id: string;
  door: Door;
  type: ComplaintType;
  typeLabel: string;
  status: ComplaintStatus;
  priceMnt: number;
  revisionAvailable: boolean;
  /** Гэрээ хийсэн: гэрээг уншиж байна (transcript хараахан байхгүй) */
  reading: boolean;
  pageCount: number;
  /** Гэрээг дахин оруулах боломжтой (NEEDS_REUPLOAD, нэг удаа) */
  reuploadAvailable: boolean;
  input: ComplaintInputAny | null;
  result: ComplaintResultAny | null;
  createdAt: string;
  doneAt: string | null;
  deleteAt: string | null;
  message: string | null;
}

export type GomdolErrorCode = "not_found" | "bad_state";

export class GomdolError extends Error {
  constructor(readonly code: GomdolErrorCode) {
    super(code);
    this.name = "GomdolError";
  }
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const LEASE_MS = 10 * MINUTE;
const WIRE_THROTTLE_MS = 10_000;
const UNPAID_TTL_MS = DAY;
const RETENTION_MS = 30 * DAY;
const MAX_ATTEMPTS = 3;
const BACKOFF_MS = MINUTE;
const CHECKOUT_BUCKET_MS = 10 * MINUTE;
const CLEANUP_EVERY_MS = HOUR;
const LIBRARY_TTL_MS = 10 * MINUTE;

const RUNNABLE: ComplaintStatus[] = ["PAID", "WRITING"];
const ENDED: ComplaintStatus[] = ["DONE", "FAILED", "NEEDS_REVISION", "NEEDS_REUPLOAD"];
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);
const ZERO: Usage = { inputTokens: 0, outputTokens: 0 };

const DEFAULT_REASON = "Юу болсныг тодорхой бичнэ үү: хэзээ, хэнтэй, юу болсон, та юу хүсч байгаа.";
const FAILED_TECH = "Техникийн алдааны улмаас гомдол бичигдсэнгүй. Бид мэдэгдэл авсан — дахин ажиллуулах эсвэл төлбөрийг буцаана.";
const failedAfterRevision = (why: string) => `Засварласан мэдээллээс ч гомдол бичих боломжгүй байна (${why}) Төлбөрөө буцаалгахын тулд бидэнтэй холбогдоно уу.`;

const DEFAULT_SIGNED_PRICE = 25000;
const signedPrice = (d: GomdolDeps) => d.signedPriceMnt ?? DEFAULT_SIGNED_PRICE;
const serviceName = (door: Door) => (door === "signed" ? "Маргаан (гэрээ хийсэн)" : "Гомдол бичих");

const addUsage = (a: Usage, b: Usage): Usage => ({ inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens });
const later = (d: GomdolDeps, ms: number) => new Date(d.now().getTime() + ms);

/** Улаанбаатарын өнөөдрийн огноо «2026-12-15» (AI-д) */
const todayUb = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(d);

function errLabel(e: unknown): string {
  if (e instanceof AiOutputError) return `${e.name}: ${e.message}`.slice(0, 200);
  if (e instanceof Error) {
    const status = (e as { status?: unknown }).status;
    return `${e.name}${typeof status === "number" ? ` ${status}` : ""}: ${e.message}`.slice(0, 200);
  }
  return "Error";
}

// ───────────────────────── Нээлттэй эсэх ─────────────────────────

type LibStatus = { ready: boolean; missing: string[] };
const libCache = new WeakMap<GomdolDeps, Map<Door, { at: number; value: LibStatus }>>();

/** Хаалганы бүх төрөлд хэрэгтэй зүйлс санд байгаа эсэх (10 минут кэштэй) */
export async function libraryStatus(d: GomdolDeps, fresh = false, door: Door = "none"): Promise<LibStatus> {
  let byDoor = libCache.get(d);
  if (!byDoor) libCache.set(d, (byDoor = new Map()));
  const hit = byDoor.get(door);
  if (!fresh && hit && d.now().getTime() - hit.at < (hit.value.ready ? LIBRARY_TTL_MS : MINUTE)) return hit.value;
  const ids = gomdolRequiredIds(door);
  const have = new Set((await d.laws.articles(ids)).map((a) => a.id));
  const value = { ready: ids.every((id) => have.has(id)), missing: ids.filter((id) => !have.has(id)) };
  byDoor.set(door, { at: d.now().getTime(), value });
  return value;
}

/** «signed» (/margaan) — гомдол нээлттэй байхаас гадна MARGAAN_ENABLED, гэрээ уншигч AI хэрэгтэй */
export async function gomdolOpen(d: GomdolDeps, door: Door = "none"): Promise<{ open: boolean; reason: "config" | "disabled" | "library" | null }> {
  if (!d.configured || (door === "signed" && !d.contractAi)) return { open: false, reason: "config" };
  if (!d.enabled || (door === "signed" && !d.margaanEnabled)) return { open: false, reason: "disabled" };
  if (!(await libraryStatus(d, false, door)).ready) return { open: false, reason: "library" };
  return { open: true, reason: null };
}

// ───────────────────────── Харагдац ─────────────────────────

function toView(c: ComplaintRecord): ComplaintView {
  const deleted = c.status === "DELETED";
  let deleteAt: string | null = null;
  if (ENDED.includes(c.status) && c.doneAt) deleteAt = new Date(c.doneAt.getTime() + RETENTION_MS).toISOString();
  else if (c.status === "AWAITING_PAYMENT") deleteAt = new Date(c.createdAt.getTime() + UNPAID_TTL_MS).toISOString();
  return {
    id: c.id,
    door: c.door,
    type: c.type,
    typeLabel: COMPLAINT_TYPE_LABEL[c.type],
    status: c.status,
    priceMnt: c.priceMnt,
    revisionAvailable: (c.status === "DONE" || c.status === "NEEDS_REVISION") && !c.revisionUsed,
    reading: c.door === "signed" && !c.transcript && (c.status === "PAID" || c.status === "WRITING"),
    pageCount: c.pageCount,
    reuploadAvailable: c.status === "NEEDS_REUPLOAD" && !c.reuploadUsed,
    input: deleted ? null : c.input,
    result: deleted ? null : c.result,
    createdAt: c.createdAt.toISOString(),
    doneAt: c.doneAt?.toISOString() ?? null,
    deleteAt,
    message: deleted ? null : c.message,
  };
}

async function findByToken(d: GomdolDeps, token: string): Promise<ComplaintRecord | null> {
  if (!TOKEN_RE.test(token)) return null;
  return d.store.getByTokenHash(hashToken(token));
}

const isRunnable = (c: ComplaintRecord, now: Date) => RUNNABLE.includes(c.status) && (!c.lockedUntil || c.lockedUntil.getTime() < now.getTime());

// ───────────────────────── Үүсгэх, харах ─────────────────────────

/**
 * Гэрээ хийсэн хаалга (input.door = "signed"): гэрээний файл (`files`, `pageCount`) эсвэл админ туршилтад
 * гэрээний текст (`transcript`) заавал; үнэ 25 000₮.
 */
export async function createComplaint(
  d: GomdolDeps,
  i: { input: ComplaintInputAny; files?: StoredFile[]; pageCount?: number; transcript?: TranscriptPage[]; test?: boolean },
): Promise<{ id: string; token: string; priceMnt: number }> {
  const id = newCheckId();
  const token = newToken();
  const door: Door = isV2Input(i.input) ? i.input.door : "none";
  if (door === "signed" && !i.files?.length && !i.transcript?.length) throw new GomdolError("bad_state");
  const priceMnt = door === "signed" ? signedPrice(d) : d.priceMnt;
  await d.store.create({
    id,
    tokenHash: hashToken(token),
    type: i.input.type,
    priceMnt,
    input: i.input,
    door,
    pageCount: door === "signed" ? (i.pageCount ?? i.transcript?.length ?? i.files?.length ?? 0) : 0,
    files: door === "signed" ? i.files : undefined,
    transcript: door === "signed" ? (i.transcript ?? null) : null,
    test: !!i.test,
    status: i.test ? "PAID" : "AWAITING_PAYMENT",
  });
  if (i.test) {
    await d.store.update(id, { paidAt: d.now() });
    kick(d, id);
  } else {
    await bumpSafe(d.stats, statKey(door, "created"), d.now());
  }
  maybeCleanup(d);
  return { id, token, priceMnt };
}

export async function viewByToken(d: GomdolDeps, token: string): Promise<ComplaintView | null> {
  let c = await findByToken(d, token);
  if (!c) return null;
  if ((c.status === "AWAITING_PAYMENT" || c.status === "EXPIRED") && c.wirePaymentId) c = await refreshPayment(d, c);
  if (isRunnable(c, d.now())) kick(d, c.id);
  maybeCleanup(d);
  return toView(c);
}

/** Wire-аас буцаж ирэх хуудас (/gomdol/r/<id>) — token-гүй, зөвхөн төлбөр шалгана */
export async function confirmById(d: GomdolDeps, id: string): Promise<ComplaintRecord | null> {
  if (!CHECK_ID_RE.test(id)) return null;
  let c = await d.store.getById(id);
  if (!c) return null;
  if ((c.status === "AWAITING_PAYMENT" || c.status === "EXPIRED") && c.wirePaymentId) c = await refreshPayment(d, c);
  if (isRunnable(c, d.now())) kick(d, c.id);
  return c;
}

// ───────────────────────── Төлбөр ─────────────────────────

const piMatches = (pi: WirePaymentIntent, c: ComplaintRecord) =>
  pi.metadata.app === "ochir-site" && pi.metadata.kind === "gomdol" && pi.metadata.ref === c.id && pi.amount === c.priceMnt && pi.currency === "MNT";

async function markPaid(d: GomdolDeps, c: ComplaintRecord, now: Date): Promise<ComplaintRecord | null> {
  const r = await d.store.updateIf(c.id, ["AWAITING_PAYMENT", "EXPIRED"], { status: "PAID", paidAt: now, wireCheckedAt: now, lockedUntil: null, attempts: 0 });
  if (!r) return null;
  if (!r.test) {
    await d.notify(`💳 ${serviceName(r.door)}: ${tg(r.priceMnt)} орлоо — ${COMPLAINT_TYPE_LABEL[r.type]}`).catch(() => undefined);
    await bumpSafe(d.stats, statKey(r.door, "paid"), now);
  }
  kick(d, r.id);
  return r;
}

async function refreshPayment(d: GomdolDeps, c: ComplaintRecord): Promise<ComplaintRecord> {
  const now = d.now();
  if (!c.wirePaymentId) return c;
  if (c.wireCheckedAt && now.getTime() - c.wireCheckedAt.getTime() < WIRE_THROTTLE_MS) return c;
  let pi: WirePaymentIntent;
  try {
    pi = await d.wire.retrievePaymentIntent(c.wirePaymentId);
  } catch (e) {
    console.warn(`[gomdol] Wire retrieve ${c.id}: ${errLabel(e)}`);
    return d.store.update(c.id, { wireCheckedAt: now });
  }
  if (pi.status === "succeeded") {
    if (piMatches(pi, c)) {
      const r = await markPaid(d, c, now);
      if (r) return r;
    } else {
      console.warn(`[gomdol] Wire PI ${pi.id} succeeded but does not match complaint ${c.id}`);
    }
  }
  return d.store.update(c.id, { wireCheckedAt: now });
}

export async function startPayment(d: GomdolDeps, token: string): Promise<{ url: string }> {
  const c = await findByToken(d, token);
  if (!c) throw new GomdolError("not_found");
  const viewUrl = `${d.siteUrl}/gomdol/${token}`;
  if (c.status !== "AWAITING_PAYMENT") {
    if (c.status === "EXPIRED" || c.status === "DELETED") throw new GomdolError("bad_state");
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
      description: `${serviceName(c.door)} — ${COMPLAINT_TYPE_LABEL[c.type]}`,
      metadata: { app: "ochir-site", kind: "gomdol", ref: c.id },
      idempotencyKey: c.wirePaymentId ? `gomdol-${c.id}-pi-${c.wirePaymentId}` : `gomdol-${c.id}-pi`,
    });
    piId = pi.id;
    if (!(await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { wirePaymentId: piId }))) throw new GomdolError("bad_state");
  }
  const s = await d.wire.createCheckoutSession({
    paymentIntentId: piId,
    successUrl: `${d.siteUrl}/gomdol/r/${c.id}?paid=1`,
    cancelUrl: `${d.siteUrl}/gomdol/r/${c.id}`,
    idempotencyKey: `gomdol-${c.id}-cs-${piId}-${Math.floor(now.getTime() / CHECKOUT_BUCKET_MS)}`,
  });
  return { url: s.url };
}

// ───────────────────────── Засвар, устгах ─────────────────────────

/**
 * Нэг удаагийн үнэгүй засвар: DONE эсвэл NEEDS_REVISION үед. Төрөл, үнэ өөрчлөгдөхгүй. v2-т нэмэлт асуултын
 * хариу (followUps) ч энэ замаар ирнэ. Хувилбар (v1/v2) нь анхныхтай ижил байх ёстой.
 */
export async function revise(d: GomdolDeps, token: string, input: ComplaintInputAny): Promise<void> {
  const c = await findByToken(d, token);
  if (!c) throw new GomdolError("not_found");
  if (!(c.status === "DONE" || c.status === "NEEDS_REVISION") || c.revisionUsed) throw new GomdolError("bad_state");
  if (isV2Input(c.input) !== isV2Input(input)) throw new GomdolError("bad_state");
  const r = await d.store.updateIf(c.id, ["DONE", "NEEDS_REVISION"], {
    status: "PAID",
    revisionUsed: true,
    // Төрөл, хаалга өөрчлөгдөхгүй (гэрээний уншилт хадгалагдана)
    input: isV2Input(input) ? { ...input, type: c.type, door: c.door } : { ...input, type: c.type },
    result: null,
    message: null,
    error: null,
    attempts: 0,
    lockedUntil: null,
    doneAt: null,
  });
  if (!r) throw new GomdolError("bad_state");
  kick(d, c.id);
}

/** Гэрээ хийсэн: гэрээ уншигдаагүй үед (NEEDS_REUPLOAD) нэг удаа дахин оруулна */
export async function reuploadComplaint(d: GomdolDeps, token: string, files: StoredFile[], pageCount: number): Promise<void> {
  const c = await findByToken(d, token);
  if (!c) throw new GomdolError("not_found");
  if (c.status !== "NEEDS_REUPLOAD" || c.reuploadUsed || !files.length) throw new GomdolError("bad_state");
  await d.store.replaceFiles(c.id, files);
  const r = await d.store.updateIf(c.id, ["NEEDS_REUPLOAD"], {
    status: "PAID",
    reuploadUsed: true,
    transcript: null,
    pageCount,
    message: null,
    error: null,
    attempts: 0,
    lockedUntil: null,
    doneAt: null,
  });
  if (!r) throw new GomdolError("bad_state");
  kick(d, c.id);
}

export async function deleteComplaint(d: GomdolDeps, token: string): Promise<boolean> {
  const c = await findByToken(d, token);
  if (!c) return false;
  await d.store.deleteFiles(c.id);
  await d.store.update(c.id, { status: "DELETED", input: null, result: null, transcript: null, message: null, error: null, lockedUntil: null });
  controllers.get(d.store)?.get(c.id)?.abort();
  return true;
}

/** Админ: амжилтгүй (FAILED) гомдлыг дахин ажиллуулах */
export async function adminRetry(d: GomdolDeps, id: string): Promise<boolean> {
  const r = await d.store.updateIf(id, ["FAILED"], { status: "PAID", attempts: 0, lockedUntil: null, error: null, message: null, doneAt: null });
  if (!r) return false;
  kick(d, id);
  return true;
}

// ───────────────────────── Ажил ─────────────────────────

const controllers = new WeakMap<GomdolStore, Map<string, AbortController>>();

async function notifyFailed(d: GomdolDeps, id: string) {
  await d.notify(`⚠️ Гомдол бичих амжилтгүй: ${id}`).catch(() => undefined);
}

/** Гэрээ уншигдсангүй: файлыг устгаад нэг удаа дахин оруулуулна, дахин бол FAILED (төлбөр буцаах мессеж) */
async function needsReupload(d: GomdolDeps, c: ComplaintRecord, problem: Problem, usage: Usage) {
  await d.store.deleteFiles(c.id);
  if (c.reuploadUsed) {
    const r = await d.store.updateIf(c.id, ["WRITING"], { status: "FAILED", message: failedAfterReupload(problem), transcript: null, lockedUntil: null, usage, doneAt: d.now() });
    if (r) await notifyFailed(d, c.id);
  } else {
    await d.store.updateIf(c.id, ["WRITING"], { status: "NEEDS_REUPLOAD", message: PROBLEM[problem].ask, transcript: null, lockedUntil: null, usage, doneAt: d.now() });
  }
}

/** Нэг гомдлыг бичнэ: хууль ачаалах → AI → баталгаажуулах → DONE. Алдаа гарвал 1, 2 минутын дараа дахин, 3 дахь удаад FAILED. */
export async function runJob(d: GomdolDeps, id: string): Promise<void> {
  const c = await d.store.claim(id, RUNNABLE, "WRITING", LEASE_MS, d.now());
  if (!c) return;
  let reg = controllers.get(d.store);
  if (!reg) controllers.set(d.store, (reg = new Map()));
  const ctl = new AbortController();
  reg.set(id, ctl);
  const { signal } = ctl;
  let usage = c.usage ?? ZERO;
  /** Lease сунгана; гомдол устгагдсан/өөрчлөгдсөн бол AI дуудлагыг тасална */
  const renew = async (): Promise<boolean> => {
    const ok = !!(await d.store.updateIf(id, ["WRITING"], { lockedUntil: later(d, LEASE_MS) }));
    if (!ok) ctl.abort();
    return ok;
  };
  try {
    if (!c.input) throw new Error("InputMissing");
    // Гэрээ хийсэн хаалга: эхлээд гэрээг уншина (гэрээ шалгагчийн уншилт), дараа нь файлыг устгана
    let transcript = c.transcript;
    if (c.door === "signed" && !transcript) {
      if (!d.contractAi) throw new Error("ContractAiMissing");
      const files = await d.store.files(id);
      if (!files.length) return await needsReupload(d, c, "filesGone", usage);
      const t = await d.contractAi.transcribe(
        files.map((f) => ({ mime: f.mime, bytes: f.bytes })),
        { onBatch: async () => void (await renew()), signal },
      );
      usage = addUsage(usage, t.usage);
      const problem = transcriptProblem(t);
      if (problem) return await needsReupload(d, c, problem, usage);
      const saved = await d.store.updateIf(id, ["WRITING"], { transcript: t.pages, lockedUntil: later(d, LEASE_MS), usage });
      if (!saved) return; // устгагдсан
      await d.store.deleteFiles(id);
      transcript = t.pages;
    }
    const segments = c.door === "signed" && transcript ? segmentTranscript(transcript) : undefined;
    const wanted = GOMDOL_ARTICLES[c.type];
    const stored = await d.laws.articles(wanted);
    if (stored.length < wanted.length) throw new Error("LawLibraryIncomplete");
    // Хүчингүй болсон, хараахан мөрдөгдөөгүй хэсгийг AI-д, гомдолд хуулийн заалт гэж өгөхгүй
    const articles = inForce(stored, d.now());
    const input = c.input;
    let a: { draft: { ok: boolean; reason: string }; usage: Usage };
    let finish: () => ComplaintResultAny;
    if (isV2Input(input)) {
      // Процессын зүйлс заавал биш — санд байхгүй бол тайлан тэдгээргүй
      const procedure = inForce(await d.laws.articles(PROCEDURE_ARTICLES), d.now());
      const w = await d.ai.writeV2({ input, articles, today: todayUb(d.now()), segments, signal });
      // Админы туршилт: хуулийн ишлэл бүр яагаад үлдсэн/хасагдсаныг лог-д (хүний хариулт ордоггүй)
      if (c.test && w.draft.ok) for (const line of diagnoseDraft(w.draft, articles)) console.warn(`[gomdol-test] ${id} ${line}`);
      a = w;
      finish = () => verifyDraftV2(w.draft, input, articles, procedure, segments);
    } else {
      const w = await d.ai.write({ input, articles, today: todayUb(d.now()), signal });
      a = w;
      finish = () => verifyDraft(w.draft, input, articles);
    }
    usage = addUsage(usage, a.usage);
    if (!a.draft.ok) {
      const why = a.draft.reason.trim() || DEFAULT_REASON;
      if (c.revisionUsed) {
        const r = await d.store.updateIf(id, ["WRITING"], { status: "FAILED", message: failedAfterRevision(why), lockedUntil: null, usage, doneAt: d.now() });
        if (r) await notifyFailed(d, id);
      } else {
        await d.store.updateIf(id, ["WRITING"], { status: "NEEDS_REVISION", message: why, lockedUntil: null, usage, doneAt: d.now() });
      }
      return;
    }
    const result = finish();
    if (!result.facts.length) throw new AiOutputError("empty_facts", ZERO);
    // AI хууль иш татсан ч нэг нь ч нягтлалтыг даваагүй бол дахин бичүүлнэ; сүүлийн оролдлогод байгаагаар нь (FAILED биш)
    if (result.version === 2 && !result.legal.length && result.dropped.legal > 0 && c.attempts < MAX_ATTEMPTS) throw new AiOutputError("legal_unverified", ZERO);
    // «Хуульд нийцэхгүй байж болох заалт» — гэрээ шалгагчийн нягтлалтаар (хоёр дахь AI) шүүнэ
    if (result.version === 2 && result.contract?.conflicts.length && d.contractAi && segments) {
      if (!(await renew())) return;
      const r = await d.contractAi.review({ findings: conflictsAsFindings(result.contract), segments, articles, signal });
      usage = addUsage(usage, r.usage);
      result.contract = applyConflictReview(result.contract, r.decisions);
    }
    const done = await d.store.updateIf(id, ["WRITING"], { status: "DONE", result, doneAt: d.now(), lockedUntil: null, usage, error: null, message: null });
    // Үнэгүй засварын дараах DONE-ийг дахин тоолохгүй
    if (done && !done.test && !c.revisionUsed) await bumpSafe(d.stats, statKey(c.door, "done"), d.now());
  } catch (e) {
    if (signal.aborted) return; // устгагдсан
    if (e instanceof AiOutputError) usage = addUsage(usage, e.usage);
    const error = errLabel(e);
    console.warn(`[gomdol] job ${id} attempt ${c.attempts}: ${error}`);
    if (c.attempts >= MAX_ATTEMPTS) {
      const r = await d.store.updateIf(id, ["WRITING"], { status: "FAILED", message: FAILED_TECH, error, lockedUntil: null, usage, doneAt: d.now() });
      if (r) await notifyFailed(d, id);
    } else {
      await d.store.updateIf(id, ["WRITING"], { error, usage, lockedUntil: later(d, BACKOFF_MS * c.attempts) });
    }
  } finally {
    if (reg.get(id) === ctl) reg.delete(id);
  }
}

const inflight = new WeakMap<GomdolStore, Map<string, Promise<void>>>();
const all = new Set<Promise<void>>();

export function kick(d: GomdolDeps, id: string): void {
  let m = inflight.get(d.store);
  if (!m) inflight.set(d.store, (m = new Map()));
  if (m.has(id)) return;
  const map = m;
  const p = runJob(d, id)
    .catch((e: unknown) => console.warn(`[gomdol] job ${id}: ${errLabel(e)}`))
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

const lastCleanup = new WeakMap<GomdolStore, number>();

function maybeCleanup(d: GomdolDeps): void {
  const t = d.now().getTime();
  const last = lastCleanup.get(d.store);
  if (last !== undefined && t - last < CLEANUP_EVERY_MS) return;
  lastCleanup.set(d.store, t);
  void cleanup(d).catch((e: unknown) => console.warn(`[gomdol] cleanup: ${errLabel(e)}`));
}

/** 24 цаг төлөөгүйг EXPIRED (бичсэнийг устгана), 30 хоногийн дараа гомдлыг устгана, гацсан ажлыг сэргээнэ */
export async function cleanup(d: GomdolDeps): Promise<{ expired: number; purged: number }> {
  const now = d.now();
  let expired = 0;
  let purged = 0;
  for (const c of await d.store.listUnpaidOlderThan(new Date(now.getTime() - UNPAID_TTL_MS))) {
    if (c.wirePaymentId) {
      let pi: WirePaymentIntent;
      try {
        pi = await d.wire.retrievePaymentIntent(c.wirePaymentId);
      } catch {
        continue;
      }
      if (pi.status === "succeeded" && piMatches(pi, c)) {
        await markPaid(d, c, now);
        continue;
      }
      if (pi.status === "processing") continue;
    }
    if (await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { status: "EXPIRED", input: null, transcript: null, lockedUntil: null })) {
      await d.store.deleteFiles(c.id);
      expired += 1;
    }
  }
  for (const c of await d.store.listDoneOlderThan(new Date(now.getTime() - RETENTION_MS))) {
    if (await d.store.updateIf(c.id, ENDED, { status: "DELETED", input: null, result: null, transcript: null, message: null })) {
      await d.store.deleteFiles(c.id);
      purged += 1;
    }
  }
  for (const c of await d.store.listRecent(100)) if (isRunnable(c, now)) kick(d, c.id);
  return { expired, purged };
}
