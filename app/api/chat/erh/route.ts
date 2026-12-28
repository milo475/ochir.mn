import { currentAccount } from "@/lib/account/deps";
import { BAD, json, logged, LOGIN_FIRST, readJson } from "@/lib/account/http";
import { chatOpen } from "@/lib/chat/deps";
import { getPassDeps } from "@/lib/pass/deps";
import { isPlan } from "@/lib/pass/plans";
import { orderPass, viewPass } from "@/lib/pass/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Төлбөрийн хуудаснаас буцаж ирсэн хүн багцаа хүлээхэд */
export async function GET(req: Request) {
  try {
    const me = await currentAccount(req.headers);
    return me ? json(await viewPass(getPassDeps(), me.id, true)) : json(LOGIN_FIRST, 401);
  } catch (e) {
    logged("pass", e);
    return json({ error: "Уучлаарай, төлбөрийг шалгаж чадсангүй. Дахин оролдоно уу." }, 502);
  }
}

/** Багц авах: {plan} → {url} төлбөрийн хуудас, эсвэл {paid: true} */
export async function POST(req: Request) {
  const plan = (await readJson(req))?.plan;
  if (!isPlan(plan)) return json(BAD, 400);
  try {
    const me = await currentAccount(req.headers);
    if (!me) return json(LOGIN_FIRST, 401);
    // Чат ажиллахгүй байхад мөнгө авахгүй
    const r = (await chatOpen()) ? await orderPass(getPassDeps(), me.id, plan) : "closed";
    if (r === "closed") return json({ error: "Уучлаарай, одоогоор багц авах боломжгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу." }, 503);
    return json(r === "paid" ? { paid: true } : r);
  } catch (e) {
    logged("pass", e);
    return json({ error: "Уучлаарай, төлбөрийн хуудсыг нээж чадсангүй. Дахин оролдоно уу." }, 502);
  }
}
