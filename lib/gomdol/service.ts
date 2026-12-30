import { findDoc, type KeyLookup } from "@/lib/account/keys";
import { tg } from "@/data/prices";
import { AiOutputError, spentOf, type BatchMemo, type GereeAi } from "@/lib/geree/ai";
import {
  ALERT_AT,
  FAILED_MESSAGE,
  HEARTBEAT_MS,
  LEASE_MS,
  MAX_PARALLEL,
  MAX_RESUBMITS,
  PAY_POLL_BUDGET_MS,
  PAY_WATCH_MS,
  PASS_BACK_MESSAGE,
  orderMessage,
  REFUNDED_MESSAGE,
  REWRITE_PATIENCE,
  TOO_MANY_MESSAGE,
  canReissue,
  errLabel,
  isFileProblem,
  isOwed,
  isRefundable,
  jobError,
  onFailure,
  payCheckDue,
} from "@/lib/geree/delivery";
import { inForce } from "@/lib/geree/laws/in-force";
import { PAYMENT_MISMATCH, type StoredFile } from "@/lib/geree/store";
import { PROBLEM, transcriptProblem, type Problem } from "@/lib/geree/transcript";
import { segmentTranscript } from "@/lib/geree/verify";
import { CHECK_ID_RE, hashToken, newCheckId, newToken } from "@/lib/geree/token";
import type { LawArticleData, TranscriptPage, Usage } from "@/lib/geree/types";
import { addUsage, ZERO_USAGE as ZERO } from "@/lib/geree/usage";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import type { GomdolAi } from "@/lib/gomdol/ai";
import { GOMDOL_ARTICLES, PROCEDURE_ARTICLES, gomdolRequiredIds } from "@/lib/gomdol/selection";
import type { ComplaintPatch, ComplaintRecord, GomdolStore } from "@/lib/gomdol/store";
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
import { complaintLabel } from "@/lib/gomdol/v2/options";
import { writeTaskV2 } from "@/lib/gomdol/v2/prompts";
import { notNeeded, withMore, type MoreLaws } from "@/lib/laws/choose";
import { diagnoseDraft } from "@/lib/gomdol/v2/diagnose";
import { verifyDraft } from "@/lib/gomdol/verify";
import { verifyDraftV2 } from "@/lib/gomdol/v2/verify";
import { orderNo } from "@/lib/order-no";
import { redeemDoc, type PassDocs, type Redeemed } from "@/lib/pass/docs";
import { bumpSafe, type StatKey, type StatsStore } from "@/lib/stats/stats";

/**
 * Гомдол бичих үйлчилгээ: үүсгэх, Wire төлбөр (webhook-гүй — API-аас шалгана), AI ажил (lease-тэй),
 * нэг удаагийн засвар, цэвэрлэгээ. Гомдлын агуулга log, Telegram-д хэзээ ч орохгүй.
 * Гэрээ шалгагчийн (lib/geree/service.ts) загвартай ижил. Төлсөн хүн бичгээ заавал авна — дүрмийг lib/geree/delivery.ts-ээс үзнэ.
 */

export interface GomdolDeps {
  store: GomdolStore;
  /** Хуулийн сан — гэрээ шалгагчтай нэг (LawArticle) */
  laws: { articles(ids: string[]): Promise<LawArticleData[]> };
  /** «Бусад» асуудалд: бүх хуулиас сонгох */
  more?: MoreLaws;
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
  /** Бүртгэлээс нээсэн түр линк (lib/account) */
  keys?: KeyLookup;
  /** Багцаас эхлүүлэх, бичиг гараагүй бол буцааж нэмэх (lib/pass) */
  pass?: PassDocs;
}

/** Хэмжилтийн түлхүүр: «Гэрээ хийсэн» хаалга → margaan, бусад → gomdol */
const statKey = (door: Door, step: "created" | "paid" | "done"): StatKey => `${door === "signed" ? "margaan" : "gomdol"}:${step}`;

