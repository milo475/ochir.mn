import "server-only";

/**
 * Админы нууц үгийг таахаас хамгаална. Оролдлогыг нууц үг шалгахаас ӨМНӨ тоолно — зэрэг явуулсан хүсэлт тойрохгүй.
 * - хаяг (IP) тус бүр: 15 минутад 5 удаа. Хаягийг хуурамчаар бичиж болдог тул энэ ганцаараа хангалтгүй;
 * - танихгүй бүх хүн нийлээд: 15 минутад 30 удаа;
 * - эзний урьд нэвтэрсэн төхөөрөмж (lib/auth.ts → knownDevice) өөрийн 5 оролдлоготой: халдлага эзнийг түгжихгүй.
 * Админ, хуульчийн хуудас тус тусын тоолууртай: нэгийг нь таах гэсэн оролдлого нөгөөг нь түгжихгүй.
 * Санах ойд хадгална: сайт нэг серверээр ажилладаг, дахин асахад тоо шинээр эхэлнэ.
 */
const WINDOW_MS = 15 * 60_000;
const PER_KEY = 5;
const PER_STRANGERS = 30;
const NOTICE_EVERY_MS = 60 * 60_000;

const STRANGERS = "all";
export type Visitor = { device: string | null; ip: string };
export type Attempt = { ok: true } | { ok: false; waitMs: number; notice: boolean };

const keyOf = (v: Visitor) => (v.device ? `d:${v.device}` : `ip:${v.ip}`);

export function loginLimit() {
  const tries = new Map<string, number[]>();
  let noticedAt = Number.NEGATIVE_INFINITY;

  function recent(key: string, now: number): number[] {
    const list = (tries.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    if (list.length) tries.set(key, list);
    else tries.delete(key);
    return list;
  }

  /** Нэг оролдлого авна. Хэтэрсэн бол хэдийг хүлээхийг хэлнэ; `notice` нь цагт нэг л удаа true */
  function takeAttempt(v: Visitor, now: number): Attempt {
    for (const key of [...tries.keys()]) recent(key, now);
    const limits: [string, number][] = v.device ? [[keyOf(v), PER_KEY]] : [[keyOf(v), PER_KEY], [STRANGERS, PER_STRANGERS]];
    const waitMs = Math.max(0, ...limits.map(([key, max]) => {
      const list = recent(key, now);
      return list.length >= max ? list[0]! + WINDOW_MS - now : 0;
    }));
    if (waitMs > 0) {
      const notice = now - noticedAt >= NOTICE_EVERY_MS;
      if (notice) noticedAt = now;
      return { ok: false, waitMs, notice };
    }
    for (const [key] of limits) tries.set(key, [...recent(key, now), now]);
    return { ok: true };
  }

  /** Зөв нэвтэрсэн: өмнөх алдааг нь мартана */
  function forgetAttempts(v: Visitor): void {
    tries.delete(keyOf(v));
  }

  return { takeAttempt, forgetAttempts };
}

export const { takeAttempt, forgetAttempts } = loginLimit();
export const lawyerLimit = loginLimit();
