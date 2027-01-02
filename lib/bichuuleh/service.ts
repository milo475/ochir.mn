import { tg } from "@/data/prices";
import { findDoc, type KeyLookup } from "@/lib/account/keys";
import { citesOf } from "@/lib/bichuuleh/build";
import { typeLabel } from "@/lib/bichuuleh/catalog";
import { fromFree } from "@/lib/bichuuleh/legacy";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import { ENDED, type DraftPatch, type DraftRecord, type DraftStore } from "@/lib/bichuuleh/store";
import type { DraftInput, DraftResult, DraftStatus, DraftType } from "@/lib/bichuuleh/types";
import { kindsOf, usesOf } from "@/lib/bichuuleh/uses";
import {
  FAILED_MESSAGE,
  LEASE_MS,
  MAX_PARALLEL,
  PAY_POLL_BUDGET_MS,
  PAY_WATCH_MS,
  PASS_BACK_MESSAGE,
  orderMessage,
  REFUNDED_MESSAGE,
  canReissue,
  errLabel,
  isOwed,
  isRefundable,
  jobError,
  onFailure,
  payCheckDue,
} from "@/lib/geree/delivery";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { CHECK_ID_RE, hashToken, newCheckId, newToken } from "@/lib/geree/token";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import { lawProblems, lawTexts, opensOn } from "@/lib/laws/cited";
import type { Library } from "@/lib/laws/library";
import { orderNo } from "@/lib/order-no";
import { redeemDoc, type PassDocs, type Redeemed } from "@/lib/pass/docs";
import { bumpSafe, type StatsStore } from "@/lib/stats/stats";

/**
 * Гэрээ бичүүлэх үйлчилгээ: үүсгэх, Wire төлбөр, бичиг гаргах, засвар, цэвэрлэгээ. AI оролцохгүй: бичгийг код бэлэн заалтаас
 * угсардаг тул төлмөгц шууд гарна. Гаргахын өмнө эшилсэн хуулиуд нь өөрчлөгдөөгүйг сангаас тулгана (lib/laws/cited.ts).
 * Гэрээний агуулга log, мэдэгдэлд хэзээ ч орохгүй.
 */
export interface DraftDeps {
  store: DraftStore;
  /** Мөрдөгдөж байгаа бүх хууль */
  library: Library;
  wire: WirePort;
  now(): Date;
  notify(t: string): Promise<void>;
  siteUrl: string;
  priceMnt: number;
  configured: boolean;
  enabled: boolean;
  stats?: StatsStore;
  /** Бүртгэлээс нээсэн түр линк (lib/account) */
  keys?: KeyLookup;
  /** Багцаас эхлүүлэх, бичиг гараагүй бол буцааж нэмэх (lib/pass) */
  pass?: PassDocs;
}

export interface DraftView {
  id: string;
  orderNo: string;
  type: DraftType;
  typeLabel: string;
  status: DraftStatus;
  priceMnt: number;
  /** Төлсөн бол харуулна */
  input: DraftInput | null;
  /** Засварын маягтад; хуучин AI-аар бичүүлсэн бичиг бол тохирох шинэ төрлөөр */
  reviseInput: DraftInput | null;
  result: DraftResult | null;
  editable: boolean;
  /** Ердийнхөөс удаж байна */
  delayed: boolean;
  refunded: boolean;
  message: string | null;
  createdAt: string;
  doneAt: string | null;
  deleteAt: string | null;
  /** Бүртгэлд хадгалагдсан: бэлэн болсон бол өөрөө устгах хүртэл үлдэнэ (deleteAt null) */
  inAccount: boolean;
}

export class DraftError extends Error {
  constructor(readonly code: "not_found" | "bad_state" | "paused") {
    super(code);
    this.name = "DraftError";
  }
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WIRE_THROTTLE_MS = 10_000;
const RETENTION_MS = 30 * DAY;
const CHECKOUT_BUCKET_MS = 10 * MINUTE;

const SERVICE = "Гэрээ бичүүлэх";
const RUNNABLE: DraftStatus[] = ["PAID", "WRITING"];
const UNPAID: DraftStatus[] = ["AWAITING_PAYMENT", "EXPIRED", "DELETED"];
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);
const INPUT_GONE = "Төлбөр тань орсон байна. Харин бөглөсөн мэдээллийг тань хадгалах хугацаа дууссан тул дахин нэг бөглөж өгөөрэй. Дахин төлбөр авахгүй.";
const REBUILT = "Бид одоо бичгийг хуультай тулгасан бэлэн заалтаас угсардаг болсон. Доорх асуултад хариулаарай, бичиг тань шууд гарна. Дахин төлбөр авахгүй.";

