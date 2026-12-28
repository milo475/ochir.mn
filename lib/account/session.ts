import { SESSION_DAYS } from "@/lib/account/service";

export const SESSION_COOKIE = "erh_session";
export const TICKET_COOKIE = "erh_nevtreh";

const secure = () => process.env.NODE_ENV === "production";

/** Хүсэлтийн толгойгоос (route, хуудас хоёуланд ажиллана) */
export function readCookie(h: Pick<Headers, "get">, name: string): string | null {
  for (const part of (h.get("cookie") ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim() || null;
  }
  return null;
}

export const sessionCookie = (value: string) => ({ name: SESSION_COOKIE, value, httpOnly: true, secure: secure(), sameSite: "lax" as const, path: "/", maxAge: value ? SESSION_DAYS * 86_400 : 0 });
/** Google-ээс буцаж ирэхэд хэрэгтэй тул lax; 10 минут */
export const ticketCookie = (value: string) => ({ name: TICKET_COOKIE, value, httpOnly: true, secure: secure(), sameSite: "lax" as const, path: "/api/nevtreh", maxAge: value ? 600 : 0 });
