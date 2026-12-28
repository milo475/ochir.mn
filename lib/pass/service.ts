import { tg } from "@/data/prices";
import { PAY_POLL_BUDGET_MS, PAY_WATCH_MS, errLabel, payCheckDue } from "@/lib/geree/delivery";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { newCheckId } from "@/lib/geree/token";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import { orderNo } from "@/lib/order-no";
import { PLANS, type PlanId } from "@/lib/pass/plans";
import { ACCOUNT_GONE, type PassRecord, type PassStore } from "@/lib/pass/store";

/**
 * Багц (7 хоног, сар, жил): нэвтэрсэн хүн нэг удаа төлж, AI чатаас өдрийн үнэгүй хязгаараас илүү асууж, хэдэн бичиг авна.
 *  - автоматаар сунгагдахгүй; хугацаа дуусахад үнэгүй хэсэг рүүгээ буцна;
 *  - асуулт, бичиг хоёулаа үлдсэн багцтай байхад дахин авбал шинэ нь өмнөхийнхөө дараа, аль нэг нь дууссан бол шууд эхэлнэ;
 *  - бичгийг lib/pass/docs.ts-ээр тооцно;
 *  - тоог санд хадгална: сервер дахин ассан ч хэвээр.
 */
export interface PassDeps {
  store: PassStore;
  wire: WirePort;
  now(): Date;
  /** Эзэнд. Хэн авсныг хэзээ ч бичихгүй */
  notify(t: string): Promise<void>;
  siteUrl: string;
  onSale: boolean;
}

export interface PassOpen {
  orderNo: string;
  plan: PlanId;
  left: number;
  quota: number;
  docsLeft: number;
  docs: number;
  endsAt: string;
  /** Асуултын тоо шинэчлэгдэх өдөр (хуучин жилийн эрх); шинэчлэгдэхгүй бол null */
  renewsAt: string | null;
}
export interface PassView {
  /** Шинээр авч болно */
  onSale: boolean;
  /** Одоо хүчинтэй, түрүүлж дуусах нь эхэндээ: асуулт, бичгийг энэ дарааллаар тооцно */
  open: PassOpen[];
  /** Одоогийнхын дараа эхлэх, төлсөн эрх */
  next: { plan: PlanId; startsAt: string; endsAt: string } | null;
  /** Төлбөрийн хуудас руу орсон, хараахан төлөгдөөгүй */
  pending: boolean;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** Буцаж ирээд төлбөрөө хүлээж байгаа хүний хуудас хэдэн секунд тутам асууна */
const WIRE_THROTTLE_MS = 2_000;
const CHECKOUT_BUCKET_MS = 10 * MINUTE;
const MAX_PAYABLE = 5;
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);
/** Хуучин жилийн эрхийн асуултын тоо ийм хоног тутам шинэчлэгддэг */
const PERIOD_DAYS = 30;
export const PASS_SERVICE = "Багц";

// ───────────────────────── Хугацаа, тоо ─────────────────────────

const periodOf = (r: PassRecord, now: Date) => Math.min(r.periods - 1, Math.max(0, Math.floor((now.getTime() - r.startsAt!.getTime()) / (PERIOD_DAYS * DAY))));
const leftOf = (r: PassRecord, now: Date) => r.quota - (r.period === periodOf(r, now) ? r.used : 0);
const docsLeftOf = (r: PassRecord) => Math.max(0, r.docs - r.docsUsed);
const started = (r: PassRecord, now: Date) => r.startsAt! <= now;

/** Багцад нь хэдэн бичиг үлдсэн */
export async function docsLeft(store: PassStore, accountId: string, now: Date): Promise<number> {
  return (await store.listLive(accountId, now)).reduce((n, r) => n + (started(r, now) ? docsLeftOf(r) : 0), 0);
}

/** Одоо хүчинтэй эрхтэй эсэх (энэ үеийн асуулт нь дууссан ч) */
export async function hasPass(store: PassStore, accountId: string, now: Date): Promise<boolean> {
  return (await store.listLive(accountId, now)).some((r) => started(r, now));
}

/** Нэг хуулийн асуултыг эрхээс тооцно. Эрхгүй, эсвэл тоо нь дууссан бол null */
export async function takePass(store: PassStore, accountId: string, now: Date): Promise<{ left: number; refund(): Promise<void> } | null> {
  for (const r of await store.listLive(accountId, now)) {
    if (!started(r, now)) continue;
    const period = periodOf(r, now);
    const t = await store.take(r.id, period, r.quota);
    if (t) return { left: r.quota - t.used, refund: () => store.giveBack(r.id, period) };
  }
  return null;
}