// ───────────────────────── Нээлттэй эсэх ─────────────────────────

export type ClosedReason = "config" | "disabled" | "library";
const closed = (reason: ClosedReason) => ({ open: false, reason }) as const;
const problems = async (d: DraftDeps, input: Pick<DraftInput, "type" | "answers">, fresh = false): Promise<string[]> => {
  const out = [];
  for (const [i, use] of usesOf(input).entries()) out.push(...(await lawProblems(d.library, use, d.now(), fresh && !i)));
  return out;
};

export interface ClosedDraft {
  type: DraftType;
  /** Зөвхөн энэ маргаан нь зогссон (`about` асуултын хариулт); байхгүй бол бичиг бүхэлдээ */
  about?: string;
  /** Мөрдөж эхлээгүй хуулиас болсон бол нээгдэх өдөр */
  from: string | null;
  refs: string[];
}
/** Одоо захиалж болохгүй бичиг, маргаанууд: эшилсэн хууль нь өөрчлөгдсөн, эсвэл мөрдөж эхлээгүй */
export async function closedTypes(d: DraftDeps, fresh = false): Promise<ClosedDraft[]> {
  const out: ClosedDraft[] = [];
  const shut = (type: DraftType, refs: string[], about?: string): ClosedDraft => ({ type, ...(about ? { about } : {}), from: opensOn(refs, d.now()), refs });
  for (const [i, { type }] of CONTRACTS.entries()) {
    const refs = await problems(d, { type, answers: {} }, fresh && !i);
    const kinds: ClosedDraft[] = [];
    if (!refs.length)
      for (const k of kindsOf(type)) {
        const broken = await lawProblems(d.library, `kind:${k.key}`, d.now());
        if (broken.length) kinds.push(shut(type, broken, k.option));
      }
    if (refs.length || (kinds.length && kinds.length === kindsOf(type).length)) out.push(shut(type, refs.length ? refs : [...new Set(kinds.flatMap((k) => k.refs))]));
    else out.push(...kinds);
  }
  return out;
}

/** `input` өгвөл тэр бичгийг, өгөхгүй бол үйлчилгээг бүхэлд нь */
export async function draftOpen(d: DraftDeps, input?: Pick<DraftInput, "type" | "answers">): Promise<{ open: boolean; reason: ClosedReason | null }> {
  if (!d.configured) return closed("config");
  if (!d.enabled) return closed("disabled");
  const shut = input ? input.type === "free" || (await problems(d, input)).length > 0 : (await closedTypes(d)).filter((c) => !c.about).length === CONTRACTS.length;
  return shut ? closed("library") : { open: true, reason: null };
}

// ───────────────────────── Харагдац ─────────────────────────

const canEdit = (c: DraftRecord) => (c.status === "DONE" || c.status === "NEEDS_REVISION") && !c.refundedAt;

function toView(c: DraftRecord): DraftView {
  const deleted = c.status === "DELETED";
  let deleteAt: string | null = null;
  const kept = c.status === "DONE" && !!c.accountId;
  if (!kept && ENDED.includes(c.status) && c.doneAt) deleteAt = new Date(c.doneAt.getTime() + RETENTION_MS).toISOString();
  else if (c.status === "AWAITING_PAYMENT") deleteAt = new Date(c.createdAt.getTime() + DAY).toISOString();
  return {
    id: c.id,
    orderNo: orderNo(c.id),
    type: c.type,
    typeLabel: typeLabel(c.type),
    status: c.status,
    priceMnt: c.priceMnt,
    // Буцаасан захиалгад гэрээ харагдахгүй
    input: deleted || c.refundedAt || !c.paidAt ? null : c.input,
    reviseInput: canEdit(c) && c.input ? fromFree(c.input) : null,
    result: deleted || c.refundedAt ? null : c.result,
    editable: canEdit(c),
    delayed: RUNNABLE.includes(c.status) && c.attempts > 1,
    refunded: c.refundedAt !== null,
    message: deleted ? null : orderMessage(c),
    createdAt: c.createdAt.toISOString(),
    doneAt: c.doneAt?.toISOString() ?? null,
    deleteAt,
    inAccount: !!c.accountId,
  };
}

