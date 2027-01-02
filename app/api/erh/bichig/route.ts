import { currentAccount } from "@/lib/account/deps";
import { BAD, json, logged, LOGIN_FIRST, readJson } from "@/lib/account/http";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import * as draft from "@/lib/bichuuleh/service";
import { getDeps } from "@/lib/geree/deps";
import * as geree from "@/lib/geree/service";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import * as gomdol from "@/lib/gomdol/service";
import type { Redeemed } from "@/lib/pass/docs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Үйлчилгээ хаалттай үед багцаас тооцохгүй */
const PAY: Record<string, (token: string, accountId: string) => Promise<Redeemed | "closed">> = {
  geree: async (t, me) => ((await geree.gereeOpen(getDeps())).open ? geree.payWithPass(getDeps(), t, me) : "closed"),
  gomdol: async (t, me) => {
    const d = getGomdolDeps();
    // Хоёр хаалга тус тусдаа нээгдэж, хаагдана
    const v = await gomdol.viewByToken(d, t);
    return !v ? "not_found" : (await gomdol.gomdolOpen(d, v.door)).open ? gomdol.payWithPass(d, t, me) : "closed";
  },
  bichuuleh: async (t, me) => ((await draft.draftOpen(getDraftDeps())).open ? draft.payWithPass(getDraftDeps(), t, me) : "closed"),
};
const FAILED: Record<Exclude<Redeemed | "closed", "ok">, { error: string; status: number }> = {
  none: { error: "Уучлаарай, багцад тань бичиг үлдээгүй байна. Энэ бичгийг тусад нь төлж авч болно.", status: 409 },
  not_found: { error: "Уучлаарай, захиалга олдсонгүй.", status: 404 },
  bad_state: { error: "Уучлаарай, энэ захиалгын хугацаа дууссан байна. Шинээр эхлүүлээрэй.", status: 409 },
  closed: { error: "Уучлаарай, үйлчилгээ одоогоор ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.", status: 503 },
};

/** Төлбөр хүлээж буй бичгийг багцаасаа эхлүүлнэ: {kind, token} */
export async function POST(req: Request) {
  const body = await readJson(req);
  const kind = body?.kind;
  const token = body?.token;
  if (typeof kind !== "string" || !Object.hasOwn(PAY, kind) || typeof token !== "string" || !token || token.length > 200) return json(BAD, 400);
  try {
    const me = await currentAccount(req.headers);
    if (!me) return json(LOGIN_FIRST, 401);
    const r = await PAY[kind]!(token, me.id);
    return r === "ok" ? json({ ok: true }) : json({ error: FAILED[r].error }, FAILED[r].status);
  } catch (e) {
    logged("pass", e);
    return json({ error: "Уучлаарай, багцаас эхлүүлж чадсангүй. Дахин оролдоно уу." }, 502);
  }
}
