import { accountConfig } from "@/lib/account/config";
import { chatConfig } from "@/lib/chat/config";

type Env = Record<string, string | undefined>;

/** CHAT_PASS=0 — шинээр зарахаа зогсооно. Төлсөн хүмүүсийн эрх хэвээр ажиллана */
export const passOnSale = (env: Env = process.env): boolean => env.CHAT_PASS?.trim() !== "0";

/** Эрх бүртгэлд холбогддог тул нэвтрэлт хаалттай үед зарахгүй */
export const passOpen = (env: Env = process.env): boolean => passOnSale(env) && accountConfig(env).open && chatConfig(env).enabled;