const findByToken = (d: DraftDeps, token: string): Promise<DraftRecord | null> => findDoc(d.store, d.keys, "bichuuleh", token);
const isRunnable = (c: DraftRecord, now: Date) => RUNNABLE.includes(c.status) && (!c.lockedUntil || c.lockedUntil < now);
const isPayable = (c: DraftRecord) => !c.paidAt && !!c.wirePaymentId && UNPAID.includes(c.status);

async function advance(d: DraftDeps, c: DraftRecord): Promise<DraftRecord> {
  const r = isPayable(c) ? await refreshPayment(d, c) : c;
  if (isRunnable(r, d.now())) kick(d, r.id);
  return r;
}

export async function createDraft(d: DraftDeps, i: { input: DraftInput; test?: boolean; accountId?: string | null }): Promise<{ id: string; token: string; priceMnt: number }> {
  const [id, token] = [newCheckId(), newToken()];
  await d.store.create({ id, tokenHash: hashToken(token), type: i.input.type, priceMnt: d.priceMnt, input: i.input, test: !!i.test, accountId: i.accountId, status: i.test ? "PAID" : "AWAITING_PAYMENT" });
  if (i.test) {
    await d.store.update(id, { paidAt: d.now() });
    kick(d, id);
  } else await bumpSafe(d.stats, "bichuuleh:created", d.now());
  return { id, token, priceMnt: d.priceMnt };
}

export async function viewDraft(d: DraftDeps, token: string): Promise<DraftView | null> {
  const c = await findByToken(d, token);
  return c && toView(await advance(d, c));
}

/** Wire-аас буцаж ирэх хуудас — token-гүй, зөвхөн төлбөр шалгана */
export async function confirmDraft(d: DraftDeps, id: string): Promise<DraftRecord | null> {
  const c = CHECK_ID_RE.test(id) ? await d.store.getById(id) : null;
  return c && advance(d, c);
}

// ───────────────────────── Төлбөр ─────────────────────────

const piMatches = (pi: WirePaymentIntent, c: DraftRecord) =>
  pi.metadata.app === "ochir-site" && pi.metadata.kind === "bichuuleh" && pi.metadata.ref === c.id && pi.amount === c.priceMnt && pi.currency === "MNT";

async function markPaid(d: DraftDeps, c: DraftRecord, now: Date): Promise<DraftRecord | null> {
  const r = await d.store.updateIf(c.id, UNPAID, { status: "PAID", paidAt: now, wireCheckedAt: now, lockedUntil: null, attempts: 0, error: null });
  if (!r) return null;
  if (!r.test) {
    await d.notify(`💳 ${SERVICE} ${orderNo(r.id)}: ${tg(r.priceMnt)} орлоо — ${typeLabel(r.type)}`).catch(() => undefined);
    await bumpSafe(d.stats, "bichuuleh:paid", now);
  }
  kick(d, r.id);
  return r;
}

async function flagMismatch(d: DraftDeps, c: DraftRecord): Promise<void> {
  if (c.error === PAYMENT_MISMATCH) return;
  await d.store.update(c.id, { error: PAYMENT_MISMATCH });
  await d.notify(`🔴 ${SERVICE} ${orderNo(c.id)}: төлбөр орсон ч дүн нь захиалгатай таарахгүй байна. Wire дээрээ шалгана уу`).catch(() => undefined);
}

export async function acceptPayment(d: DraftDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  return !!c && !c.paidAt && c.error === PAYMENT_MISMATCH && !!(await markPaid(d, c, d.now()));
}

