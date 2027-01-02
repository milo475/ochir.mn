import { findDoc, type KeyLookup } from "@/lib/account/keys";
import { tg } from "@/data/prices";
import { spentOf, type BatchMemo, type GereeAi } from "@/lib/geree/ai";
import { checkDefByKey } from "@/lib/geree/check";
import { applyFix, type InstantFix } from "@/lib/geree/check/fix";
import { kindLabel, kindSides, type CheckKey } from "@/lib/geree/check/kinds";
import { makeReport } from "@/lib/geree/check/make";
import { runCheck } from "@/lib/geree/check/run";
import { topicsOf } from "@/lib/geree/check/report";
import { isRuleReport, isWork, type AnyReport, type Side } from "@/lib/geree/check/types";
import {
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
import { checkRulesOf } from "@/lib/geree/options";
import { PROBLEM, transcriptProblem, type Problem } from "@/lib/geree/transcript";
import { CONTRACT_SIDES, checkLabel, isEmptyContext, type CheckContext } from "@/lib/geree/context";
import { lawLibraryStatus, maybeAutoSync } from "@/lib/geree/laws/sync";
import { pdfPageCount } from "@/lib/geree/pdf";
import { priceForPages, type Pricing } from "@/lib/geree/price";
import { PAYMENT_MISMATCH, type CheckPatch, type CheckRecord, type GereeStore, type StoredFile } from "@/lib/geree/store";
import { CHECK_ID_RE, hashToken, newCheckId, newToken } from "@/lib/geree/token";
import { CONTRACT_TYPE_LABEL, isContractType, type CheckStatus, type ContractType, type TranscriptPage, type Usage } from "@/lib/geree/types";
import { addUsage, ZERO_USAGE as ZERO } from "@/lib/geree/usage";
import { segmentTranscript } from "@/lib/geree/verify";
import type { Library } from "@/lib/laws/library";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import { orderNo } from "@/lib/order-no";
import { redeemDoc, type PassDocs, type Redeemed } from "@/lib/pass/docs";
import { bumpSafe, type StatsStore } from "@/lib/stats/stats";

/**
 * Гэрээ шалгагчийн үйлчилгээ: шалгалт үүсгэх, Wire төлбөр (webhook-гүй —
 * API-аас шалгана), AI ажил (lease-тэй, нэг удаа нэг процесс), цэвэрлэгээ.
 * Төлсөн хүн тайлангаа заавал авна — дүрмийг lib/geree/delivery.ts-ээс үзнэ.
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
  /** Дүрмийн эшилсэн хуулийг тулгах, албан бичвэрийг нь хавсаргах */
  readonly library: Library;
  /** AI, Wire түлхүүр (эсвэл локал fake) бэлэн эсэх */
  configured: boolean;
  /** Хуулийн санг автоматаар шинэчлэх (production: fetchLegalinfo). Байхгүй бол алгасна. */
  fetchHtml?: (url: string) => Promise<string>;
  /** Хэмжилт: өдрийн нийлбэр тоо (үүссэн, төлсөн, тайлан гарсан) — туршилт тоолохгүй */
  stats?: StatsStore;
  /** Бүртгэлээс нээсэн түр линк (lib/account) */
  keys?: KeyLookup;
  /** Багцаас эхлүүлэх, бичиг гараагүй бол буцааж нэмэх (lib/pass) */
  pass?: PassDocs;
}

export interface CheckView {
  id: string;
  /** Захиалгын дугаар — холбогдоход хэлнэ */
  orderNo: string;
  type: ContractType;
  typeLabel: string;
  status: CheckStatus;
  pageCount: number;
  priceMnt: number;
  reuploadAvailable: boolean;
  /** Ердийнхөөс удаж байна (дахин оролдож байна) */
  delayed: boolean;
  refunded: boolean;
  report: AnyReport | null;
  /** Өөр төрлийн дүрмээр хэдэн удаа дахин шалгуулж болох вэ */
  switches: number;
  transcript: TranscriptPage[] | null;
  /** Шалгахаас өмнөх асуултын хариу (саналын хүлээн авагч) */
  context: CheckContext | null;
  createdAt: string;
  deleteAt: string | null;
  /** Бүртгэлд хадгалагдсан: бэлэн болсон бол өөрөө устгах хүртэл үлдэнэ (deleteAt null) */
  inAccount: boolean;
  message: string | null;
}

