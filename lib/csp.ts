/**
 * Content-Security-Policy (proxy.ts). Хөтөч зөвхөн манай өөрийн скрипт, файлыг ажиллуулж, хуудсыг өөр сайтын
 * хүрээнд (iframe) оруулахгүй. HSTS, nosniff, X-Frame-Options нь next.config.mjs-д — бүх хариуд.
 */

/** Cloudflare Web Analytics — скриптийг Cloudflare өөрөө HTML-д нэмдэг */
const CF_SCRIPT = "https://static.cloudflareinsights.com";
const CF_REPORT = "https://cloudflareinsights.com";

/**
 * Хувийн мэдээлэлтэй, хүсэлт бүрт шинээр үүсдэг (force-dynamic) хуудсууд. Яг таарах ёстой: байхгүй зам
 * (/geree/a/b/c) нь урьдчилан бэлтгэсэн 404 тул nonce-той бодлого түүний скриптийг хаана.
 */
const NONCE_PAGES = /^\/(?:(?:geree|gomdol|geree-bichuuleh)(?:\/(?:r\/)?[^/]+)?|geree\/[^/]+\/print|margaan|admin(?:\/(?:geree|gomdol|bichuuleh|stats|orlogo))?)?$/;

export const usesNonce = (pathname: string): boolean => NONCE_PAGES.test(pathname);

/** `nonce` null — урьдчилан бэлтгэсэн хуудас: Next-ийн дотоод скриптэд nonce орох боломжгүй тул 'unsafe-inline' */
export function contentSecurityPolicy(nonce: string | null, dev = false): string {
  return [
    "default-src 'self'",
    `script-src 'self' ${nonce ? `'nonce-${nonce}'` : "'unsafe-inline'"} ${CF_SCRIPT}${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    `connect-src 'self' ${CF_REPORT}${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
