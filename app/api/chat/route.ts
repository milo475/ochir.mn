import { accountConfig } from "@/lib/account/config";
import { currentAccount } from "@/lib/account/deps";
import { BAD, json, logged, LOGIN_FIRST, readJson } from "@/lib/account/http";
import { PER_ACCOUNT, PER_GUEST } from "@/lib/chat/config";
import { chatOpen, getChatDeps } from "@/lib/chat/deps";
import { askChat } from "@/lib/chat/service";
import { HISTORY, QUESTION_MAX, QUESTION_MIN } from "@/lib/chat/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const str = (v: unknown) => (typeof v === "string" ? v.normalize("NFC").trim() : "");

/** Бүртгэлгүй хүний яриа серверт хадгалагдахгүй тул өмнөхийг нь хөтөч нь илгээнэ */
function history(v: unknown) {
  if (!Array.isArray(v)) return [];
  return v.slice(-HISTORY).flatMap((x: unknown) => {
    const p = x as { question?: unknown; answer?: unknown } | null;
    const [question, answer] = [str(p?.question), str(p?.answer)];
    return question && answer ? [{ question, answer }] : [];
  });
}

/** Асуулт: {text, consent: true, thread?, history?}. Асуулт, хариуг логд бичихгүй */
export async function POST(req: Request) {
  const b = await readJson(req);
  if (!b) return json(BAD, 400);
  const text = str(b.text);
  if (text.length < QUESTION_MIN || text.length > QUESTION_MAX) return json({ error: `Мессеж ${QUESTION_MAX} хүртэл тэмдэгт байна.` }, 400);
  if (b.consent !== true) return json({ error: "Нөхцөлийг зөвшөөрч тэмдэглэнэ үү" }, 400);
  try {
    if (!(await chatOpen())) return json({ error: "Уучлаарай, асуулт хариулт түр хаалттай байна." }, 503);
    const me = await currentAccount(req.headers);
    const thread = str(b.thread) || null;
    if (thread && !me) return json(LOGIN_FIRST, 401);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const r = await askChat(getChatDeps(), { text, ip, accountId: me?.id ?? null, thread, history: history(b.history) });
    if (r.ok) return json({ turn: r.turn, left: r.left, thread: r.thread });
    if (r.reason === "person")
      return json({ error: me ? `Уучлаарай, өнөөдрийн ${PER_ACCOUNT} хуулийн асуулт тань дууссан байна. Маргааш дахин асуугаарай.` : `Уучлаарай, өнөөдрийн ${PER_GUEST} хуулийн асуулт тань дууссан байна.${accountConfig().open ? ` Нэвтэрвэл өдөрт ${PER_ACCOUNT} хүртэл асууна.` : " Маргааш дахин асуугаарай."}`, reason: r.reason }, 429);
    if (r.reason === "talk") return json({ error: "Уучлаарай, өнөөдрийн мессежийн хязгаарт хүрсэн байна. Маргааш үргэлжлүүлээрэй.", reason: r.reason }, 429);
    if (r.reason === "full") return json({ error: "Уучлаарай, сайтын өнөөдрийн үнэгүй асуултын тоо дууслаа. Маргааш дахин орж үзээрэй.", reason: r.reason }, 429);
    if (r.reason === "gone") return json({ error: "Уучлаарай, энэ яриа олдсонгүй. Шинээр эхлүүлнэ үү." }, 404);
  } catch (e) {
    logged("chat", e);
  }
  return json({ error: "Уучлаарай, хариулж чадсангүй. Хэсэг хугацааны дараа дахин оролдоно уу." }, 502);
}

/** Нэг яриаг устгах: {thread} */
export async function DELETE(req: Request) {
  const thread = str((await readJson(req))?.thread);
  if (!thread) return json(BAD, 400);
  try {
    const me = await currentAccount(req.headers);
    if (!me) return json(LOGIN_FIRST, 401);
    return (await getChatDeps().store.delete(thread, me.id)) ? json({ ok: true }) : json({ error: "Уучлаарай, энэ яриа олдсонгүй." }, 404);
  } catch (e) {
    logged("chat", e);
    return json({ error: "Уучлаарай, устгаж чадсангүй. Дахин оролдоно уу." }, 500);
  }
}
