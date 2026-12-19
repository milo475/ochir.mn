import { bumpSafe, isClientKey, type StatsStore } from "@/lib/stats/stats";

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|wget|python|axios|node-fetch|go-http/i;

/** Robot, скрипт (эсвэл User-Agent-гүй) хүсэлт */
export function isBot(ua: string | null): boolean {
  return !ua?.trim() || BOT.test(ua);
}

export interface Limiter {
  allow(ip: string, nowMs: number): boolean;
}

/** IP бүрт `windowMs`-д `max` хүртэл. IP-г зөвхөн санах ойд түр (хадгалахгүй, логлохгүй). */
export function createLimiter(max: number, windowMs: number): Limiter {
  const seen = new Map<string, { start: number; n: number }>();
  return {
    allow(ip, nowMs) {
      if (seen.size > 10_000) seen.clear();
      const w = seen.get(ip);
      if (!w || nowMs - w.start >= windowMs) {
        seen.set(ip, { start: nowMs, n: 1 });
        return true;
      }
      w.n += 1;
      return w.n <= max;
    },
  };
}

const MAX_BODY = 200;

/** Хөтчийн илгээсэн «нээсэн/эхэлсэн»-ийг тоолно; тоолсон бол true. Хэзээ ч throw хийхгүй. */
export async function handleHit(
  i: { body: string; ua: string | null; ip: string | null; now: Date },
  deps: { stats: StatsStore; limiter: Limiter },
): Promise<boolean> {
  if (i.body.length > MAX_BODY || isBot(i.ua)) return false;
  let k: unknown;
  try {
    k = (JSON.parse(i.body) as { k?: unknown } | null)?.k;
  } catch {
    return false;
  }
  if (!isClientKey(k)) return false;
  if (!deps.limiter.allow(i.ip ?? "?", i.now.getTime())) return false;
  await bumpSafe(deps.stats, k, i.now);
  return true;
}
