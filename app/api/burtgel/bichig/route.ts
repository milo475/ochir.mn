import { currentAccount, getAccountDeps } from "@/lib/account/deps";
import { BAD, FAILED, json, logged, LOGIN_FIRST, readJson } from "@/lib/account/http";
import { isDocKind, type DocKind } from "@/lib/account/kinds";
import { claimDocs, deleteDoc } from "@/lib/account/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ITEMS = 100;

/** Энэ төхөөрөмж дээрх бичгүүдээ бүртгэлдээ нэмэх: {items: [{kind, token}]} */
export async function POST(req: Request) {
  const b = await readJson(req);
  if (!Array.isArray(b?.items) || b.items.length > MAX_ITEMS) return json(BAD, 400);
  const items = (b.items as unknown[]).filter((x): x is { kind: DocKind; token: string } => {
    const i = x as { kind?: unknown; token?: unknown } | null;
    return isDocKind(i?.kind) && typeof i.token === "string";
  });
  try {
    const me = await currentAccount(req.headers);
    if (!me) return json(LOGIN_FIRST, 401);
    return json({ ids: await claimDocs(getAccountDeps(), me.id, items) });
  } catch (e) {
    logged("burtgel", e);
    return json(FAILED, 500);
  }
}

/** Нэг бичиг устгах: {kind, id} */
export async function DELETE(req: Request) {
  const b = await readJson(req);
  if (!isDocKind(b?.kind) || typeof b.id !== "string") return json(BAD, 400);
  try {
    const me = await currentAccount(req.headers);
    if (!me) return json(LOGIN_FIRST, 401);
    return (await deleteDoc(getAccountDeps(), me.id, b.kind, b.id)) ? json({ ok: true }) : json({ error: "Уучлаарай, энэ бичиг олдсонгүй." }, 404);
  } catch (e) {
    logged("burtgel", e);
    return json(FAILED, 500);
  }
}
