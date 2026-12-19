import { createHash, randomBytes } from "node:crypto";
import { bumpSafe, isClientKey, statDay, type StatKey, type StatsStore } from "@/lib/stats/stats";

/**
 * Robot, скрипт, headless хөтөч (эсвэл User-Agent-гүй). «bot» гэсэн үг дангаараа биш, robot-ын хэлбэрээр
 * («Googlebot/2.1», «Bytespider;», «(+https://…)») — нэрэндээ «bot» гэсэн утас (CUBOT г.м.) тоологдоно.
 */
const BOT =
  /(?:bot|spider|crawler)(?:\/|;|\)|$)|\+https?:\/\/|\bheadless|lighthouse|pagespeed|facebookexternalhit|\bcurl\/|\bwget\/|python-|aiohttp|axios\/|node-fetch|go-http-client|okhttp|\bjava\/|phantomjs|selenium|puppeteer|playwright/i;

export function isBot(ua: string | null): boolean {
  return !ua?.trim() || BOT.test(ua);
}

/**
 * Хэрэглэгчийн IP — зөвхөн X-Real-IP: Railway-ийн edge хүсэлт бүрт дарж бичдэг тул хуурамчаар илгээж
 * болохгүй. X-Forwarded-For, CF-Connecting-IP-д итгэхгүй (Railway-ийн домэйноор шууд хандвал хуурамч байж болно).
 */
export function clientIp(h: { get(name: string): string | null }): string | null {
  return h.get("x-real-ip")?.trim() || null;
}

function expandV6(ip: string): string[] | null {
  const [head, tail, ...rest] = ip.split("::");
  if (rest.length) return null;
  const a = head ? head.split(":") : [];
  const b = tail !== undefined ? (tail ? tail.split(":") : []) : null;
  const parts = b === null ? a : [...a, ...Array(8 - a.length - b.length).fill("0"), ...b];
  return parts.length === 8 && parts.every((p) => /^[0-9a-f]{1,4}$/i.test(p)) ? parts.map((p) => p.toLowerCase().replace(/^0+(?=.)/, "")) : null;
}

/**
 * Хязгаарлалтын түлхүүр: IPv4 хэвээр; IPv6 нь /64 сүлжээгээр (нэг хэрэглэгч хаягаа солих боломжтой хүрээ);
 * IPv4-mapped IPv6 → IPv4; мэдэгдэхгүй → «?».
 */
export function ipKey(ip: string | null): string {
  if (!ip) return "?";
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mapped) return mapped[1]!;
  if (!ip.includes(":")) return ip;
  const v6 = expandV6(ip);
  return v6 ? `${v6.slice(0, 4).join(":")}::/64` : ip;
}

/** IP-г санах ойд ч түүхий хэлбэрээр барихгүй — процесс бүрийн санамсаргүй давстай hash */
const SALT = randomBytes(16).toString("hex");
const idOf = (ip: string | null) => createHash("sha256").update(`${SALT}|${ipKey(ip)}`).digest("base64url").slice(0, 16);

export interface Limiter {
  allow(id: string, nowMs: number): boolean;
}

/** Хаяг бүрт `windowMs`-д `max` хүртэл (зөвхөн санах ойд, хадгалахгүй, логлохгүй) */
export function createLimiter(max: number, windowMs: number): Limiter {
  const seen = new Map<string, { start: number; n: number }>();
  return {
    allow(id, nowMs) {
      if (seen.size > 10_000) seen.clear();
      const w = seen.get(id);
      if (!w || nowMs - w.start >= windowMs) {
        seen.set(id, { start: nowMs, n: 1 });
        return true;
      }
      w.n += 1;
      return w.n <= max;
    },
  };
}

export interface DailyCap {
  allow(id: string, day: string, key: StatKey): boolean;
}

/** Нэг хаяг нэг өдөрт нэг түлхүүрийг `max` хүртэл тоолуулна — зориуд хөөрөгдөхийг хязгаарлана (санах ойд, өдөр солигдоход цэвэрлэнэ) */
export function createDailyCap(max: number): DailyCap {
  let current = "";
  const n = new Map<string, number>();
  return {
    allow(id, day, key) {
      if (day !== current || n.size > 100_000) {
        n.clear();
        current = day;
      }
      const k = `${id}|${key}`;
      const c = (n.get(k) ?? 0) + 1;
      n.set(k, c);
      return c <= max;
    },
  };
}

const MAX_BODY = 200;

/** Хөтчийн илгээсэн «нээсэн/эхэлсэн»-ийг тоолно; тоолсон бол true. Хэзээ ч throw хийхгүй. */
export async function handleHit(
  i: { body: string; ua: string | null; ip: string | null; now: Date },
  deps: { stats: StatsStore; limiter: Limiter; cap: DailyCap },
): Promise<boolean> {
  if (i.body.length > MAX_BODY || isBot(i.ua)) return false;
  let k: unknown;
  try {
    k = (JSON.parse(i.body) as { k?: unknown } | null)?.k;
  } catch {
    return false;
  }
  if (!isClientKey(k)) return false;
  const id = idOf(i.ip);
  if (!deps.limiter.allow(id, i.now.getTime())) return false;
  if (!deps.cap.allow(id, statDay(i.now), k)) return false;
  await bumpSafe(deps.stats, k, i.now);
  return true;
}
