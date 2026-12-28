import { currentAccount, getAccountDeps } from "@/lib/account/deps";
import { goTo, logged } from "@/lib/account/http";
import { DOC_PATH, isDocKind } from "@/lib/account/kinds";
import { openDoc } from "@/lib/account/service";
import { readCookie, SESSION_COOKIE } from "@/lib/account/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Бүртгэл дэх бичгээ нээх: энэ нэвтрэлтийн түр линк рүү шилжүүлнэ */
export async function GET(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  try {
    const session = readCookie(req.headers, SESSION_COOKIE);
    if (!isDocKind(kind) || !session || !(await currentAccount(req.headers))) return goTo("/minii-bichig");
    const token = await openDoc(getAccountDeps(), session, kind, id);
    if (!token) return goTo("/minii-bichig");
    const res = goTo(`${DOC_PATH[kind]}/${token}`);
    // Төлбөрөөс буцаж ирэхэд (…/r/[id]) бичгээ олоход — захиалга үүсгэх үеийнхтэй ижил cookie
    res.cookies.set({ name: `${kind}_${id}`, value: token, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: DOC_PATH[kind], maxAge: 30 * 86_400 });
    return res;
  } catch (e) {
    logged("burtgel", e);
    return goTo("/minii-bichig?nevtrelt=aldaa");
  }
}
