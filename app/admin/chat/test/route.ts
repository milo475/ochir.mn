import { json, readJson } from "@/lib/account/http";
import { isAdmin } from "@/lib/auth";
import { getChatDeps } from "@/lib/chat/deps";
import { history, str } from "@/lib/chat/input";
import { askChat } from "@/lib/chat/service";
import { QUESTION_MAX, QUESTION_MIN } from "@/lib/chat/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Админы туршилт: жинхэнэ AI, зочдын өдрийн хязгаарт орохгүй, хаана ч хадгалагдахгүй. /admin доор тул админы cookie ирнэ */
export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "Нэвтрээгүй" }, 401);
  const b = await readJson(req);
  const text = str(b?.text);
  if (text.length < QUESTION_MIN || text.length > QUESTION_MAX) return json({ error: `Мессеж ${QUESTION_MAX} хүртэл тэмдэгт байна.` }, 400);
  const r = await askChat(getChatDeps(), { text, ip: "admin", accountId: null, thread: null, history: history(b?.history), admin: true });
  return r.ok ? json({ turn: r.turn }) : json({ error: "Хариулж чадсангүй. Railway-ийн логийг үзнэ үү." }, 502);
}
