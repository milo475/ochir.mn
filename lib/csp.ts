/**
 * Content-Security-Policy (proxy.ts). Хөтөч зөвхөн манай өөрийн скрипт, файлыг ажиллуулж, хуудсыг өөр сайтын
 * хүрээнд (iframe) оруулахгүй. HSTS, nosniff, X-Frame-Options нь next.config.mjs-д — бүх хариуд.
 */

/** Cloudflare Web Analytics — скриптийг Cloudflare өөрөө HTML-д нэмдэг */
const CF_SCRIPT = "https://static.cloudflareinsights.com";
const CF_REPORT = "https://cloudflareinsights.com";

/**
 * Хувийн мэдээлэлтэй, хүсэлт бүрт шинээр үүсдэг (force-dynamic) хуудсууд. Яг таарах ёстой: байхгүй зам
 * (/geree/a/b/c), нийтийн хуудсууд nonce-гүй бодлоготой (`contentSecurityPolicy(null)`).
 */
const NONCE_PAGES = /^\/(?:(?:geree|gomdol|geree-bichuuleh)(?:\/(?:r\/)?[^/]+)?|geree\/[^/]+\/print|margaan|zaalt|chat|minii-bichig|huulch|admin(?:\/(?:geree|gomdol|bichuuleh|chat|stats|orlogo))?)?$/;

export const usesNonce = (pathname: string): boolean => NONCE_PAGES.test(pathname);

/** `nonce` null — хувийн мэдээлэлгүй нийтийн хуудас, 404: nonce өгдөггүй тул 'unsafe-inline' */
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