// ───────────────────────── Хэрэглэгч ─────────────────────────

const payable = (d: PassDeps, accountId: string) => d.store.listPayable(new Date(d.now().getTime() - PAY_WATCH_MS), MAX_PAYABLE, accountId);

/** `check` — Wire-аас шууд асууна. Хуудас ачаалахад асуухгүй: Wire удаан байхад чат гацахгүй, төлбөрийг минут тутмын шалгалт мэднэ */
export async function viewPass(d: PassDeps, accountId: string, check = false): Promise<PassView> {
  let pending = false;
  for (const r of await payable(d, accountId)) pending = !(check ? await refreshPayment(d, r, WIRE_THROTTLE_MS) : r).paidAt || pending;
  const now = d.now();
  const live = await d.store.listLive(accountId, now);
  const open = live.filter((r) => started(r, now));
  const useful = open.filter((r) => leftOf(r, now) > 0 || docsLeftOf(r) > 0);
  const n = live.find((r) => !started(r, now));
  return {
    onSale: d.onSale,
    open: (useful.length ? useful : open.slice(-1)).map((r) => ({
      orderNo: orderNo(r.id),
      plan: r.plan,
      left: leftOf(r, now),
      quota: r.quota,
      docsLeft: docsLeftOf(r),
      docs: r.docs,
      endsAt: r.endsAt!.toISOString(),
      renewsAt: periodOf(r, now) < r.periods - 1 ? new Date(r.startsAt!.getTime() + (periodOf(r, now) + 1) * PERIOD_DAYS * DAY).toISOString() : null,
    })),
    next: n ? { plan: n.plan, startsAt: n.startsAt!.toISOString(), endsAt: n.endsAt!.toISOString() } : null,
    pending,
  };
}

/** Төлбөрийн хуудасны хаяг. «paid» — өмнө эхлүүлсэн төлбөр нь аль хэдийн орсон тул дахин төлүүлэхгүй */
export async function orderPass(d: PassDeps, accountId: string, plan: PlanId): Promise<{ url: string } | "paid" | "closed"> {
  let paid = false;
  let open: PassRecord | null = null;
  const { priceMnt, quota, docs } = PLANS[plan];
  for (const r of await payable(d, accountId)) {
    const f = await refreshPayment(d, r, 0);
    if (f.paidAt) paid = true;
    else if (f.plan === plan && f.priceMnt === priceMnt && f.quota === quota && f.docs === docs && f.periods === 1 && !f.error) open = f;
  }
  if (paid) return "paid";
  if (!d.onSale) return "closed";
  const now = d.now();
  let piId: string | null = null;
  if (open?.wirePaymentId) {
    const pi = await d.wire.retrievePaymentIntent(open.wirePaymentId);
    const expired = pi.expiresAt !== null && pi.expiresAt * 1000 <= now.getTime() && pi.status !== "processing";
    if (!WIRE_DEAD.has(pi.status) && !expired && (await d.store.updateUnpaid(open.id, { status: "AWAITING_PAYMENT", orderedAt: now }))) piId = pi.id;
  }
  if (!piId) {
    const r = await d.store.create({ id: newCheckId(), accountId, plan, priceMnt, quota, docs, now });
    const pi = await d.wire.createPaymentIntent({ amount: priceMnt, description: `${PASS_SERVICE}: ${PLANS[plan].label}`, metadata: { app: "ochir-site", kind: "pass", ref: r.id, plan }, idempotencyKey: `pass-${r.id}-pi` });
    piId = pi.id;
    await d.store.update(r.id, { wirePaymentId: piId });
  }
  const s = await d.wire.createCheckoutSession({
    paymentIntentId: piId,
    successUrl: `${d.siteUrl}/chat?erh=tulsun`,
    cancelUrl: `${d.siteUrl}/chat`,
    idempotencyKey: `pass-cs-${piId}-${Math.floor(now.getTime() / CHECKOUT_BUCKET_MS)}`,
  });
  return { url: s.url };
}

// ───────────────────────── Төлбөр ─────────────────────────

const piMatches = (pi: WirePaymentIntent, r: PassRecord) => pi.metadata.app === "ochir-site" && pi.metadata.kind === "pass" && pi.metadata.ref === r.id && pi.amount === r.priceMnt && pi.currency === "MNT";

