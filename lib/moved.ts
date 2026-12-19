import { DELIVERY_SITE_URL } from "@/lib/site";

/**
 * Хасагдсан хуудсуудын шилжүүлэлт (2026-12-19, «нэг сайт — нэг зүйл»): ochirservice.com зөвхөн «Хувь хүнд».
 * Хүргэлт тусдаа сайт руу шилжсэн — хуучин линк (FB пост, AI туслах, app.ochirservice.com) яг тэр зам руу,
 * query-тэй нь. 307 (түр) — хүргэлтийн сайтын домэйн солигдоход браузерт хуучин хаяг хадгалагдаж үлдэхгүй.
 * Вэб & AI-ийн хуудсууд (/services/web, /system, /automation) энд байхгүй тул 404.
 */
const DELIVERY_PATHS = new Set(["/services/delivery", "/services/fleet", "/services/subscription", "/pricing", "/order", "/order/success"]);

export function movedTo(pathname: string, search: string): { url: string; status: 307 | 308 } | null {
  if (DELIVERY_PATHS.has(pathname)) return { url: `${DELIVERY_SITE_URL}${pathname}${search}`, status: 307 };
  // «Танд юу тохиолдов?» нүүр хуудас болсон
  if (pathname === "/services/huvi-hund") return { url: `/${search}`, status: 308 };
  return null;
}
