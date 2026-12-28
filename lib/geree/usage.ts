import type { Usage } from "@/lib/geree/types";

/**
 * AI-ийн токен, өртөг (гэрээ шалгагч, гомдол бичих хоёул). Зөвхөн админд харагдана —
 * хэрэглэгчийн хуудсанд хэзээ ч явуулахгүй (toView-д ороогүй).
 *
 * Үнэ: https://platform.claude.com/docs/en/about-claude/pricing — 2026-12-23-нд шалгасан.
 * Загвар солих (GEREE_MODEL, GOMDOL_MODEL) бол энд үнэ нь байгаа эсэхийг шалгана: байхгүй бол
 * админд өртөг «—» гэж гарна (тоо зохиохгүй).
 */
interface ModelPrice {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
}

/** $ / сая токен. cacheWrite — 5 минутын кэш (кодод зөвхөн үүнийг хэрэглэдэг) */
const OPUS: ModelPrice = { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 };
const SONNET: ModelPrice = { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 };
/** 100 мянга хүртэл токентой хүсэлтэд; AI чатын сонголт үүнээс хэтрэхгүй. Үнэ — 2026-12-28 */
const HAIKU: ModelPrice = { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 };
/** Нөөц загварууд (lib/geree/ai.ts → FALLBACK_MODELS) */
const OPUS_PREV: ModelPrice = { input: 5, output: 25, cacheWrite: 6.25, cacheRead: 0.5 };
const PRICES = new Map<string, ModelPrice>([
  ["claude-opus-5", OPUS_PREV],
  ["claude-opus-4-8", OPUS_PREV],
  ["claude-opus-5-5", OPUS],
  ["claude-opus-5-6", OPUS],
  ["claude-sonnet-5-5", SONNET],
  ["claude-sonnet-5-6", SONNET],
  ["claude-haiku-5-5", HAIKU],
]);

const MTOK = 1_000_000;

export interface CallTokens {
  /** Кэшгүй оролт */
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
}

/** Нэг дуудлагын өртөг ($). Үнэ нь мэдэгдэхгүй загвар → undefined */
export function callCostUsd(model: string, t: CallTokens): number | undefined {
  const p = PRICES.get(model);
  if (!p) return undefined;
  return (t.input * p.input + t.output * p.output + t.cacheWrite * p.cacheWrite + t.cacheRead * p.cacheRead) / MTOK;
}

export const ZERO_USAGE: Usage = { inputTokens: 0, outputTokens: 0 };

const isEmpty = (u: Usage) => u.inputTokens === 0 && u.outputTokens === 0;
/** Токен зарцуулаагүй бол 0; токентой атлаа өртөг нь хадгалагдаагүй бол мэдэгдэхгүй */
const knownCost = (u: Usage) => u.costUsd ?? (isEmpty(u) ? 0 : undefined);

/** Нэг талынх нь өртөг мэдэгдэхгүй бол нийлбэрт өртөг бичихгүй — дутуу дүн бүтэн мэт харагдана */
export function addUsage(a: Usage, b: Usage): Usage {
  const sum: Usage = { inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens };
  const x = knownCost(a);
  const y = knownCost(b);
  return x === undefined || y === undefined || isEmpty(sum) ? sum : { ...sum, costUsd: x + y };
}

export interface AiCost {
  usd: number;
  /** false — хуучин бүртгэл: токеноос тооцсон (кэшийн зөрүү ороогүй) */
  exact: boolean;
}

/** Захиалгын AI зардал. `model` — зөвхөн өртөг нь хадгалагдаагүй хуучин бүртгэлийг тооцоход */
export function aiCost(usage: Usage | null, model: string): AiCost | null {
  if (!usage || isEmpty(usage)) return null;
  if (usage.costUsd !== undefined) return { usd: usage.costUsd, exact: true };
  const usd = callCostUsd(model, { input: usage.inputTokens, output: usage.outputTokens, cacheWrite: 0, cacheRead: 0 });
  return usd === undefined ? null : { usd, exact: false };
}

/** Монголбанкны албан ханш, 2026-12-22. Шинэчлэх бол USD_MNT_RATE */
export const DEFAULT_USD_MNT = 3625.47;

export function usdMntRate(env: Record<string, string | undefined> = process.env): number {
  const v = env.USD_MNT_RATE?.trim();
  const n = v && /^\d+(\.\d+)?$/.test(v) ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_USD_MNT;
}