async function refreshPayment(d: DraftDeps, c: DraftRecord): Promise<DraftRecord> {
  const now = d.now();
  if (!c.wirePaymentId || (c.wireCheckedAt && now.getTime() - c.wireCheckedAt.getTime() < WIRE_THROTTLE_MS)) return c;
  let pi: WirePaymentIntent;
  try {
    pi = await d.wire.retrievePaymentIntent(c.wirePaymentId);
  } catch (e) {
    console.warn(`[bichuuleh] Wire retrieve ${c.id}: ${errLabel(e)}`);
    return d.store.update(c.id, { wireCheckedAt: now });
  }
  if (pi.status === "succeeded" && c.passId) {
    // Багцаас эхлүүлсний дараа нээлттэй үлдсэн төлбөрийн хуудсаар давхар төлсөн: нэг удаа хэлээд дахин асуухгүй
    await d.notify(`🔴 ${SERVICE} ${orderNo(c.id)}: багцаас эхэлсэн захиалгад ${tg(pi.amount)} давхар төлсөн байна. Wire дээрээс буцаана уу`).catch(() => undefined);
    return d.store.update(c.id, { wirePaymentId: null });
  }
  if (pi.status === "succeeded") {
    if (piMatches(pi, c)) {
      const r = await markPaid(d, c, now);
      if (r) return r;
    } else await flagMismatch(d, c);
  }
  return d.store.update(c.id, { wireCheckedAt: now });
}

/** Багцаас эхлүүлнэ: мөнгө авахгүй, багцын нэг бичгээр тооцно. Бичиг тухайн хүний бүртгэлд орно */
export async function payWithPass(d: DraftDeps, token: string, accountId: string): Promise<Redeemed | "closed"> {
  const found = await findByToken(d, token);
  if (found?.status === "AWAITING_PAYMENT" && (await problems(d, found.input ?? { type: found.type, answers: {} })).length) return "closed";
  const doc = found && isPayable(found) ? await refreshPayment(d, found) : found;
  return redeemDoc(d.pass, accountId, doc, async (c, passId) => {
    const now = d.now();
    const r = await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { status: "PAID", paidAt: now, priceMnt: 0, passId, accountId, lockedUntil: null, attempts: 0, error: null });
    if (!r) return false;
    await bumpSafe(d.stats, "bichuuleh:paid", now);
    kick(d, r.id);
    return true;
  });
}

export async function startPayment(d: DraftDeps, token: string): Promise<{ url: string }> {
  const c = await findByToken(d, token);
  if (!c) throw new DraftError("not_found");
  const viewUrl = `${d.siteUrl}/geree-bichuuleh/${token}`;
  if (c.status === "EXPIRED" || c.status === "DELETED") throw new DraftError("bad_state");
  if (c.status !== "AWAITING_PAYMENT") return { url: viewUrl };
  // Хууль нь өөрчлөгдсөн төрөлд мөнгө авахгүй
  if ((await problems(d, c.input ?? { type: c.type, answers: {} })).length) throw new DraftError("paused");
  const now = d.now();
  let piId: string | null = null;
  if (c.wirePaymentId) {
    const pi = await d.wire.retrievePaymentIntent(c.wirePaymentId);
    if (pi.status === "succeeded" && piMatches(pi, c)) {
      await markPaid(d, c, now);
      return { url: viewUrl };
    }
    const expired = pi.expiresAt !== null && pi.expiresAt * 1000 <= now.getTime() && pi.status !== "processing";
    if (!WIRE_DEAD.has(pi.status) && !expired) piId = pi.id;
  }
  if (!piId) {
    const pi = await d.wire.createPaymentIntent({
      amount: c.priceMnt,
      description: `${SERVICE} — ${typeLabel(c.type)}`,
      metadata: { app: "ochir-site", kind: "bichuuleh", ref: c.id },
      idempotencyKey: `bichuuleh-${c.id}-pi${c.wirePaymentId ? `-${c.wirePaymentId}` : ""}`,
    });
    piId = pi.id;
    if (!(await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { wirePaymentId: piId }))) throw new DraftError("bad_state");
  }
  const s = await d.wire.createCheckoutSession({
    paymentIntentId: piId,
    successUrl: `${d.siteUrl}/geree-bichuuleh/r/${c.id}?paid=1`,
    cancelUrl: `${d.siteUrl}/geree-bichuuleh/r/${c.id}`,
    idempotencyKey: `bichuuleh-${c.id}-cs-${piId}-${Math.floor(now.getTime() / CHECKOUT_BUCKET_MS)}`,
  });
  return { url: s.url };
}

// ───────────────────────── Засвар, устгах ─────────────────────────

/**
 * Төлсөн бичгийг засах: 30 хоногт үнэгүй, хязгааргүй, шууд гарна. Төрөл өөрчлөгдөхгүй; зөвхөн хуучин AI-аар бичүүлсэн
 * бичиг (`free`) нэг удаа тохирох шинэ төрөлд шилжинэ.
 */
