import { findDoc, type KeyLookup } from "@/lib/account/keys";
import { tg } from "@/data/prices";
import { spentOf, type BatchMemo, type GereeAi } from "@/lib/geree/ai";
import { checkDefByKey } from "@/lib/geree/check";
import { applyFix, type InstantFix } from "@/lib/geree/check/fix";
import { makeReport } from "@/lib/geree/check/make";
import { topicsOf } from "@/lib/geree/check/report";
import { runCheck } from "@/lib/geree/check/run";
import type { CheckReport, CheckWork } from "@/lib/geree/check/types";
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
import { PAYMENT_MISMATCH, type StoredFile } from "@/lib/geree/store";
import { PROBLEM, transcriptProblem, type Problem } from "@/lib/geree/transcript";
import { segmentTranscript } from "@/lib/geree/verify";
import { CHECK_ID_RE, hashToken, newCheckId, newToken } from "@/lib/geree/token";
import type { TranscriptPage, Usage } from "@/lib/geree/types";
import { addUsage, ZERO_USAGE as ZERO } from "@/lib/geree/usage";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import type { ComplaintPatch, ComplaintRecord, GomdolStore } from "@/lib/gomdol/store";
import {
  COMPLAINT_TYPE_LABEL,
  isV3Input,
  isV3Result,
  type ComplaintInputAny,
  type ComplaintResultAny,
  type ComplaintStatus,
  type ComplaintType,
  type Door,
} from "@/lib/gomdol/types";
import { complaintLabel } from "@/lib/gomdol/v2/options";
import { LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import { typeOf } from "@/lib/gomdol/v3/input";
import { flowOf } from "@/lib/gomdol/v3/flow";
import { closedKinds, kindProblems, makeFlow } from "@/lib/gomdol/v3/make";
import type { ComplaintInputV3, ComplaintResultV3 } from "@/lib/gomdol/v3/types";
import type { Library } from "@/lib/laws/library";
import { orderNo } from "@/lib/order-no";
import { redeemDoc, type PassDocs, type Redeemed } from "@/lib/pass/docs";
import { bumpSafe, type StatKey, type StatsStore } from "@/lib/stats/stats";

/**
 * Гомдол бичих үйлчилгээ: үүсгэх, Wire төлбөр (webhook-гүй — API-аас шалгана), бичиг гаргах, засвар, цэвэрлэгээ.
 * Гомдлын агуулга log, Telegram-д хэзээ ч орохгүй. Төлсөн хүн бичгээ заавал авна — дүрмийг lib/geree/delivery.ts-ээс үзнэ.
 *  - Гэрээ хийгээгүй (`none`): AI оролцохгүй. Бичгийг код бэлэн заалтаас угсардаг (lib/gomdol/v3) тул төлмөгц шууд гарна.
 *    Гаргахын өмнө эшилсэн хуулиуд нь өөрчлөгдөөгүйг сангаас тулгана.
 *  - Гэрээ хийсэн (`signed`): гэрээг нь AI уншиж (lease-тэй ажил), тогтсон дүрмээр шалгасан тайлан гарна (lib/geree/check). Бичгүүд нь
 *    гэрээ хийгээгүйтэй ижил бэлэн заалтаас; гэрээнийхээ аль заалтыг оруулахыг хүн өөрөө сонгоно.
 */

export interface GomdolDeps {
  store: GomdolStore;
  /** Мөрдөгдөж байгаа бүх хууль */
  library: Library;
  wire: WirePort;
  now(): Date;
  notify(t: string): Promise<void>;
  siteUrl: string;
  priceMnt: number;
  /** Wire түлхүүр (эсвэл локал fake) бэлэн эсэх */
  configured: boolean;
  /** AI түлхүүр бэлэн эсэх: зөвхөн «Гэрээ хийсэн» хаалганд хэрэгтэй */
  aiReady: boolean;
  /** GOMDOL_ENABLED=1 — олон нийтэд нээлттэй */
  enabled: boolean;
  /** «Гэрээ хийсэн» хаалга: гэрээ унших (гэрээ шалгагчийн AI) */
  contractAi?: Pick<GereeAi, "transcribe" | "kind" | "read" | "settle">;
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
  /** Асуудлын төрлөө дахиж солих боломжгүй (нэг удаа сольсон); хуудсан дээрх маягтад */
  kindFixed: boolean;
  /** Гэрээ хийсэн: гэрээг уншиж байна (transcript хараахан байхгүй) */
  reading: boolean;
  /** Гэрээний уншилт: тайлангаа засахад, гэрээнээсээ иш татахад */
  transcript: TranscriptPage[] | null;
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

/** paused — эшилсэн хууль нь өөрчлөгдсөн тул тэр маргааны бичгийг түр гаргахгүй */
export type GomdolErrorCode = "not_found" | "bad_state" | "bad_value" | "paused";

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
/** Гэрээнээс хайлгах асуудлын товч бичвэр */
const WORRY_MAX = 1000;

const RUNNABLE: ComplaintStatus[] = ["PAID", "WRITING"];
const ENDED: ComplaintStatus[] = ["DONE", "FAILED", "NEEDS_REVISION", "NEEDS_REUPLOAD"];
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);

/** Хугацаа дуусаж мэдээлэл нь устсаны дараа төлбөр орсон, эсвэл 30 хоног өнгөрсөн */
const INPUT_GONE = "Төлбөр тань орсон байна. Харин бөглөсөн мэдээллийг тань хадгалах хугацаа дууссан тул дахин нэг бөглөж өгөөрэй. Дахин төлбөр авахгүй.";
const REBUILT = "Бид одоо бичгийг хуультай тулгасан бэлэн заалтаас угсардаг болсон. Доорх асуултад хариулаарай, бичгүүд тань шууд гарна. Дахин төлбөр авахгүй.";
/** Бэлэн бичгийг шинэ мэдээллээр дахин бичиж чадаагүй */
const KEPT_OLD = "Уучлаарай, гэрээг тань дахин унших явцад саад гарлаа. Өмнөх бичиг тань хэвээр байгаа. Хэсэг хугацааны дараа дахин илгээгээрэй.";

const DEFAULT_SIGNED_PRICE = 25000;
const signedPrice = (d: GomdolDeps) => d.signedPriceMnt ?? DEFAULT_SIGNED_PRICE;
const serviceName = (door: Door) => (door === "signed" ? "Маргаан (гэрээ хийсэн)" : "Гомдол бичих");

const later = (d: GomdolDeps, ms: number) => new Date(d.now().getTime() + ms);

// ───────────────────────── Нээлттэй эсэх ─────────────────────────

/**
 * Ядаж нэг маргааны хууль бүрэн таарч байвал нээлттэй; зогссон маргаанууд нь `gomdolClosed`.
 * «signed» (/margaan): үүнээс гадна MARGAAN_ENABLED, гэрээ унших AI хэрэгтэй.
 */
export async function gomdolOpen(d: GomdolDeps, door: Door = "none"): Promise<{ open: boolean; reason: "config" | "disabled" | "library" | null }> {
  if (!d.configured || (door === "signed" && !(d.aiReady && d.contractAi))) return { open: false, reason: "config" };
  if (!d.enabled || (door === "signed" && !d.margaanEnabled)) return { open: false, reason: "disabled" };
  const ready = (await gomdolClosed(d)).length < LETTER_KINDS.length;
  return ready ? { open: true, reason: null } : { open: false, reason: "library" };
}

/** Хууль нь өөрчлөгдөж түр зогссон маргаанууд: маягтад сонгогдохгүй, админд харагдана */
export const gomdolClosed = (d: GomdolDeps, fresh = false) => closedKinds(d.library, d.now(), fresh);
/** Энэ захиалгын хууль одоо өөр болсон уу: төлбөр авахгүй */
const paused = async (d: GomdolDeps, c: ComplaintRecord): Promise<boolean> => isV3Input(c.input) && (await kindProblems(d.library, c.input.kind, d.now())).length > 0;

// ───────────────────────── Харагдац ─────────────────────────

/** Төлсөн бичгээ 30 хоногт хэдэн ч удаа засна, шууд гарна */
const canRevise = (c: ComplaintRecord) => (c.status === "NEEDS_REVISION" || c.status === "DONE") && !c.refundedAt;
/** Гэрээг нь аль хэдийн шинэ аргаар уншсан бол тайлан нь */
const contractOf = (c: ComplaintRecord): CheckReport | undefined => (isV3Result(c.result) ? c.result.contract : undefined);
/** Захиалга, төлбөрийн нэр: хүний өөрийн бичсэн нэр биш, жагсаалтын нэр */
const publicLabel = (type: ComplaintType, input: ComplaintInputAny | null): string => (isV3Input(input) && flowOf(input.kind)?.kind.option) || COMPLAINT_TYPE_LABEL[type];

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
    kindFixed: c.revisionUsed && isV3Input(c.input),
    reading: c.door === "signed" && !c.transcript && (c.status === "PAID" || c.status === "WRITING"),
    transcript: c.status === "DONE" && contractOf(c) ? c.transcript : null,
    pageCount: c.pageCount,
    reuploadAvailable: c.status === "NEEDS_REUPLOAD" && c.resubmits < MAX_RESUBMITS,
    delayed: RUNNABLE.includes(c.status) && c.attempts > 1,
    refunded: c.refundedAt !== null,
    input: deleted || (isV3Input(c.input) && (!c.paidAt || c.refundedAt)) ? null : c.input,
    reviseInput: canRevise(c) ? (c.pendingInput ?? c.input) : null,
    result: c.status === "DONE" && !(c.refundedAt && c.door === "none") ? c.result : null,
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
  i: { input: ComplaintInputV3; files?: StoredFile[]; pageCount?: number; transcript?: TranscriptPage[]; test?: boolean; accountId?: string | null },
): Promise<{ id: string; token: string; priceMnt: number }> {
  const id = newCheckId();
  const token = newToken();
  const { door } = i.input;
  if (!isV3Input(i.input) || (door === "signed" && !i.files?.length && !i.transcript?.length)) throw new GomdolError("bad_state");
  const priceMnt = door === "signed" ? signedPrice(d) : d.priceMnt;
  await d.store.create({
    id,
    tokenHash: hashToken(token),
    type: typeOf(i.input.kind, i.input.answers),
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
    await d.notify(`💳 ${serviceName(r.door)} ${orderNo(r.id)}: ${tg(r.priceMnt)} орлоо — ${publicLabel(r.type, r.input)}`).catch(() => undefined);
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
export async function payWithPass(d: GomdolDeps, token: string, accountId: string): Promise<Redeemed | "closed"> {
  const found = await findByToken(d, token);
  if (found?.status === "AWAITING_PAYMENT" && (await paused(d, found))) return "closed";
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
  // Хууль нь өөрчлөгдсөн маргаанд мөнгө авахгүй
  if (await paused(d, c)) throw new GomdolError("paused");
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
      description: `${serviceName(c.door)} — ${publicLabel(c.type, c.input)}`,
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

const doneNow = (c: ComplaintRecord, result: ComplaintResultV3, now: Date): ComplaintPatch => ({
  status: "DONE",
  result,
  ...(c.status === "DONE" ? {} : { doneAt: now }),
  deliveredAt: c.deliveredAt ?? now,
  pendingInput: null,
  resubmits: 0,
  lockedUntil: null,
  error: null,
  message: null,
});

/**
 * Төлсөн бичгээ засах. Төлбөргүй, хязгааргүй, шууд гарна. Асуудлын төрлөө буруу сонгосон бол нэг удаа сольж болно
 * (хуучин AI-аар бичдэг байсан маягт, мэдээлэл нь устсан захиалгад төрлөө шинээр сонгоно). Хаалга, үнэ өөрчлөгдөхгүй.
 * Гэрээ хийсэн маргаанд гэрээг нь нэг л удаа уншина: хуучин маягтаар бичүүлсэн захиалгад эхлээд уншаад, дараа нь бичиг нь гарна.
 */
export async function revise(d: GomdolDeps, token: string, input: ComplaintInputV3): Promise<void> {
  const c = await findByToken(d, token);
  if (!c) throw new GomdolError("not_found");
  const switched = isV3Input(c.input) && c.input.kind !== input.kind;
  if (!isV3Input(input) || !canRevise(c) || (switched && c.revisionUsed)) throw new GomdolError("bad_state");
  const next: ComplaintInputV3 = { ...input, door: c.door };
  const now = d.now();
  const made = await makeFlow(d.library, next, now);
  if (!made) throw new GomdolError("paused");
  const contract = contractOf(c);
  if (c.door === "signed" && !contract) {
    if (c.resubmits >= MAX_RESUBMITS) throw new GomdolError("bad_state");
    const r = await d.store.updateIf(c.id, [c.status], {
      status: "PAID",
      ...(c.status === "DONE" ? { pendingInput: next } : { input: next, type: typeOf(next.kind, next.answers), pendingInput: null, doneAt: null }),
      resubmits: c.resubmits + 1,
      message: null,
      error: null,
      attempts: 0,
      aiFailures: 0,
      lockedUntil: null,
    });
    if (!r) throw new GomdolError("bad_state");
    return kick(d, c.id);
  }
  const patch: ComplaintPatch = { ...doneNow(c, contract ? { ...made, contract } : made, now), type: typeOf(next.kind, next.answers), input: next, ...(switched ? { revisionUsed: true } : {}) };
  if (!(await d.store.updateIf(c.id, [c.status], patch))) throw new GomdolError("bad_state");
  if (!c.deliveredAt && !c.test) await bumpSafe(d.stats, statKey(c.door, "done"), now);
}

/** Гэрээний уншилтаа засах, аль тал гэдгээ хэлэх: дүрэм тэр дороо дахин ажиллана. AI оролцохгүй (lib/geree/service.ts fixCheck-тэй ижил) */
export async function fixContract(d: GomdolDeps, token: string, fix: InstantFix): Promise<ComplaintView> {
  const c = await findByToken(d, token);
  if (!c) throw new GomdolError("not_found");
  const old = contractOf(c);
  const def = old && checkDefByKey(old.key);
  if (c.status !== "DONE" || !isV3Result(c.result) || !old || !def) throw new GomdolError("bad_state");
  const next = applyFix(old, topicsOf(def), fix);
  if (!next) throw new GomdolError("bad_value");
  const pages = c.transcript ?? [];
  const contract = await makeReport(d.library, d.now(), { def, type: old.type, guessed: old.guessed, like: old.like, worry: old.worry, pages, segments: segmentTranscript(pages), ...next });
  if (!contract) throw new GomdolError("paused");
  const r = await d.store.updateIf(c.id, ["DONE"], { result: { ...c.result, contract }, message: null });
  if (!r) throw new GomdolError("bad_state");
  return toView(r);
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

/** Дундуур нь тасарсан уншилтын бэлэн болсон хэсэг: дахин оролдоход төлсөн ажлыг давтахгүй */
const readBatches = new WeakMap<GomdolStore, Map<string, BatchMemo>>();
const readWork = new WeakMap<GomdolStore, Map<string, CheckWork>>();
const memoOf = <T>(all: WeakMap<GomdolStore, Map<string, T>>, store: GomdolStore): Map<string, T> => {
  let m = all.get(store);
  if (!m) all.set(store, (m = new Map()));
  return m;
};

/** Гэрээ уншигдсангүй: файлыг устгаад дахин оруулуулна — захиалга нээлттэй хэвээр, төлбөр дахин авахгүй */
async function needsReupload(d: GomdolDeps, c: ComplaintRecord, problem: Problem, usage: Usage) {
  await d.store.deleteFiles(c.id);
  const message = c.resubmits >= MAX_RESUBMITS ? TOO_MANY_MESSAGE : PROBLEM[problem].ask;
  const r = await d.store.updateIf(c.id, ["WRITING"], { status: "NEEDS_REUPLOAD", message, transcript: null, lockedUntil: null, usage, doneAt: d.now() });
  // Давтагдвал эзэнд нэг удаа мэдэгдэнэ
  if (r && c.resubmits === 2) await d.notify(`⏳ ${serviceName(c.door)} ${orderNo(c.id)}: хэрэглэгч 2 удаа дахин илгээсэн ч гэрээ нь болохгүй байна (${PROBLEM[problem].short})`).catch(() => undefined);
}

/**
 * Нэг захиалгын бичгийг гаргана. Гэрээ хийгээгүй: хуулиа тулгах → DONE. Гэрээ хийсэн: гэрээг унших → тогтсон дүрмээр
 * шалгах → хуулиа тулгах → DONE. Алдаа гарвал бичиг гартал дахин оролдоно (lib/geree/delivery.ts → onFailure). Хуучин бэлэн бичгийг
 * шинэчилж чадахгүй бол өмнөх нь хэвээр үлдэнэ.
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
  /** Хуучин маягтаар бичүүлсэн бэлэн бичгээ шинэ маягтаар гаргуулж байна */
  const rewriting = c.deliveredAt !== null && c.result !== null && c.pendingInput !== null;
  const keepOld = (error: string | null) => d.store.updateIf(id, ["WRITING"], { status: "DONE", message: KEPT_OLD, error, lockedUntil: null, usage });
  const askAgain = async (problem: Problem) => void (await (rewriting ? keepOld(problem) : needsReupload(d, c, problem, usage)));
  try {
    const input = rewriting ? c.pendingInput : c.input;
    if (!input) {
      await d.store.updateIf(id, ["WRITING"], { status: "NEEDS_REVISION", message: INPUT_GONE, lockedUntil: null, doneAt: d.now() });
      return;
    }
    // Хуучин (AI бичдэг байсан) маягтын хариулт: шинэ асуултуудад нэг хариулуулна
    if (!isV3Input(input)) return void (await d.store.updateIf(id, ["WRITING"], { status: "NEEDS_REVISION", message: REBUILT, pendingInput: null, lockedUntil: null, doneAt: d.now() }));
    const finish = async (contract?: CheckReport) => {
      const made = await makeFlow(d.library, input, d.now());
      if (!made) throw jobError("LawChanged");
      const at = d.now();
      const ok = await d.store.updateIf(id, ["WRITING"], { ...doneNow(c, contract ? { ...made, contract } : made, at), usage, ...(rewriting ? { input, type: typeOf(input.kind, input.answers), doneAt: at } : {}) });
      if (ok && !ok.test && !c.deliveredAt) await bumpSafe(d.stats, statKey(c.door, "done"), at);
    };
    if (c.door === "none") return await finish();
    // Гэрээ хийсэн хаалга: эхлээд гэрээг уншина (гэрээ шалгагчийн уншилт), дараа нь файлыг устгана
    if (!d.contractAi) throw jobError("ContractAiMissing");
    let pages = c.transcript;
    if (!pages) {
      const files = await d.store.files(id);
      if (!files.length) return await askAgain("filesGone");
      const memo = memoOf(readBatches, d.store);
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
      if (!t) return await askAgain("unreadable");
      usage = addUsage(usage, t.usage);
      const problem = transcriptProblem(t);
      if (problem) return await askAgain(problem);
      const saved = await d.store.updateIf(id, ["WRITING"], { transcript: t.pages, lockedUntil: later(d, LEASE_MS), usage });
      if (!saved) return; // устгагдсан
      await d.store.deleteFiles(id);
      pages = t.pages;
    }
    const works = memoOf(readWork, d.store);
    const report = await runCheck({
      ai: d.contractAi,
      library: d.library,
      now: d.now,
      pages,
      type: "other",
      name: input.name,
      chosen: "other",
      // Гэрээний аль заалт энэ асуудалд нь хамаатайг хамт олуулна
      worry: [input.name, input.situation].filter(Boolean).join(". ").slice(0, WORRY_MAX),
      side: () => null,
      org: null,
      saved: works.get(id) ?? null,
      keep: async (work) => {
        works.set(id, work);
        return await renew();
      },
      spend: (u) => void (usage = addUsage(usage, u)),
      attempts: c.attempts,
      signal,
    });
    if (report === "gone") return; // устгагдсан
    works.delete(id);
    if (report === "notContract") return await askAgain("notContract");
    await finish(report);
  } catch (e) {
    if (signal.aborted) return; // устгагдсан, буцаагдсан
    usage = addUsage(usage, spentOf(e));
    const f = onFailure(c, serviceName(c.door), e, d.now());
    console.warn(`[gomdol] job ${id} attempt ${c.attempts}: ${f.error}`);
    let r: ComplaintRecord | null;
    // Бэлэн бичигтэй хүнийг удаан хүлээлгэхгүй
    if (rewriting && (f.stop || c.attempts >= REWRITE_PATIENCE)) r = await keepOld(f.error);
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