export interface ComplaintView {
  id: string;
  /** Захиалгын дугаар — холбогдоход хэлнэ */
  orderNo: string;
  door: Door;
  type: ComplaintType;
  typeLabel: string;
  status: ComplaintStatus;
  priceMnt: number;
  revisionAvailable: boolean;
  /** Гэрээ хийсэн: гэрээг уншиж байна (transcript хараахан байхгүй) */
  reading: boolean;
  pageCount: number;
  /** Гэрээг дахин оруулах боломжтой (NEEDS_REUPLOAD) */
  reuploadAvailable: boolean;
  /** Ердийнхөөс удаж байна (дахин оролдож байна) */
  delayed: boolean;
  refunded: boolean;
  input: ComplaintInputAny | null;
  /** Засварын маягтад урьдчилан бөглөх хариулт: бүтээгүй засварынх нь, үгүй бол `input` */
  reviseInput: ComplaintInputAny | null;
  result: ComplaintResultAny | null;
  createdAt: string;
  doneAt: string | null;
  deleteAt: string | null;
  /** Бүртгэлд хадгалагдсан: бэлэн болсон бол өөрөө устгах хүртэл үлдэнэ (deleteAt null) */
  inAccount: boolean;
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
const WIRE_THROTTLE_MS = 10_000;
const UNPAID_TTL_MS = DAY;
const RETENTION_MS = 30 * DAY;
const CHECKOUT_BUCKET_MS = 10 * MINUTE;
const CLEANUP_EVERY_MS = HOUR;
const LIBRARY_TTL_MS = 10 * MINUTE;

const RUNNABLE: ComplaintStatus[] = ["PAID", "WRITING"];
const ENDED: ComplaintStatus[] = ["DONE", "FAILED", "NEEDS_REVISION", "NEEDS_REUPLOAD"];
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);

const DEFAULT_REASON = "Юу болсныг тодорхой бичнэ үү: хэзээ, хэнтэй, юу болсон, та юу хүсч байгаа.";
/** Хугацаа дуусаж мэдээлэл нь устсаны дараа төлбөр орсон, эсвэл 30 хоног өнгөрсөн */
const INPUT_GONE = "Төлбөр тань орсон байна. Харин бөглөсөн мэдээллийг тань хадгалах хугацаа дууссан тул дахин нэг бөглөж өгөөрэй. Дахин төлбөр авахгүй.";
/** Бэлэн бичгийг шинэ мэдээллээр дахин бичиж чадаагүй */
const keptAfterRevision = (why: string | null) =>
  why
    ? `Шинэ мэдээллээр тань дахин бичиж чадсангүй: ${why} Өмнөх бичиг тань хэвээр байгаа. Хариултаа засаад дахин илгээж болно.`
    : "Уучлаарай, шинэ мэдээллээр тань дахин бичих явцад саад гарлаа. Өмнөх бичиг тань хэвээр байгаа. Хэсэг хугацааны дараа дахин илгээгээрэй.";

const DEFAULT_SIGNED_PRICE = 25000;
const signedPrice = (d: GomdolDeps) => d.signedPriceMnt ?? DEFAULT_SIGNED_PRICE;
const serviceName = (door: Door) => (door === "signed" ? "Маргаан (гэрээ хийсэн)" : "Гомдол бичих");

const later = (d: GomdolDeps, ms: number) => new Date(d.now().getTime() + ms);

/** Улаанбаатарын өнөөдрийн огноо «2026-12-15» (AI-д) */
const todayUb = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(d);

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

/** Бичиг гартал дутуу мэдээллээ хэдэнтээ нөхөж болно; бэлэн бичгийг нэг удаа үнэгүй засуулна */
const canRevise = (c: ComplaintRecord) => c.resubmits < MAX_RESUBMITS && (c.status === "NEEDS_REVISION" || (c.status === "DONE" && !c.revisionUsed));