/** bad_value — хүний оруулсан утга талбартаа таараагүй */
export type ServiceErrorCode = "not_found" | "bad_state" | "bad_value";

export class ServiceError extends Error {
  constructor(readonly code: ServiceErrorCode) {
    super(code);
    this.name = "ServiceError";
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
/** Гэрээг өөр төрлийн дүрмээр үнэгүй дахин уншуулах тоо */
const SWITCH_MAX = 3;

const RUNNABLE: CheckStatus[] = ["PAID", "READING", "ANALYZING"];
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);

const SERVICE = "Гэрээ шалгалт";
const SWITCH_FAILED = "Уучлаарай, энэ төрлийн дүрмээр дахин шалгаж чадсангүй. Өмнөх тайлан тань хэвээрээ байна.";

const later = (d: GereeDeps, ms: number) => new Date(d.now().getTime() + ms);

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
  const kept = c.status === "DONE" && !!c.accountId;
  if (!kept && (c.status === "DONE" || c.status === "FAILED") && c.doneAt) deleteAt = new Date(c.doneAt.getTime() + RETENTION_MS).toISOString();
  else if (c.status === "AWAITING_PAYMENT") deleteAt = new Date(c.createdAt.getTime() + UNPAID_TTL_MS).toISOString();
  return {
    id: c.id,
    orderNo: orderNo(c.id),
    type: c.type,
    typeLabel: checkLabel(deleted ? { type: c.type, context: null } : c),
    status: c.status,
    pageCount: c.pageCount,
    priceMnt: c.priceMnt,
    reuploadAvailable: c.status === "NEEDS_REUPLOAD" && c.resubmits < MAX_RESUBMITS,
    delayed: RUNNABLE.includes(c.status) && c.attempts > 1,
    refunded: c.refundedAt !== null,
    // Ажлын явцад хянагдаагүй хувилбар хадгалагддаг — бэлэн болсны дараа л харуулна
    report: c.status === "DONE" && !isWork(c.report) ? c.report : null,
    switches: SWITCH_MAX - (c.context?.switched ?? 0),
    transcript: deleted ? null : c.transcript,
    context: deleted ? null : c.context,
    createdAt: c.createdAt.toISOString(),
    deleteAt,
    inAccount: !!c.accountId,
    message: deleted ? null : orderMessage(c),
  };
}

const findByToken = (d: GereeDeps, token: string): Promise<CheckRecord | null> => findDoc(d.store, d.keys, "geree", token);

const isRunnable = (c: CheckRecord, now: Date) => RUNNABLE.includes(c.status) && (!c.lockedUntil || c.lockedUntil.getTime() < now.getTime());

async function countPages(files: StoredFile[]): Promise<number> {
  let n = 0;
  for (const f of files) n += f.mime === "application/pdf" ? await pdfPageCount(f.bytes) : 1;
  return n;
}

// ───────────────────────── Үүсгэх, харах ─────────────────────────

export async function createCheck(
  d: GereeDeps,
  i: { type: ContractType; files: StoredFile[]; context?: CheckContext | null; transcript?: TranscriptPage[]; test?: boolean; accountId?: string | null },
): Promise<{ id: string; token: string; priceMnt: number; pageCount: number }> {
  const id = newCheckId();
  const token = newToken();
  // Админ туршилт гэрээний текстээр (файлгүй) — хуудасны тоо = текстийн хуудас
  const pageCount = i.transcript?.length ? i.transcript.length : await countPages(i.files);
  const priceMnt = priceForPages(pageCount, d.pricing);
  await d.store.createCheck({
    id,
    tokenHash: hashToken(token),
    type: i.type,
    priceMnt,
    pageCount,
    files: i.files,
    context: i.context && !isEmptyContext(i.context) ? i.context : null,
    transcript: i.transcript?.length ? i.transcript : null,
    test: !!i.test,
    accountId: i.accountId,
    status: i.test ? "PAID" : "AWAITING_PAYMENT",
  });
  if (i.test) {
    await d.store.update(id, { paidAt: d.now() });
    kick(d, id);
  } else {
    await bumpSafe(d.stats, "geree:created", d.now());
  }
  maybeCleanup(d);
  return { id, token, priceMnt, pageCount };
}