async function markPaid(d: PassDeps, r: PassRecord, now: Date): Promise<PassRecord | null> {
  const live = r.accountId ? await d.store.listLive(r.accountId, now) : [];
  // Асуулт, бичиг хоёулаа үлдсэн бол түүний дараа залгана; аль нэг нь дууссан бол хүлээлгэхгүй, шууд эхэлнэ
  const startsAt = live.some((x) => !started(x, now) || (leftOf(x, now) > 0 && docsLeftOf(x) > 0)) ? live.at(-1)!.endsAt! : now;
  const p = await d.store.updateUnpaid(r.id, {
    status: "PAID",
    paidAt: now,
    wireCheckedAt: now,
    startsAt,
    endsAt: new Date(startsAt.getTime() + PLANS[r.plan].days * DAY),
    error: r.accountId ? null : ACCOUNT_GONE,
  });
  if (p) await d.notify(`💬 ${PASS_SERVICE} (${PLANS[p.plan].label}) ${orderNo(p.id)}: ${tg(p.priceMnt)} орлоо.${p.accountId ? "" : " Харин бүртгэл нь устсан тул төлбөрийг нь буцаах эсэхээ шийднэ үү"}`).catch(() => undefined);
  return p;
}

async function refreshPayment(d: PassDeps, r: PassRecord, throttle: number): Promise<PassRecord> {
  const now = d.now();
  if (!r.wirePaymentId || (throttle && r.wireCheckedAt && now.getTime() - r.wireCheckedAt.getTime() < throttle)) return r;
  let pi: WirePaymentIntent | null = null;
  try {
    pi = await d.wire.retrievePaymentIntent(r.wirePaymentId);
  } catch (e) {
    console.warn(`[pass] Wire retrieve ${r.id}: ${errLabel(e)}`);
  }
  if (pi?.status === "succeeded") {
    if (piMatches(pi, r)) return (await markPaid(d, r, now)) ?? (await d.store.getById(r.id)) ?? r;
    if (r.error !== PAYMENT_MISMATCH) {
      await d.store.updateUnpaid(r.id, { error: PAYMENT_MISMATCH });
      await d.notify(`🔴 ${PASS_SERVICE} ${orderNo(r.id)}: төлбөр орсон ч дүн нь захиалгатай таарахгүй байна. Wire дээрээ шалгана уу`).catch(() => undefined);
    }
  }
  return (await d.store.updateUnpaid(r.id, { wireCheckedAt: now })) ?? (await d.store.getById(r.id)) ?? r;
}

// ───────────────────────── Админ ─────────────────────────

export async function acceptPayment(d: PassDeps, id: string): Promise<boolean> {
  const r = await d.store.getById(id);
  return !!r && !r.paidAt && r.error === PAYMENT_MISMATCH && !!(await markPaid(d, r, d.now()));
}

/** Мөнгийг эзэн өөрөө буцаасны дараа тэмдэглэнэ: эрх тэр дороо зогсоно */
export async function markRefunded(d: PassDeps, id: string): Promise<boolean> {
  const r = await d.store.getById(id);
  if (!r?.paidAt || r.refundedAt) return false;
  await d.store.update(id, { refundedAt: d.now() });
  return true;
}

export async function undoRefund(d: PassDeps, id: string): Promise<boolean> {
  const r = await d.store.getById(id);
  if (!r?.refundedAt) return false;
  await d.store.update(id, { refundedAt: null });
  return true;
}

// ───────────────────────── Дэвсгэр шалгалт ─────────────────────────

/** Минут тутам: хүн буцаж ирээгүй ч төлбөр орсныг мэднэ */
export async function sweep(d: PassDeps): Promise<void> {
  const now = d.now();
  const until = Date.now() + PAY_POLL_BUDGET_MS;
  for (const r of await d.store.listPayable(new Date(now.getTime() - PAY_WATCH_MS), 100)) {
    if (Date.now() > until) break;
    if (payCheckDue({ createdAt: r.orderedAt, wireCheckedAt: r.wireCheckedAt }, now)) await refreshPayment(d, r, 0).catch((e: unknown) => console.warn(`[pass] payment ${r.id}: ${errLabel(e)}`));
  }
}

export const cleanup = (d: PassDeps): Promise<void> => d.store.expireUnpaid(new Date(d.now().getTime() - DAY));