function toView(c: ComplaintRecord): ComplaintView {
  const deleted = c.status === "DELETED";
  let deleteAt: string | null = null;
  const kept = c.status === "DONE" && !!c.accountId;
  if (!kept && ENDED.includes(c.status) && c.doneAt) deleteAt = new Date(c.doneAt.getTime() + RETENTION_MS).toISOString();
  else if (c.status === "AWAITING_PAYMENT") deleteAt = new Date(c.createdAt.getTime() + UNPAID_TTL_MS).toISOString();
  return {
    id: c.id,
    orderNo: orderNo(c.id),
    door: c.door,
    type: c.type,
    typeLabel: complaintLabel(c.type, deleted ? null : c.input),
    status: c.status,
    priceMnt: c.priceMnt,
    revisionAvailable: canRevise(c),
    reading: c.door === "signed" && !c.transcript && (c.status === "PAID" || c.status === "WRITING"),
    pageCount: c.pageCount,
    reuploadAvailable: c.status === "NEEDS_REUPLOAD" && c.resubmits < MAX_RESUBMITS,
    delayed: RUNNABLE.includes(c.status) && c.attempts > 1,
    refunded: c.refundedAt !== null,
    input: deleted ? null : c.input,
    reviseInput: canRevise(c) ? (c.pendingInput ?? c.input) : null,
    result: c.status === "DONE" ? c.result : null,
    createdAt: c.createdAt.toISOString(),
    doneAt: c.doneAt?.toISOString() ?? null,
    deleteAt,
    inAccount: !!c.accountId,
    message: deleted ? null : orderMessage(c),
  };
}

const findByToken = (d: GomdolDeps, token: string): Promise<ComplaintRecord | null> => findDoc(d.store, d.keys, "gomdol", token);

const isRunnable = (c: ComplaintRecord, now: Date) => RUNNABLE.includes(c.status) && (!c.lockedUntil || c.lockedUntil.getTime() < now.getTime());

// ───────────────────────── Үүсгэх, харах ─────────────────────────

/**
 * Гэрээ хийсэн хаалга (input.door = "signed"): гэрээний файл (`files`, `pageCount`) эсвэл админ туршилтад
 * гэрээний текст (`transcript`) заавал; үнэ 25 000₮.
 */
export async function createComplaint(
  d: GomdolDeps,
  i: { input: ComplaintInputAny; files?: StoredFile[]; pageCount?: number; transcript?: TranscriptPage[]; test?: boolean; accountId?: string | null },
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
    accountId: i.accountId,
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
  if (isPayable(c)) c = await refreshPayment(d, c);
  if (isRunnable(c, d.now())) kick(d, c.id);
  maybeCleanup(d);
  return toView(c);
}

/** Wire-аас буцаж ирэх хуудас (/gomdol/r/<id>) — token-гүй, зөвхөн төлбөр шалгана */
export async function confirmById(d: GomdolDeps, id: string): Promise<ComplaintRecord | null> {
  if (!CHECK_ID_RE.test(id)) return null;
  let c = await d.store.getById(id);
  if (!c) return null;
  if (isPayable(c)) c = await refreshPayment(d, c);
  if (isRunnable(c, d.now())) kick(d, c.id);
  return c;
}

// ───────────────────────── Төлбөр ─────────────────────────

/** Хугацаа нь дууссан, хэрэглэгч устгасан ч төлбөр хожуу орж ирж болно — төлсөн бол сэргээнэ */
const UNPAID: ComplaintStatus[] = ["AWAITING_PAYMENT", "EXPIRED", "DELETED"];
const isPayable = (c: ComplaintRecord) => !c.paidAt && !!c.wirePaymentId && UNPAID.includes(c.status);

const piMatches = (pi: WirePaymentIntent, c: ComplaintRecord) =>
  pi.metadata.app === "ochir-site" && pi.metadata.kind === "gomdol" && pi.metadata.ref === c.id && pi.amount === c.priceMnt && pi.currency === "MNT";

async function markPaid(d: GomdolDeps, c: ComplaintRecord, now: Date): Promise<ComplaintRecord | null> {
  const r = await d.store.updateIf(c.id, UNPAID, { status: "PAID", paidAt: now, wireCheckedAt: now, lockedUntil: null, attempts: 0, error: null });
  if (!r) return null;
  if (!r.test) {
    await d.notify(`💳 ${serviceName(r.door)} ${orderNo(r.id)}: ${tg(r.priceMnt)} орлоо — ${COMPLAINT_TYPE_LABEL[r.type]}`).catch(() => undefined);
    await bumpSafe(d.stats, statKey(r.door, "paid"), now);
  }
  kick(d, r.id);
  return r;
}

