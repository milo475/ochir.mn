import { readFileSync, readdirSync } from "node:fs";
import type { NextConfig } from "next";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, usesNonce } from "@/lib/csp";
import { config as proxyConfig, proxy } from "@/proxy";
// @ts-expect-error — .mjs тохиргоонд төрлийн файл байхгүй
import config from "@/next.config.mjs";

const nextConfig = config as NextConfig;
const get = (path: string, init?: { method: string }) => proxy(new NextRequest(`https://ochirservice.com${path}`, { headers: { host: "ochirservice.com" }, ...init }));
const directives = (csp: string | null) => Object.fromEntries((csp ?? "").split("; ").map((d) => [d.split(" ")[0]!, d.split(" ").slice(1)]));
const nonceOf = (csp: string | null) => /'nonce-([^']+)'/.exec(csp ?? "")?.[1];

/** app/** дахь хуудсуудыг жишээ замтай нь: [token], [id] → abc */
const pages = (readdirSync("app", { recursive: true }) as string[])
  .filter((f) => f === "page.tsx" || f.endsWith("/page.tsx"))
  .map((f) => ({ file: `app/${f}`, path: `/${f.replace(/\/?page\.tsx$/, "").replace(/\[[^\]]+\]/g, "abc")}` }));

describe("CSP — хувийн мэдээлэлтэй хуудас", () => {
  it.each(["/", "/geree", "/gomdol", "/margaan", "/admin", "/gomdol/abc", "/geree/abc/print", "/admin/stats", "/admin/orlogo"])("%s: nonce-гүй дотоод скрипт ажиллахгүй", (path) => {
    const script = directives(get(path).headers.get("content-security-policy"))["script-src"]!;
    expect(script.some((s) => s.startsWith("'nonce-"))).toBe(true);
    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'unsafe-eval'");
  });

  it("nonce хүсэлт бүрт өөр, Next-д ижил утгаараа дамжина", () => {
    const [a, b] = [get("/gomdol/abc"), get("/gomdol/abc")];
    const csp = a.headers.get("content-security-policy");
    expect(nonceOf(csp)).toBeTruthy();
    expect(nonceOf(csp)).not.toBe(nonceOf(b.headers.get("content-security-policy")));
    expect(a.headers.get("x-middleware-request-content-security-policy")).toBe(csp);
  });

  it("JS ачаалагдахаас өмнөх маягт (POST) ч хамгаалагдана", () => {
    expect(nonceOf(get("/admin", { method: "POST" }).headers.get("content-security-policy"))).toBeTruthy();
  });

  it("geree, gomdol, margaan, admin-ийн бүх хуудас nonce-той бөгөөд хүсэлт бүрт шинээр үүсдэг (урьдчилан бэлтгэсэн HTML-д nonce орохгүй тул эвдэрнэ)", () => {
    const priv = pages.filter((p) => /^\/(geree|gomdol|margaan|admin)?(\/|$)/.test(p.path));
    expect(priv.length).toBeGreaterThan(10);
    for (const p of priv) expect([p.path, usesNonce(p.path)]).toEqual([p.path, true]);
    for (const p of pages.filter((x) => usesNonce(x.path))) expect(readFileSync(p.file, "utf8"), p.file).toContain('export const dynamic = "force-dynamic"');
  });
});

describe("CSP — урьдчилан бэлтгэсэн хуудас", () => {
  it.each(["/faq", "/terms", "/services/geree", "/geree/a/b/c", "/baihgui"])("%s: nonce-гүй HTML тул дотоод скриптийг зөвшөөрнө", (path) => {
    const csp = get(path).headers.get("content-security-policy");
    expect(nonceOf(csp)).toBeUndefined();
    expect(directives(csp)["script-src"]).toContain("'unsafe-inline'");
  });
});

describe("CSP — бүх хуудас", () => {
  it.each([contentSecurityPolicy("n"), contentSecurityPolicy(null)])("гадны эх сурвалж зөвхөн Cloudflare хэмжилт; хүрээнд оруулахгүй: %s", (csp) => {
    const d = directives(csp);
    expect(d["default-src"]).toEqual(["'self'"]);
    expect(d["frame-ancestors"]).toEqual(["'none'"]);
    expect(d["object-src"]).toEqual(["'none'"]);
    expect(d["base-uri"]).toEqual(["'none'"]);
    expect(d["form-action"]).toEqual(["'self'"]);
    expect(csp.match(/https?:[^ ;]*/g)).toEqual(["https://static.cloudflareinsights.com", "https://cloudflareinsights.com"]);
    expect(csp).not.toMatch(/\*|unsafe-eval|http:/);
  });

  it("сонгосон зургийн урьдчилсан харагдац (blob:) ажиллана", () => {
    expect(directives(contentSecurityPolicy("n"))["img-src"]).toContain("blob:");
  });

  it("локал хөгжүүлэлтэд (next dev) л eval зөвшөөрнө", () => {
    expect(contentSecurityPolicy("n", true)).toContain("'unsafe-eval'");
  });
});

describe("Бүх хариуд (хуудас, API, файл)", () => {
  it("HSTS, nosniff, X-Frame-Options", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const all = Object.fromEntries((rules.find((r) => r.source === "/:path*")?.headers ?? []).map((h) => [h.key, h.value]));
    expect(all).toEqual({ "Strict-Transport-Security": "max-age=15552000", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY" });
  });
});

it("proxy нь /api-г барихгүй — Next барьсан хүсэлтийн биеийг 10 МБ-аар тасалдаг тул том гэрээний файл эвдэрнэ", () => {
  const covered = (p: string) => proxyConfig.matcher.some((m) => new RegExp(`^${m}$`).test(p));
  for (const p of ["/api/geree", "/api/geree/abc/files", "/api/gomdol", "/api/gomdol/abc/reupload", "/_next/static/x.js"]) expect(covered(p), p).toBe(false);
  for (const p of ["/", "/geree", "/admin", "/geree/abc"]) expect(covered(p), p).toBe(true);
});
