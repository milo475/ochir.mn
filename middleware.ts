import { NextResponse, type NextRequest } from "next/server";
import { LEGACY_PACKAGE_IDS } from "@/data/packages";

/**
 * Үндсэн домэйн (12/12): www болон хуучин Railway хаягаар орсон хуудсыг
 * ochirservice.com руу 308-аар шилжүүлнэ — нэг хаяг (SEO, мэндчилгээний
 * CORS нэг origin). Зөвхөн хуудас үзэх GET/HEAD; /api, /_next-ийг хөндөхгүй
 * (нээлттэй байсан хуудасны захиалга, файлууд эвдрэхгүй).
 */
const CANONICAL_HOST = "ochirservice.com";
const MOVED_HOSTS = new Set(["www.ochirservice.com", "ochir-production.up.railway.app"]);

function requestHost(req: NextRequest) {
  const raw = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  return (raw.split(",")[0] ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if ((req.method === "GET" || req.method === "HEAD") && MOVED_HOSTS.has(requestHost(req))) {
    return NextResponse.redirect(`https://${CANONICAL_HOST}${pathname}${search}`, 308);
  }

  // /order?plan=delivery-growth (эсвэл ?package=) → /order?plan=pro — хуучин хүргэлтийн багцын холбоосыг дэмжинэ
  if (pathname === "/order") {
    const url = req.nextUrl.clone();
    let changed = false;
    for (const key of ["plan", "package"]) {
      const v = url.searchParams.get(key);
      if (v && LEGACY_PACKAGE_IDS[v]) {
        url.searchParams.delete(key);
        url.searchParams.set("plan", LEGACY_PACKAGE_IDS[v]);
        changed = true;
      }
    }
    if (changed) return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|api/).*)"] };
