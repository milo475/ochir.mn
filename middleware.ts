import { NextResponse, type NextRequest } from "next/server";
import { movedTo } from "@/lib/moved";

/**
 * Үндсэн домэйн (12/12): www болон хуучин Railway хаягаар орсон хуудсыг
 * ochirservice.com руу 308-аар шилжүүлнэ — нэг хаяг (SEO, мэндчилгээний
 * CORS нэг origin). Зөвхөн хуудас үзэх GET/HEAD; /api, /_next-ийг хөндөхгүй
 * (нээлттэй байсан хуудасны захиалга, файлууд эвдрэхгүй).
 * 12/19: хасагдсан хүргэлтийн хуудсууд хүргэлтийн сайт руу, «Танд юу тохиолдов?» нүүр рүү (lib/moved.ts).
 */
const CANONICAL_HOST = "ochirservice.com";
const MOVED_HOSTS = new Set(["www.ochirservice.com", "ochir-production.up.railway.app"]);

function requestHost(req: NextRequest) {
  const raw = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  return (raw.split(",")[0] ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}

export function middleware(req: NextRequest) {
  if (req.method !== "GET" && req.method !== "HEAD") return NextResponse.next();
  const { pathname, search } = req.nextUrl;

  if (MOVED_HOSTS.has(requestHost(req))) {
    return NextResponse.redirect(`https://${CANONICAL_HOST}${pathname}${search}`, 308);
  }

  // Location-ийг шууд (дотоод зам бол харьцангуй) — proxy-ийн ард req.url-ын host/протокол буруу байж болно
  const moved = movedTo(pathname, search);
  if (moved) return new NextResponse(null, { status: moved.status, headers: { location: moved.url } });
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|api/).*)"] };
