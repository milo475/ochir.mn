import { cookies } from "next/headers";
import { faqCategories } from "@/data/faq";
import { OWNER_COOKIE } from "@/lib/auth";
import { getStats } from "@/lib/stats/deps";
import { clientIp, createHitDeps, handleHit } from "@/lib/stats/hit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Үйлчилгээний хуудсууд «Гэрээ бичүүлэх» хаалттай үед ч бүх асуултаас харуулж болох тул бүтэн жагсаалтаар шалгана */
const FAQ = faqCategories(true);
const deps = createHitDeps(getStats(), () => FAQ);

/**
 * Хэмжилт (navigator.sendBeacon). Өдрийн нийлбэрт л нэмнэ — IP, cookie хадгалахгүй, логлохгүй (хязгаарлалтад
 * зөвхөн санах ойд, hash-аар). Админаар нэвтэрсэн төхөөрөмж тоологдохгүй. Хариу үргэлж 204.
 */
export async function POST(req: Request) {
  const body = await req.text().catch(() => "");
  if (!(await cookies()).has(OWNER_COOKIE)) {
    await handleHit({ body, ua: req.headers.get("user-agent"), ip: clientIp(req.headers), now: new Date() }, deps);
  }
  return new Response(null, { status: 204 });
}
