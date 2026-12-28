import { AiOutputError } from "@/lib/geree/ai";
import { orderNo } from "@/lib/order-no";

/**
 * «Төлсөн хүн бичгээ заавал авна» дүрэм (2026-12-23) — гэрээ шалгагч, гомдол бичих хоёул:
 *  - Түр саатал (Anthropic, сүлжээ, хуулийн сан) бол бичиг гартал өөрөө дахин оролдоно. Энэ нь мөнгө зарцуулдаггүй.
 *  - AI-ийн хариу ашиглах боломжгүй бол оролдлого бүр мөнгөтэй тул тоо хязгаартай — дараа нь эзэн шийднэ (FAILED).
 *  - Зураг уншигдаагүй, мэдээлэл дутуу бол захиалга нээлттэй хэвээр: хэрэглэгч дахин илгээнэ, төлбөр дахин авахгүй.
 *  - Бичиг гарсан захиалгын төлбөрийг буцаахгүй; бичиг гараагүй бол л «Буцаасан» гэж тэмдэглэнэ.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Ажлын түрээс: процесс унавал ийм хугацааны дараа өөр процесс үргэлжлүүлнэ. Ажиллаж байхдаа HEARTBEAT_MS тутам сунгана */
export const LEASE_MS = 3 * MINUTE;
export const HEARTBEAT_MS = 45_000;
/** AI-ийн ашиглах боломжгүй хариу — нэг захиалгад ийм олон удаа болбол зогсоно */
export const MAX_AI_FAILURES = 5;
/** Хэрэглэгч үнэгүй дахин илгээх (зураг, мэдээлэл) дээд тоо — зориуд AI-ийн зардал гаргахаас хамгаална */
export const MAX_RESUBMITS = 10;
/** Ийм олон удаа амжилтгүй болмогц эзэнд мэдэгдэнэ */
export const ALERT_AT = 3;
/** Хугацаа дууссан захиалгын төлбөрийг үүссэнээс хойш ийм хугацаанд ажиглана */
export const PAY_WATCH_MS = 7 * 24 * HOUR;
/** Дэвсгэр шалгалт нэг дор ийм олон ажил л явуулна (сэргэсний дараа AI-г дарахгүй) */
export const MAX_PARALLEL = 4;
/** Нэг дэвсгэр шалгалт Wire-аас асуухад зарцуулах дээд хугацаа */
export const PAY_POLL_BUDGET_MS = 40_000;

const DELAYS_MIN = [1, 2, 5, 10, 20, 30];

/** `attempts` дахь оролдлогын дараа дахин оролдох хүртэл */
export const retryDelayMs = (attempts: number): number => DELAYS_MIN[Math.min(Math.max(attempts, 1), DELAYS_MIN.length) - 1]! * MINUTE;

const statusOf = (e: unknown): number | null => {
  const s = e instanceof Error ? (e as { status?: unknown }).status : undefined;
  return typeof s === "number" ? s : null;
};

/** Anthropic-ийн түлхүүр, үлдэгдэл, зарцуулалтын хязгаар — хүлээгээд засрахгүй, эзэн шийднэ */
export function isAccountProblem(e: unknown): boolean {
  const s = statusOf(e);
  if (s === 401 || s === 402 || s === 403) return true;
  return s === 400 && e instanceof Error && /credit balance|usage limit|spend limit/i.test(e.message);
}

/** `error`: Anthropic-ийн данстай холбоотой (админд юу хийхийг хэлнэ — lib/admin/attention.ts) */
export const ACCOUNT_ERROR = "AnthropicAccount";

/** Түлхүүргүй үед: AI-ийн буруу хариу биш тул захиалгыг зогсоохгүй, түлхүүр ормогц үргэлжилнэ */
export const missingKeyError = (): Error => Object.assign(new Error("ANTHROPIC_API_KEY"), { name: ACCOUNT_ERROR, status: 401 });

/** Файл өөрөө уншигдахааргүй (эвдэрсэн зураг, хэт том PDF) — хүлээгээд нэмэргүй, хэрэглэгч дахин оруулна */
export function isFileProblem(e: unknown): boolean {
  const s = statusOf(e);
  return s === 413 || (s === 400 && !isAccountProblem(e) && e instanceof Error && /image|pdf|document/i.test(e.message));
}

export interface Failure {
  error: string;
  aiFailures: number;
  /** Автоматаар дахин оролдохгүй — эзэн шийднэ */
  stop: boolean;
  retryAt: Date;
  /** Эзэнд илгээх мэдэгдэл (энэ удаад хэрэггүй бол null). Агуулга, хүний мэдээлэл орохгүй */
  notice: string | null;
}

