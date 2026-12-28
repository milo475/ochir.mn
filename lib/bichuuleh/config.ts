/**
 * Гэрээ бичүүлэхийн тохиргоо. Түлхүүр, adapter-ийн горимыг гэрээ шалгагчийн тохиргооноос авна.
 *  - BICHUULEH_ENABLED=1 — олон нийтэд нээх (анхдагч хаалттай; админы туршилт үргэлж ажиллана). Нээлттэй үед л нүүр,
 *    цэс, асуулт, танилцуулга хуудсанд гарна. Нээсний дараа түр хаах бол устгахгүй, 0 болгоно: нөхцөл, нууцлалын хэсэг нь
 *    өмнө захиалсан хүмүүст хэвээр харагдана (`launched`)
 *  - BICHUULEH_PRICE_MNT — нэг гэрээний үнэ (анхдагч 15 000₮, хэрэглэгчийн шийдвэр 2026-12-28)
 *  - BICHUULEH_MODEL — эсвэл GEREE_MODEL
 */
import { DEFAULT_MODEL } from "@/lib/geree/config";

export const DEFAULT_PRICE_MNT = 15000;

export interface DraftConfig {
  priceMnt: number;
  enabled: boolean;
  /** Нэг удаа ч гэсэн нээсэн — нөхцөл, нууцлалын хэсэг харагдана */
  launched: boolean;
  model: string;
}

type Env = Record<string, string | undefined>;
const str = (env: Env, k: string): string | null => env[k]?.trim() || null;

export function draftConfig(env: Env = process.env): DraftConfig {
  const v = str(env, "BICHUULEH_PRICE_MNT");
  const n = v && /^\d+$/.test(v) ? Number(v) : NaN;
  return {
    priceMnt: Number.isSafeInteger(n) && n > 0 ? n : DEFAULT_PRICE_MNT,
    enabled: str(env, "BICHUULEH_ENABLED") === "1",
    launched: str(env, "BICHUULEH_ENABLED") !== null,
    model: str(env, "BICHUULEH_MODEL") ?? str(env, "GEREE_MODEL") ?? DEFAULT_MODEL,
  };
}
