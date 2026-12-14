/**
 * Гэрээ шалгагчийн тохиргоо (орчны хувьсагч). Нууц түлхүүрүүдийг хэрэглэгч
 * Railway-д өөрөө оруулна — энд зөвхөн уншина, хэзээ ч log-д бичихгүй.
 *
 * Хуурамч adapter-ууд (memory DB, fake AI, fake Wire) зөвхөн локал
 * туршилтад: GEREE_DEV_FAKES=1 + тус бүрийн хувьсагч. Production-д тавихгүй.
 */

export const DEFAULT_PRICE_MNT = 15000;
export const DEFAULT_MODEL = "claude-opus-5-5";

export interface GereeConfig {
  priceMnt: number;
  model: string;
  anthropicKey: string | null;
  wireKey: string | null;
  wireBaseUrl: string | null;
  allowedOperators: string[] | null;
  store: "prisma" | "memory";
  ai: "anthropic" | "fake";
  wire: "real" | "fake";
}

type Env = Record<string, string | undefined>;

const str = (env: Env, k: string): string | null => env[k]?.trim() || null;

function positiveInt(v: string | null, fallback: number): number {
  if (!v || !/^\d+$/.test(v)) return fallback;
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

export function gereeConfig(env: Env = process.env): GereeConfig {
  const fakes = str(env, "GEREE_DEV_FAKES") === "1";
  const ops = (str(env, "WIRE_ALLOWED_OPERATORS") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    priceMnt: positiveInt(str(env, "GEREE_PRICE_MNT"), DEFAULT_PRICE_MNT),
    model: str(env, "GEREE_MODEL") ?? DEFAULT_MODEL,
    anthropicKey: str(env, "ANTHROPIC_API_KEY"),
    wireKey: str(env, "WIRE_API_KEY"),
    wireBaseUrl: str(env, "WIRE_BASE_URL")?.replace(/\/+$/, "") ?? null,
    allowedOperators: ops.length ? ops : null,
    store: fakes && str(env, "GEREE_STORE") === "memory" ? "memory" : "prisma",
    ai: fakes && str(env, "GEREE_AI") === "fake" ? "fake" : "anthropic",
    wire: fakes && str(env, "GEREE_WIRE") === "fake" ? "fake" : "real",
  };
}
