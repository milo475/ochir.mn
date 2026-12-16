/**
 * Гомдол бичих тохиргоо (орчны хувьсагч). Түлхүүр, adapter (DB, AI, Wire)-ийн горимыг
 * гэрээ шалгагчийн тохиргооноос (gereeConfig) авна — энд зөвхөн үнэ, нээлттэй эсэх, загвар.
 *  - GOMDOL_ENABLED=1 — олон нийтэд нээх (анхдагч хаалттай: production-д туршсаны дараа асаана)
 *  - GOMDOL_PRICE_MNT — нэг гомдлын үнэ (анхдагч 15 000₮ — тайлан + шаардлага + нэхэмжлэл, хэрэглэгчийн шийдвэр 2026-12-16;
 *    өмнө нь 10 000₮)
 *  - GOMDOL_V2=0 — олон нийтэд хуучин нэг хуудас маягт (v1) руу буцаах (анхдагч v2 — алхам алхмаар асуулт)
 *  - GOMDOL_MODEL — эсвэл GEREE_MODEL
 */
import { DEFAULT_MODEL } from "@/lib/geree/config";

export const DEFAULT_PRICE_MNT = 15000;

export interface GomdolConfig {
  priceMnt: number;
  enabled: boolean;
  model: string;
  /** Олон нийтэд алхам алхмаар асуулттай v2 (тайлан + шаардлага + нэхэмжлэл); GOMDOL_V2=0 бол v1 */
  v2: boolean;
}

type Env = Record<string, string | undefined>;

const str = (env: Env, k: string): string | null => env[k]?.trim() || null;

export function gomdolConfig(env: Env = process.env): GomdolConfig {
  const price = str(env, "GOMDOL_PRICE_MNT");
  const n = price && /^\d+$/.test(price) ? Number(price) : NaN;
  return {
    priceMnt: Number.isSafeInteger(n) && n > 0 ? n : DEFAULT_PRICE_MNT,
    enabled: str(env, "GOMDOL_ENABLED") === "1",
    model: str(env, "GOMDOL_MODEL") ?? str(env, "GEREE_MODEL") ?? DEFAULT_MODEL,
    v2: str(env, "GOMDOL_V2") !== "0",
  };
}
