import { getGomdolDeps } from "@/lib/gomdol/deps";
import { createComplaint, gomdolOpen } from "@/lib/gomdol/service";
import { complaintInputZ, inputError, type ComplaintInputAny, type ComplaintType } from "@/lib/gomdol/types";
import { complaintInputV2Z, inputErrorV2 } from "@/lib/gomdol/v2/input";
import { CLOSED, errorResponse, json, readJson } from "./http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HOUR = 3_600_000;
const MAX_PER_HOUR = 10;
/** IP тус бүрт цагт 10 гомдол (нэг инстанс дотор) */
const created = new Map<string, number[]>();
const recent = (ip: string, now: number) => (created.get(ip) ?? []).filter((t) => now - t < HOUR);

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  if (recent(ip, now).length >= MAX_PER_HOUR) {
    return json({ error: "Хэт олон гомдол үүсгэлээ. Түр хүлээгээд дахин оролдоно уу." }, 429);
  }
  const d = getGomdolDeps();
  if (!(await gomdolOpen(d)).open) return json({ error: CLOSED }, 503);

  const body = await readJson(req);
  if (!body || typeof body !== "object") return json({ error: "Буруу хүсэлт" }, 400);
  if ((body as { consent?: unknown }).consent !== true) return json({ error: "Нөхцөлийг зөвшөөрч тэмдэглэнэ үү" }, 400);
  // Олон нийтэд нэг л хувилбар (GOMDOL_V2) — хуучин хуудаснаас ирвэл дахин ачаалуулна
  const wantsV2 = (body as { v?: unknown }).v === 2;
  if (wantsV2 !== !!d.v2) return json({ error: "Хуудас шинэчлэгдсэн байна. Хуудсаа дахин ачаалаад илгээнэ үү." }, 409);
  let input: ComplaintInputAny;
  if (wantsV2) {
    const p = complaintInputV2Z.safeParse(body);
    if (!p.success) return json({ error: inputErrorV2(p.error, (body as { type?: ComplaintType }).type) }, 400);
    input = p.data;
  } else {
    const p = complaintInputZ.safeParse(body);
    if (!p.success) return json({ error: inputError(p.error) }, 400);
    input = p.data;
  }

  try {
    const { id, token, priceMnt } = await createComplaint(d, { input });
    if (created.size > 5000) created.clear();
    created.set(ip, [...recent(ip, now), now]);
    const res = json({ id, token, priceMnt }, 201);
    res.cookies.set(`gomdol_${id}`, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/gomdol",
      maxAge: 30 * 24 * 3600,
    });
    return res;
  } catch (e) {
    return errorResponse(e, "create");
  }
}
