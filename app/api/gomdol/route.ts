import { currentAccount } from "@/lib/account/deps";
import { NextResponse } from "next/server";
import { parseUpload } from "@/lib/geree/upload";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { createComplaint, gomdolOpen, type GomdolDeps } from "@/lib/gomdol/service";
import { complaintInputV3Z, inputErrorV3 } from "@/lib/gomdol/v3/input";
import { kindProblems } from "@/lib/gomdol/v3/make";
import { CLOSED, OLD_PAGE, PAUSED, errorResponse, json, readJson } from "./http";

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

/** «Гэрээ хийсэн» хаалга (/margaan): multipart — `input` (JSON, door "signed"), `consent`, `files` (гэрээ) */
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
  if ((body as { v?: unknown }).v !== 3) return json({ error: OLD_PAGE }, 409);
  const p = complaintInputV3Z.safeParse(body);
  if (!p.success) return json({ error: inputErrorV3(p.error) }, 400);
  if (p.data.door !== "signed") return json({ error: "Буруу хүсэлт" }, 400);
  const up = await parseUpload(form);
  if (!up.ok) return json({ error: up.error }, up.status);
  try {
    if ((await kindProblems(d.library, p.data.kind, d.now())).length) return json({ error: PAUSED }, 503);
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
  // Хуучин нээлттэй үлдсэн хуудас
  if ((body as { v?: unknown }).v !== 3) return json({ error: OLD_PAGE }, 409);
  const p = complaintInputV3Z.safeParse(body);
  if (!p.success) return json({ error: inputErrorV3(p.error) }, 400);
  if (p.data.door !== "none") return json({ error: "Гэрээгээ хавсаргаж илгээнэ үү" }, 400);

  try {
    if ((await kindProblems(d.library, p.data.kind, d.now())).length) return json({ error: PAUSED }, 503);
    const { id, token, priceMnt } = await createComplaint(d, { accountId: (await currentAccount(req.headers))?.id, input: p.data });
    return created201(id, token, priceMnt, ip, now);
  } catch (e) {
    return errorResponse(e, "create");
  }
}
