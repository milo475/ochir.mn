import { NextResponse, type NextRequest } from "next/server";
import { contentSecurityPolicy, usesNonce } from "@/lib/csp";
import { movedTo } from "@/lib/moved";

/**
 * Үндсэн домэйн (12/12): www болон хуучин Railway хаягаар орсон хуудсыг
 * ochirservice.com руу 308-аар шилжүүлнэ — нэг хаяг (SEO, мэндчилгээний
 * CORS нэг origin). Зөвхөн хуудас үзэх GET/HEAD; /api, /_next-ийг хөндөхгүй
 * (нээлттэй байсан хуудасны захиалга, файлууд эвдрэхгүй).
 * 12/19: хасагдсан хүргэлтийн хуудсууд хүргэлтийн сайт руу, «Танд юу тохиолдов?» нүүр рүү (lib/moved.ts).
 * 12/23: хуудас бүрт Content-Security-Policy (lib/csp.ts).
 */
const CANONICAL_HOST = "ochirservice.com";
const MOVED_HOSTS = new Set(["www.ochirservice.com", "ochir-production.up.railway.app"]);

function requestHost(req: NextRequest) {
  const raw = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  return (raw.split(",")[0] ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}

/** Next нь хүсэлтийн CSP толгойноос nonce-ийг уншиж өөрийн скриптүүдэд тавьдаг тул хүсэлт, хариу хоёуланд */
function withCsp(req: NextRequest) {
  const nonce = usesNonce(req.nextUrl.pathname) ? btoa(crypto.randomUUID()) : null;
  const csp = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
  const headers = new Headers(req.headers);
  headers.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export function middleware(req: NextRequest) {
  if (req.method !== "GET" && req.method !== "HEAD") return withCsp(req);
  const { pathname, search } = req.nextUrl;

  if (MOVED_HOSTS.has(requestHost(req))) {
    return NextResponse.redirect(`https://${CANONICAL_HOST}${pathname}${search}`, 308);
  }

  // Дотоод зам (нүүр) ч бүтэн URL байх ёстой — Next-ийн adapter Location-ийг `new URL`-ээр уншдаг (харьцангуй бол 500).
  // Ижил host руу шилжүүлбэл adapter өөрөө харьцангуй болгодог тул proxy-ийн ард ч буруу host/протокол гарахгүй.
  const moved = movedTo(pathname, search);
  if (moved) return NextResponse.redirect(new URL(moved.url, req.url), moved.status);
  return withCsp(req);
}

export const config = { matcher: ["/((?!_next/|api/).*)"] };