/** Мөнгө орсон ч дүн, дугаар таараагүй: захиалгыг устгалгүй эзэнд нэг удаа мэдэгдэнэ */
async function flagMismatch(d: GomdolDeps, c: ComplaintRecord): Promise<void> {
  if (c.error === PAYMENT_MISMATCH) return;
  await d.store.update(c.id, { error: PAYMENT_MISMATCH });
  await d.notify(`🔴 ${serviceName(c.door)} ${orderNo(c.id)}: төлбөр орсон ч дүн нь захиалгатай таарахгүй байна. Wire дээрээ шалгана уу`).catch(() => undefined);
}

/** Админ: таараагүй төлбөрийг шалгаад төлсөн гэж зөвшөөрнө */
export async function acceptPayment(d: GomdolDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c || c.paidAt || c.error !== PAYMENT_MISMATCH) return false;
  return !!(await markPaid(d, c, d.now()));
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
  if (pi.status === "succeeded" && c.passId) {
    // Багцаас эхлүүлсний дараа нээлттэй үлдсэн төлбөрийн хуудсаар давхар төлсөн: нэг удаа хэлээд дахин асуухгүй
    await d.notify(`🔴 ${serviceName(c.door)} ${orderNo(c.id)}: багцаас эхэлсэн захиалгад ${tg(pi.amount)} давхар төлсөн байна. Wire дээрээс буцаана уу`).catch(() => undefined);
    return d.store.update(c.id, { wirePaymentId: null });
  }
  if (pi.status === "succeeded") {
    if (piMatches(pi, c)) {
      const r = await markPaid(d, c, now);
      if (r) return r;
    } else {
      console.warn(`[gomdol] Wire PI ${pi.id} succeeded but does not match complaint ${c.id}`);
      await flagMismatch(d, c);
    }
  }
  return d.store.update(c.id, { wireCheckedAt: now });
}

/** Багцаас эхлүүлнэ: мөнгө авахгүй, багцын нэг бичгээр тооцно. Бичиг тухайн хүний бүртгэлд орно */
export async function payWithPass(d: GomdolDeps, token: string, accountId: string): Promise<Redeemed> {
  const found = await findByToken(d, token);
  const doc = found && isPayable(found) ? await refreshPayment(d, found) : found;
  return redeemDoc(d.pass, accountId, doc, async (c, passId) => {
    const now = d.now();
    const r = await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { status: "PAID", paidAt: now, priceMnt: 0, passId, accountId, lockedUntil: null, attempts: 0, error: null });
    if (!r) return false;
    await bumpSafe(d.stats, statKey(r.door, "paid"), now);
    kick(d, r.id);
    return true;
  });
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
 * Дахин бичүүлэх (үнэгүй). Бичиг хараахан гараагүй (NEEDS_REVISION) бол дутуу мэдээллээ нөхнө — энэ нь үнэгүй нэг засварт
 * тоологдохгүй. Бэлэн (DONE) бичгийг нэг удаа: шинэ бичиг бүтэн гартал өмнөх нь `input`, `result`-д хэвээр үлдэнэ.
 * Төрөл, хаалга, үнэ өөрчлөгдөхгүй. v2-т нэмэлт асуултын хариу (followUps) ч энэ замаар ирнэ.
 */
