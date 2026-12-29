import { findDoc, type KeyLookup } from "@/lib/account/keys";
import { tg } from "@/data/prices";
import { spentOf } from "@/lib/geree/ai";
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
  canReissue,
  errLabel,
  isOwed,
  isRefundable,
  jobError,
  onFailure,
  payCheckDue,
} from "@/lib/geree/delivery";
import { inForce } from "@/lib/geree/laws/in-force";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import { CHECK_ID_RE, hashToken, newCheckId, newToken } from "@/lib/geree/token";
import type { LawArticleData, Usage } from "@/lib/geree/types";
import { ZERO_USAGE, addUsage } from "@/lib/geree/usage";
import type { WirePaymentIntent, WirePort } from "@/lib/geree/wire";
import type { DraftAi } from "@/lib/bichuuleh/ai";
import { contractDef, requiredDraftIds } from "@/lib/bichuuleh/registry";
import { ENDED, type DraftPatch, type DraftRecord, type DraftStore } from "@/lib/bichuuleh/store";
import type { DraftInput, DraftResult, DraftStatus, DraftType } from "@/lib/bichuuleh/types";
import { applyReview, refit, verifyExtra } from "@/lib/bichuuleh/verify";
import { freeMatter, type FreeProblems } from "@/lib/bichuuleh/free/prompts";
import { freeKind } from "@/lib/bichuuleh/free/kinds";
import { applyFreeReview, verifyFree } from "@/lib/bichuuleh/free/verify";
import { chooseArticles } from "@/lib/laws/choose";
import type { Library } from "@/lib/laws/library";
import { hasArticleNumber } from "@/lib/gomdol/verify";
import { orderNo } from "@/lib/order-no";
import { redeemDoc, type PassDocs, type Redeemed } from "@/lib/pass/docs";
import { bumpSafe, type StatsStore } from "@/lib/stats/stats";

/**
 * Гэрээ бичүүлэх үйлчилгээ: үүсгэх, Wire төлбөр, AI-ийн хэсэг, засвар, цэвэрлэгээ. Загвар нь lib/gomdol/service.ts.
 * Ялгаа: үндсэн гэрээг код хариултаас шууд гаргадаг тул төлмөгц харагдана; AI саатвал зөвхөн нэмэлт хэсэг хүлээгдэнэ.
 * Гэрээний агуулга log, мэдэгдэлд хэзээ ч орохгүй.
 */