export async function reviseDraft(d: DraftDeps, token: string, input: DraftInput): Promise<void> {
  const c = await findByToken(d, token);
  if (!c) throw new DraftError("not_found");
  if (!canEdit(c) || input.type === "free" || (input.type !== c.type && c.type !== "free")) throw new DraftError("bad_state");
  const result = await make(d, input);
  if (!result) throw new DraftError("paused");
  const now = d.now();
  const patch: DraftPatch = { type: input.type, input, pendingInput: null, result, status: "DONE", message: null, error: null, lockedUntil: null, deliveredAt: c.deliveredAt ?? now, ...(c.status === "DONE" ? {} : { doneAt: now }) };
  if (!(await d.store.updateIf(c.id, [c.status], patch))) throw new DraftError("bad_state");
  if (!c.deliveredAt && !c.test) await bumpSafe(d.stats, "bichuuleh:done", now);
}

const WIPED = { input: null, pendingInput: null, result: null } satisfies DraftPatch;

export async function deleteDraft(d: DraftDeps, token: string): Promise<boolean> {
  const c = await findByToken(d, token);
  if (!c) return false;
  await wipeDraft(d, c.id);
  return true;
}

export async function wipeDraft(d: DraftDeps, id: string): Promise<void> {
  await d.store.update(id, { ...WIPED, status: "DELETED", accountId: null, message: null, error: null, lockedUntil: null });
}

/** Админ: линкээ алдсан хүнд шинэ нууц линк; хуучин нь хаагдана, санд hash л үлдэнэ */
export async function reissueLink(d: DraftDeps, id: string): Promise<string | null> {
  const c = CHECK_ID_RE.test(id) ? await d.store.getById(id) : null;
  if (!c || !canReissue(c)) return null;
  const token = newToken();
  return (await d.store.swapToken(id, c.tokenHash, hashToken(token))) ? `${d.siteUrl}/geree-bichuuleh/${token}` : null;
}

export async function adminRetry(d: DraftDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c || c.refundedAt) return false;
  if (!(await d.store.updateIf(id, ["FAILED"], { status: "PAID", attempts: 0, aiFailures: 0, lockedUntil: null, error: null, message: null, doneAt: null }))) return false;
  kick(d, id);
  return true;
}

/** «Буцаасан» тэмдэглэгээ: мөнгийг эзэн өөрөө буцаасны дараа, зөвхөн бүтэн гараагүй захиалгад */
export async function markRefunded(d: DraftDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c || !isRefundable(c)) return false;
  const now = d.now();
  const deleted = c.status === "DELETED";
  const r = await d.store.updateIf(id, deleted ? ["DELETED"] : [...RUNNABLE, "NEEDS_REVISION", "FAILED"], {
    status: deleted ? "DELETED" : "FAILED",
    refundedAt: now,
    message: c.passId ? PASS_BACK_MESSAGE : REFUNDED_MESSAGE,
    lockedUntil: null,
    doneAt: c.doneAt ?? now,
  });
  if (r && c.passId) await d.pass?.back(c.passId);
  return !!r;
}

export async function undoRefund(d: DraftDeps, id: string): Promise<boolean> {
  const c = await d.store.getById(id);
  if (!c?.refundedAt) return false;
  await d.store.update(id, { refundedAt: null, message: FAILED_MESSAGE });
  if (c.passId) await d.pass?.again(c.passId);
  return true;
}

// ───────────────────────── Ажил ─────────────────────────

/** Бичгийн эшилсэн хуулийн албан текстүүд. Бичиг нь өөрөө `input`-ээс шууд гардаг (build.ts). Хууль нь зөрсөн бол null */
async function make(d: DraftDeps, input: DraftInput): Promise<DraftResult | null> {
  if ((await problems(d, input)).length) return null;
  const refs = citesOf(input);
  const laws = await lawTexts(d.library, refs);
  if (refs.some((r) => !laws[r])) return null;
  return { version: 2, clauses: [], unused: [], questions: [], cautions: [], explanation: [], dropped: { clauses: 0, cautions: 0, explanation: 0, reviewed: 0 }, laws, stale: false };
}

