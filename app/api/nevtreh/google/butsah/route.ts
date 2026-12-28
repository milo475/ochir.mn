import { accountConfig } from "@/lib/account/config";
import { getAccountDeps, googleApp } from "@/lib/account/deps";
import { googleUser, openTicket, safeReturn } from "@/lib/account/google";
import { goTo, logged } from "@/lib/account/http";
import { signIn } from "@/lib/account/service";
import { readCookie, sessionCookie, TICKET_COOKIE, ticketCookie } from "@/lib/account/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Google-ээс буцаж ирэх хаяг */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const end = (path: string, session?: string) => {
    const res = goTo(path);
    res.cookies.set(ticketCookie(""));
    if (session) res.cookies.set(sessionCookie(session));
    return res;
  };
  const c = accountConfig();
  if (!c.open || c.fake) return end("/minii-bichig");
  const t = openTicket(readCookie(req.headers, TICKET_COOKIE));
  // Энэ хөтчөөс эхлээгүй, 10 минут өнгөрсөн, эсвэл хуучин хуудас
  if (!t || q.get("state") !== t.state) return end("/minii-bichig?nevtrelt=aldaa");
  if (q.get("error") === "access_denied") return end("/minii-bichig?nevtrelt=bolison");
  try {
    const code = q.get("code");
    if (!code) throw new Error("GoogleNoCode");
    const d = getAccountDeps();
    return end(safeReturn(t.to), await signIn(d, await googleUser(googleApp(), t, code, d.now())));
  } catch (e) {
    logged("nevtreh", e);
    return end("/minii-bichig?nevtrelt=aldaa");
  }
}
