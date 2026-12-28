import { getAccountDeps } from "@/lib/account/deps";
import { BAD, FAILED, json, logged, readJson } from "@/lib/account/http";
import { signOut } from "@/lib/account/service";
import { readCookie, SESSION_COOKIE, sessionCookie } from "@/lib/account/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await readJson(req))) return json(BAD, 400);
  try {
    await signOut(getAccountDeps(), readCookie(req.headers, SESSION_COOKIE));
  } catch (e) {
    logged("garah", e);
    return json(FAILED, 500);
  }
  const res = json({ ok: true });
  res.cookies.set(sessionCookie(""));
  return res;
}
