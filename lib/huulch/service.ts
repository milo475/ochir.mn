import { tg } from "@/data/prices";
import { PAY_POLL_BUDGET_MS, PAY_WATCH_MS, errLabel, payCheckDue } from "@/lib/geree/delivery";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { newCheckId } from "@/lib/geree/token";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import type { LawyerConfig } from "@/lib/huulch/config";
import type { LawyerDoc } from "@/lib/huulch/docs";
import { UNPAID, type ReviewKind, type ReviewRecord, type ReviewStatus, type ReviewStore } from "@/lib/huulch/store";
import { orderNo } from "@/lib/order-no";

/**
 * Хуульчаар хянуулах: бэлэн болсон тайлан, гомдлоо хуульчид уншуулж, нэг асуултаа асууна (нэмэлт төлбөртэй).
 *  - нэг бичигт нэг захиалга; хариу бичгийнх нь нууц линк дээр гарна;
 *  - бичиг устахад (хүн өөрөө, эсвэл 30 хоног) асуулт, утас, хариу хамт устна;
 *  - хариу өгөөгүй бол буцаалт хийж болно; хариулсан бол үгүй.
 * Асуулт, утас, хариу лог, мэдэгдэлд хэзээ ч орохгүй.
 */
export interface ReviewDeps {
  store: ReviewStore;
  /** Бэлэн бичиг. Устсан, буцаагдсан, бэлэн биш бол null */
  doc(kind: ReviewKind, refId: string): Promise<LawyerDoc | null>;
  /** Бичиг бүрмөсөн устсан эсэх (дахин бичүүлж байгаа бол үгүй) */
  gone(kind: ReviewKind, refId: string): Promise<boolean>;
  wire: WirePort;
  now(): Date;
  /** Эзэнд */
  notify(t: string): Promise<void>;
  /** Хуульчид */
  notifyLawyer(t: string): Promise<void>;
  siteUrl: string;
  config: LawyerConfig;
}

export interface ReviewView {
  /** Шинээр захиалж болно */
  open: boolean;
  name: string;
  hours: number;
  priceMnt: number;
  review: { orderNo: string; status: ReviewStatus; question: string | null; phone: string | null; answer: string | null; dueAt: string | null; answeredAt: string | null; refunded: boolean } | null;
}

export class ReviewError extends Error {
  constructor(readonly code: "closed" | "bad_state") {
    super(code);
    this.name = "ReviewError";
  }
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WIRE_THROTTLE_MS = 10_000;
const CHECKOUT_BUCKET_MS = 10 * MINUTE;
/** Бичиг устахад ийм хугацаа үлдээгүй бол авахгүй: хариу нь хамт устна */
export const MIN_LEFT_MS = 7 * DAY;
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);
/** Төлсөн ч бичгээ хариулахаас өмнө устгасан — эзэн шийднэ */
export const DOC_DELETED = "DocDeleted";
const SERVICE = "Хуульчийн хяналт";
const WIPED = { question: null, phone: null, answer: null };

export const QUESTION_MAX = 1500;
/** Монгол дугаар, эсвэл гадаадынх */
export const PHONE_RE = /^\+?\d{8,15}$/;
export const ANSWER_MIN = 20;
export const ANSWER_MAX = 8000;

// ───────────────────────── Хэрэглэгч ─────────────────────────

const fits = (d: ReviewDeps, deleteAt: string | null) => !!deleteAt && Date.parse(deleteAt) - d.now().getTime() >= MIN_LEFT_MS;
const orderable = (r: ReviewRecord | null) => !r || (!r.paidAt && (r.status === "AWAITING_PAYMENT" || r.status === "EXPIRED"));

/** `deleteAt` — бичиг нь автоматаар устах цаг */
export async function viewReview(d: ReviewDeps, kind: ReviewKind, refId: string, deleteAt: string | null): Promise<ReviewView> {
  let r = await d.store.getByRef(kind, refId);
  if (r && isPayable(r)) r = await refreshPayment(d, r);
  const { name, hours, priceMnt, open } = d.config;
  return {
    open: open && orderable(r) && fits(d, deleteAt),
    name,
    hours,
    priceMnt: r && r.wirePaymentId ? r.priceMnt : priceMnt,
    review: r && {
      orderNo: orderNo(r.id),
      status: r.status,
      question: r.question,
      phone: r.phone,
      answer: r.refundedAt ? null : r.answer,
      dueAt: r.dueAt?.toISOString() ?? null,
      answeredAt: r.answeredAt?.toISOString() ?? null,
      refunded: r.refundedAt !== null,
    },
  };
}

