type Env = Record<string, string | undefined>;

/** AI чат. Үнэгүй, AI зардалтай тул өдрийн хязгаартай (нийт, нэг хүн) */
export interface ChatConfig {
  /** CHAT_ENABLED=0 — хуудас, линкүүд бүгд нуугдана */
  enabled: boolean;
  /** CHAT_DAILY — нэг өдөрт бүх хүнд нийт хэдэн хуулийн асуулт */
  dailyCap: number;
  /** CHAT_MODEL — өгөөгүй бол гэрээ шалгагчийн загвар */
  model: string | null;
}

export const DEFAULT_DAILY = 40;
/** Хуулийн асуулт, нэг хүнээс өдөрт: бүртгэлгүй (хаягаар), нэвтэрсэн */
export const PER_GUEST = 3;
export const PER_ACCOUNT = 20;
/** Бүх мессеж (мэндчилгээ, хуулиас өөр сэдэв орно): хямд загвар хариулдаг тул илүү өгөөмөр */
export const TALK_GUEST = 30;
export const TALK_ACCOUNT = 100;
export const TALK_DAILY = 300;

export function chatConfig(env: Env = process.env): ChatConfig {
  const cap = env.CHAT_DAILY?.trim() ?? "";
  return {
    enabled: env.CHAT_ENABLED?.trim() !== "0",
    dailyCap: /^\d{1,4}$/.test(cap) ? Number(cap) : DEFAULT_DAILY,
    model: env.CHAT_MODEL?.trim() || null,
  };
}
