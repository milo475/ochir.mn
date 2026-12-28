import { currentAccount } from "@/lib/account/deps";
import { NextResponse } from "next/server";
import { parseUpload } from "@/lib/geree/upload";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { createComplaint, gomdolOpen, type GomdolDeps } from "@/lib/gomdol/service";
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

const CLOSED_SIGNED = "«Гэрээ хийсэн» хэсэг одоогоор нээгдээгүй байна.";

function created201(id: string, token: string, priceMnt: number, ip: string, now: number): NextResponse {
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
}

/** «Гэрээ хийсэн» хаалга (/margaan): multipart — `input` (v2 JSON, door "signed"), `consent`, `files` (гэрээ) */
async function createSigned(req: Request, d: GomdolDeps, ip: string, now: number): Promise<NextResponse> {
  if (!(await gomdolOpen(d, "signed")).open) return json({ error: CLOSED_SIGNED }, 503);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Буруу хүсэлт" }, 400);
  }
  if (form.get("consent") !== "1") return json({ error: "Нөхцөлийг зөвшөөрч тэмдэглэнэ үү" }, 400);
  const raw = form.get("input");
  let body: unknown = null;
  try {
    body = typeof raw === "string" && raw.length <= 20_000 ? JSON.parse(raw) : null;
  } catch {
    body = null;
  }
  if (!body || typeof body !== "object") return json({ error: "Буруу хүсэлт" }, 400);
  const p = complaintInputV2Z.safeParse(body);
  if (!p.success) return json({ error: inputErrorV2(p.error, (body as { type?: ComplaintType }).type) }, 400);
  if (p.data.door !== "signed") return json({ error: "Буруу хүсэлт" }, 400);
  const up = await parseUpload(form);
  if (!up.ok) return json({ error: up.error }, up.status);
  try {
    const { id, token, priceMnt } = await createComplaint(d, { accountId: (await currentAccount(req.headers))?.id, input: p.data, files: up.files, pageCount: up.pageCount });
    return created201(id, token, priceMnt, ip, now);
  } catch (e) {
    return errorResponse(e, "create-signed");
  }
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  if (recent(ip, now).length >= MAX_PER_HOUR) {
    return json({ error: "Богино хугацаанд олон гомдол эхлүүлсэн байна. Түр хүлээгээд дахин оролдоно уу." }, 429);
  }
  const d = getGomdolDeps();
  if ((req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) return createSigned(req, d, ip, now);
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
    // Гэрээ хийсэн хаалга зөвхөн гэрээний файлтай (multipart)
    if (p.data.door === "signed") return json({ error: "Гэрээгээ хавсаргаж илгээнэ үү" }, 400);
    input = p.data;
  } else {
    const p = complaintInputZ.safeParse(body);
    if (!p.success) return json({ error: inputError(p.error) }, 400);
    input = p.data;
  }

  try {
    const { id, token, priceMnt } = await createComplaint(d, { accountId: (await currentAccount(req.headers))?.id, input });
    return created201(id, token, priceMnt, ip, now);
  } catch (e) {
    return errorResponse(e, "create");
  }
}
