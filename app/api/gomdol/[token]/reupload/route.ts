import { parseUpload } from "@/lib/geree/upload";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { reuploadComplaint } from "@/lib/gomdol/service";
import { CLOSED, errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** «Гэрээ хийсэн»: гэрээ уншигдаагүй (NEEDS_REUPLOAD) үед нэг удаа дахин оруулах — multipart `files` */
export async function POST(req: Request, { params }: { params: { token: string } }) {
  const d = getGomdolDeps();
  if (!d.configured) return json({ error: CLOSED }, 503);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Буруу хүсэлт" }, 400);
  }
  const up = await parseUpload(form);
  if (!up.ok) return json({ error: up.error }, up.status);
  try {
    await reuploadComplaint(d, params.token, up.files, up.pageCount);
    return json({ ok: true }, 202);
  } catch (e) {
    return errorResponse(e, "reupload");
  }
}