/** Хуулиа тулгах → DONE. Хууль нь өөрчлөгдсөн, сан түр уншигдахгүй бол дараа дахин оролдоно (эзэнд мэдэгдэнэ) */
export async function runJob(d: DraftDeps, id: string): Promise<void> {
  const c = await d.store.claim(id, RUNNABLE, "WRITING", LEASE_MS, d.now());
  if (!c) return;
  try {
    if (!c.input || c.input.type === "free") {
      await d.store.updateIf(id, ["WRITING"], { status: "NEEDS_REVISION", message: c.input ? REBUILT : INPUT_GONE, lockedUntil: null, doneAt: d.now() });
      return;
    }
    const result = await make(d, c.input);
    if (!result) throw jobError("LawChanged");
    const now = d.now();
    const done = await d.store.updateIf(id, ["WRITING"], { status: "DONE", result, doneAt: now, deliveredAt: c.deliveredAt ?? now, pendingInput: null, resubmits: 0, lockedUntil: null, error: null, message: null });
    if (done && !done.test && !c.deliveredAt) await bumpSafe(d.stats, "bichuuleh:done", now);
  } catch (e) {
    const f = onFailure(c, SERVICE, e, d.now());
    console.warn(`[bichuuleh] job ${id} attempt ${c.attempts}: ${f.error}`);
    const r = await d.store.updateIf(id, ["WRITING"], { error: f.error, lockedUntil: f.retryAt });
    if (r && f.notice) await d.notify(f.notice).catch(() => undefined);
  }
}

const inflight = new WeakMap<DraftStore, Map<string, Promise<void>>>();
const all = new Set<Promise<void>>();

export function kick(d: DraftDeps, id: string): void {
  let m = inflight.get(d.store);
  if (!m) inflight.set(d.store, (m = new Map()));
  if (m.has(id)) return;
  const map = m;
  const p = runJob(d, id)
    .catch((e: unknown) => console.warn(`[bichuuleh] job ${id}: ${errLabel(e)}`))
    .finally(() => {
      map.delete(id);
      all.delete(p);
    });
  map.set(id, p);
  all.add(p);
}

/** Тестэд: арын ажлууд дуустал хүлээнэ */
export async function jobsIdle(): Promise<void> {
  while (all.size) await Promise.allSettled([...all]);
}

// ───────────────────────── Дэвсгэр шалгалт, цэвэрлэгээ ─────────────────────────

/** Минут тутам (instrumentation.ts): төлбөр орсныг мэдэж, гацсан ажлыг үргэлжлүүлнэ */
export async function sweep(d: DraftDeps): Promise<void> {
  const now = d.now();
  const until = Date.now() + PAY_POLL_BUDGET_MS;
  for (const c of await d.store.listPayable(new Date(now.getTime() - PAY_WATCH_MS), 200)) {
    if (Date.now() > until) break;
    if (payCheckDue(c, now)) await refreshPayment(d, c).catch((e: unknown) => console.warn(`[bichuuleh] payment ${c.id}: ${errLabel(e)}`));
  }
  const room = MAX_PARALLEL - (inflight.get(d.store)?.size ?? 0);
  if (room > 0) for (const c of await d.store.listRunnable(RUNNABLE, now, room)) kick(d, c.id);
}

/** 24 цаг төлөөгүйг EXPIRED, 30 хоногийн дараа агуулгыг устгана */
export async function cleanup(d: DraftDeps): Promise<{ expired: number; purged: number }> {
  const now = d.now();
  let [expired, purged] = [0, 0];
  for (const c of await d.store.listUnpaidOlderThan(new Date(now.getTime() - DAY))) {
    if (c.wirePaymentId) {
      const pi = await d.wire.retrievePaymentIntent(c.wirePaymentId).catch(() => null);
      if (!pi || pi.status === "processing") continue;
      if (pi.status === "succeeded") {
        if (piMatches(pi, c)) await markPaid(d, c, now);
        else await flagMismatch(d, c);
        continue;
      }
    }
    if (await d.store.updateIf(c.id, ["AWAITING_PAYMENT"], { ...WIPED, status: "EXPIRED", lockedUntil: null })) expired += 1;
  }
  for (const c of await d.store.listDoneOlderThan(new Date(now.getTime() - RETENTION_MS))) {
    const patch: DraftPatch = isOwed(c)
      ? { ...WIPED, status: "NEEDS_REVISION", message: INPUT_GONE, error: null, attempts: 0, aiFailures: 0, doneAt: now }
      : { ...WIPED, status: "DELETED", accountId: null, message: null };
    if (await d.store.updateIf(c.id, ENDED, patch)) purged += 1;
  }
  return { expired, purged };
}
