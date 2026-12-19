import { getStats } from "@/lib/stats/deps";
import { createLimiter, handleHit } from "@/lib/stats/hit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const limiter = createLimiter(60, 60_000);

/**
 * Хэмжилт: хуудас нээсэн, үйлчилгээ эхэлсэн (navigator.sendBeacon). Өдрийн нийлбэрт л нэмнэ —
 * IP, cookie хадгалахгүй, логлохгүй. Хариу үргэлж 204.
 */
export async function POST(req: Request) {
  const body = await req.text().catch(() => "");
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || null;
  await handleHit({ body, ua: req.headers.get("user-agent"), ip, now: new Date() }, { stats: getStats(), limiter }).catch(() => false);
  return new Response(null, { status: 204 });
}
