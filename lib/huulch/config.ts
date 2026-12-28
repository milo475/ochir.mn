/**
 * Хуульчаар хянуулах (нэмэлт төлбөртэй). Хариуг AI биш, хүн — эрхтэй хуульч бичнэ. Анхдагч хаалттай.
 *  - LAWYER_ENABLED=1 — нээх. Нээсний дараа түр хаах бол устгахгүй, 0 болгоно (нөхцөл, нууцлалын хэсэг үлдэнэ)
 *  - LAWYER_NAME — хэрэглэгчид харагдах нэр; LAWYER_PRICE_MNT — нэг хяналтын үнэ
 *  - LAWYER_HOURS — төлснөөс хойш ийм цагт хариулна гэж амлана
 *  - LAWYER_PASSWORD — /huulch хуудасны нууц үг (админаас өөр, 12+ тэмдэгт)
 *  - LAWYER_WEBHOOK_URL — (заавал биш) хуульчийн Telegram
 * Нэр, үнэ, цаг, нууц үгийн аль нэг нь дутуу бол нээгдэхгүй: хэрэглэгчид зохиосон амлалт харуулахгүй.
 */
export interface LawyerConfig {
  open: boolean;
  /** Нэг удаа ч гэсэн нээсэн */
  launched: boolean;
  name: string;
  priceMnt: number;
  hours: number;
  /** Нээхэд дутуу байгаа тохиргооны нэрс */
  missing: string[];
}

export const MIN_PASSWORD = 12;

type Env = Record<string, string | undefined>;
const int = (v: string | undefined): number => (v && /^\d+$/.test(v.trim()) ? Number(v.trim()) : 0);

/** Админы нууц үгтэй ижил бол хүлээж авахгүй: хуульч админд орох ёсгүй */
export function lawyerPassword(env: Env = process.env): string | null {
  const p = env.LAWYER_PASSWORD ?? "";
  return p.length >= MIN_PASSWORD && p !== env.ADMIN_PASSWORD ? p : null;
}

export function lawyerConfig(env: Env = process.env): LawyerConfig {
  const flag = env.LAWYER_ENABLED?.trim() || null;
  const name = env.LAWYER_NAME?.trim() ?? "";
  const [priceMnt, hours] = [int(env.LAWYER_PRICE_MNT), int(env.LAWYER_HOURS)];
  const missing = [
    ...(name ? [] : ["LAWYER_NAME"]),
    ...(priceMnt > 0 ? [] : ["LAWYER_PRICE_MNT"]),
    ...(hours > 0 ? [] : ["LAWYER_HOURS"]),
    ...(lawyerPassword(env) ? [] : ["LAWYER_PASSWORD"]),
  ];
  return { open: flag === "1" && !missing.length, launched: flag !== null, name, priceMnt, hours, missing };
}
