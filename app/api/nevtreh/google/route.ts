import { accountConfig } from "@/lib/account/config";
import { getAccountDeps, googleApp } from "@/lib/account/deps";
import { authUrl, newTicket, packTicket, safeReturn } from "@/lib/account/google";
import { goTo, logged } from "@/lib/account/http";
import { signIn } from "@/lib/account/service";
import { sessionCookie, ticketCookie } from "@/lib/account/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Google руу явуулна. Товч нь энгийн холбоос тул GET */
export async function GET(req: Request) {
  const to = safeReturn(new URL(req.url).searchParams.get("to"));
  const c = accountConfig();
  if (!c.open) return goTo(to);
  if (c.fake) {
    try {
      const res = goTo(to);
      res.cookies.set(sessionCookie(await signIn(getAccountDeps(), { sub: "local-test", email: "turshilt@example.com" })));
      return res;
    } catch (e) {
      logged("nevtreh", e);
      return goTo("/minii-bichig?nevtrelt=aldaa");
    }
  }
  const t = newTicket(to);
  const res = goTo(authUrl(googleApp(), t));
  res.cookies.set(ticketCookie(packTicket(t)));
  return res;
}