export async function revise(d: GomdolDeps, token: string, input: ComplaintInputAny): Promise<void> {
  const c = await findByToken(d, token);
  if (!c) throw new GomdolError("not_found");
  if (!canRevise(c)) throw new GomdolError("bad_state");
  // Хувилбар (v1/v2) анхныхтай ижил байна; мэдээлэл нь устсан бол гэрээтэй хаалганд зөвхөн v2
  if (c.input ? isV2Input(c.input) !== isV2Input(input) : c.door === "signed" && !isV2Input(input)) throw new GomdolError("bad_state");
  // Төрөл, хаалга өөрчлөгдөхгүй (гэрээний уншилт хадгалагдана)
  const next: ComplaintInputAny = isV2Input(input) ? { ...input, type: c.type, door: c.door } : { ...input, type: c.type };
  const r = await d.store.updateIf(c.id, [c.status], {
    status: "PAID",
    ...(c.status === "DONE" ? { pendingInput: next } : { input: next, pendingInput: null, doneAt: null }),
    resubmits: c.resubmits + 1,
    message: null,
    error: null,
    attempts: 0,
    aiFailures: 0,
    lockedUntil: null,
  });
  if (!r) throw new GomdolError("bad_state");
  kick(d, c.id);
}

/** Гэрээ хийсэн: гэрээ уншигдаагүй үед (NEEDS_REUPLOAD) дахин оруулна */
export async function reuploadComplaint(d: GomdolDeps, token: string, files: StoredFile[], pageCount: number): Promise<void> {
  const c = await findByToken(d, token);
  if (!c) throw new GomdolError("not_found");
  if (c.status !== "NEEDS_REUPLOAD" || c.resubmits >= MAX_RESUBMITS || !files.length) throw new GomdolError("bad_state");
  await d.store.replaceFiles(c.id, files);
  const r = await d.store.updateIf(c.id, ["NEEDS_REUPLOAD"], {
    status: "PAID",
    reuploadUsed: true,
    resubmits: c.resubmits + 1,
    transcript: null,
    pageCount,
    message: null,
    error: null,
    attempts: 0,
    aiFailures: 0,
    lockedUntil: null,
    doneAt: null,
  });
  if (!r) throw new GomdolError("bad_state");
  kick(d, c.id);
}

export async function deleteComplaint(d: GomdolDeps, token: string): Promise<boolean> {
  const c = await findByToken(d, token);
  if (!c) return false;
  await wipeComplaint(d, c.id);
  return true;
}

export async function wipeComplaint(d: GomdolDeps, id: string): Promise<void> {
  await d.store.deleteFiles(id);
  await d.store.update(id, { status: "DELETED", accountId: null, input: null, pendingInput: null, result: null, transcript: null, message: null, error: null, lockedUntil: null });
  controllers.get(d.store)?.get(id)?.abort();
}

/**
 * Админ: линкээ алдсан хүнд шинэ нууц линк (/gomdol, /margaan хоёул): хуучин нь тэр дороо хаагдана. Линк зөвхөн энэ
 * хариунд, нэг удаа гарна — санд hash л үлдэнэ, log, мэдэгдэлд бичихгүй. Төлөөгүй, буцаасан, устгасан захиалгад null.
 */
export async function reissueLink(d: GomdolDeps, id: string): Promise<string | null> {
  if (!CHECK_ID_RE.test(id)) return null;
  const c = await d.store.getById(id);
  if (!c || !canReissue(c)) return null;
  const token = newToken();
  return (await d.store.swapToken(id, c.tokenHash, hashToken(token))) ? `${d.siteUrl}/gomdol/${token}` : null;
}

/** Админ: амжилтгүй (FAILED) гомдлыг дахин ажиллуулах. Буцаасан захиалгыг ажиллуулахгүй */
export async function adminRetry(d: GomdolDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c || c.refundedAt) return false;
  const r = await d.store.updateIf(id, ["FAILED"], { status: "PAID", attempts: 0, aiFailures: 0, lockedUntil: null, error: null, message: null, doneAt: null });
  if (!r) return false;
  kick(d, id);
  return true;
}

/**
 * «Буцаасан» тэмдэглэгээ: мөнгийг эзэн Wire/QPay-ээр өөрөө буцаасны дараа. Зөвхөн бичиг гараагүй захиалгад —
 * бичиг гарсан бол буцаахгүй. Дараа нь ажиллахгүй, орлогод тооцохгүй.
 */