/** Захиалж, төлбөрийн хуудасны хаягийг буцаана. Төлөөгүй захиалгатай бол асуултыг нь шинэчилнэ */
export async function orderReview(d: ReviewDeps, i: { kind: ReviewKind; refId: string; deleteAt: string | null; question: string; phone: string }): Promise<{ url: string }> {
  if (!d.config.open || !fits(d, i.deleteAt) || !(await d.doc(i.kind, i.refId))) throw new ReviewError("closed");
  const { kind, refId, question, phone } = i;
  const back = `${d.siteUrl}/${kind}/r/${refId}`;
  let r = (await d.store.getByRef(kind, refId)) ?? (await d.store.create({ id: newCheckId(), kind, refId, priceMnt: d.config.priceMnt, question, phone })) ?? (await d.store.getByRef(kind, refId));
  if (r && isPayable(r)) r = await refreshPayment(d, r, true);
  if (!r || !orderable(r)) throw new ReviewError("bad_state");
  const now = d.now();
  // Wire-ийн нэхэмжлэл үүссэн бол дүн нь хэвээр: хуучин хуудсаар төлсөн ч таарна
  const c = await d.store.updateIf(r.id, ["AWAITING_PAYMENT", "EXPIRED"], {
    status: "AWAITING_PAYMENT",
    question,
    phone,
    orderedAt: now,
    ...(r.wirePaymentId ? {} : { priceMnt: d.config.priceMnt }),
  });
  if (!c) throw new ReviewError("bad_state");
  let piId: string | null = null;
  if (c.wirePaymentId) {
    const pi = await d.wire.retrievePaymentIntent(c.wirePaymentId);
    const expired = pi.expiresAt !== null && pi.expiresAt * 1000 <= now.getTime() && pi.status !== "processing";
    if (!WIRE_DEAD.has(pi.status) && !expired) piId = pi.id;
  }
  if (!piId) {
    const pi = await d.wire.createPaymentIntent({
      amount: c.priceMnt,
      description: SERVICE,
      metadata: { app: "ochir-site", kind: "huulch", ref: c.id, doc: kind, docId: refId },
      idempotencyKey: `huulch-${c.id}-pi${c.wirePaymentId ? `-${c.wirePaymentId}` : ""}`,
    });
    piId = pi.id;
    if (!(await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { wirePaymentId: piId, wireCheckedAt: null }))) throw new ReviewError("bad_state");
  }
  const s = await d.wire.createCheckoutSession({
    paymentIntentId: piId,
    successUrl: `${back}?paid=1`,
    cancelUrl: back,
    idempotencyKey: `huulch-${c.id}-cs-${piId}-${Math.floor(now.getTime() / CHECKOUT_BUCKET_MS)}`,
  });
  return { url: s.url };
}

/** Бичиг устсан: асуулт, утас, хариуг хамт устгана. Төлсөн ч хариу аваагүй бол эзэнд мэдэгдэнэ */
export async function wipeReview(d: ReviewDeps, kind: ReviewKind, refId: string): Promise<void> {
  const r = await d.store.getByRef(kind, refId);
  if (!r || r.status === "DELETED") return;
  const owed = r.paidAt && !r.answeredAt && !r.refundedAt;
  await d.store.update(r.id, { ...WIPED, status: "DELETED", ...(owed ? { error: DOC_DELETED } : {}) });
  if (owed) await d.notify(`⚠️ ${SERVICE} ${orderNo(r.id)}: хуульч хариулахаас өмнө бичиг нь устсан. Төлбөрийг нь буцаах эсэхээ шийднэ үү`).catch(() => undefined);
}

// ───────────────────────── Төлбөр ─────────────────────────

const isPayable = (r: ReviewRecord) => !r.paidAt && !!r.wirePaymentId && UNPAID.includes(r.status);
const piMatches = (pi: WirePaymentIntent, r: ReviewRecord) =>
  pi.metadata.app === "ochir-site" && pi.metadata.kind === "huulch" && pi.metadata.ref === r.id && pi.amount === r.priceMnt && pi.currency === "MNT";

async function markPaid(d: ReviewDeps, r: ReviewRecord, now: Date): Promise<ReviewRecord | null> {
  const gone = r.status === "DELETED";
  const base = { paidAt: now, wireCheckedAt: now, dueAt: new Date(now.getTime() + (d.config.hours || 24) * HOUR) };
  const p = gone
    ? await d.store.updateIf(r.id, ["DELETED"], { ...base, error: DOC_DELETED })
    : await d.store.updateIf(r.id, ["AWAITING_PAYMENT", "EXPIRED"], { ...base, status: "PAID", error: null });
  if (!p) return null;
  const what = `${SERVICE} ${orderNo(p.id)}`;
  await d.notify(`⚖️ ${what}: ${tg(p.priceMnt)} орлоо.${gone ? " Харин бичиг нь устсан, төлбөрийг нь буцаах эсэхээ шийднэ үү" : ""}`).catch(() => undefined);
  if (!gone) await d.notifyLawyer(`⚖️ Шинэ хяналт ${orderNo(p.id)}. ${d.config.hours} цагийн дотор хариулна уу: ${d.siteUrl}/huulch`).catch(() => undefined);
  return p;
}