export async function viewByToken(d: GereeDeps, token: string): Promise<CheckView | null> {
  let c = await findByToken(d, token);
  if (!c) return null;
  if (isPayable(c)) c = await refreshPayment(d, c);
  if (isRunnable(c, d.now())) kick(d, c.id);
  maybeCleanup(d);
  return toView(c);
}

/** Wire-аас буцаж ирэх хуудас (/geree/r/<id>) — token-гүй, зөвхөн төлбөр шалгана */
export async function confirmById(d: GereeDeps, id: string): Promise<CheckRecord | null> {
  if (!CHECK_ID_RE.test(id)) return null;
  let c = await d.store.getById(id);
  if (!c) return null;
  if (isPayable(c)) c = await refreshPayment(d, c);
  if (isRunnable(c, d.now())) kick(d, c.id);
  return c;
}

// ───────────────────────── Төлбөр ─────────────────────────

/** Хугацаа нь дууссан, хэрэглэгч устгасан ч төлбөр хожуу орж ирж болно — төлсөн бол сэргээнэ */
const UNPAID: CheckStatus[] = ["AWAITING_PAYMENT", "EXPIRED", "DELETED"];
const isPayable = (c: CheckRecord) => !c.paidAt && !!c.wirePaymentId && UNPAID.includes(c.status);

/** Манай энэ шалгалтад зориулж үүсгэсэн, бүтэн дүнтэй PI эсэх */
const piMatches = (pi: WirePaymentIntent, c: CheckRecord) =>
  pi.metadata.app === "ochir-site" && pi.metadata.kind === "geree" && pi.metadata.ref === c.id && pi.amount === c.priceMnt && pi.currency === "MNT";

async function markPaid(d: GereeDeps, c: CheckRecord, now: Date): Promise<CheckRecord | null> {
  const r = await d.store.updateIf(c.id, UNPAID, { status: "PAID", paidAt: now, wireCheckedAt: now, lockedUntil: null, attempts: 0, error: null });
  if (!r) return null;
  if (!r.test) {
    await d.notify(`💳 Гэрээ шалгалт ${orderNo(r.id)}: ${tg(r.priceMnt)} орлоо — ${CONTRACT_TYPE_LABEL[r.type]}, ${r.pageCount} хуудас`).catch(() => undefined);
    await bumpSafe(d.stats, "geree:paid", now);
  }
  kick(d, r.id);
  return r;
}

/** Мөнгө орсон ч дүн, дугаар таараагүй: захиалгыг устгалгүй эзэнд нэг удаа мэдэгдэнэ */
async function flagMismatch(d: GereeDeps, c: CheckRecord): Promise<void> {
  if (c.error === PAYMENT_MISMATCH) return;
  await d.store.update(c.id, { error: PAYMENT_MISMATCH });
  await d.notify(`🔴 ${SERVICE} ${orderNo(c.id)}: төлбөр орсон ч дүн нь захиалгатай таарахгүй байна. Wire дээрээ шалгана уу`).catch(() => undefined);
}

/** Админ: таараагүй төлбөрийг шалгаад төлсөн гэж зөвшөөрнө */
export async function acceptPayment(d: GereeDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c || c.paidAt || c.error !== PAYMENT_MISMATCH) return false;
  return !!(await markPaid(d, c, d.now()));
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
  if (pi.status === "succeeded" && c.passId) {
    // Багцаас эхлүүлсний дараа нээлттэй үлдсэн төлбөрийн хуудсаар давхар төлсөн: нэг удаа хэлээд дахин асуухгүй
    await d.notify(`🔴 ${SERVICE} ${orderNo(c.id)}: багцаас эхэлсэн захиалгад ${tg(pi.amount)} давхар төлсөн байна. Wire дээрээс буцаана уу`).catch(() => undefined);
    return d.store.update(c.id, { wirePaymentId: null });
  }
  if (pi.status === "succeeded") {
    if (piMatches(pi, c)) {
      const paid = await markPaid(d, c, now);
      if (paid) return paid;
    } else {
      console.warn(`[geree] Wire PI ${pi.id} succeeded but does not match check ${c.id}`);
      await flagMismatch(d, c);
    }
  }
  return d.store.update(c.id, { wireCheckedAt: now });
}