export async function markRefunded(d: GomdolDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c || !isRefundable(c)) return false;
  const now = d.now();
  const deleted = c.status === "DELETED";
  const r = await d.store.updateIf(id, deleted ? ["DELETED"] : [...RUNNABLE, "NEEDS_REVISION", "NEEDS_REUPLOAD", "FAILED"], {
    status: deleted ? "DELETED" : "FAILED",
    refundedAt: now,
    message: c.passId ? PASS_BACK_MESSAGE : REFUNDED_MESSAGE,
    lockedUntil: null,
    doneAt: c.doneAt ?? now,
  });
  if (!r) return false;
  controllers.get(d.store)?.get(id)?.abort();
  if (c.passId) await d.pass?.back(c.passId);
  return true;
}

/** Андуурч тэмдэглэсэн бол болиулна — дараа нь «Дахин ажиллуулах» боломжтой болно */
export async function undoRefund(d: GomdolDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c?.refundedAt) return false;
  await d.store.update(id, { refundedAt: null, message: FAILED_MESSAGE });
  if (c.passId) await d.pass?.again(c.passId);
  return true;
}

// ───────────────────────── Ажил ─────────────────────────

const controllers = new WeakMap<GomdolStore, Map<string, AbortController>>();

/** Дундуур нь тасарсан гэрээний уншилтын бэлэн болсон багцууд */
const readBatches = new WeakMap<GomdolStore, Map<string, BatchMemo>>();

/** Хэрэглэгчээс дахин мэдээлэл хэрэгтэй нь давтагдвал эзэнд нэг удаа мэдэгдэнэ (шалтгааны агуулгагүй) */
async function alertStuck(d: GomdolDeps, c: ComplaintRecord, what: string) {
  if (c.resubmits === 2) await d.notify(`⏳ ${serviceName(c.door)} ${orderNo(c.id)}: хэрэглэгч 2 удаа дахин илгээсэн ч ${what}`).catch(() => undefined);
}

/** Гэрээ уншигдсангүй: файлыг устгаад дахин оруулуулна — захиалга нээлттэй хэвээр, төлбөр дахин авахгүй */
async function needsReupload(d: GomdolDeps, c: ComplaintRecord, problem: Problem, usage: Usage) {
  await d.store.deleteFiles(c.id);
  const message = c.resubmits >= MAX_RESUBMITS ? TOO_MANY_MESSAGE : PROBLEM[problem].ask;
  const r = await d.store.updateIf(c.id, ["WRITING"], { status: "NEEDS_REUPLOAD", message, transcript: null, lockedUntil: null, usage, doneAt: d.now() });
  if (r) await alertStuck(d, c, `гэрээ нь болохгүй байна (${PROBLEM[problem].short})`);
}

/**
 * Нэг гомдлыг бичнэ: (гэрээ унших) → хууль ачаалах → AI → баталгаажуулах → DONE. Алдаа гарвал бичиг гартал дахин
 * оролдоно (lib/geree/delivery.ts → onFailure). Бэлэн бичгийг дахин бичиж чадахгүй бол өмнөх бичиг хэвээр үлдэнэ.
 */