/** Ажил амжилтгүй болоход юу хийх: хэзээ дахин оролдох, хэзээ зогсоох, эзэнд хэзээ мэдэгдэх */
export function onFailure(c: { id: string; attempts: number; aiFailures: number }, service: string, e: unknown, now: Date): Failure {
  const error = isAccountProblem(e) ? `${ACCOUNT_ERROR} ${statusOf(e)}` : errLabel(e);
  const aiFailures = c.aiFailures + (e instanceof AiOutputError ? 1 : 0);
  const stop = aiFailures >= MAX_AI_FAILURES;
  const what = `${service} ${orderNo(c.id)}`;
  let notice: string | null = null;
  if (stop) notice = `⚠️ ${what}: амжилтгүй (${error}). Админ хуудасны «Анхаарах» хэсгээс дахин ажиллуулна уу`;
  else if (isAccountProblem(e)) {
    if (c.attempts === 1 || c.attempts === ALERT_AT) notice = `🔑 ${what} хүлээгдэж байна: Anthropic-ийн түлхүүр, үлдэгдлээ шалгана уу (${error})`;
  } else if (c.attempts === ALERT_AT) notice = `⏳ ${what}: ${ALERT_AT} удаа амжилтгүй, өөрөө дахин оролдсоор байна (${error})`;
  return { error, aiFailures, stop, retryAt: new Date(now.getTime() + retryDelayMs(c.attempts)), notice };
}

/** Нэрээрээ танигдах дотоод алдаа */
export const jobError = (name: string): Error => Object.assign(new Error(name), { name });

/** Алдааны товч нэр — алдааны мессежид хүний мэдээлэл орж болзошгүй тул оруулахгүй */
export function errLabel(e: unknown): string {
  if (e instanceof AiOutputError) return `${e.name}: ${e.message}`.slice(0, 200);
  if (e instanceof Error) {
    const s = statusOf(e);
    return `${e.name}${s === null ? "" : ` ${s}`}`.slice(0, 200);
  }
  return "Error";
}

interface Payable {
  createdAt: Date;
  wireCheckedAt: Date | null;
}

/** Төлөгдсөн эсэхийг дэвсгэрт дахин асуух цаг болсон уу */
export function payCheckDue(c: Payable, now: Date): boolean {
  if (!c.wireCheckedAt) return true;
  const age = now.getTime() - c.createdAt.getTime();
  const every = age < HOUR ? MINUTE : age < 24 * HOUR ? 10 * MINUTE : HOUR;
  // Дэвсгэр шалгалтын цаг хэдэн секундээр хазайхад нэг ээлж алгасахгүй
  return now.getTime() - c.wireCheckedAt.getTime() >= every - (every === MINUTE ? 0 : 5_000);
}

interface Order {
  status: string;
  paidAt: Date | null;
  deliveredAt: Date | null;
  refundedAt: Date | null;
  test: boolean;
}

export const isDelivered = (c: Pick<Order, "status" | "deliveredAt">): boolean => c.deliveredAt !== null || c.status === "DONE";

/** «Буцаасан» гэж тэмдэглэж болох эсэх — бичиг гарсан бол үгүй */
export const isRefundable = (c: Order): boolean => !c.test && c.paidAt !== null && c.refundedAt === null && !isDelivered(c);

/** Төлсөн, бичгээ аваагүй, мөнгөө буцааж аваагүй — алга болгож болохгүй захиалга */
export const isOwed = isRefundable;

/** Линкээ алдсан хүнд шинийг гаргаж болох эсэх: төлсөн, мөнгөө буцааж аваагүй, бичиг нь устаагүй */
export const canReissue = (c: Pick<Order, "status" | "paidAt" | "refundedAt">): boolean => c.paidAt !== null && c.refundedAt === null && c.status !== "DELETED";

/** Нягтлагч (хоёр дахь AI) ийм олон оролдлогод хүрэхгүй бол түүнгүйгээр, эргэлзээтэй зүйлийг хасаад өгнө (~1 цаг) */
export const REVIEW_PATIENCE = 6;

/** Бэлэн бичгийг дахин бичихэд ийм олон удаа түр саатвал өмнөх бичгийг буцааж харуулна (~40 минут) */
export const REWRITE_PATIENCE = 6;

export const FAILED_MESSAGE =
  "Уучлаарай, бичгийг тань бэлдэх явцад саад гарлаа. Бид мэдэгдлийг нь авсан, шалгаад үргэлжлүүлнэ. Бичиг гарах боломжгүй бол төлбөрийг тань буцаана.";
/** Үнэгүй дахин илгээх тоо дууссан */
export const TOO_MANY_MESSAGE = "Уучлаарай, хэд хэдэн удаа оролдоод бүтсэнгүй. Захиалгын дугаараа хэлээд бидэнтэй холбогдоорой — хамт шийдье.";

/** Багцаас эхлүүлсэн бичигт: мөнгө биш, бичгийг нь багцад буцаана */
export const PASS_BACK_MESSAGE = "Уучлаарай, бичгийг тань гаргаж чадсангүй. Багцад тань нэг бичгийг буцааж нэмсэн.";
const PASS_FAILED_MESSAGE = FAILED_MESSAGE.replace("төлбөрийг тань буцаана", "багцад тань буцааж нэмнэ");
/** Багцаас эхлүүлсэн хүнд төлбөр буцаах тухай хэлэхгүй */
export const orderMessage = (c: { passId: string | null; message: string | null }): string | null => (c.passId && c.message === FAILED_MESSAGE ? PASS_FAILED_MESSAGE : c.message);
export const REFUNDED_MESSAGE = "Уучлаарай, бичгийг тань гаргаж чадсангүй. Төлбөрийг тань буцаасан.";