/** Багцаас эхлүүлнэ: мөнгө авахгүй, багцын нэг бичгээр тооцно. Бичиг тухайн хүний бүртгэлд орно */
export async function payWithPass(d: GereeDeps, token: string, accountId: string): Promise<Redeemed> {
  const found = await findByToken(d, token);
  const doc = found && isPayable(found) ? await refreshPayment(d, found) : found;
  return redeemDoc(d.pass, accountId, doc, async (c, passId) => {
    const now = d.now();
    const r = await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { status: "PAID", paidAt: now, priceMnt: 0, passId, accountId, lockedUntil: null, attempts: 0, error: null });
    if (!r) return false;
    await bumpSafe(d.stats, "geree:paid", now);
    kick(d, r.id);
    return true;
  });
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
  if (c.status !== "NEEDS_REUPLOAD" || c.resubmits >= MAX_RESUBMITS) throw new ServiceError("bad_state");
  const pageCount = await countPages(files);
  await d.store.replaceFiles(c.id, files);
  const r = await d.store.updateIf(c.id, ["NEEDS_REUPLOAD"], {
    status: "PAID",
    reuploadUsed: true,
    resubmits: c.resubmits + 1,
    transcript: null,
    report: null,
    aiFailures: 0,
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
  await wipeCheck(d, c.id);
  return true;
}

/** Хүн уншилтыг засах, аль тал гэдгээ хэлэх: дүрэм тэр дороо дахин ажиллана. AI оролцохгүй, тоо хязгааргүй */
export async function fixCheck(d: GereeDeps, token: string, fix: InstantFix): Promise<CheckView> {
  const c = await findByToken(d, token);
  if (!c) throw new ServiceError("not_found");
  const old = c.report;
  if (c.status !== "DONE" || !old || isWork(old) || !isRuleReport(old)) throw new ServiceError("bad_state");
  const def = checkDefByKey(old.key);
  if (!def) throw new ServiceError("bad_state");
  const next = applyFix(old, topicsOf(def), fix);
  if (!next) throw new ServiceError("bad_value");
  const pages = c.transcript ?? [];
  const report = await makeReport(d.library, d.now(), { def, type: old.type, guessed: old.guessed, like: old.like, worry: old.worry, pages, segments: segmentTranscript(pages), ...next });
  if (!report) throw jobError("LawLibraryIncomplete");
  const r = await d.store.updateIf(c.id, ["DONE"], { report, message: null });
  if (!r) throw new ServiceError("bad_state");
  return toView(r);
}

/** Өөр төрлийн дүрмээр дахин шалгах: AI гэрээг шинэ сэдвүүдээр дахин уншина. Үнэгүй, SWITCH_MAX удаа */
export async function switchRules(d: GereeDeps, token: string, key: CheckKey): Promise<CheckView> {
  const c = await findByToken(d, token);
  if (!c) throw new ServiceError("not_found");
  const old = c.report;
  const switched = c.context?.switched ?? 0;
  if (c.status !== "DONE" || !old || isWork(old) || !isRuleReport(old) || old.key === key || switched >= SWITCH_MAX || !c.transcript) throw new ServiceError("bad_state");
  const context: CheckContext = { party: "", partyKind: "", side: "", worry: "", ...c.context, kind: kindLabel(key), rules: key, switched: switched + 1 };
  const r = await d.store.updateIf(c.id, ["DONE"], {
    status: "PAID",
    type: isContractType(key) ? key : "other",
    context,
    report: { work: true, key, guessed: false, like: null, one: null, two: null, prev: old },
    message: null,
    error: null,
    attempts: 0,
    aiFailures: 0,
    lockedUntil: null,
  });
  if (!r) throw new ServiceError("bad_state");
  kick(d, c.id);
  return toView(r);
}

export async function wipeCheck(d: GereeDeps, id: string): Promise<void> {
  await d.store.deleteFiles(id);
  await d.store.update(id, { status: "DELETED", accountId: null, transcript: null, report: null, context: null, message: null, error: null, lockedUntil: null });
  controllers.get(d.store)?.get(id)?.abort(); // ажиллаж буй AI дуудлагыг тасална
}

// ───────────────────────── Админ ─────────────────────────

/**
 * Линкээ алдсан хүнд шинэ нууц линк: хуучин нь тэр дороо хаагдана. Линк зөвхөн энэ хариунд, нэг удаа гарна — санд hash
 * л үлдэнэ, log, мэдэгдэлд бичихгүй. Төлөөгүй, буцаасан, устгасан захиалгад null.
 */
export async function reissueLink(d: GereeDeps, id: string): Promise<string | null> {
  if (!CHECK_ID_RE.test(id)) return null;
  const c = await d.store.getById(id);
  if (!c || !canReissue(c)) return null;
  const token = newToken();
  return (await d.store.swapToken(id, c.tokenHash, hashToken(token))) ? `${d.siteUrl}/geree/${token}` : null;
}

/** Амжилтгүй (FAILED) шалгалтыг дахин ажиллуулах — оролдлогыг 0-ээс. Буцаасан захиалгыг ажиллуулахгүй */
export async function adminRetry(d: GereeDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c || c.refundedAt) return false;
  const r = await d.store.updateIf(id, ["FAILED"], { status: "PAID", attempts: 0, aiFailures: 0, lockedUntil: null, error: null, message: null, doneAt: null });
  if (!r) return false;
  kick(d, id);
  return true;
}

