type Env = Record<string, string | undefined>;

/** Нэг заалтын үнэгүй шалгалт. AI зардалтай тул өдрийн хязгаартай (нийт, нэг хаяг) */
export interface ClauseConfig {
  /** ZAALT_ENABLED=0 — хуудас, линкүүд бүгд нуугдана */
  enabled: boolean;
  /** ZAALT_DAILY — нэг өдөрт бүх хүнд нийт хэдэн удаа */
  dailyCap: number;
  /** ZAALT_MODEL — өгөөгүй бол гэрээ шалгагчийн загвар */
  model: string | null;
}

export const DEFAULT_DAILY = 20;
/** Нэг хаягаас өдөрт */
export const PER_IP = 3;

export function clauseConfig(env: Env = process.env): ClauseConfig {
  const cap = env.ZAALT_DAILY?.trim() ?? "";
  return {
    enabled: env.ZAALT_ENABLED?.trim() !== "0",
    dailyCap: /^\d{1,4}$/.test(cap) ? Number(cap) : DEFAULT_DAILY,
    model: env.ZAALT_MODEL?.trim() || null,
  };
}
