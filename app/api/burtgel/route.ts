import { currentAccount, getAccountDeps } from "@/lib/account/deps";
import { BAD, FAILED, json, logged, LOGIN_FIRST, readJson } from "@/lib/account/http";
import { deleteAccount } from "@/lib/account/service";
import { sessionCookie } from "@/lib/account/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Бүртгэлээ устгах: бичиг, чат, нэвтрэлт бүгд */
export async function DELETE(req: Request) {
  if (!(await readJson(req))) return json(BAD, 400);
  try {
    const me = await currentAccount(req.headers);
    if (!me) return json(LOGIN_FIRST, 401);
    await deleteAccount(getAccountDeps(), me.id);
  } catch (e) {
    logged("burtgel", e);
    return json(FAILED, 500);
  }
  const res = json({ ok: true });
  res.cookies.set(sessionCookie(""));
  return res;
}