/**
 * «Буцаасан» тэмдэглэгээ: мөнгийг эзэн Wire/QPay-ээр өөрөө буцаасны дараа. Зөвхөн тайлан гараагүй захиалгад —
 * тайлан гарсан бол буцаахгүй. Дараа нь ажиллахгүй, орлогод тооцохгүй.
 */
export async function markRefunded(d: GereeDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c || !isRefundable(c)) return false;
  const now = d.now();
  const deleted = c.status === "DELETED";
  const r = await d.store.updateIf(id, deleted ? ["DELETED"] : [...RUNNABLE, "NEEDS_REUPLOAD", "FAILED"], {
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
export async function undoRefund(d: GereeDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c?.refundedAt) return false;
  await d.store.update(id, { refundedAt: null, message: FAILED_MESSAGE });
  if (c.passId) await d.pass?.again(c.passId);
  return true;
}

// ───────────────────────── Ажил ─────────────────────────

/** Аль дүрмээр шалгах вэ: дараа нь сольсон, эс бөгөөс анх сонгосон нэр, төрлөөр нь */
const rulesOf = (c: CheckRecord): CheckKey => c.context?.rules ?? checkRulesOf(c.type, c.context?.kind);

/** Хүн аль тал нь вэ: дүрмийн багцын, эсвэл маягтын талын нэрээр. Танигдаагүй бол тайлан дээр асууна */
function sideOf(c: CheckRecord, key: CheckKey): Side | null {
  const said = c.context?.side.trim().toLocaleLowerCase("mn");
  if (!said) return null;
  for (const names of [kindSides(key), CONTRACT_SIDES[c.type]]) {
    const i = names.findIndex((n) => n.toLocaleLowerCase("mn") === said);
    if (i >= 0) return i ? "b" : "a";
  }
  return null;
}
const ORG = { org: true, person: false, "": null } as const;

/** Файл уншигдсангүй: захиалга нээлттэй хэвээр, хэрэглэгч дахин оруулна (төлбөр дахин авахгүй) */
async function needsReupload(d: GereeDeps, c: CheckRecord, problem: Problem, usage: Usage, from: CheckStatus[]) {
  await d.store.deleteFiles(c.id);
  const message = c.resubmits >= MAX_RESUBMITS ? TOO_MANY_MESSAGE : PROBLEM[problem].ask;
  const r = await d.store.updateIf(c.id, from, { status: "NEEDS_REUPLOAD", message, transcript: null, report: null, lockedUntil: null, usage });
  if (r && c.resubmits === 2) await d.notify(`⏳ ${SERVICE} ${orderNo(c.id)}: хэрэглэгч 2 удаа дахин оруулсан ч болохгүй байна (${PROBLEM[problem].short})`).catch(() => undefined);
}

/** Энэ процесст ажиллаж буй ажлууд — устгахад AI дуудлагыг тасална (store тус бүрээр) */
const controllers = new WeakMap<GereeStore, Map<string, AbortController>>();
/** Дундуур нь тасарсан уншилтын бэлэн болсон багцууд */
const readBatches = new WeakMap<GereeStore, Map<string, BatchMemo>>();

/**
 * Нэг шалгалтыг ажиллуулна: зургийг текст болгох → (файл устгах) → төрлийг таних → заалтуудыг хоёр удаа бие даан унших →
 * зөрсөнг гурав дахь удаа → тогтсон дүрмээр тайлан → DONE. AI дүгнэлт өгөхгүй, хууль дурдахгүй (lib/geree/check).
 * Lease-ээр нэг удаа нэг л процесс. Алдаа гарвал тайлан гартал дахин оролдоно (lib/geree/delivery.ts → onFailure).
 */
export async function runJob(d: GereeDeps, id: string): Promise<void> {
  const c = await d.store.claim(id, RUNNABLE, "READING", LEASE_MS, d.now());
  if (!c) return;
  let reg = controllers.get(d.store);
  if (!reg) controllers.set(d.store, (reg = new Map()));
  const ctl = new AbortController();
  reg.set(id, ctl);
  const { signal } = ctl;
  let usage = c.usage ?? ZERO;
  /** Lease сунгана. Шалгалт устгагдсан, өөр процесс авсан бол AI дуудлагыг тасална. */
  const renew = async (from: CheckStatus[]): Promise<boolean> => {
    const r = await d.store.updateIf(id, from, { lockedUntil: later(d, LEASE_MS) });
    const mine = !!r && r.attempts === c.attempts;
    if (!mine) ctl.abort();
    return mine;
  };
  // Урт дуудлагын үед lease дуусахгүй; процесс унавал сунгалт зогсож, ~3 минутын дараа өөр процесс үргэлжлүүлнэ
  const beat = setInterval(() => void renew(["READING", "ANALYZING"]).catch(() => undefined), HEARTBEAT_MS);
  beat.unref?.();
  const saved = isWork(c.report) ? c.report : null;
  try {
    let transcript = c.transcript;
    if (!transcript) {
      const files = await d.store.files(id);
      if (!files.length) return await needsReupload(d, c, "filesGone", usage, ["READING"]);
      let memo = readBatches.get(d.store);
      if (!memo) readBatches.set(d.store, (memo = new Map()));
      const done: BatchMemo = memo.get(id) ?? new Map();
      memo.set(id, done);
      const t = await d.ai
        .transcribe(
          files.map((f) => ({ mime: f.mime, bytes: f.bytes })),
          { onBatch: async () => void (await renew(["READING"])), signal, done },
        )
        .catch((e: unknown) => {
          if (signal.aborted || !isFileProblem(e)) throw e;
          usage = addUsage(usage, spentOf(e));
          return null;
        });
      if (!t) {
        memo.delete(id);
        return await needsReupload(d, c, "unreadable", usage, ["READING"]);
      }
      memo.delete(id);
      usage = addUsage(usage, t.usage);
      const problem = transcriptProblem(t);
      if (problem) return await needsReupload(d, c, problem, usage, ["READING"]);
      const ok = await d.store.updateIf(id, ["READING"], { transcript: t.pages, status: "ANALYZING", lockedUntil: later(d, LEASE_MS), usage });
      if (!ok) return; // устгагдсан
      await d.store.deleteFiles(id);
      transcript = t.pages;
    } else if (!(await d.store.updateIf(id, ["READING"], { status: "ANALYZING", lockedUntil: later(d, LEASE_MS) }))) {
      return;
    }

    const report = await runCheck({
      ai: d.ai,
      library: d.library,
      now: d.now,
      pages: transcript,
      type: c.type,
      name: checkLabel(c),
      chosen: rulesOf(c),
      worry: c.context?.worry ?? "",
      side: (key) => sideOf(c, key),
      org: ORG[c.context?.partyKind ?? ""],
      saved,
      keep: async (work) => !!(await d.store.updateIf(id, ["ANALYZING"], { report: work, usage, lockedUntil: later(d, LEASE_MS) })),
      spend: (u) => void (usage = addUsage(usage, u)),
      attempts: c.attempts,
      signal,
    });
    if (report === "gone") return; // устгагдсан
    if (report === "notContract") return await needsReupload(d, c, "notContract", usage, ["ANALYZING"]);
    const now = d.now();
    const done = await d.store.updateIf(id, ["ANALYZING"], { status: "DONE", report, doneAt: now, deliveredAt: now, lockedUntil: null, usage, error: null, message: null });
    if (done && !done.test && !saved?.prev) await bumpSafe(d.stats, "geree:done", now);
  } catch (e) {
    if (signal.aborted) return; // устгагдсан, буцаагдсан — дуудлагыг санаатай тасалсан
    usage = addUsage(usage, spentOf(e));
    const f = onFailure(c, SERVICE, e, d.now());
    console.warn(`[geree] job ${id} attempt ${c.attempts}: ${f.error}`);
    const prev = saved?.prev;
    const r = await d.store.updateIf(
      id,
      ["READING", "ANALYZING"],
      f.stop && prev
        ? // Өөр төрлөөр шалгаж чадсангүй: өмнөх тайланг нь төрөлтэй нь буцаана
          { status: "DONE", report: prev, type: prev.type, context: c.context && { ...c.context, kind: kindLabel(prev.key), rules: prev.key as CheckKey }, message: SWITCH_FAILED, error: f.error, aiFailures: 0, lockedUntil: null, usage }
        : f.stop
          ? { status: "FAILED", message: FAILED_MESSAGE, error: f.error, aiFailures: f.aiFailures, lockedUntil: null, usage, doneAt: d.now() }
          : { error: f.error, aiFailures: f.aiFailures, usage, lockedUntil: f.retryAt },
    );
    if (r && f.notice) await d.notify(f.notice).catch(() => undefined);
  } finally {
    clearInterval(beat);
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

// ───────────────────────── Дэвсгэр шалгалт ─────────────────────────

/**
 * Минут тутам (instrumentation.ts): хэн ч хуудас нээгээгүй байсан ч төлбөр орсныг мэдэж, дуусаагүй, гацсан, сервер
 * дахин асахад тасарсан ажлыг үргэлжлүүлнэ.
 */
export async function sweep(d: GereeDeps): Promise<void> {
  const now = d.now();
  const until = Date.now() + PAY_POLL_BUDGET_MS;
  for (const c of await d.store.listPayable(new Date(now.getTime() - PAY_WATCH_MS), 200)) {
    if (Date.now() > until) break;
    if (payCheckDue(c, now)) await refreshPayment(d, c).catch((e: unknown) => console.warn(`[geree] payment ${c.id}: ${errLabel(e)}`));
  }
  const room = MAX_PARALLEL - (inflight.get(d.store)?.size ?? 0);
  if (room > 0) for (const c of await d.store.listRunnable(RUNNABLE, now, room)) kick(d, c.id);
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
 * 30 хоногоос хуучин тайлан/текстийг устгана, хуулийн санг шинэчилнэ. Ажлыг `sweep` үргэлжлүүлнэ.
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
      if (pi.status === "succeeded") {
        if (piMatches(pi, c)) await markPaid(d, c, now);
        else await flagMismatch(d, c);
        continue;
      }
      if (pi.status === "processing") continue;
    }
    if (await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { status: "EXPIRED", context: null, lockedUntil: null })) {
      await d.store.deleteFiles(c.id);
      expired += 1;
    }
  }
  for (const c of await d.store.listDoneOlderThan(new Date(now.getTime() - RETENTION_MS))) {
    const wiped = { transcript: null, report: null, context: null };
    // Төлсөн ч тайлангаа аваагүй бол агуулгыг нь амласан хугацаандаа устгана, харин захиалга нь нээлттэй үлдэнэ
    const patch: CheckPatch = isOwed(c)
      ? { ...wiped, status: "NEEDS_REUPLOAD", message: PROBLEM.filesGone.ask, error: null, attempts: 0, aiFailures: 0 }
      : { ...wiped, status: "DELETED", accountId: null, message: null };
    if (await d.store.updateIf(c.id, ["DONE", "FAILED", "NEEDS_REUPLOAD"], patch)) {
      await d.store.deleteFiles(c.id);
      purged += 1;
    }
  }
  if (d.fetchHtml) void maybeAutoSync({ store: d.store, fetchHtml: d.fetchHtml, now: d.now, notify: d.notify });
  return { expired, purged };
}
