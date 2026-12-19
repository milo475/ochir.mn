import { getStats } from "@/lib/stats/deps";
import { clientIp, createDailyCap, createLimiter, handleHit } from "@/lib/stats/hit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const limiter = createLimiter(60, 60_000);
/** Нэг хаяг нэг өдөрт нэг хуудас/алхмыг 30 хүртэл */
const cap = createDailyCap(30);

/**
 * Хэмжилт: хуудас нээсэн, үйлчилгээ эхэлсэн (navigator.sendBeacon). Өдрийн нийлбэрт л нэмнэ —
 * IP, cookie хадгалахгүй, логлохгүй (хязгаарлалтад зөвхөн санах ойд, hash-аар). Хариу үргэлж 204.
 */
export async function POST(req: Request) {
  const body = await req.text().catch(() => "");
  await handleHit({ body, ua: req.headers.get("user-agent"), ip: clientIp(req.headers), now: new Date() }, { stats: getStats(), limiter, cap }).catch(() => false);
  return new Response(null, { status: 204 });
}