export async function runJob(d: GomdolDeps, id: string): Promise<void> {
  const c = await d.store.claim(id, RUNNABLE, "WRITING", LEASE_MS, d.now());
  if (!c) return;
  let reg = controllers.get(d.store);
  if (!reg) controllers.set(d.store, (reg = new Map()));
  const ctl = new AbortController();
  reg.set(id, ctl);
  const { signal } = ctl;
  let usage = c.usage ?? ZERO;
  /** Lease сунгана; гомдол устгагдсан, өөр процесс авсан бол AI дуудлагыг тасална */
  const renew = async (): Promise<boolean> => {
    const r = await d.store.updateIf(id, ["WRITING"], { lockedUntil: later(d, LEASE_MS) });
    const mine = !!r && r.attempts === c.attempts;
    if (!mine) ctl.abort();
    return mine;
  };
  // Урт дуудлагын үед lease дуусахгүй; процесс унавал сунгалт зогсож, ~3 минутын дараа өөр процесс үргэлжлүүлнэ
  const beat = setInterval(() => void renew().catch(() => undefined), HEARTBEAT_MS);
  beat.unref?.();
  /** Бэлэн бичгийг шинэ хариултаар дахин бичиж байна */
  const rewriting = c.deliveredAt !== null && c.result !== null && c.pendingInput !== null;
  const keepOld = (why: string | null, error: string | null) =>
    d.store.updateIf(id, ["WRITING"], { status: "DONE", message: keptAfterRevision(why), error, lockedUntil: null, usage });
  try {
    const input = rewriting ? c.pendingInput : c.input;
    if (!input) {
      await d.store.updateIf(id, ["WRITING"], { status: "NEEDS_REVISION", message: INPUT_GONE, lockedUntil: null, doneAt: d.now() });
      return;
    }
    // Гэрээ хийсэн хаалга: эхлээд гэрээг уншина (гэрээ шалгагчийн уншилт), дараа нь файлыг устгана
    let transcript = c.transcript;
    if (c.door === "signed" && !transcript) {
      if (!d.contractAi) throw jobError("ContractAiMissing");
      const files = await d.store.files(id);
      if (!files.length) return await needsReupload(d, c, "filesGone", usage);
      let memo = readBatches.get(d.store);
      if (!memo) readBatches.set(d.store, (memo = new Map()));
      const done: BatchMemo = memo.get(id) ?? new Map();
      memo.set(id, done);
      const t = await d.contractAi
        .transcribe(
          files.map((f) => ({ mime: f.mime, bytes: f.bytes })),
          { onBatch: async () => void (await renew()), signal, done },
        )
        .catch((e: unknown) => {
          if (signal.aborted || !isFileProblem(e)) throw e;
          usage = addUsage(usage, spentOf(e));
          return null;
        });
      memo.delete(id);
      if (!t) return await needsReupload(d, c, "unreadable", usage);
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
    if (stored.length < wanted.length) throw jobError("LawLibraryIncomplete");
    // Хүчингүй болсон, хараахан мөрдөгдөөгүй хэсгийг AI-д, гомдолд хуулийн заалт гэж өгөхгүй
    let articles = inForce(stored, d.now());
    if (d.more && isV2Input(input)) {
      const m = await d.more(writeTaskV2(input, todayUb(d.now()), segments), { main: c.type === "other", skip: notNeeded(c.type, articles), signal });
      usage = addUsage(usage, m.usage);
      articles = withMore(articles, m.articles);
    }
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
      if (rewriting) {
        await keepOld(why, null);
        return;
      }
      const message = c.resubmits >= MAX_RESUBMITS ? TOO_MANY_MESSAGE : why;
      const r = await d.store.updateIf(id, ["WRITING"], { status: "NEEDS_REVISION", message, lockedUntil: null, usage, doneAt: d.now() });
      if (r) await alertStuck(d, c, "мэдээлэл нь бичиг бичихэд хүрэлцэхгүй байна");
      return;
    }
    const result = finish();
    if (!result.facts.length) throw new AiOutputError("empty_facts", ZERO);
    // AI хууль иш татсан ч нэг нь ч нягтлалтыг даваагүй бол дахин хоёр удаа бичүүлнэ; дараа нь байгаагаар нь (FAILED биш)
    if (result.version === 2 && !result.legal.length && result.dropped.legal > 0 && c.aiFailures < 2) throw new AiOutputError("legal_unverified", ZERO);
    // «Хуульд нийцэхгүй байж болох заалт» — гэрээ шалгагчийн нягтлалтаар (хоёр дахь AI) шүүнэ
    if (result.version === 2 && result.contract?.conflicts.length && d.contractAi && segments) {
      if (!(await renew())) return;
      try {
        const r = await d.contractAi.review({ findings: conflictsAsFindings(result.contract), segments, articles, signal });
        usage = addUsage(usage, r.usage);
        result.contract = applyConflictReview(result.contract, r.decisions);
      } catch (e) {
        // Нягтлагч болохгүй байна: бичгийг барихгүй, нягтлагдаагүй зөрчлийг хасаад өгнө
        if (signal.aborted || !(e instanceof AiOutputError || c.attempts >= ALERT_AT)) throw e;
        usage = addUsage(usage, spentOf(e));
        const { conflicts, dropped } = result.contract;
        result.contract = { ...result.contract, conflicts: [], dropped: { ...dropped, conflicts: dropped.conflicts + conflicts.length } };
      }
    }
    const now = d.now();
    const done = await d.store.updateIf(id, ["WRITING"], {
      status: "DONE",
      result,
      doneAt: now,
      deliveredAt: c.deliveredAt ?? now,
      ...(rewriting ? { input, revisionUsed: true } : {}),
      pendingInput: null,
      // Бичиг гарсны дараах нэг үнэгүй засвар бүрэн хэвээр
      resubmits: 0,
      lockedUntil: null,
      usage,
      error: null,
      message: null,
    });
    // Үнэгүй засварын дараах DONE-ийг дахин тоолохгүй
    if (done && !done.test && !c.deliveredAt && !c.revisionUsed) await bumpSafe(d.stats, statKey(c.door, "done"), now);
  } catch (e) {
    if (signal.aborted) return; // устгагдсан, буцаагдсан
    usage = addUsage(usage, spentOf(e));
    const f = onFailure(c, serviceName(c.door), e, d.now());
    console.warn(`[gomdol] job ${id} attempt ${c.attempts}: ${f.error}`);
    let r: ComplaintRecord | null;
    // Бэлэн бичигтэй хүнийг удаан хүлээлгэхгүй
    if (rewriting && (f.stop || c.attempts >= REWRITE_PATIENCE)) r = await keepOld(null, f.error);
    else if (f.stop) r = await d.store.updateIf(id, ["WRITING"], { status: "FAILED", message: FAILED_MESSAGE, error: f.error, aiFailures: f.aiFailures, lockedUntil: null, usage, doneAt: d.now() });
    else r = await d.store.updateIf(id, ["WRITING"], { error: f.error, aiFailures: f.aiFailures, usage, lockedUntil: f.retryAt });
    if (r && f.notice) await d.notify(f.notice).catch(() => undefined);
  } finally {
    clearInterval(beat);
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

// ───────────────────────── Дэвсгэр шалгалт ─────────────────────────

/** Минут тутам (instrumentation.ts): төлбөр орсныг мэдэж, дуусаагүй, гацсан ажлыг үргэлжлүүлнэ — lib/geree/service.ts-тэй ижил */
export async function sweep(d: GomdolDeps): Promise<void> {
  const now = d.now();
  const until = Date.now() + PAY_POLL_BUDGET_MS;
  for (const c of await d.store.listPayable(new Date(now.getTime() - PAY_WATCH_MS), 200)) {
    if (Date.now() > until) break;
    if (payCheckDue(c, now)) await refreshPayment(d, c).catch((e: unknown) => console.warn(`[gomdol] payment ${c.id}: ${errLabel(e)}`));
  }
  const room = MAX_PARALLEL - (inflight.get(d.store)?.size ?? 0);
  if (room > 0) for (const c of await d.store.listRunnable(RUNNABLE, now, room)) kick(d, c.id);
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

/** 24 цаг төлөөгүйг EXPIRED (бичсэнийг устгана), 30 хоногийн дараа гомдлыг устгана. Ажлыг `sweep` үргэлжлүүлнэ */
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
      if (pi.status === "succeeded") {
        if (piMatches(pi, c)) await markPaid(d, c, now);
        else await flagMismatch(d, c);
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
    const wiped = { input: null, pendingInput: null, result: null, transcript: null };
    // Төлсөн ч бичгээ аваагүй бол агуулгыг нь амласан хугацаандаа устгана, харин захиалга нь нээлттэй үлдэнэ
    const patch: ComplaintPatch = isOwed(c)
      ? { ...wiped, status: "NEEDS_REVISION", message: INPUT_GONE, error: null, attempts: 0, aiFailures: 0, doneAt: now }
      : { ...wiped, status: "DELETED", accountId: null, message: null };
    if (await d.store.updateIf(c.id, ENDED, patch)) {
      await d.store.deleteFiles(c.id);
      purged += 1;
    }
  }
  return { expired, purged };
}