async function refreshPayment(d: ReviewDeps, r: ReviewRecord, force = false): Promise<ReviewRecord> {
  const now = d.now();
  if (!r.wirePaymentId || (!force && r.wireCheckedAt && now.getTime() - r.wireCheckedAt.getTime() < WIRE_THROTTLE_MS)) return r;
  let pi: WirePaymentIntent | null = null;
  try {
    pi = await d.wire.retrievePaymentIntent(r.wirePaymentId);
  } catch (e) {
    console.warn(`[huulch] Wire retrieve ${r.id}: ${errLabel(e)}`);
  }
  if (pi?.status === "succeeded") {
    if (piMatches(pi, r)) return (await markPaid(d, r, now)) ?? (await d.store.getById(r.id)) ?? r;
    if (r.error !== PAYMENT_MISMATCH) {
      await d.store.update(r.id, { error: PAYMENT_MISMATCH });
      await d.notify(`🔴 ${SERVICE} ${orderNo(r.id)}: төлбөр орсон ч дүн нь захиалгатай таарахгүй байна. Wire дээрээ шалгана уу`).catch(() => undefined);
    }
  }
  return d.store.update(r.id, { wireCheckedAt: now });
}

// ───────────────────────── Админ ─────────────────────────

export async function acceptPayment(d: ReviewDeps, id: string): Promise<boolean> {
  const r = await d.store.getById(id);
  return !!r && !r.paidAt && r.error === PAYMENT_MISMATCH && !!(await markPaid(d, r, d.now()));
}

/** Мөнгийг эзэн өөрөө буцаасны дараа тэмдэглэнэ. Хуульч хариулсан бол болохгүй */
export async function markRefunded(d: ReviewDeps, id: string): Promise<boolean> {
  const r = await d.store.getById(id);
  if (!r?.paidAt || r.answeredAt || r.refundedAt) return false;
  return !!(await d.store.updateIf(id, ["PAID", "DELETED"], { refundedAt: d.now() }));
}

export async function undoRefund(d: ReviewDeps, id: string): Promise<boolean> {
  const r = await d.store.getById(id);
  if (!r?.refundedAt) return false;
  await d.store.update(id, { refundedAt: null });
  return true;
}

// ───────────────────────── Хуульч ─────────────────────────

/** Хариу бичих, илгээсэн хариугаа засах */
export async function answerReview(d: ReviewDeps, id: string, answer: string): Promise<boolean> {
  const text = answer.normalize("NFC").trim();
  if (text.length < ANSWER_MIN || text.length > ANSWER_MAX) return false;
  const r = await d.store.getById(id);
  if (!r?.paidAt || r.refundedAt) return false;
  const now = d.now();
  if (!(await d.store.updateIf(id, ["PAID", "ANSWERED"], { status: "ANSWERED", answer: text, answeredAt: r.answeredAt ?? now }))) return false;
  if (!r.answeredAt) await d.notify(`✅ ${SERVICE} ${orderNo(id)}: хуульч хариулсан`).catch(() => undefined);
  return true;
}

// ───────────────────────── Дэвсгэр шалгалт, цэвэрлэгээ ─────────────────────────

/** Минут тутам: төлбөр орсныг мэдэх, амласан цаг хэтэрвэл нэг удаа сануулах */
export async function sweep(d: ReviewDeps): Promise<void> {
  const now = d.now();
  const until = Date.now() + PAY_POLL_BUDGET_MS;
  for (const r of await d.store.listPayable(new Date(now.getTime() - PAY_WATCH_MS), 100)) {
    if (Date.now() > until) break;
    if (payCheckDue({ createdAt: r.orderedAt, wireCheckedAt: r.wireCheckedAt }, now)) await refreshPayment(d, r).catch((e: unknown) => console.warn(`[huulch] payment ${r.id}: ${errLabel(e)}`));
  }
  for (const r of await d.store.listOwed(100)) {
    if (r.status !== "PAID" || r.remindedAt || !r.dueAt || r.dueAt > now) continue;
    await d.store.update(r.id, { remindedAt: now });
    const t = `⏰ ${SERVICE} ${orderNo(r.id)}: амласан ${d.config.hours} цаг өнгөрсөн ч хариу бичээгүй байна`;
    await Promise.all([d.notify(t), d.notifyLawyer(`${t}. ${d.siteUrl}/huulch`)]).catch(() => undefined);
  }
}

/** Төлөөгүйг 24 цагийн дараа хаана; бичиг нь устсан захиалгын агуулгыг устгана */
export async function cleanup(d: ReviewDeps): Promise<void> {
  for (const r of await d.store.listUnpaidOlderThan(new Date(d.now().getTime() - DAY))) await d.store.updateIf(r.id, ["AWAITING_PAYMENT"], { status: "EXPIRED" });
  for (const r of await d.store.listWithContent(1000)) if (await d.gone(r.kind, r.refId)) await wipeReview(d, r.kind, r.refId);
}
