import { currentAccount } from "@/lib/account/deps";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftInputError, draftInputZ } from "@/lib/bichuuleh/input";
import { createDraft, draftOpen, freeOpen } from "@/lib/bichuuleh/service";
import { CLOSED, errorResponse, json, readJson } from "./http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HOUR = 3_600_000;
const MAX_PER_HOUR = 10;
/** IP тус бүрт цагт 10 захиалга (нэг инстанс дотор) */
const created = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const recent = (created.get(ip) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= MAX_PER_HOUR) return json({ error: "Богино хугацаанд олон гэрээ эхлүүлсэн байна. Түр хүлээгээд дахин оролдоно уу." }, 429);
  const d = getDraftDeps();
  try {
    if (!(await draftOpen(d)).open) return json({ error: CLOSED }, 503);
    const body = await readJson(req);
    if (!body || typeof body !== "object") return json({ error: "Буруу хүсэлт" }, 400);
    if ((body as { consent?: unknown }).consent !== true) return json({ error: "Нөхцөлийг зөвшөөрч тэмдэглэнэ үү" }, 400);
    const p = draftInputZ.safeParse(body);
    if (!p.success) return json({ error: draftInputError(p.error) }, 400);
    if (p.data.type === "free" && !(await freeOpen(d))) return json({ error: "Энэ төрлийн бичиг одоогоор бэлтгэгдэж байна. Удахгүй нээгдэнэ." }, 503);
    const { id, token, priceMnt } = await createDraft(d, { accountId: (await currentAccount(req.headers))?.id, input: p.data });
    if (created.size > 5000) created.clear();
    created.set(ip, [...recent, now]);
    const res = json({ id, token, priceMnt }, 201);
    res.cookies.set(`bichuuleh_${id}`, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/geree-bichuuleh", maxAge: 30 * 24 * 3600 });
    return res;
  } catch (e) {
    return errorResponse(e, "create");
  }
}