export interface DraftDeps {
  store: DraftStore;
  laws: { articles(ids: string[]): Promise<LawArticleData[]> };
  /** Мөрдөгдөж байгаа бүх хууль — `free` төрөлд */
  library: Library;
  ai: DraftAi;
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
  /** Төлсөн бол гэрээг харуулна (AI-ийн хэсэг бэлэн болоогүй ч) */
  input: DraftInput | null;
  /** Засварын маягтад: бүтээгүй дахин найруулалтынх нь, үгүй бол `input` */
  reviseInput: DraftInput | null;
  result: DraftResult | null;
  /** Нөхцөлөө AI-гүй засах */
  editable: boolean;
  /** AI-аар дахин найруулуулах үнэгүй боломж */
  redraftAvailable: boolean;
  /** AI ердийнхөөс удаж байна */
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
  constructor(readonly code: "not_found" | "bad_state") {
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
const LIBRARY_TTL_MS = 10 * MINUTE;

const SERVICE = "Гэрээ бичүүлэх";
const RUNNABLE: DraftStatus[] = ["PAID", "WRITING"];
const UNPAID: DraftStatus[] = ["AWAITING_PAYMENT", "EXPIRED", "DELETED"];
const WIRE_DEAD = new Set(["canceled", "cancelled", "failed", "expired"]);
const INPUT_GONE = "Төлбөр тань орсон байна. Харин бөглөсөн мэдээллийг тань хадгалах хугацаа дууссан тул дахин нэг бөглөж өгөөрэй. Дахин төлбөр авахгүй.";
const KEPT = "Уучлаарай, шинэ нөхцөлөөр тань дахин найруулж чадсангүй. Өмнөх гэрээ тань хэвээр байгаа. Хэсэг хугацааны дараа дахин илгээгээрэй.";

const todayUb = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(d);

// ───────────────────────── Нээлттэй эсэх ─────────────────────────

type LibStatus = { ready: boolean; missing: string[] };
const libCache = new WeakMap<DraftDeps, { at: number; value: LibStatus }>();

export async function draftLibrary(d: DraftDeps, fresh = false): Promise<LibStatus> {
  const hit = libCache.get(d);
  if (!fresh && hit && d.now().getTime() - hit.at < (hit.value.ready ? LIBRARY_TTL_MS : MINUTE)) return hit.value;
  const ids = requiredDraftIds();
  const have = new Set((await d.laws.articles(ids)).map((a) => a.id));
  const missing = ids.filter((id) => !have.has(id));
  const value = { ready: !missing.length, missing };
  libCache.set(d, { at: d.now().getTime(), value });
  return value;
}

export async function draftOpen(d: DraftDeps): Promise<{ open: boolean; reason: "config" | "disabled" | "library" | null }> {
  if (!d.configured) return { open: false, reason: "config" };
  if (!d.enabled) return { open: false, reason: "disabled" };
  return (await draftLibrary(d)).ready ? { open: true, reason: null } : { open: false, reason: "library" };
}

/** Хуулийн сан ийм олон хуультай болтол дурын сэдвийн бичиг хаалттай: дутуу сангаас буруу үндэслэл гарна */
export const FREE_MIN_LAWS = 300;
export const freeOpen = async (d: DraftDeps): Promise<boolean> => (await d.library.laws()).length >= FREE_MIN_LAWS;

// ───────────────────────── Харагдац ─────────────────────────

const canEdit = (c: DraftRecord) => (c.status === "DONE" || c.status === "NEEDS_REVISION") && !c.refundedAt;
const canRedraft = (c: DraftRecord) => canEdit(c) && c.resubmits < MAX_RESUBMITS && (c.status === "NEEDS_REVISION" || !c.revisionUsed);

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
    typeLabel: contractDef(c.type).label,
    status: c.status,
    priceMnt: c.priceMnt,
    // Буцаасан захиалгад гэрээ харагдахгүй
    input: deleted || c.refundedAt || !c.paidAt ? null : c.input,
    reviseInput: canEdit(c) ? (c.pendingInput ?? c.input) : null,
    result: deleted || c.refundedAt ? null : c.result,
    editable: canEdit(c),
    redraftAvailable: canRedraft(c),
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
    await d.notify(`💳 ${SERVICE} ${orderNo(r.id)}: ${tg(r.priceMnt)} орлоо — ${contractDef(r.type).label}`).catch(() => undefined);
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
export async function payWithPass(d: DraftDeps, token: string, accountId: string): Promise<Redeemed> {
  const found = await findByToken(d, token);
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
      description: `${SERVICE} — ${contractDef(c.type).label}`,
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
 * Төлсөн гэрээг засах; төрөл өөрчлөгдөхгүй.
 *  - AI-гүй: дүн, хугацаа, сонголт — 30 хоногт үнэгүй, хязгааргүй. AI-ийн хуучин тоотой хэсгийг код хасна.
 *  - AI-тай (`redraft`, эсвэл өөрийн үгээр бичсэн хэсэг өөрчлөгдсөн): нэг удаа үнэгүй; шинэ нь гартал өмнөх хэвээр.
 */
export async function reviseDraft(d: DraftDeps, token: string, input: DraftInput, redraft: boolean): Promise<void> {
  const c = await findByToken(d, token);
  if (!c) throw new DraftError("not_found");
  if (!canEdit(c) || input.type !== c.type) throw new DraftError("bad_state");
  if (c.status === "DONE" && c.input && c.result && !redraft && input.situation === c.input.situation && (c.type !== "free" || (input.answers.doc === c.input.answers.doc && input.name === c.input.name))) {
    const same = JSON.stringify(input.answers) === JSON.stringify(c.input.answers);
    if (!same && !(await d.store.updateIf(c.id, ["DONE"], { input, pendingInput: null, result: refit(c.result, input, c.input), message: null }))) throw new DraftError("bad_state");
    return;
  }
  if (!canRedraft(c)) throw new DraftError("bad_state");
  const r = await d.store.updateIf(c.id, [c.status], {
    status: "PAID",
    ...(c.status === "DONE" ? { pendingInput: input } : { input, pendingInput: null, doneAt: null }),
    resubmits: c.resubmits + 1,
    message: null,
    error: null,
    attempts: 0,
    aiFailures: 0,
    lockedUntil: null,
  });
  if (!r) throw new DraftError("bad_state");
  kick(d, c.id);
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
  abort(d, id);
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
  if (r) abort(d, id);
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

const controllers = new WeakMap<DraftStore, Map<string, AbortController>>();
const abort = (d: DraftDeps, id: string) => controllers.get(d.store)?.get(id)?.abort();

/** Дурын бичгийг хэдэн удаа хүртэл засуулах */
const FREE_ROUNDS = 3;
const UNCLEAR = "Таны бичсэнээс ямар бичиг, юуны талаар хэрэгтэй нь тодорхойгүй байна. Юу болсон, хэнээс юу хүсэж байгаагаа дэлгэрэнгүй бичээд дахин илгээгээрэй. Дахин төлбөр авахгүй.";
type FreeWritten = { usage: Usage; result: DraftResult } | { usage: Usage; refused: string };

/**
 * Дурын сэдвийн бичиг: бүх хуулиас сонгох → бичих → код шалгах → хоёр дахь AI. Таараагүй зүйл байвал алдааг нь хэлж дахин бичүүлнэ;
 * сүүлд ч таараагүй хэсэг бичигт орохгүй. null — захиалгыг өөр ажил авсан
 */
async function writeFree(d: DraftDeps, input: DraftInput, signal: AbortSignal, renew: () => Promise<boolean>, spent: (u: Usage) => void): Promise<FreeWritten | null> {
  let usage = ZERO_USAGE;
  const add = (u: Usage) => {
    usage = addUsage(usage, u);
    spent(u);
  };
  if (!(await freeOpen(d))) throw jobError("LawLibraryIncomplete");
  const chosen = await chooseArticles({ chooser: d.ai.chooser, library: d.library, matter: freeMatter(input), always: freeKind(input.answers.doc).always, signal });
  add(chosen.usage);
  const { articles } = chosen;
  let fix: FreeProblems | undefined;
  let best: { result: DraftResult; problems: number } | null = null;
  for (let round = 1; round <= FREE_ROUNDS; round += 1) {
    if (!(await renew())) return null;
    const w = await d.ai.writeFree({ input, articles, today: todayUb(d.now()), fix, signal });
    add(w.usage);
    if (!w.raw.ok) {
      const reason = w.raw.reason.replace(/\s+/g, " ").trim();
      return { usage, refused: reason.length >= 15 && !hasArticleNumber(reason) ? reason.slice(0, 500) : UNCLEAR };
    }
    const checked = verifyFree(w.raw, input, articles);
    let problems = checked.problems;
    if (checked.result.doc!.sections.length) {
      if (!(await renew())) return null;
      const r = await d.ai.reviewFree({ input, today: todayUb(d.now()), result: checked.result, articles, signal });
      add(r.usage);
      const done = applyFreeReview(checked.result, r.review, input);
      problems = [...problems, ...done.problems];
      if (done.result.doc!.sections.length && (!best || problems.length <= best.problems)) best = { result: done.result, problems: problems.length };
    }
    if (!problems.length) break;
    fix = { previous: w.raw, problems };
  }
  if (!best) throw jobError("EmptyDocument");
  return { usage, result: best.result };
}

/** Хууль ачаалах → AI → код шалгах → хоёр дахь AI → DONE */
export async function runJob(d: DraftDeps, id: string): Promise<void> {
  const c = await d.store.claim(id, RUNNABLE, "WRITING", LEASE_MS, d.now());
  if (!c) return;
  let reg = controllers.get(d.store);
  if (!reg) controllers.set(d.store, (reg = new Map()));
  const ctl = new AbortController();
  reg.set(id, ctl);
  const { signal } = ctl;
  let usage = c.usage ?? ZERO_USAGE;
  const renew = async (): Promise<boolean> => {
    const r = await d.store.updateIf(id, ["WRITING"], { lockedUntil: new Date(d.now().getTime() + LEASE_MS) });
    const mine = !!r && r.attempts === c.attempts;
    if (!mine) ctl.abort();
    return mine;
  };
  const beat = setInterval(() => void renew().catch(() => undefined), HEARTBEAT_MS);
  beat.unref?.();
  /** Бэлэн гэрээг AI-аар дахин найруулж байна */
  const rewriting = c.result !== null && c.pendingInput !== null;
  try {
    const input = rewriting ? c.pendingInput : c.input;
    if (!input) {
      await d.store.updateIf(id, ["WRITING"], { status: "NEEDS_REVISION", message: INPUT_GONE, lockedUntil: null, doneAt: d.now() });
      return;
    }
    let result: DraftResult;
    if (input.type === "free") {
      const w = await writeFree(d, input, signal, renew, (u) => void (usage = addUsage(usage, u)));
      if (!w) return;
      if ("refused" in w) {
        await d.store.updateIf(id, ["WRITING"], rewriting ? { status: "DONE", message: w.refused, lockedUntil: null, usage, error: null } : { status: "NEEDS_REVISION", message: w.refused, lockedUntil: null, usage, error: null, doneAt: d.now() });
        return;
      }
      result = w.result;
    } else {
      const wanted = contractDef(input.type).articles;
      const stored = await d.laws.articles(wanted);
      if (stored.length < wanted.length) throw jobError("LawLibraryIncomplete");
      const articles = inForce(stored, d.now());
      const a = await d.ai.draft({ input, last: rewriting, articles, today: todayUb(d.now()), signal });
      usage = addUsage(usage, a.usage);
      result = verifyExtra(a.raw, input, articles);
      // Эхний AI юу ч буцаагаагүй ч бичсэн хүсэлт байвал хоёр дахь AI орхигдсоныг хайна
      if (input.situation || result.clauses.length + result.unused.length + result.questions.length + result.cautions.length + result.explanation.length) {
        if (!(await renew())) return;
        const r = await d.ai.review({ input, last: rewriting, items: result, articles, signal });
        usage = addUsage(usage, r.usage);
        result = applyReview(result, r.review, input);
        if (c.test) for (const x of r.review.decisions) if (!x.keep) console.warn(`[bichuuleh-test] ${id} ${x.id} rejected: ${x.reason}`);
      }
    }
    if (c.test) console.warn(`[bichuuleh-test] ${id} clauses ${result.doc?.sections.reduce((n, s) => n + s.items.length, 0) ?? result.clauses.length}, unused ${result.unused.length}, dropped ${JSON.stringify(result.dropped)}`);
    const now = d.now();
    const done = await d.store.updateIf(id, ["WRITING"], {
      status: "DONE",
      result,
      doneAt: now,
      deliveredAt: c.deliveredAt ?? now,
      ...(rewriting ? { input, revisionUsed: true } : {}),
      pendingInput: null,
      resubmits: 0,
      lockedUntil: null,
      usage,
      error: null,
      message: null,
    });
    if (done && !done.test && !c.deliveredAt) await bumpSafe(d.stats, "bichuuleh:done", now);
  } catch (e) {
    if (signal.aborted) return; // устгагдсан, буцаагдсан
    usage = addUsage(usage, spentOf(e));
    const f = onFailure(c, SERVICE, e, d.now());
    console.warn(`[bichuuleh] job ${id} attempt ${c.attempts}: ${f.error}`);
    const base = { error: f.error, usage };
    let r: DraftRecord | null;
    if (rewriting && (f.stop || c.attempts >= REWRITE_PATIENCE)) r = await d.store.updateIf(id, ["WRITING"], { ...base, status: "DONE", message: KEPT, lockedUntil: null });
    else if (f.stop) r = await d.store.updateIf(id, ["WRITING"], { ...base, status: "FAILED", message: FAILED_MESSAGE, aiFailures: f.aiFailures, lockedUntil: null, doneAt: d.now() });
    else r = await d.store.updateIf(id, ["WRITING"], { ...base, aiFailures: f.aiFailures, lockedUntil: f.retryAt });
    if (r && f.notice) await d.notify(f.notice).catch(() => undefined);
  } finally {
    clearInterval(beat);
    if (reg.get(id) === ctl) reg.delete(id);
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
