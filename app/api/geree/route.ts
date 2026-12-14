import { getDeps } from "@/lib/geree/deps";
import { createCheck, gereeOpen } from "@/lib/geree/service";
import { isContractType } from "@/lib/geree/types";
import { parseUpload } from "@/lib/geree/upload";
import { CLOSED, errorResponse, json } from "./http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HOUR = 3_600_000;
const MAX_PER_HOUR = 10;
/** IP тус бүрт цагт 10 шалгалт (нэг инстанс дотор) */
const created = new Map<string, number[]>();
const recent = (ip: string, now: number) => (created.get(ip) ?? []).filter((t) => now - t < HOUR);

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  if (recent(ip, now).length >= MAX_PER_HOUR) {
    return json({ error: "Хэт олон шалгалт үүсгэлээ. Түр хүлээгээд дахин оролдоно уу." }, 429);
  }
  const d = getDeps();
  if (!(await gereeOpen(d)).open) return json({ error: CLOSED }, 503);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Буруу хүсэлт" }, 400);
  }
  const type = form.get("type");
  if (typeof type !== "string" || !isContractType(type)) return json({ error: "Гэрээний төрлөө сонгоно уу" }, 400);
  if (form.get("consent") !== "1") return json({ error: "Нөхцөлийг зөвшөөрч тэмдэглэнэ үү" }, 400);
  const up = await parseUpload(form);
  if (!up.ok) return json({ error: up.error }, up.status);

  try {
    const { id, token, priceMnt, pageCount } = await createCheck(d, { type, files: up.files });
    if (created.size > 5000) created.clear();
    created.set(ip, [...recent(ip, now), now]);
    // Үнийг сервер тогтооно — хөтөч товчин дээрх үнээ үүнтэй тулгаж байж төлбөр рүү шилжинэ
    const res = json({ id, token, priceMnt, pageCount }, 201);
    res.cookies.set(`geree_${id}`, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/geree",
      maxAge: 30 * 24 * 3600,
    });
    return res;
  } catch (e) {
    return errorResponse(e, "create");
  }
}
