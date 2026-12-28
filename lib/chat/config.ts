type Env = Record<string, string | undefined>;

/** AI-аас асуух. Үнэгүй, AI зардалтай тул өдрийн хязгаартай (нийт, нэг хүн) */
export interface ChatConfig {
  /** CHAT_ENABLED=0 — хуудас, линкүүд бүгд нуугдана */
  enabled: boolean;
  /** CHAT_DAILY — нэг өдөрт бүх хүнд нийт хэдэн асуулт */
  dailyCap: number;
  /** CHAT_MODEL — өгөөгүй бол гэрээ шалгагчийн загвар */
  model: string | null;
}

export const DEFAULT_DAILY = 40;
/** Нэг хүнээс өдөрт: бүртгэлгүй (хаягаар), нэвтэрсэн */
export const PER_GUEST = 3;
export const PER_ACCOUNT = 20;

export function chatConfig(env: Env = process.env): ChatConfig {
  const cap = env.CHAT_DAILY?.trim() ?? "";
  return {
    enabled: env.CHAT_ENABLED?.trim() !== "0",
    dailyCap: /^\d{1,4}$/.test(cap) ? Number(cap) : DEFAULT_DAILY,
    model: env.CHAT_MODEL?.trim() || null,
  };
}
